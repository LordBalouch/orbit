"""The black holes: download the sources and build the files the page reads.

    python -m orbit.svarte_hull fetch     # to data/raw/svarte_hull/
    python -m orbit.svarte_hull build     # to public/data/svarte_hull/

Sources, all open:
- The S stars round Sagittarius A*, the black hole at the centre of the Milky Way: orbits of 40
  stars from 25 years of measurements (Gillessen et al. 2017, VizieR J/ApJ/837/30). The orbits
  were fitted with a black hole of 4.28 million solar masses at 8.32 kpc, so those two numbers
  are used here as well.
- Black holes in X-ray binaries in the Milky Way (BlackCAT, Corral-Santana et al. 2016, VizieR
  J/A+A/587/A61), those with a measured distance.
- Gaia BH1, BH2 and BH3, the dormant black holes Gaia found from the wobble of their companion
  star: positions from Gaia DR3, distances and masses from the discovery papers.
- Black hole masses in other galaxies (van den Bosch 2016, VizieR J/ApJ/831/134).
- Black holes that merged, measured by their gravitational waves (LIGO, Virgo and KAGRA: the
  cumulative GWTC catalogue from the Gravitational Wave Open Science Center).

Coordinates are galactic, like levels 3 and 4: x towards the centre of the Milky Way, z towards
the north galactic pole, the Sun at the origin; parsecs for the Milky Way, Mpc for galaxies.
These catalogues change rarely, so this is built by hand, except the mergers, which grow with
every observing run.
"""

import json
import math
import sys
import urllib.parse
import urllib.request

from .fetch import _CTX, ROOT, UA, get
from .galakser import rows_of, vizier
from .stjerner import GAIA_TAP, _rot, galactic, unit

RAW = ROOT / "data" / "raw" / "svarte_hull"
OUT = ROOT / "public" / "data" / "svarte_hull"

SSTARS = {"-source": "J/ApJ/837/30/table3", "-out": "Star,f_Star,a,e,i,Omega,w,Tp,Per,SpT,Kmag"}
# Table 2 and table 3 (masses whose galaxy photometry is incomplete; it has Andromeda).
SMBH = {
    "-source": "J/ApJ/831/134/table2",
    "-out": "Name,Dist,logBHMass,E_logBHMass,e_logBHMass,Meth",
    "-out.add": "_RA,_DE",
}
SMBH3 = {**SMBH, "-source": "J/ApJ/831/134/table3"}
BLACKCAT = {"-source": "J/A+A/587/A61/tablea1", "-out": "Name,l_Dist,Dist,e_Dist,GLON,GLAT"}
GWTC = "https://gwosc.org/eventapi/json/GWTC/"

# Sagittarius A*: position (ICRS, degrees) and the mass and distance the S-star orbits were
# fitted with (Gillessen et al. 2017).
SGR_A = {"ra": 266.416837, "dec": -29.007811, "masse": 4.28e6, "R0": 8320.0}
# Gaia's dormant black holes: Gaia DR3 source id, distance (pc) and mass (solar masses) from
# the discovery papers (El-Badry et al. 2023a, 2023b; Gaia Collaboration, Panuzzo et al. 2024).
GAIA_BH = {
    "Gaia BH1": (4373465352415301632, 480.0, 9.62, "El-Badry mfl. 2023"),
    "Gaia BH2": (5870569352746779008, 1160.0, 8.94, "El-Badry mfl. 2023"),
    "Gaia BH3": (4318465066420528000, 590.0, 32.70, "Gaia-samarbeidet 2024"),
}  # fmt: skip
# Cygnus X-1 is not a transient, so it is not in BlackCAT: position from SIMBAD (HD 226868),
# distance and mass from Miller-Jones et al. 2021.
CYG_X1 = {
    "ra": 299.590316,
    "dec": 35.201604,
    "d": 2220.0,
    "masse": 21.2,
    "kilde": "Miller-Jones mfl. 2021",
}
# Familiar names for some of the X-ray binaries in BlackCAT.
XRB_NAMES = {"GS 2023+338": "V404 Cygni", "3A 0620-003": "A0620-00", "GRS 1915+105": "GRS 1915+105",
             "XTE J1118+480": "XTE J1118+480", "GRO J0422+32": "GRO J0422+32", "XTE J1550-564": "XTE J1550-564"}  # fmt: skip
# Galaxies by their catalogue name: Norwegian name.
# Galaxies by their catalogue name: Norwegian name, English Wikipedia title.
SMBH_NAMES = {"NGC4486": ("M87", "Messier 87"), "NGC0224": ("Andromedagalaksen", "Andromeda Galaxy"),
              "NGC0221": ("M32", "Messier 32"), "NGC3031": ("Bodes galakse", "Bode's Galaxy"),
              "NGC5128": ("Centaurus A", "Centaurus A"), "NGC4594": ("Sombrerogalaksen", "Sombrero Galaxy"),
              "NGC4258": ("M106", "Messier 106"), "NGC5194": ("Malstrømgalaksen", "Whirlpool Galaxy"),
              "NGC0598": ("Triangelgalaksen", "Triangulum Galaxy"), "NGC4649": ("M60", "Messier 60"),
              "NGC4374": ("M84", "Messier 84"), "NGC4889": ("NGC 4889, i Comahopen", "NGC 4889"),
              "NGC1277": ("NGC 1277", "NGC 1277"), "NGC3115": ("Spindelgalaksen", "NGC 3115"),
              "NGC4736": ("M94", "Messier 94"), "NGC5055": ("Solsikkegalaksen", "Sunflower Galaxy"),
              "NGC4826": ("Svart øye-galaksen", "Black Eye Galaxy"), "NGC1068": ("M77", "Messier 77"),
              "NGC4472": ("M49", "Messier 49"), "NGC4552": ("M89", "Messier 89"), "NGC3379": ("M105", "Messier 105")}  # fmt: skip

G_MSUN_C2_KM = 1.4766250  # G M_sun / c^2 in km
KM_PER_AU = 149597870.7


# ---------- fetch ----------


def gaia_sync(query: str) -> dict:
    body = urllib.parse.urlencode(
        {"REQUEST": "doQuery", "LANG": "ADQL", "FORMAT": "json", "QUERY": query}
    ).encode()
    request = urllib.request.Request(f"{GAIA_TAP}/sync", data=body, headers=UA)
    with urllib.request.urlopen(request, timeout=300, context=_CTX) as r:
        return json.load(r)


def fetch(steps: list[str] | None = None) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    todo = {"sstjerner.tsv": SSTARS, "smbh.tsv": SMBH, "smbh3.tsv": SMBH3, "blackcat.tsv": BLACKCAT}
    for name, params in todo.items():
        if steps and name.split(".")[0] not in steps:
            continue
        print(f"Henter {name} ...", flush=True)
        (RAW / name).write_bytes(vizier(params))
    if not steps or "gaia" in steps:
        print("Henter gaia-bh.json ...", flush=True)
        ids = ", ".join(str(v[0]) for v in GAIA_BH.values())
        data = gaia_sync(
            f"SELECT source_id, ra, dec FROM gaiadr3.gaia_source WHERE source_id IN ({ids})"
        )
        if len(data["data"]) != len(GAIA_BH):
            raise RuntimeError(f"Gaia ga {len(data['data'])} av {len(GAIA_BH)} svarte hull")
        (RAW / "gaia-bh.json").write_text(json.dumps(data))
    if not steps or "kollisjoner" in steps:
        print("Henter gwtc.json ...", flush=True)
        data = json.loads(get(GWTC, timeout=300))
        if len(data.get("events", {})) < 100:
            raise RuntimeError("GWOSC ga for få hendelser")
        (RAW / "gwtc.json").write_text(json.dumps(data))


# ---------- build ----------


def _f(x: str) -> float | None:
    try:
        return float(x)
    except (TypeError, ValueError):
        return None


def sky_basis(ra: float, dec: float):
    """Unit vectors (galactic) towards north and east on the sky at (ra, dec), and away from us."""
    a, d = math.radians(ra), math.radians(dec)
    east = (-math.sin(a), math.cos(a), 0.0)
    north = (-math.sin(d) * math.cos(a), -math.sin(d) * math.sin(a), math.cos(d))
    return _rot(north), _rot(east), _rot(unit(ra, dec))


def orbit_vectors(i: float, node: float, peri: float, basis) -> tuple[list[float], list[float]]:
    """The orbit's P (towards pericentre) and Q (90 degrees on, in the direction of motion), in
    galactic coordinates. The angles are the usual ones for orbits seen on the sky: the node
    counted from north through east, z away from us (Thiele-Innes)."""
    i, om, w = (math.radians(x) for x in (i, node, peri))
    north, east, away = basis
    p = (math.cos(w) * math.cos(om) - math.sin(w) * math.sin(om) * math.cos(i),
         math.cos(w) * math.sin(om) + math.sin(w) * math.cos(om) * math.cos(i), math.sin(w) * math.sin(i))  # fmt: skip
    q = (-math.sin(w) * math.cos(om) - math.cos(w) * math.sin(om) * math.cos(i),
         -math.sin(w) * math.sin(om) + math.cos(w) * math.cos(om) * math.cos(i), math.cos(w) * math.sin(i))  # fmt: skip
    to_gal = lambda v: [v[0] * north[k] + v[1] * east[k] + v[2] * away[k] for k in range(3)]  # noqa: E731
    return to_gal(p), to_gal(q)


def kepler_position(s: dict, year: float) -> list[float]:
    """Position (AU, galactic, relative to the black hole) of an S star in a given year."""
    M = 2 * math.pi * (((year - s["Tp"]) / s["P"]) % 1.0)
    E = M + s["e"] * math.sin(M)
    for _ in range(30):
        E -= (E - s["e"] * math.sin(E) - M) / (1 - s["e"] * math.cos(E))
    x, y = s["a"] * (math.cos(E) - s["e"]), s["a"] * math.sqrt(1 - s["e"] ** 2) * math.sin(E)
    return [x * s["P_"][k] + y * s["Q_"][k] for k in range(3)]


def speed_kms(mass: float, a: float, r: float) -> float:
    """Orbital speed (km/s) at distance r (AU) on an orbit of semi-major axis a (AU) round mass
    (solar masses): vis-viva. 29.7847 km/s is the Earth's mean speed, at 1 AU round the Sun."""
    return 29.78469 * math.sqrt(mass * (2 / r - 1 / a))


def s_stars(text: str) -> list[dict]:
    basis = sky_basis(SGR_A["ra"], SGR_A["dec"])
    out = []
    for row in rows_of(text):
        a, e, per, tp = (_f(row[k]) for k in ("a", "e", "Per", "Tp"))
        if None in (a, e, per, tp) or not 0 <= e < 1:
            continue
        p, q = orbit_vectors(float(row["i"]), float(row["Omega"]), float(row["w"]), basis)
        a_au = a * SGR_A["R0"]  # an angle of 1 arcsec at 1 pc is 1 AU
        rp = a_au * (1 - e)
        out.append({"navn": row["Star"].strip(), "a": round(a_au, 2), "e": e, "P": per, "Tp": tp,
                    "i": float(row["i"]), "P_": [round(x, 6) for x in p], "Q_": [round(x, 6) for x in q],
                    "rp": round(rp, 2), "vmax": round(speed_kms(SGR_A["masse"], a_au, rp), 1),
                    "K": _f(row["Kmag"]), "type": "tidlig" if row["SpT"].strip() == "e" else "sen" if row["SpT"].strip() == "l" else ""})  # fmt: skip
    out.sort(key=lambda s: s["P"])
    return out


def stellar_bhs(blackcat: str, gaia: dict) -> list[dict]:
    out = []
    by_id = {int(r[0]): r for r in gaia["data"]}
    for name, (sid, d, m, ref) in GAIA_BH.items():
        ra, dec = by_id[sid][1], by_id[sid][2]
        out.append({"navn": name, "wiki": name, "d": d, "masse": m, "p": [round(x, 2) for x in galactic(ra, dec, d)],
                    "kilde": f"Gaia DR3 (posisjon), {ref}", "slag": "sovende"})  # fmt: skip
    out.append({"navn": "Cygnus X-1", "wiki": "Cygnus X-1", "d": CYG_X1["d"], "masse": CYG_X1["masse"],
                "p": [round(x, 2) for x in galactic(CYG_X1["ra"], CYG_X1["dec"], CYG_X1["d"])],
                "kilde": CYG_X1["kilde"], "slag": "røntgen"})  # fmt: skip
    for row in rows_of(blackcat):
        d = _f(row["Dist"])
        if d is None or row["l_Dist"].strip() in ("<", ">"):
            continue
        lon, lat = math.radians(float(row["GLON"])), math.radians(float(row["GLAT"]))
        pc = d * 1000
        p = [
            pc * math.cos(lat) * math.cos(lon),
            pc * math.cos(lat) * math.sin(lon),
            pc * math.sin(lat),
        ]
        raw = row["Name"].strip()
        name = XRB_NAMES.get(raw, raw)
        out.append({"navn": name, "katalog": raw if name != raw else None, "wiki": name if raw in XRB_NAMES else None,
                    "d": pc, "omtrent": row["l_Dist"].strip() == "~", "masse": None, "p": [round(x, 1) for x in p],
                    "kilde": "BlackCAT (Corral-Santana mfl. 2016)", "slag": "røntgen"})  # fmt: skip
    out.sort(key=lambda b: b["d"])
    return out


def galaxy_name(raw: str) -> tuple[str, str | None]:
    """Display name and English Wikipedia title (None when unsure there is one)."""
    if raw in SMBH_NAMES:
        return SMBH_NAMES[raw]
    m = __import__("re").fullmatch(r"(NGC|IC|UGC|Mrk|PGC)0*(\d+[A-Z]?)", raw)
    return (f"{m[1]} {m[2]}", f"{m[1]} {m[2]}") if m else (raw, None)


def galaxy_bhs(*texts: str) -> list[dict]:
    """Black holes in other galaxies. A measurement whose lower error equals the value is an
    upper limit (the catalogue gives 0 with the limit as the upper error); those are kept,
    marked, with the limit as the mass."""
    out, seen = [], set()
    for text in texts:
        for row in rows_of(text):
            raw = row["Name"].strip()
            d, logm, up, lo = (
                _f(row["Dist"]),
                _f(row["logBHMass"]),
                _f(row["E_logBHMass"]),
                _f(row["e_logBHMass"]),
            )
            if (
                d is None or logm is None or d < 0.1 or raw in seen
            ):  # the Milky Way itself is Sagittarius A*
                continue
            seen.add(raw)
            limit = lo is not None and abs(lo - logm) < 1e-6
            name, wiki = galaxy_name(raw)
            out.append({"navn": name, "wiki": wiki, "d": d, "logM": round(logm + (up or 0) if limit else logm, 2), "grense": limit,
                        "metode": row["Meth"].strip(), "p": [round(x, 4) for x in galactic(float(row["_RA"]), float(row["_DE"]), d)]})  # fmt: skip
    out.sort(key=lambda b: b["d"])
    return out


def kind_of(m1: float, m2: float) -> str:
    """Two black holes, a black hole and a neutron star, or two neutron stars: anything below
    three solar masses is taken to be a neutron star."""
    return "BNS" if m1 < 3 else "NSBH" if m2 < 3 else "BBH"


def mergers(data: dict) -> dict:
    rows = []
    for ev in data["events"].values():
        m1, m2, d = ev.get("mass_1_source"), ev.get("mass_2_source"), ev.get("luminosity_distance")
        if not (m1 and m2 and d):
            continue
        name = ev["commonName"]
        y, mo, dd = name[2:4], name[4:6], name[6:8]
        rows.append({"navn": name, "dato": f"20{y}-{mo}-{dd}", "m1": m1, "m2": m2, "mf": ev.get("final_mass_source"),
                     "d": d, "z": ev.get("redshift"), "mc": ev.get("chirp_mass_source"), "snr": ev.get("network_matched_filter_snr"),
                     "type": kind_of(m1, m2), "katalog": ev["catalog.shortName"]})  # fmt: skip
    rows.sort(key=lambda r: r["dato"] + r["navn"])
    cols = ["navn", "dato", "m1", "m2", "mf", "d", "z", "mc", "snr", "type", "katalog"]
    return {k: [r[k] for r in rows] for k in cols}


def build() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    stars = s_stars((RAW / "sstjerner.tsv").read_text())
    sgr = {**SGR_A, "Rs_AU": 2 * G_MSUN_C2_KM * SGR_A["masse"] / KM_PER_AU,
           "p": [round(x, 2) for x in galactic(SGR_A["ra"], SGR_A["dec"], SGR_A["R0"])]}  # fmt: skip
    (OUT / "sentrum.json").write_text(
        json.dumps({"sgr": sgr, "stjerner": stars}, ensure_ascii=False)
    )
    near = stellar_bhs(
        (RAW / "blackcat.tsv").read_text(), json.loads((RAW / "gaia-bh.json").read_text())
    )
    (OUT / "naer.json").write_text(json.dumps(near, ensure_ascii=False))
    far = galaxy_bhs((RAW / "smbh.tsv").read_text(), (RAW / "smbh3.tsv").read_text())
    (OUT / "galakser.json").write_text(json.dumps(far, ensure_ascii=False))
    gw = mergers(json.loads((RAW / "gwtc.json").read_text()))
    (OUT / "kollisjoner.json").write_text(json.dumps(gw, ensure_ascii=False))
    meta = {"hentet": __import__("datetime").date.today().isoformat(), "s_stjerner": len(stars), "naer": len(near),
            "galakser": sum(not b["grense"] for b in far), "galakser_grenser": sum(b["grense"] for b in far), "kollisjoner": len(gw["navn"]),
            "per_type": {t: gw["type"].count(t) for t in ("BBH", "NSBH", "BNS")}}  # fmt: skip
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False))
    print(json.dumps(meta, ensure_ascii=False))


def refresh_mergers() -> None:
    """Only the mergers, from a fresh download (the other catalogues are built by hand). Used by
    the scheduled job, which has the published files but not the raw downloads."""
    fetch(["kollisjoner"])
    gw = mergers(json.loads((RAW / "gwtc.json").read_text()))
    (OUT / "kollisjoner.json").write_text(json.dumps(gw, ensure_ascii=False))
    meta = json.loads((OUT / "meta.json").read_text())
    meta.update({"kollisjoner": len(gw["navn"]), "per_type": {t: gw["type"].count(t) for t in ("BBH", "NSBH", "BNS")},
                 "kollisjoner_hentet": __import__("datetime").date.today().isoformat()})  # fmt: skip
    (OUT / "meta.json").write_text(json.dumps(meta, ensure_ascii=False))
    print(f"{len(gw['navn'])} kollisjoner")


def main(argv: list[str]) -> None:
    cmd = argv[0] if argv else "build"
    if cmd == "fetch":
        fetch(argv[1:] or None)
    elif cmd == "build":
        build()
    elif cmd == "kollisjoner":
        refresh_mergers()
    else:
        raise SystemExit(
            "bruk: python -m orbit.svarte_hull fetch [sstjerner smbh smbh3 blackcat gaia kollisjoner] | build | kollisjoner"
        )


if __name__ == "__main__":
    main(sys.argv[1:])
