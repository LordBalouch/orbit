"""Level 5, the clusters, and level 6, the observable universe: download the sources and build
the files the pages read.

    python -m orbit.kosmos fetch     # to data/raw/kosmos/
    python -m orbit.kosmos build     # to public/data/kosmos/

Sources, all open (VizieR, CDS):
- MCXC (Piffaretti et al. 2011, J/A+A/534/A109): 1 743 galaxy clusters found by their X-rays,
  with redshift and mass (M500, the mass inside the radius where the cluster is 500 times
  denser than the universe on average).
- PSZ2 (Planck Collaboration 2016, J/A+A/594/A27): clusters found by Planck through the shadow
  they cast in the cosmic microwave background, with mass where the redshift is known.
- MSCC (Chow-Martínez et al. 2014, J/MNRAS/445/4073): 601 superclusters of Abell clusters out to
  redshift 0.15, with their members, and the Abell clusters with redshift it was built from.
- SDSS DR16Q (Lyke et al. 2020, VII/289): 750 000 quasars, the brightest objects in the universe,
  out to redshift 7. A sample of them is kept, and every one beyond redshift 5.

Distances are comoving (where the object is now, not where it was when the light left), in a
flat universe with the Planck 2018 values: H0 = 67.66 km/s/Mpc, 31.11 % matter and radiation.
That gives the familiar numbers: the universe is 13.8 billion years old, and the edge of what
we can see is 46 billion light years away. Level 4 uses round values (70 and 30 %); the page
recomputes those galaxies' distances with these, so clusters and galaxies line up.

Coordinates are galactic in megaparsecs, like level 4: x towards the centre of the Milky Way,
z towards the north galactic pole, the Sun at the origin.

The catalogues change only with a new release, so this is built by hand.
"""

import bisect
import json
import math
import random
import re
import struct
import sys
import time
from pathlib import Path

from .fetch import ROOT
from .galakser import galactic_xyz, rows_of, vizier

RAW = ROOT / "data" / "raw" / "kosmos"
OUT = ROOT / "public" / "data" / "kosmos"

QUERIES = {
    "mcxc.tsv": {"-source": "J/A+A/534/A109/mcxc", "-out": "MCXC,OName,AName,z,M500,L500,R500", "-out.add": "_Glon,_Glat"},
    "psz2.tsv": {"-source": "J/A+A/594/A27/psz2", "-out": "Name,GLON,GLAT,z,MSZ,MCXC,SNR"},
    "abell.tsv": {"-source": "J/MNRAS/445/4073/cat", "-out": "ACO,m_ACO,z,MSCC", "-out.add": "_Glon,_Glat"},
    "mscc.tsv": {"-source": "J/MNRAS/445/4073/mscc", "-out": "Seq,Nm,z,dmax,memCl", "-out.add": "_Glon,_Glat"},
    "dr16q.tsv": {"-source": "VII/289/dr16q", "-out": "SDSS,z", "-out.add": "_Glon,_Glat"},
}  # fmt: skip

# ---------- the universe ----------

C_KMS = 299792.458
H0 = 67.66
OM = 0.3111
# Photons and neutrinos (Omega_r h^2 = 4.18e-5): small today, but they rule the first 50 000
# years, and so the distance to the microwave background.
OR = 4.18e-5 / (H0 / 100) ** 2
OL = 1 - OM - OR
HUBBLE_GYR = 977.792221 / H0  # 1/H0 in Gyr
HUBBLE_MPC = C_KMS / H0  # c/H0 in Mpc
Z_CMB = 1089.9  # the redshift of the microwave background (Planck 2018)
MLY_PER_MPC = 3.261563777


def _e_of_a(a: float) -> float:
    """H(a)/H0 times a**2, which stays finite all the way back to a = 0."""
    return math.sqrt(OR + OM * a + OL * a**4)


def _table(n: int = 20000) -> list[tuple[float, float, float]]:
    """(z, comoving distance in Mpc, lookback time in Gyr) from today back to a = 1e-7, by the
    trapezoid rule in log(a), fine enough to be exact to a part in a hundred thousand."""
    rows = [(0.0, 0.0, 0.0)]
    lo = math.log(1e-7)
    d = t = 0.0
    prev_a = 1.0
    f_d = 1 / _e_of_a(1.0)  # dD/dln a = a * (c/H0) / (a^2 E)
    f_t = 1 / _e_of_a(1.0)  # dt/dln a = a^2 / (a^2 E) / H0
    for k in range(1, n + 1):
        a = math.exp(lo * k / n)
        g_d = a / _e_of_a(a)
        g_t = a * a / _e_of_a(a)
        h = math.log(prev_a) - math.log(a)
        d += 0.5 * (f_d + g_d) * h
        t += 0.5 * (f_t + g_t) * h
        rows.append((1 / a - 1, d * HUBBLE_MPC, t * HUBBLE_GYR))
        prev_a, f_d, f_t = a, g_d, g_t
    return rows


TABLE = _table()
_ZS = [r[0] for r in TABLE]
AGE_GYR = TABLE[-1][2]
HORIZON_MPC = TABLE[-1][1]


def _at(z: float, col: int) -> float:
    k = bisect.bisect_left(_ZS, z)
    if k <= 0:
        return 0.0
    if k >= len(_ZS):
        return TABLE[-1][col]
    z0, z1 = _ZS[k - 1], _ZS[k]
    return TABLE[k - 1][col] + (TABLE[k][col] - TABLE[k - 1][col]) * (z - z0) / (z1 - z0)


def comoving_mpc(z: float) -> float:
    """Where the object is now, in Mpc."""
    return _at(z, 1)


def lookback_gyr(z: float) -> float:
    """How long its light has travelled, in billions of years."""
    return _at(z, 2)


# ---------- helpers ----------


def _f(x):
    try:
        return float(x) if x not in ("", None) else None
    except ValueError:
        return None


def _xyz(l_deg: float, b_deg: float, z: float) -> list[float]:
    return [round(v, 2) for v in galactic_xyz(l_deg, b_deg, comoving_mpc(z))]


# Clusters everybody has heard of, by their Abell number: Norwegian name, English Wikipedia
# title. Abell 3627 is the Norma cluster in the Great Attractor.
FAMOUS = {
    "A1656": ("Comahopen", "Coma Cluster"), "A0426": ("Perseushopen", "Perseus Cluster"),
    "A1060": ("Hydrahopen", "Hydra Cluster"), "A3526": ("Kentaurhopen", "Centaurus Cluster"),
    "A3627": ("Normahopen", "Norma Cluster"), "A2151": ("Herkuleshopen", "Hercules Cluster"),
    "A2199": ("Abell 2199", "Abell 2199"), "A1689": ("Abell 1689", "Abell 1689"),
    "A2218": ("Abell 2218", "Abell 2218"), "A3558": ("Shapley 8", "Abell 3558"),
    "A2029": ("Abell 2029", "Abell 2029"), "A0262": ("Abell 262", "Abell 262"),
    "A0754": ("Abell 754", "Abell 754"), "A1367": ("Løvehopen", "Leo Cluster"),
    "A0085": ("Abell 85", "Abell 85"), "A2142": ("Abell 2142", "Abell 2142"),
}  # fmt: skip
# Clusters named in the X-ray catalogue by something other than an Abell number.
FAMOUS_X = {"Virgo": ("Virgohopen", "Virgo Cluster"), "Coma": ("Comahopen", "Coma Cluster"),
            "1ES0657": ("Kulehopen", "Bullet Cluster"), "El Gordo": ("El Gordo", "El Gordo (galaxy cluster)"),
            "Fornax": ("Fornaxhopen", "Fornax Cluster"), "Ophiuchus": ("Slangebærerhopen", "Ophiuchus Cluster")}  # fmt: skip
# Superclusters with a name, by one cluster known to belong to them: Norwegian name, English
# Wikipedia title.
SUPER = {
    "A3558": ("Shapley-superhopen", "Shapley Supercluster"), "A2065": ("Corona Borealis-superhopen", "Corona Borealis Supercluster"),
    "A2151": ("Herkules-superhopen", "Hercules Supercluster"), "A0426": ("Perseus–Fiskene-superhopen", "Perseus–Pisces Supercluster"),
    "A1656": ("Coma-superhopen", "Coma Supercluster"), "A3266": ("Horologium–Reticulum-superhopen", "Horologium-Reticulum Supercluster"),
    "A1367": ("Coma-superhopen", "Coma Supercluster"), "A1185": ("Leo-superhopen", "Leo Supercluster"),
    "A2734": ("Sculptor-superhopen", "Sculptor Supercluster"), "A1795": ("Bootes-superhopen", "Boötes Supercluster"),
}  # fmt: skip


def abell_id(s: str) -> str:
    """A0426, A426, ABELL 426 and A0426B all become A0426."""
    m = re.search(r"\bA(?:BELL)?\s*0*(\d{1,4})", s.upper())
    return f"A{int(m[1]):04d}" if m else ""


def abell_part(s: str) -> str:
    """The component letter when the catalogue splits an Abell cluster in parts: "A3558 (B)"
    gives B; the main part, with no letter or A, gives ""."""
    m = re.search(r"\bA(?:BELL)?\s*0*\d{1,4}\s*\(?([A-Z])\)?\b", s.upper())
    return m[1] if m and m[1] != "A" else ""


def famous_x(names: str) -> tuple[str, str] | None:
    for key, v in FAMOUS_X.items():
        if key.lower() in names.lower():
            return v
    return None


# ---------- build ----------


def build_clusters(raw: Path) -> tuple[dict, dict, dict]:
    mcxc = rows_of((raw / "mcxc.tsv").read_text())
    psz2 = rows_of((raw / "psz2.tsv").read_text())
    abell = rows_of((raw / "abell.tsv").read_text())
    mscc = rows_of((raw / "mscc.tsv").read_text())

    cols = {k: [] for k in ("x", "y", "z", "rs", "M", "kat", "navn", "en", "id", "aco")}

    def add(xyz, rs, mass, kat, navn, en, ident, aco=""):
        for k, v in zip("xyz", xyz, strict=True):
            cols[k].append(v)
        cols["rs"].append(round(rs, 4))
        cols["M"].append(None if mass is None else round(mass, 3))
        cols["kat"].append(kat)
        cols["navn"].append(navn)
        cols["en"].append(en)
        cols["id"].append(ident)
        cols["aco"].append(aco)

    # X-ray clusters first: they have the best masses.
    for r in mcxc:
        rs = _f(r["z"])
        if not rs or rs <= 0:
            continue
        names = f"{r['OName']} {r['AName']}"
        a, part = abell_id(r["AName"]), abell_part(r["AName"])
        nm = (None if part else FAMOUS.get(a)) or famous_x(names)
        plain = f"Abell {int(a[1:])}{' ' + part if part else ''}" if a else ""
        add(_xyz(float(r["_Glon"]), float(r["_Glat"]), rs), rs, _f(r["M500"]), 0,
            nm[0] if nm else plain, nm[1] if nm else "", f"MCXC {r['MCXC']}", a)  # fmt: skip
    in_mcxc = {c.strip() for c in (r["MCXC"] for r in mcxc)}
    # Planck clusters not already in MCXC, with a redshift.
    for r in psz2:
        rs = _f(r["z"])
        if not rs or rs <= 0 or (r["MCXC"].strip() and r["MCXC"].strip() in in_mcxc):
            continue
        nm = famous_x(r["Name"])
        add(_xyz(float(r["GLON"]), float(r["GLAT"]), rs), rs, _f(r["MSZ"]), 1, nm[0] if nm else "", nm[1] if nm else "", r["Name"].strip())  # fmt: skip
    # Abell clusters not already there (within 2 Mpc of one): optical, so no mass.
    have = list(zip(cols["x"], cols["y"], cols["z"], strict=True))
    grid: dict[tuple, list] = {}
    for p in have:
        grid.setdefault(tuple(int(v // 4) for v in p), []).append(p)

    def near(p, r=2.0):
        cx, cy, cz = (int(v // 4) for v in p)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for q in grid.get((cx + dx, cy + dy, cz + dz), ()):
                        if math.dist(p, q) < r:
                            return True
        return False

    abell_pos, by_super = {}, {}
    for r in abell:
        rs = _f(r["z"])
        if not rs or rs <= 0:
            continue
        ident = f"A{int(r['ACO'][1:]):04d}"
        p = _xyz(float(r["_Glon"]), float(r["_Glat"]), rs)
        abell_pos[ident + r["m_ACO"].strip()] = p
        abell_pos.setdefault(ident, p)
        # The supercluster it belongs to (0 or blank: none). The member lists in the
        # supercluster table are cut short with "..." when they are long, so this is the list.
        sc = int(r["MSCC"]) if r["MSCC"].strip().isdigit() else 0
        if sc:
            by_super.setdefault(sc, []).append((ident + r["m_ACO"].strip(), p))
        if near(p):
            continue
        part = r["m_ACO"].strip().replace("A", "")
        nm = None if part else FAMOUS.get(ident)
        add(p, rs, None, 2, nm[0] if nm else f"Abell {int(ident[1:])}{' ' + part if part else ''}", nm[1] if nm else "", f"ACO {int(ident[1:])}{part}", ident)  # fmt: skip

    # A name is given once: to the first that got it (the X-ray clusters come first).
    used = set()
    for i, nm in enumerate(cols["navn"]):
        if nm and nm in used:
            cols["navn"][i] = cols["en"][i] = ""
        used.add(nm)

    # Superclusters: centre, size and the positions of their member clusters.
    sup = []
    for r in mscc:
        own = by_super.get(int(r["Seq"]), [])
        members = [m for m, _ in own]
        pts = [p for _, p in own]
        rs = _f(r["z"])
        if not pts or not rs:
            continue
        nm = next((SUPER[abell_id(m)] for m in members if abell_id(m) in SUPER), None)
        sup.append({"nr": int(r["Seq"]), "navn": nm[0] if nm else "", "en": nm[1] if nm else "",
                    "c": _xyz(float(r["_Glon"]), float(r["_Glat"]), rs), "rs": rs, "n": int(r["Nm"]),
                    "dmax": _f(r["dmax"]), "m": pts, "hoper": members})  # fmt: skip
    # A name belongs to the richest supercluster that claims it.
    seen = set()
    for s in sorted(sup, key=lambda s: -s["n"]):
        if s["navn"] in seen:
            s["navn"] = s["en"] = ""
        elif s["navn"]:
            seen.add(s["navn"])
    return cols, {"liste": sup}, {"abell": len(abell_pos)}


def build_quasars(raw: Path, keep: int = 150000, seed: int = 1957) -> tuple[bytes, dict]:
    """The quasars as 8 bytes each: x, y, z as int16 in units of 0.5 Mpc, and the redshift
    times 2000 as uint16. A random sample of keep, plus every one beyond redshift 5."""
    rows = rows_of((raw / "dr16q.tsv").read_text())
    good = []
    for r in rows:
        rs = _f(r["z"])
        if rs is None or rs <= 0.05 or rs > 7.6:
            continue
        good.append((float(r["_Glon"]), float(r["_Glat"]), rs))
    far = [g for g in good if g[2] >= 5]
    rest = [g for g in good if g[2] < 5]
    random.Random(seed).shuffle(rest)
    sample = rest[: max(0, keep - len(far))] + far
    sample.sort(key=lambda g: g[2])
    out = bytearray()
    for lon, lat, rs in sample:
        x, y, z = galactic_xyz(lon, lat, comoving_mpc(rs))
        out += struct.pack("<hhhH", round(x * 2), round(y * 2), round(z * 2), round(rs * 2000))
    hist = [0] * 30
    for _, _, rs in good:
        hist[min(29, int(rs * 4))] += 1
    return bytes(out), {"alle": len(good), "utvalg": len(sample), "over5": len(far), "per_kvart_z": hist,
                        "lengst": round(max(g[2] for g in good), 3)}  # fmt: skip


# Record holders and landmarks, by position and redshift from the discovery papers.
LANDMARKS = [
    # name, RA (deg), Dec (deg), redshift, what, source
    ("JADES-GS-z14-0", 53.08294, -27.85563, 14.32, "En av de fjerneste galaksene som er målt, sett med James Webb-teleskopet.", "Carniani mfl. 2024"),
    ("GN-z11", 189.10604, 62.24204, 10.60, "Galaksen Hubble fant i 2016, målt nøyaktig med James Webb i 2023.", "Bunker mfl. 2023"),
    ("J0313−1806", 48.43267, -18.11011, 7.642, "En av de fjerneste kjente kvasarene, drevet av et svart hull på 1,6 milliarder solmasser.", "Wang mfl. 2021"),
    ("ULAS J1342+0928", 205.53375, 9.47739, 7.541, "Kvasar med et svart hull på 800 millioner solmasser, bare 690 millioner år etter Big Bang. Da den ble funnet i 2017, var den den fjerneste kjente kvasaren.", "Bañados mfl. 2018"),
    ("Hubble Ultra Deep Field", 53.1625, -27.7914, 0, "Retningen Hubble stirret mot i fire måneder og fant omtrent 10 000 galakser i en flekk på himmelen en tidel så stor som fullmånen.", "Beckwith mfl. 2006"),
]  # fmt: skip
# The same in English, for the language button.
WHAT_EN = {
    "JADES-GS-z14-0": "One of the most distant galaxies ever measured, seen with the James Webb telescope.",
    "GN-z11": "The galaxy Hubble found in 2016, measured precisely with James Webb in 2023.",
    "J0313−1806": "One of the most distant known quasars, powered by a black hole of 1.6 billion solar masses.",
    "ULAS J1342+0928": "A quasar with a black hole of 800 million solar masses, only 690 million years after the Big Bang. When it was found in 2017, it was the most distant known quasar.",
    "Hubble Ultra Deep Field": "The direction Hubble stared at for four months, finding about 10,000 galaxies in a patch of sky a tenth the size of the full Moon.",
}
assert set(WHAT_EN) == {m[0] for m in LANDMARKS}


def _radec_to_gal(ra: float, dec: float) -> tuple[float, float]:
    """Equatorial (J2000) to galactic coordinates, in degrees."""
    ra_gp, dec_gp, l_ncp = math.radians(192.85948), math.radians(27.12825), math.radians(122.93192)
    r, d = math.radians(ra), math.radians(dec)
    sb = math.sin(dec_gp) * math.sin(d) + math.cos(dec_gp) * math.cos(d) * math.cos(r - ra_gp)
    b = math.asin(sb)
    y = math.cos(d) * math.sin(r - ra_gp)
    x = math.cos(dec_gp) * math.sin(d) - math.sin(dec_gp) * math.cos(d) * math.cos(r - ra_gp)
    lon = (math.degrees(l_ncp - math.atan2(y, x))) % 360
    return lon, math.degrees(b)


def landmarks() -> list[dict]:
    out = []
    for name, ra, dec, rs, what, src in LANDMARKS:
        lon, lat = _radec_to_gal(ra, dec)
        d = comoving_mpc(rs) if rs else HORIZON_MPC
        out.append({"navn": name, "rs": rs, "p": [round(v, 1) for v in galactic_xyz(lon, lat, d)], "l": round(lon, 3), "b": round(lat, 3),
                    "d": round(d, 1), "t": round(lookback_gyr(rs), 3) if rs else None, "hva": what, "hva_en": WHAT_EN[name], "kilde": src})  # fmt: skip
    return out


def build(raw: Path = RAW, out: Path = OUT) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    clusters, sup, extra = build_clusters(raw)
    qbin, qmeta = build_quasars(raw)
    n = len(clusters["x"])
    meta = {
        "hentet": time.strftime("%Y-%m-%d", time.gmtime((raw / "mcxc.tsv").stat().st_mtime)),
        "kosmologi": {"H0": H0, "OM": OM, "OR": round(OR, 7), "OL": round(OL, 7)},
        "alder": round(AGE_GYR, 4),
        "horisont": round(HORIZON_MPC, 1),
        "z_cmb": Z_CMB,
        "cmb": round(comoving_mpc(Z_CMB), 1),
        "cmb_tid": round(AGE_GYR - lookback_gyr(Z_CMB), 7),
        "hoper": n,
        "per_kat": [sum(1 for k in clusters["kat"] if k == j) for j in range(3)],
        "med_masse": sum(1 for m in clusters["M"] if m is not None),
        "superhoper": len(sup["liste"]),
        "abell_i_superhoper": extra["abell"],
        "kvasarer": qmeta,
    }
    files = {
        "meta.json": meta,
        "hoper.json": clusters,
        "superhoper.json": sup["liste"],
        "landemerker.json": landmarks(),
    }
    for name, data in files.items():
        (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    (out / "kvasarer.bin").write_bytes(qbin)
    sizes = {p.name: p.stat().st_size for p in sorted(out.iterdir())}
    named = sorted({s["navn"] for s in sup["liste"] if s["navn"]})
    print(
        f"  {n} hoper {meta['per_kat']}, {meta['med_masse']} med masse; {len(sup['liste'])} superhoper, navngitt: {named}"
    )
    print(
        f"  {qmeta['utvalg']} av {qmeta['alle']} kvasarer, {qmeta['over5']} over z = 5, lengst z = {qmeta['lengst']}"
    )
    print(
        f"  Alder {AGE_GYR:.3f} mrd. år, horisont {HORIZON_MPC * MLY_PER_MPC / 1000:.2f} mrd. lysår, bakgrunnsstrålingen {meta['cmb'] * MLY_PER_MPC / 1000:.2f} mrd. lysår"
    )
    print("  " + ", ".join(f"{k} {v / 1e3:.0f} kB" for k, v in sizes.items()))
    return meta


def fetch(steps: list[str] | None = None) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    for name, params in QUERIES.items():
        if steps and name.split(".")[0] not in steps:
            continue
        print(f"Henter {name} ...", flush=True)
        data = vizier(params)
        (RAW / name).write_bytes(data)
        print(f"  {name}: {len(rows_of(data.decode('utf-8', 'replace')))} rader", flush=True)


def main(argv: list[str] | None = None) -> None:
    args = sys.argv[1:] if argv is None else argv
    if not args or args[0] not in ("fetch", "build"):
        sys.exit("Bruk: python -m orbit.kosmos fetch [mcxc psz2 abell mscc dr16q] | build")
    if args[0] == "fetch":
        fetch(args[1:])
    else:
        build()


if __name__ == "__main__":
    main()
