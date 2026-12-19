"""Level 3, the stars: download the sources and build the files the page reads.

    python -m orbit.stjerner fetch [gaia hipparcos navn fjerne synlige eksoplaneter]   # to data/raw/stjerner/
    python -m orbit.stjerner build                                      # to public/data/stjerner/

Sources, all open:
- ESA Gaia DR3: every star within 100 parsecs (parallax of at least 10 mas) whose distance is
  measured to within 10 %, with good astrometry (RUWE below 1.4) and a measured colour.
- Hipparcos (the 2007 reduction): the brightest stars, which Gaia does not measure (Sirius,
  Vega, Alpha Centauri ...), when they are within 100 parsecs and not already in the Gaia set.
- Hipparcos again: every star brighter than magnitude 7 farther out than 100 parsecs, so the
  sky seen from a star (or from the Earth) has all the stars the eye can see. Only that view
  uses them; they are not part of the sample or the charts.
- IAU Catalog of Star Names (WGSN): the official proper names.
- NASA Exoplanet Archive, Planetary Systems Composite Parameters: every confirmed exoplanet.

Coordinates are galactic: x towards the centre of the Milky Way, y in the direction the Sun
moves round it, z towards the north galactic pole. Units: parsec, km/s.

The stars change only with a new Gaia release and are built by hand; the exoplanets are
refreshed by the twice-daily job.
"""

import csv
import io
import json
import math
import struct
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

from .fetch import _CTX, ROOT, UA, get

RAW = ROOT / "data" / "raw" / "stjerner"
# Hipparcos number -> star index, kept for the twice-daily refresh (the page does not need it).
HIP_MAP = ROOT / "data" / "stjerner-hip.json"
OUT = ROOT / "public" / "data" / "stjerner"

GAIA_TAP = "https://gea.esac.esa.int/tap-server/tap"
EXO_TAP = "https://exoplanetarchive.ipac.caltech.edu/TAP/sync"
NAMES = "https://www.pas.rochester.edu/~emamajek/WGSN/IAU-CSN.txt"

GAIA_QUERY = """
SELECT g.source_id, g.ra, g.dec, g.parallax, g.pmra, g.pmdec, g.radial_velocity,
       g.phot_g_mean_mag, g.bp_rp, h.original_ext_source_id AS hip
FROM gaiadr3.gaia_source AS g
LEFT OUTER JOIN gaiadr3.hipparcos2_best_neighbour AS h ON h.source_id = g.source_id
WHERE g.parallax >= 10 AND g.parallax_over_error >= 10 AND g.ruwe < 1.4 AND g.bp_rp IS NOT NULL
"""
HIP_QUERY = """
SELECT h.hip, h.ra, h.dec, h.plx, h.pm_ra, h.pm_de, h.hp_mag, h.b_v, h.v_i, n.source_id
FROM public.hipparcos_newreduction AS h
LEFT OUTER JOIN gaiadr3.hipparcos2_best_neighbour AS n ON n.original_ext_source_id = h.hip
WHERE h.plx >= 10 AND h.e_plx <= 0.1 * h.plx
"""
EXO_COLUMNS = (
    "pl_name,hostname,sy_snum,sy_pnum,discoverymethod,disc_year,disc_facility,pl_orbper,"
    "pl_orbsmax,pl_orbeccen,pl_rade,pl_bmasse,pl_bmassprov,pl_eqt,pl_insol,st_teff,st_rad,"
    "st_mass,st_lum,st_spectype,sy_dist,ra,dec,sy_vmag,gaia_dr3_id,hip_name,tran_flag"
)

# ---------- fetch ----------


def _save(name: str, data: bytes) -> None:
    (RAW / name).write_bytes(data)
    print(f"  {name}: {len(data) / 1e6:.2f} MB", flush=True)


def gaia_async(query: str, timeout_s: int = 1800) -> bytes:
    """Run an ADQL query as an asynchronous job in the Gaia archive and return the CSV."""
    body = urllib.parse.urlencode(
        {
            "REQUEST": "doQuery",
            "LANG": "ADQL",
            "FORMAT": "csv",
            "PHASE": "RUN",
            "QUERY": query,
            "MAXREC": 5_000_000,
        }  # the archive stops at 50 000 rows unless asked for more
    ).encode()
    request = urllib.request.Request(f"{GAIA_TAP}/async", data=body, headers=UA)
    with urllib.request.urlopen(request, timeout=120, context=_CTX) as r:
        job = r.geturl()  # the archive answers 303 to the job, which urllib follows
    start = time.time()
    while True:
        phase = get(f"{job}/phase").decode().strip()
        if phase == "COMPLETED":
            return get(f"{job}/results/result", timeout=900)
        if phase in ("ERROR", "ABORTED"):
            raise RuntimeError(f"Gaia-jobben endte med {phase}: {get(f'{job}/error')[:500]!r}")
        if time.time() - start > timeout_s:
            raise TimeoutError(f"Gaia-jobben ble ikke ferdig: {job}")
        time.sleep(10)


def gaia_count(query: str) -> int:
    """How many rows the query gives, so a cut-off answer is caught."""
    where = query[query.index("FROM") :]
    body = urllib.parse.urlencode(
        {
            "REQUEST": "doQuery",
            "LANG": "ADQL",
            "FORMAT": "json",
            "QUERY": f"SELECT COUNT(*) {where}",
        }
    ).encode()
    request = urllib.request.Request(f"{GAIA_TAP}/sync", data=body, headers=UA)
    with urllib.request.urlopen(request, timeout=300, context=_CTX) as r:
        return int(json.load(r)["data"][0][0])


def _complete(name: str, query: str) -> None:
    want = gaia_count(query)
    data = gaia_async(query)
    got = data.count(b"\n") - 1
    if got != want:
        raise RuntimeError(f"{name}: fikk {got} rader, men spørringen gir {want}")
    _save(name, data)


def fetch_gaia() -> None:
    _complete("gaia.csv", GAIA_QUERY)


def fetch_hipparcos() -> None:
    _complete("hipparcos.csv", HIP_QUERY)


def fetch_names() -> None:
    _save("iau-csn.txt", get(NAMES))


def fetch_named_far() -> None:
    """Named stars farther away than 100 parsecs (Polaris, Rigel, Deneb ...), from Hipparcos."""
    hips = sorted({r["hip"] for r in iau_names((RAW / "iau-csn.txt").read_text()) if r["hip"]})
    query = f"""
SELECT h.hip, h.ra, h.dec, h.plx, h.pm_ra, h.pm_de, h.hp_mag, h.b_v, h.v_i, n.source_id
FROM public.hipparcos_newreduction AS h
LEFT OUTER JOIN gaiadr3.hipparcos2_best_neighbour AS n ON n.original_ext_source_id = h.hip
WHERE h.plx > 0 AND h.plx < 10 AND h.e_plx <= 0.2 * h.plx AND h.hip IN ({",".join(map(str, hips))})
"""
    _complete("navngitte-fjerne.csv", query)


# Every star the eye can see (and a little fainter) farther out than 100 parsecs, for the sky
# seen from a star. A parallax off by up to a half still puts it in the right direction.
VISIBLE_QUERY = """
SELECT h.hip, h.ra, h.dec, h.plx, h.pm_ra, h.pm_de, h.hp_mag, h.b_v, h.v_i, n.source_id
FROM public.hipparcos_newreduction AS h
LEFT OUTER JOIN gaiadr3.hipparcos2_best_neighbour AS n ON n.original_ext_source_id = h.hip
WHERE h.hp_mag < 7 AND h.plx > 0 AND h.plx < 10 AND h.e_plx <= 0.5 * h.plx
"""


def fetch_visible() -> None:
    _complete("synlige-fjerne.csv", VISIBLE_QUERY)


def fetch_exoplanets() -> None:
    query = f"select {EXO_COLUMNS} from pscomppars"
    _save(
        "eksoplaneter.csv",
        get(f"{EXO_TAP}?{urllib.parse.urlencode({'query': query, 'format': 'csv'})}"),
    )


STEPS = {"gaia": fetch_gaia, "hipparcos": fetch_hipparcos, "navn": fetch_names,
         "fjerne": fetch_named_far, "synlige": fetch_visible, "eksoplaneter": fetch_exoplanets}  # fmt: skip


def fetch(steps: list[str]) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    for step in steps or list(STEPS):
        print(f"Henter {step} ...", flush=True)
        STEPS[step]()


# ---------- build ----------

# ICRS to galactic, the rotation that defines galactic coordinates (Hipparcos, used by Gaia).
A_G = (
    (-0.0548755604162154, -0.8734370902348850, -0.4838350155487132),
    (0.4941094278755837, -0.4448296299600112, 0.7469822444972189),
    (-0.8676661490190047, -0.1980763734312015, 0.4559837761750669),
)
K_KMS = 4.740470446  # km/s for a proper motion of 1 mas/yr at a parallax of 1 mas
GAIA_EPOCH = 2016.0
HIP_EPOCH = 1991.25
KMS_PC_YR = 1.0227121650537077e-6  # 1 km/s in parsecs per year

# Star types from the place in the colour-magnitude diagram (approximate, see type_of).
TYPES = ["B og varmere", "A", "F", "G (som sola)", "K", "M og kaldere", "Kjemper", "Hvite dverger"]
METHODS = {"Transit": "Transitt", "Radial Velocity": "Radialhastighet", "Microlensing": "Mikrolinsing",
           "Imaging": "Direkte avbildning"}  # fmt: skip
METHOD_ORDER = ["Transitt", "Radialhastighet", "Mikrolinsing", "Direkte avbildning", "Andre"]
# Flags, one byte per star (bits 0-2 hold the type).
HIPPARCOS, HAS_RV, HOST, NAMED, OUTSIDE = 8, 16, 32, 64, 128


def _rot(v):
    return tuple(sum(A_G[r][c] * v[c] for c in range(3)) for r in range(3))


def unit(ra: float, dec: float) -> tuple[float, float, float]:
    a, d = math.radians(ra), math.radians(dec)
    return (math.cos(d) * math.cos(a), math.cos(d) * math.sin(a), math.sin(d))


def galactic(ra: float, dec: float, dist: float) -> tuple[float, float, float]:
    """Galactic x, y, z in parsecs of a star at (ra, dec) degrees, dist parsecs."""
    return tuple(dist * c for c in _rot(unit(ra, dec)))


def velocity(ra, dec, plx, pmra, pmdec, rv) -> tuple[float, float, float]:
    """Galactic space velocity in km/s relative to the Sun. pmra includes cos(dec); without a
    radial velocity (rv None) only the motion across the line of sight is known."""
    a, d = math.radians(ra), math.radians(dec)
    east = (-math.sin(a), math.cos(a), 0.0)
    north = (-math.sin(d) * math.cos(a), -math.sin(d) * math.sin(a), math.cos(d))
    p = unit(ra, dec)
    ve, vn, vr = K_KMS * pmra / plx, K_KMS * pmdec / plx, rv or 0.0
    return _rot(tuple(vr * p[k] + ve * east[k] + vn * north[k] for k in range(3)))


def type_of(mg: float, c: float) -> int:
    """Index in TYPES from absolute magnitude G and colour BP-RP. The two lines split off the
    white dwarfs (far below the main sequence) and the giants (far above it); the rest is the
    main sequence (with the subgiants), divided by colour at the boundaries of the spectral
    classes for dwarfs (Pecaut & Mamajek): B9/A0 -0.03, F0 0.37, G0 0.73, K0 0.98, M0 1.84."""
    if mg > 3.5 * c + 9.0:
        return 7
    if c > 0.7 and mg < 3.4 * c - 1.5:
        return 6
    for k, edge in enumerate((-0.03, 0.37, 0.73, 0.98, 1.84)):
        if c < edge:
            return k
    return 5


def _num(x):
    try:
        return float(x) if x not in ("", None) else None
    except ValueError:
        return None


def iau_names(text: str) -> list[dict]:
    """The IAU Catalog of Star Names. The first two columns are fixed width (names can hold a
    space: Barnard's Star); the rest is read from the end, since a designation can hold one too."""
    rows = []
    for line in text.splitlines():
        if not line.strip() or line[0] in "#$":
            continue
        tokens = line.split()
        if tokens[-1] == "*":
            tokens = tokens[:-1]
        hip, comp, idg, con, ident = tokens[-5], tokens[-9], tokens[-11], tokens[-10], tokens[-12]
        start = len(line[:36].split())  # tokens in the two name columns
        designation = " ".join(tokens[start:-12])
        name = line[18:36].strip() or line[:18].strip()
        short = (
            f"{idg} {con}" if idg != "_" else (f"{ident} {con}" if ident != "_" else designation)
        )
        if comp not in ("_", "A", "Aa") and short != designation:
            short += f" {comp}"  # Proxima Centauri is alpha Cen C, Toliman alpha Cen B
        rows.append({"navn": name, "betegnelse": designation, "kort": short,
                     "hip": int(hip) if hip.isdigit() else None})  # fmt: skip
    return rows


def _gaia_id(s: str) -> int | None:
    s = (s or "").strip()
    return int(s.rsplit(" ", 1)[1]) if s.startswith("Gaia DR3") else None


def _hip_id(s: str) -> int | None:
    s = (s or "").strip()
    return int(s.split()[1]) if s.startswith("HIP ") and s.split()[1].isdigit() else None


def _r(x, nd):
    return None if x is None else round(x, nd)


def stars(raw: Path) -> list[dict]:
    """The Gaia set, the Hipparcos stars Gaia lacks, and named and visible stars farther out;
    nearest first."""
    out, in_gaia = [], set()
    for row in csv.DictReader(io.StringIO((raw / "gaia.csv").read_text())):
        ra, dec, plx = float(row["ra"]), float(row["dec"]), float(row["parallax"])
        rv = _num(row["radial_velocity"])
        g, c = float(row["phot_g_mean_mag"]), float(row["bp_rp"])
        sid = int(row["source_id"])
        in_gaia.add(sid)
        out.append({"id": sid, "hip": int(row["hip"]) if row["hip"] else None,
                    "p": galactic(ra, dec, 1000 / plx), "v": velocity(ra, dec, plx, float(row["pmra"]), float(row["pmdec"]), rv),
                    "mg": g + 5 * math.log10(plx / 100), "c": c, "flags": HAS_RV if rv is not None else 0})  # fmt: skip
    seen_hip = {s["hip"] for s in out if s["hip"]}
    for name, extra in (
        ("hipparcos.csv", 0),
        ("navngitte-fjerne.csv", OUTSIDE),
        ("synlige-fjerne.csv", OUTSIDE),
    ):
        if not (raw / name).exists():
            continue
        for row in csv.DictReader(io.StringIO((raw / name).read_text())):
            hip = int(row["hip"])
            if hip in seen_hip or (row["source_id"] and int(row["source_id"]) in in_gaia):
                continue
            seen_hip.add(hip)
            plx, ra, dec = float(row["plx"]), float(row["ra"]), float(row["dec"])
            v = velocity(ra, dec, plx, float(row["pm_ra"]), float(row["pm_de"]), None)
            p0 = galactic(ra, dec, 1000 / plx)
            # Hipparcos positions are for 1991.25; move them to Gaia's epoch.
            p = tuple(p0[k] + v[k] * KMS_PC_YR * (GAIA_EPOCH - HIP_EPOCH) for k in range(3))
            # Colour and brightness in Gaia's bands are approximated by V-I and Hp.
            c = (
                _num(row["v_i"])
                if _num(row["v_i"]) is not None
                else (_num(row["b_v"]) or 0.6) * 1.1
            )
            out.append({"id": -hip, "hip": hip, "p": p, "v": v, "mg": float(row["hp_mag"]) + 5 * math.log10(plx / 100),
                        "c": c, "flags": HIPPARCOS | extra})  # fmt: skip
    for s in out:
        s["flags"] |= type_of(s["mg"], s["c"])
        s["d"] = math.hypot(*s["p"])
    out.sort(key=lambda s: s["d"])
    return out


def exoplanets(raw: Path) -> list[dict]:
    rows = list(csv.DictReader(io.StringIO((raw / "eksoplaneter.csv").read_text())))
    for r in rows:
        for k in ("pl_orbper", "pl_orbsmax", "pl_orbeccen", "pl_rade", "pl_bmasse", "pl_eqt", "st_teff",
                  "st_rad", "st_mass", "st_lum", "sy_dist", "ra", "dec", "sy_vmag"):  # fmt: skip
            r[k] = _num(r[k])
        r["disc_year"] = int(r["disc_year"])
        r["metode"] = METHOD_ORDER.index(METHODS.get(r["discoverymethod"], "Andre"))
    return rows


def habitable_zone(lum_log: float | None, rad: float | None, teff: float | None):
    """The conservative habitable zone in AU (Kopparapu et al. 2013, with the Sun's limits):
    from the runaway greenhouse (1.0146 x the Sun's flux at Earth) out to the maximum
    greenhouse (0.3438 x). The luminosity comes from the catalogue, or from radius and
    temperature. Approximate: the limits also shift a little with the star's temperature."""
    if lum_log is not None:
        lum = 10**lum_log
    elif rad and teff:
        lum = rad**2 * (teff / 5772) ** 4
    else:
        return None
    return [round(math.sqrt(lum / 1.0146), 4), round(math.sqrt(lum / 0.3438), 4)]


def _col(rows, key, nd=None):
    return [(_r(r[key], nd) if nd is not None else r[key]) for r in rows]


def planet_systems(
    planets: list[dict], names: list[dict], ids, by_hip: dict[int, int]
) -> tuple[dict, set[int]]:
    """The exoplanet file, and the stars (indices) that have planets. A system is linked to its
    star by the Gaia DR3 id, or else by the Hipparcos number. Used both by the full build and by
    the twice-daily refresh, which has only the published star files and the Hipparcos map."""
    by_gaia = {i: k for k, i in enumerate(ids) if i > 0}
    by_designation = {n["betegnelse"]: n for n in names}
    name_of_hip = {n["hip"]: n for n in names if n["hip"]}
    systems: dict[str, dict] = {}
    for p in sorted(planets, key=lambda p: (p["disc_year"], p["pl_name"])):
        h = p["hostname"]
        if h in systems:
            continue
        gaia, hip = _gaia_id(p["gaia_dr3_id"]), _hip_id(p["hip_name"])
        star = by_gaia.get(gaia, by_hip.get(hip, -1))
        iau = by_designation.get(h) or name_of_hip.get(hip)
        pos = galactic(p["ra"], p["dec"], p["sy_dist"]) if p["sy_dist"] else None
        systems[h] = {"navn": h, "iau": iau["navn"] if iau else None, "pos": pos, "d": p["sy_dist"],
                      "teff": p["st_teff"], "rad": p["st_rad"], "masse": p["st_mass"], "spek": p["st_spectype"] or None,
                      "vmag": p["sy_vmag"], "gaia": gaia, "stjerne": star,
                      "hz": habitable_zone(p["st_lum"], p["st_rad"], p["st_teff"]), "metode": p["metode"],
                      "aar": p["disc_year"], "stjerner": int(p["sy_snum"] or 1)}  # fmt: skip
    sys_index = {h: k for k, h in enumerate(systems)}
    sl = list(systems.values())
    exo = {
        "metoder": METHOD_ORDER,
        "sys": {
            "navn": _col(sl, "navn"), "iau": _col(sl, "iau"),
            "x": [_r(s["pos"][0], 3) if s["pos"] else None for s in sl],
            "y": [_r(s["pos"][1], 3) if s["pos"] else None for s in sl],
            "z": [_r(s["pos"][2], 3) if s["pos"] else None for s in sl],
            "d": _col(sl, "d", 2), "teff": _col(sl, "teff", 0), "rad": _col(sl, "rad", 3),
            "masse": _col(sl, "masse", 3), "spek": _col(sl, "spek"), "vmag": _col(sl, "vmag", 2),
            "gaia": [str(s["gaia"]) if s["gaia"] else None for s in sl], "stjerne": _col(sl, "stjerne"),
            "hz": _col(sl, "hz"), "metode": _col(sl, "metode"), "aar": _col(sl, "aar"),
            "stjerner": _col(sl, "stjerner"),
        },
        "pl": {
            "navn": _col(planets, "pl_name"), "sys": [sys_index[p["hostname"]] for p in planets],
            "metode": _col(planets, "metode"), "aar": _col(planets, "disc_year"),
            "per": _col(planets, "pl_orbper", 4), "a": _col(planets, "pl_orbsmax", 5), "e": _col(planets, "pl_orbeccen", 3),
            # Radius only where it is measured (the planet passes in front of its star), mass only
            # where it is measured: the archive fills the gaps from a mass-radius relation.
            "r": [_r(p["pl_rade"], 3) if p["tran_flag"] == "1" else None for p in planets],
            "m": [_r(p["pl_bmasse"], 3) if p["pl_bmassprov"] != "M-R relationship" else None for p in planets],
            "minst": [1 if p["pl_bmassprov"].startswith("Msin") and p["pl_bmassprov"] != "Msin(i)/sin(i)" else 0 for p in planets],
            "teq": _col(planets, "pl_eqt", 0), "fasilitet": _col(planets, "disc_facility"),
        },
    }  # fmt: skip
    return exo, {s["stjerne"] for s in sl if s["stjerne"] >= 0}


def _write(out: Path, name: str, data) -> None:
    (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))


def build(raw: Path = RAW, out: Path = OUT) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    all_stars = stars(raw)
    names = iau_names((raw / "iau-csn.txt").read_text())
    planets = exoplanets(raw)
    ids = [s["id"] for s in all_stars]
    by_hip = {s["hip"]: k for k, s in enumerate(all_stars) if s["hip"]}
    HIP_MAP.write_text(json.dumps(by_hip, separators=(",", ":")))
    exo, hosts = planet_systems(planets, names, ids, by_hip)
    for k in hosts:
        all_stars[k]["flags"] |= HOST

    # Proper names on the stars (by Hipparcos number, or for a planet host by its designation).
    sys_star = dict(zip(exo["sys"]["navn"], exo["sys"]["stjerne"], strict=True))
    named = []
    for nm in names:
        k = by_hip.get(nm["hip"], -1) if nm["hip"] else -1
        if k < 0:
            k = sys_star.get(nm["betegnelse"], -1)
        if k >= 0 and not all_stars[k]["flags"] & NAMED:
            all_stars[k]["flags"] |= NAMED
            named.append([k, nm["navn"], nm["kort"]])
    named.sort()

    # Stars: one binary file of columns (positions as float32, the rest packed).
    n = len(all_stars)
    blocks = [
        ("pos", "f", [c for s in all_stars for c in s["p"]]),
        ("vel", "h", [max(-32767, min(32767, round(c * 50))) for s in all_stars for c in s["v"]]),
        ("mg", "h", [round(s["mg"] * 1000) for s in all_stars]),
        ("c", "h", [max(-32767, min(32767, round(s["c"] * 1000))) for s in all_stars]),
        ("flags", "B", [s["flags"] for s in all_stars]),
    ]
    layout, buf = {}, bytearray()
    for key, fmt, values in blocks:
        while len(buf) % 4:
            buf.append(0)
        layout[key] = {"offset": len(buf), "type": fmt}
        buf += struct.pack(f"<{len(values)}{fmt}", *values)
    (out / "stjerner.bin").write_bytes(bytes(buf))
    (out / "ider.bin").write_bytes(struct.pack(f"<{n}q", *ids))

    sample = [s for s in all_stars if not s["flags"] & OUTSIDE]
    meta = {
        "hentet": time.strftime("%Y-%m-%dT%H:%M+00:00", time.gmtime((raw / "eksoplaneter.csv").stat().st_mtime)),
        "stjerner_hentet": time.strftime("%Y-%m-%d", time.gmtime((raw / "gaia.csv").stat().st_mtime)),
        "n": n, "layout": layout, "epoke": GAIA_EPOCH, "typer": TYPES,
        "i_utvalget": len(sample), "fra_hipparcos": sum(1 for s in sample if s["flags"] & HIPPARCOS),
        "utenfor": sum(1 for s in all_stars if s["flags"] & OUTSIDE and s["flags"] & NAMED),
        "synlige_fjerne": sum(1 for s in all_stars if s["flags"] & OUTSIDE and not s["flags"] & NAMED), "med_rv": sum(1 for s in sample if s["flags"] & HAS_RV),
        "per_type": [sum(1 for s in sample if s["flags"] & 7 == k) for k in range(len(TYPES))],
        "navngitte": len(named), "planeter": len(planets), "systemer": len(exo["sys"]["navn"]),
        "flagg": {"hipparcos": HIPPARCOS, "rv": HAS_RV, "vert": HOST, "navn": NAMED, "utenfor": OUTSIDE},
    }  # fmt: skip
    for name, data in {"meta.json": meta, "navn.json": named, "eksoplaneter.json": exo}.items():
        _write(out, name, data)
    sizes = {p.name: p.stat().st_size for p in sorted(out.iterdir())}
    print(f"  {n} stjerner ({len(sample)} i utvalget, {meta['fra_hipparcos']} fra Hipparcos, {meta['utenfor']} navngitte og {meta['synlige_fjerne']} synlige lenger ut), "
          f"{len(named)} med navn, {len(planets)} planeter i {meta['systemer']} systemer")  # fmt: skip
    print("  " + ", ".join(f"{k} {v / 1e3:.0f} kB" for k, v in sizes.items()))
    print("  typer:", dict(zip(TYPES, meta["per_type"], strict=True)))
    return meta


def refresh_planets(raw: Path = RAW, out: Path = OUT) -> dict:
    """Rebuild only the exoplanets, from a fresh download and the published star files (the
    twice-daily job has no Gaia download). Refuses an answer with far fewer planets than before."""
    meta = json.loads((out / "meta.json").read_text())
    n = meta["n"]
    ids = struct.unpack(f"<{n}q", (out / "ider.bin").read_bytes())
    planets = exoplanets(raw)
    if len(planets) < 0.9 * meta["planeter"]:
        raise RuntimeError(
            f"Bare {len(planets)} planeter, mot {meta['planeter']} sist. Beholder de gamle."
        )
    by_hip = {int(h): k for h, k in json.loads(HIP_MAP.read_text()).items()}
    exo, hosts = planet_systems(planets, iau_names((raw / "iau-csn.txt").read_text()), ids, by_hip)
    # The host flag on the stars, in place in the binary file.
    data = bytearray((out / "stjerner.bin").read_bytes())
    at = meta["layout"]["flags"]["offset"]
    for k in range(n):
        data[at + k] = (data[at + k] & ~HOST & 0xFF) | (HOST if k in hosts else 0)
    (out / "stjerner.bin").write_bytes(bytes(data))
    meta.update(hentet=time.strftime("%Y-%m-%dT%H:%M+00:00", time.gmtime((raw / "eksoplaneter.csv").stat().st_mtime)),
                planeter=len(planets), systemer=len(exo["sys"]["navn"]))  # fmt: skip
    _write(out, "meta.json", meta)
    _write(out, "eksoplaneter.json", exo)
    print(f"  {len(planets)} planeter i {meta['systemer']} systemer")
    return meta


def main(argv: list[str] | None = None) -> None:
    args = sys.argv[1:] if argv is None else argv
    if not args or args[0] not in ("fetch", "build", "planeter"):
        raise SystemExit(
            "bruk: python -m orbit.stjerner fetch [gaia hipparcos navn fjerne synlige eksoplaneter] | build | planeter"
        )
    {"fetch": lambda: fetch(args[1:]), "build": build, "planeter": refresh_planets}[args[0]]()


if __name__ == "__main__":
    main()
