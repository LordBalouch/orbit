"""Level 4, the galaxies: download the sources and build the files the page reads.

    python -m orbit.galakser fetch     # to data/raw/galakser/
    python -m orbit.galakser build     # to public/data/galakser/

Sources, both open (VizieR, CDS):
- Updated Nearby Galaxy Catalog (Karachentsev, Makarov & Kaisina 2013, J/AJ/145/101): every
  known galaxy within about 11 Mpc, each with its own distance measurement.
- 2MASS Redshift Survey (Huchra et al. 2012, J/ApJS/199/26): the 44 599 brightest galaxies in
  the near infrared over the whole sky, with redshifts. Their distance is the redshift
  divided by the Hubble constant, so it is approximate (see `redshift_distance`).

Coordinates are galactic, like level 3, in megaparsecs: x towards the centre of the Milky Way,
z towards the north galactic pole, the Sun at the origin.

VizieR answers from several mirrors, which come and go; each download tries them in turn.
The galaxies change only with a new catalogue, so this is built by hand.
"""

import json
import math
import re
import sys
import time
import urllib.parse
from pathlib import Path

from .fetch import ROOT, get

RAW = ROOT / "data" / "raw" / "galakser"
OUT = ROOT / "public" / "data" / "galakser"
MIRRORS = [
    "https://vizier.idia.ac.za/viz-bin/asu-tsv",
    "https://vizier.cds.unistra.fr/viz-bin/asu-tsv",
    "https://vizier.cfa.harvard.edu/viz-bin/asu-tsv",
]
UNGC = {"-source": "J/AJ/145/101/catalog",
        "-out": "Name,a26,Kmag,TT,HRV,Dist,A26,i,MHI,Vlg,Ti1,SimbadName", "-out.add": "_Glon,_Glat"}  # fmt: skip
TWOMRS = {"-source": "J/ApJS/199/26/table3",
          "-out": "ID,GLON,GLAT,Kcmag,b/a,type,cz,e_cz,CAT"}  # fmt: skip
H0 = 70.0  # km/s per Mpc
C_KMS = 299792.458
MLY_PER_MPC = 3.261563777  # million light years per megaparsec
# Galaxy clusters to label, by the 2MASS id of their central galaxy in 2MRS (position and
# redshift then come from the catalogue): name, central galaxy.
CLUSTERS = {
    "12304942+1223279": ("Virgohopen", "M87"),
    "12593570+2757338": ("Comahopen", "NGC 4874"),
    "03194823+4130420": ("Perseushopen", "NGC 1275"),
    "10364282-2731420": ("Hydrahopen", "NGC 3311"),
    "12484927-4118399": ("Kentaurhopen", "NGC 4696"),
    "16150386-6054261": ("Normahopen, i Den store attraktoren", "ESO 137-6"),
    "01072493+3224452": ("Perseus–Fiskene-kjeden", "NGC 383"),
    "16283827+3933049": ("Herkuleshopen", "NGC 6166"),
}  # fmt: skip


# Galaxy types from the morphological T-type (de Vaucouleurs): ellipticals, lenticulars and
# dwarf spheroidals (which the nearby catalogue gives as -3), spirals, irregulars. 2MRS codes an
# unclassified galaxy as 98.
GROUPS = ["Spiraler", "Elliptiske", "Linseformede og sfæroidale", "Irregulære", "Ukjent type"]
# Familiar galaxies in the nearby catalogue: Norwegian name, English Wikipedia title.
KNOWN = {
    "Milky Way": ("Melkeveien", "Milky Way"), "LMC": ("Den store magellanske sky", "Large Magellanic Cloud"),
    "SMC": ("Den lille magellanske sky", "Small Magellanic Cloud"),
    "Sag dSph": ("Skytten-dvergen", "Sagittarius Dwarf Spheroidal Galaxy"),
    "MESSIER031": ("Andromedagalaksen", "Andromeda Galaxy"), "MESSIER033": ("Triangelgalaksen", "Triangulum Galaxy"),
    "MESSIER081": ("Bodes galakse", "Bode's Galaxy"), "MESSIER082": ("Cigargalaksen", "Cigar Galaxy"),
    "NGC5128": ("Centaurus A", "Centaurus A"), "NGC0253": ("Sculptorgalaksen", "Sculptor Galaxy"),
    "MESSIER101": ("Pinnehjulsgalaksen", "Pinwheel Galaxy"), "NGC5194": ("Malstrømgalaksen", "Whirlpool Galaxy"),
    "NGC4594": ("Sombrerogalaksen", "Sombrero Galaxy"), "NGC5236": ("Sørlige pinnehjul", "Southern Pinwheel Galaxy"),
    "NGC4826": ("Svart øye-galaksen", "Black Eye Galaxy"), "MESSIER032": ("M32", "Messier 32"),
}  # fmt: skip


def group_of(t: float | None) -> int:
    if t is None or t > 11:
        return 4
    if t <= -4:
        return 1
    if t <= 0:
        return 2
    return 0 if t <= 8 else 3


def ungc_name(name: str) -> tuple[str, str]:
    """Display name and English Wikipedia title for a galaxy in the nearby catalogue."""
    if name in KNOWN:
        return KNOWN[name]
    m = re.fullmatch(r"(MESSIER|NGC|IC|UGC|PGC)0*(\d+)([A-Za-z]?)", name)
    if m:
        short = f"M{m[2]}{m[3]}" if m[1] == "MESSIER" else f"{m[1]} {m[2]}{m[3]}"
        return short, (f"Messier {m[2]}" if m[1] == "MESSIER" else short)
    return name, name


# ---------- fetch ----------


def vizier(params: dict) -> bytes:
    """A VizieR table as tab-separated text, from the first mirror that answers in full."""
    query = urllib.parse.urlencode({**params, "-out.max": "unlimited"})
    errors = []
    for base in MIRRORS:
        for _ in range(2):
            try:
                data = get(f"{base}?{query}", timeout=300)
            except OSError as err:
                errors.append(f"{base}: {err}")
                time.sleep(5)
                continue
            text = data.decode("utf-8", "replace")
            if "QUERY_STATUS=ERROR" in text or not rows_of(text):
                errors.append(f"{base}: ingen rader")
                time.sleep(5)
                continue
            return data
    raise RuntimeError("VizieR svarte ikke: " + "; ".join(errors))


def fetch(steps: list[str] | None = None) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    todo = {"ungc.tsv": UNGC, "2mrs.tsv": TWOMRS}
    for name, params in ((k, v) for k, v in todo.items() if not steps or k.split(".")[0] in steps):
        print(f"Henter {name} ...", flush=True)
        data = vizier(params)
        (RAW / name).write_bytes(data)
        print(f"  {name}: {len(rows_of(data.decode('utf-8', 'replace')))} rader", flush=True)


# ---------- build ----------


def rows_of(text: str) -> list[dict]:
    """The rows of a VizieR tab-separated answer (one table): comments start with #, then a
    header, a line of units and a line of dashes."""
    lines = [ln for ln in text.splitlines() if ln.strip() and not ln.startswith("#")]
    if len(lines) < 3 or not lines[2].startswith("-") or "\t" not in lines[0]:
        return []
    head = [h.strip() for h in lines[0].split("\t")]
    return [dict(zip(head, (v.strip() for v in ln.split("\t")), strict=False)) for ln in lines[3:]]


def galactic_xyz(l_deg: float, b_deg: float, d: float) -> tuple[float, float, float]:
    lon, lat = math.radians(l_deg), math.radians(b_deg)
    return (d * math.cos(lat) * math.cos(lon), d * math.cos(lat) * math.sin(lon), d * math.sin(lat))


OMEGA_M = 0.3  # flat universe with dark energy (the usual round values)
SEC_PER_MYR = 3.15576e13
KM_PER_MPC = 3.0856775814913673e19


def _integrate(f, z: float, n: int = 200) -> float:
    """Simpson's rule from 0 to z."""
    if z <= 0:
        return 0.0
    h = z / n
    total = f(0) + f(z) + sum((4 if k % 2 else 2) * f(k * h) for k in range(1, n))
    return total * h / 3


def _e(z: float) -> float:
    return math.sqrt(OMEGA_M * (1 + z) ** 3 + 1 - OMEGA_M)


def redshift_distance(cz: float) -> float:
    """Distance in Mpc from the redshift (the comoving distance, in a flat universe with
    H0 = 70 and 30 % matter). The expansion is right to a few per cent, but each galaxy's own
    motion (up to a thousand km/s in a cluster) moves it by up to some 15 Mpc along the line of
    sight: clusters look stretched towards us."""
    z = cz / C_KMS
    return C_KMS / H0 * _integrate(lambda x: 1 / _e(x), z)


def lookback_myr(cz: float) -> float:
    """How long the light has travelled, in millions of years."""
    z = cz / C_KMS
    return KM_PER_MPC / H0 / SEC_PER_MYR * _integrate(lambda x: 1 / ((1 + x) * _e(x)), z)


def _f(x):
    try:
        return float(x) if x not in ("", None) else None
    except ValueError:
        return None


def nice_name(cat: str) -> str:
    """The name in 2MRS made readable: MESSIER_031 -> M31, NGC_0253 -> NGC 253,
    NGC_6166_NED01 -> NGC 6166, ESO_137-_G_006 -> ESO 137-G006. Galaxies known only by their
    2MASS number (digits and a sign) or a g-number get no name."""
    s = re.sub(r"_NED\d+$", "", (cat or "").strip())
    if not s or re.fullmatch(r"\d{8}[+-]\d{7}", s) or re.fullmatch(r"g\d{7}[+-]\d{6}", s):
        return ""
    m = re.fullmatch(r"(MESSIER|NGC|IC|UGC|PGC)_0*(\d+)([A-Za-z]?)", s)
    if m:
        return f"{'M' if m[1] == 'MESSIER' else m[1] + ' '}{m[2]}{m[3]}"
    return re.sub(r"-G (\d)", r"-G\1", re.sub(r"_+", " ", s).replace("- ", "-")).strip()


def build(raw: Path = RAW, out: Path = OUT) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    near = rows_of((raw / "ungc.tsv").read_text())
    far = rows_of((raw / "2mrs.tsv").read_text())

    nb = []
    for r in near:
        d = _f(r["Dist"])
        if d is None:
            continue
        x, y, z = galactic_xyz(float(r["_Glon"]), float(r["_Glat"]), d)
        shown, en = ungc_name(r["Name"])
        t = _f(r["TT"])
        nb.append({"navn": shown, "kat": r["Name"], "en": en, "gruppe": group_of(t), "x": round(x, 5), "y": round(y, 5), "z": round(z, 5),
                   "d": d, "D": _f(r["A26"]), "K": _f(r["Kmag"]), "T": _f(r["TT"]), "v": _f(r["Vlg"]), "vh": _f(r["HRV"]),
                   "i": _f(r["i"]), "HI": _f(r["MHI"]), "tid": _f(r["Ti1"])})  # fmt: skip
    nb.sort(key=lambda g: g["d"])

    big, labels = [], []
    for r in far:
        cz = _f(r["cz"])
        if cz is None or cz <= 0:
            continue
        d = redshift_distance(cz)
        x, y, z = galactic_xyz(float(r["GLON"]), float(r["GLAT"]), d)
        m = re.match(r"\s*(-?\d+)", r["type"])
        big.append([round(x, 3), round(y, 3), round(z, 3), round(cz), round(lookback_myr(cz), 1), _f(r["Kcmag"]), group_of(int(m[1]) if m else None),
                    nice_name(r.get("CAT", ""))])  # fmt: skip
        if r["ID"] in CLUSTERS:
            labels.append({"navn": CLUSTERS[r["ID"]][0], "galakse": CLUSTERS[r["ID"]][1],
                           "x": round(x, 3), "y": round(y, 3), "z": round(z, 3), "d": round(d, 2), "cz": round(cz)})  # fmt: skip
    cols = ["x", "y", "z", "cz", "t", "K", "gruppe", "navn"]
    big_cols = {k: [g[j] for g in big] for j, k in enumerate(cols)}

    meta = {
        "hentet": time.strftime("%Y-%m-%d", time.gmtime((raw / "2mrs.tsv").stat().st_mtime)),
        "nabo": len(nb),
        "store": len(big),
        "H0": H0,
        "hoper": len(labels),
        "grupper": GROUPS,
        "per_gruppe_nabo": [sum(1 for g in nb if g["gruppe"] == k) for k in range(len(GROUPS))],
        "per_gruppe_store": [sum(1 for g in big if g[6] == k) for k in range(len(GROUPS))],
        "fjernest": round(max(math.hypot(g[0], g[1], g[2]) for g in big), 1),
    }
    files = {"meta.json": meta, "nabo.json": nb, "store.json": big_cols, "hoper.json": labels}
    for name, data in files.items():
        (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    sizes = {p.name: p.stat().st_size for p in sorted(out.iterdir())}
    print(
        f"  {len(nb)} nabogalakser, {len(big)} i 2MRS, {len(labels)} hoper: {[c['navn'] for c in labels]}"
    )
    print("  " + ", ".join(f"{k} {v / 1e3:.0f} kB" for k, v in sizes.items()))
    return meta


def main(argv: list[str] | None = None) -> None:
    args = sys.argv[1:] if argv is None else argv
    if not args or args[0] not in ("fetch", "build"):
        raise SystemExit("bruk: python -m orbit.galakser fetch | build")
    fetch(args[1:]) if args[0] == "fetch" else build()


if __name__ == "__main__":
    main()
