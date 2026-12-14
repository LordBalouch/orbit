"""Level 2, the solar system: download the sources and build the files the page reads.

    python -m orbit.sol fetch     # to data/raw/sol/ (not in git)
    python -m orbit.sol build     # to docs/data/sol/

Sources, all open:
- JPL, "Approximate Positions of the Planets" (Standish): Keplerian elements and their rates for
  the planets, valid 1800-2050. The page computes the planets from these.
- JPL Small-Body Database: orbital elements and sizes for a selection of asteroids, comets and
  objects beyond Neptune (see SELECTION).
- JPL Horizons: the actual trajectories of 16 spacecraft, from launch to the end of their data.
- Wikidata: mass, radius and Wikipedia titles for the Sun and planets; launch date, operator
  and Wikipedia titles for the spacecraft.

The level 2 data changes slowly (elements of small bodies, finished trajectories), so it is
built by hand now and then, and committed; the twice-daily job only refreshes level 1.
"""

import html
import json
import math
import re
import sys
import time
import urllib.parse
from collections import Counter
from datetime import UTC, datetime, timedelta
from pathlib import Path

from .fetch import ROOT, get

RAW = ROOT / "data" / "raw" / "sol"
OUT = ROOT / "docs" / "data" / "sol"
J2000 = 2451545.0

SBDB = "https://ssd-api.jpl.nasa.gov/sbdb_query.api"
HORIZONS = "https://ssd.jpl.nasa.gov/api/horizons.api"
FIELDS = (
    "spkid,full_name,pdes,name,prefix,kind,class,neo,pha,a,e,i,om,w,ma,tp,epoch,H,diameter,albedo"
)
# What is drawn: the brighter (larger) asteroids, the near-Earth objects down to a few hundred
# metres, everything known beyond Neptune and among the centaurs, and the numbered comets.
SELECTION = {
    "store": {"sb-kind": "a", "sb-cdata": '{"AND":["H|LT|14"]}'},
    "jordnare": {"sb-group": "neo", "sb-cdata": '{"AND":["H|LT|20"]}'},
    "kuiper": {"sb-class": "TNO"},
    "kentaurer": {"sb-class": "CEN"},
    "kometer": {"sb-kind": "c", "sb-ns": "n"},
}
GROUPS = [
    "Jordnære",
    "Hovedbeltet",
    "Jupiters trojanere",
    "Kentaurer",
    "Kuiperbeltet",
    "Kometer",
    "Andre",
]
GROUP_OF_CLASS = {
    "APO": 0, "ATE": 0, "AMO": 0, "IEO": 0,
    "MBA": 1, "IMB": 1, "OMB": 1,
    "TJN": 2, "CEN": 3, "TNO": 4,
}  # fmt: skip
CLASS_NO = {
    "APO": "Apollo (krysser jordbanen utenfra)", "ATE": "Aten (krysser jordbanen innenfra)",
    "AMO": "Amor (kommer nær jordbanen)", "IEO": "Atira (helt innenfor jordbanen)",
    "MBA": "Hovedbeltet", "IMB": "Indre hovedbelte", "OMB": "Ytre hovedbelte",
    "MCA": "Krysser Mars-banen", "TJN": "Jupiters trojanere", "CEN": "Kentaur",
    "TNO": "Bortenfor Neptun", "PAA": "Parabolsk bane", "HYA": "Hyperbolsk bane",
    "AST": "Asteroide", "JFc": "Jupiter-familiekomet", "JFC": "Jupiter-familiekomet",
    "HTC": "Halley-type komet", "ETc": "Encke-type komet", "CTc": "Chiron-type komet",
    "COM": "Komet", "PAR": "Komet i parabolsk bane", "HYP": "Komet i hyperbolsk bane",
}  # fmt: skip
# The five dwarf planets the IAU recognises, by SPK-ID.
DWARFS = {
    20000001: "Ceres",
    20134340: "Pluto",
    20136199: "Eris",
    20136108: "Haumea",
    20136472: "Makemake",
}

# Spacecraft in Horizons: id, name, COSPAR designation, sampling step. Parker and Solar
# Orbiter pass close to the Sun at high speed, so they are sampled more often.
CRAFT = [
    (-31, "Voyager 1", "1977-084A", "1 d"),
    (-32, "Voyager 2", "1977-076A", "1 d"),
    (-23, "Pioneer 10", "1972-012A", "1 d"),
    (-24, "Pioneer 11", "1973-019A", "1 d"),
    (-98, "New Horizons", "2006-001A", "1 d"),
    (-96, "Parker Solar Probe", "2018-065A", "6 h"),
    (-144, "Solar Orbiter", "2020-010A", "6 h"),
    (-61, "Juno", "2011-040A", "1 d"),
    (-82, "Cassini", "1997-061A", "1 d"),
    (-77, "Galileo", "1989-084B", "1 d"),
    (-226, "Rosetta", "2004-006A", "1 d"),
    (-203, "Dawn", "2007-043A", "1 d"),
    (-49, "Lucy", "2021-093A", "1 d"),
    (-255, "Psyche", "2023-157A", "1 d"),
    (-28, "JUICE", "2023-053A", "1 d"),
    (-159, "Europa Clipper", "2024-182A", "1 d"),
]
# The article to use when the spacecraft's Wikidata item has none (Cassini's item is the orbiter
# alone; the article is about the mission).
CRAFT_WIKI = {"Cassini": "Cassini–Huygens"}
# Wikidata items for the Sun and the planets (checked against their labels when fetched).
BODIES = {"Q525": "Sola", "Q308": "Merkur", "Q313": "Venus", "Q2": "Jorda", "Q111": "Mars",
          "Q319": "Jupiter", "Q193": "Saturn", "Q324": "Uranus", "Q332": "Neptun", "Q339": "Pluto"}  # fmt: skip
PLANET_ROWS = {"Mercury": "Merkur", "Venus": "Venus", "EM Bary": "Jorda", "Mars": "Mars",
               "Jupiter": "Jupiter", "Saturn": "Saturn", "Uranus": "Uranus", "Neptune": "Neptun"}  # fmt: skip


# ---------- fetch ----------


def _save(name: str, data: bytes) -> None:
    (RAW / name).write_bytes(data)
    print(f"  {name}: {len(data) / 1e6:.2f} MB", flush=True)


def fetch_planets() -> None:
    _save("approx.html", get("https://ssd.jpl.nasa.gov/planets/approx_pos.html"))


def fetch_small_bodies() -> None:
    for name, params in SELECTION.items():
        query = {"fields": FIELDS, "full-prec": "1", **params}
        _save(f"sbdb-{name}.json", get(f"{SBDB}?{urllib.parse.urlencode(query)}"))
        time.sleep(2)
    _save("sbdb-antall.json", get(f"{SBDB}?info=count"))


def _horizons(target: int, start: str, stop: str, step: str) -> dict:
    query = {"format": "json", "COMMAND": f"'{target}'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'",
             "EPHEM_TYPE": "'VECTORS'", "CENTER": "'500@10'", "START_TIME": f"'{start}'",
             "STOP_TIME": f"'{stop}'", "STEP_SIZE": f"'{step}'", "VEC_TABLE": "'1'",
             "OUT_UNITS": "'AU-D'", "CSV_FORMAT": "'YES'", "REF_PLANE": "'ECLIPTIC'"}  # fmt: skip
    return json.loads(get(f"{HORIZONS}?{urllib.parse.urlencode(query)}", timeout=300))


def coverage_limit(message: str) -> tuple[str, str] | None:
    """Horizons answers a request outside a spacecraft's data with the date the data starts or
    ends: 'No ephemeris for target ... prior to A.D. 1997-OCT-15 09:27:11.5724 TDB'."""
    m = re.search(r"(prior to|after) A\.D\. (\d{4})-([A-Z]{3})-(\d{2}) (\d{2}:\d{2})", message)
    if not m:
        return None
    month = datetime.strptime(m.group(3).title(), "%b").month
    return m.group(1), f"{m.group(2)}-{month:02d}-{m.group(4)} {m.group(5)}"


def fetch_craft() -> None:
    for target, name, _, step in CRAFT:
        start, stop = "1960-01-01", "2050-01-01"
        for _ in range(4):
            d = _horizons(target, start, stop, step)
            limit = coverage_limit(d.get("error") or "") or coverage_limit(
                d.get("result", "")[:2000]
            )
            if "$$SOE" in d.get("result", ""):
                break
            if not limit:
                raise RuntimeError(
                    f"Horizons, {name}: {(d.get('error') or d.get('result', ''))[:300]}"
                )
            # Start an hour inside the data, so the boundary itself is not refused again.
            when = datetime.strptime(limit[1], "%Y-%m-%d %H:%M")
            when += timedelta(hours=1 if limit[0] == "prior to" else -1)
            text = when.strftime("%Y-%m-%d %H:%M")
            start, stop = (text, stop) if limit[0] == "prior to" else (start, text)
            time.sleep(2)
        else:
            raise RuntimeError(f"Horizons, {name}: no data after four tries")
        _save(f"craft{target}.json", json.dumps(d).encode())
        time.sleep(2)


WIKIDATA_BODIES = """
SELECT ?item ?label_nb ?label_en ?mass ?radius ?nowiki ?enwiki WHERE {
  VALUES ?item { %s }
  OPTIONAL { ?item rdfs:label ?label_nb FILTER(LANG(?label_nb) = "nb") }
  OPTIONAL { ?item rdfs:label ?label_en FILTER(LANG(?label_en) = "en") }
  OPTIONAL { ?item p:P2067/psn:P2067/wikibase:quantityAmount ?mass }
  OPTIONAL { ?item p:P2120/psn:P2120/wikibase:quantityAmount ?radius }
  OPTIONAL { ?nowiki schema:about ?item ; schema:isPartOf <https://no.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}
"""
WIKIDATA_CRAFT = """
SELECT ?item ?cospar ?label_nb ?label_en ?operatorLabel ?launch ?nowiki ?enwiki WHERE {
  VALUES ?cospar { %s }
  ?item wdt:P247 ?cospar .
  OPTIONAL { ?item rdfs:label ?label_nb FILTER(LANG(?label_nb) = "nb") }
  OPTIONAL { ?item rdfs:label ?label_en FILTER(LANG(?label_en) = "en") }
  OPTIONAL { ?item wdt:P137 ?operator .
             ?operator rdfs:label ?operatorLabel FILTER(LANG(?operatorLabel) = "en") }
  OPTIONAL { ?item wdt:P619 ?launch }
  OPTIONAL { ?nowiki schema:about ?item ; schema:isPartOf <https://no.wikipedia.org/> }
  OPTIONAL { ?enwiki schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> }
}
"""


def _sparql(query: str) -> bytes:
    url = "https://query.wikidata.org/sparql?" + urllib.parse.urlencode(
        {"query": query, "format": "json"}
    )
    return get(url, timeout=120)


def fetch_wikidata() -> None:
    _save("wikidata-kropper.json", _sparql(WIKIDATA_BODIES % " ".join(f"wd:{q}" for q in BODIES)))
    time.sleep(2)
    _save(
        "wikidata-sonder.json", _sparql(WIKIDATA_CRAFT % " ".join(f'"{c}"' for _, _, c, _ in CRAFT))
    )


def fetch(steps: list[str]) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    all_steps = {"planeter": fetch_planets, "smaa": fetch_small_bodies, "sonder": fetch_craft,
                 "wikidata": fetch_wikidata}  # fmt: skip
    for name in steps or all_steps:
        print(name, flush=True)
        all_steps[name]()


# ---------- build ----------


def planet_elements(page: str) -> dict[str, list[float]]:
    """Table 1 of JPL's approximate positions: for each planet the elements a, e, I, L, long.peri,
    long.node at J2000 and their rates per century (12 numbers)."""
    text = html.unescape(re.sub(r"<[^>]+>", "", page))
    start = text.index("Table 1")
    table = text[start : text.index("Table 2a", start)]
    out = {}
    lines = table.splitlines()
    for k, line in enumerate(lines):
        for row, name in PLANET_ROWS.items():
            # The row starts with the name and has six numbers ('EM Bary = Earth/Moon ...' does not).
            if line.startswith(row + " ") and re.fullmatch(
                r"(\s+-?\d+\.\d+){6}\s*", line[len(row) :]
            ):
                values = line[len(row) :].split() + lines[k + 1].split()
                out[name] = [float(v) for v in values]
                if len(out[name]) != 12:
                    raise ValueError(f"{row}: expected 12 numbers, got {values}")
    if len(out) != len(PLANET_ROWS):
        raise ValueError(f"Table 1: found {sorted(out)}")
    return out


def _f(x) -> float | None:
    return None if x in (None, "") else float(x)


def display_name(full_name: str) -> str:
    """'     1 Ceres (A801 AA)' -> '1 Ceres'; '       (2021 AN28)' -> '2021 AN28'; a number without a
    name keeps its designation, '65407 (2002 RP120)'; comets stay."""
    s = full_name.strip()
    if s.startswith("(") and s.endswith(")"):
        return s[1:-1]
    if re.fullmatch(r"\d+ \([^)]*\)", s):
        return s
    return re.sub(r"\s+\([^)]*\)$", "", s)


def small_bodies(responses: list[dict]) -> dict[str, list]:
    """One column per field, one row per body; duplicates across the queries are dropped."""
    cols: dict[str, list] = {k: [] for k in
                             ("navn", "spk", "nr", "klasse", "gruppe", "a", "e", "i", "om", "w", "ma",
                              "ep", "H", "d", "alb", "neo", "pha", "dverg", "wiki")}  # fmt: skip
    seen = set()
    for resp in responses:
        idx = {f: k for k, f in enumerate(resp["fields"])}
        for r in resp["data"]:
            v = lambda f, r=r, idx=idx: r[idx[f]]  # noqa: E731
            spk = int(v("spkid"))
            a, e = _f(v("a")), _f(v("e"))
            if spk in seen or a is None or e is None or a <= 0 or e >= 1:
                continue
            seen.add(spk)
            epoch = _f(v("epoch"))
            ma = _f(v("ma"))
            if ma is None:  # some comets carry only the time of perihelion
                n = 0.9856076686 / a**1.5
                ma = (n * (epoch - _f(v("tp")))) % 360
            cls = v("class") or ""
            kind = v("kind") or ""
            group = 5 if kind.startswith("c") else GROUP_OF_CLASS.get(cls, 6)
            name = v("name")
            numbered = kind.endswith("n")
            # Wikipedia titles: '433 Eros', '1P/Halley'; only bodies with a name have articles.
            if name and kind.startswith("c"):
                wiki = f"{v('pdes')}/{name}"
            elif name and numbered:
                wiki = f"{v('pdes')} {name}"
            else:
                wiki = ""
            cols["navn"].append(display_name(v("full_name")))
            cols["spk"].append(spk)
            cols["nr"].append(v("pdes"))
            cols["klasse"].append(cls)
            cols["gruppe"].append(group)
            cols["a"].append(round(a, 6))
            cols["e"].append(round(e, 6))
            for f in ("i", "om", "w"):
                cols[f].append(round(float(v(f)), 4))
            cols["ma"].append(round(ma, 4))
            cols["ep"].append(round(epoch - J2000, 1))
            h, d, alb = _f(v("H")), _f(v("diameter")), _f(v("albedo"))
            cols["H"].append(None if h is None else round(h, 2))
            cols["d"].append(None if d is None else round(d, 2))
            cols["alb"].append(None if alb is None else round(alb, 3))
            cols["neo"].append(1 if v("neo") == "Y" else 0)
            cols["pha"].append(1 if v("pha") == "Y" else 0)
            cols["dverg"].append(1 if spk in DWARFS else 0)
            cols["wiki"].append(wiki.replace(" ", "_"))
    return cols


def horizons_vectors(result: str) -> list[tuple[float, float, float, float]]:
    """(Julian day, x, y, z) in AU, from the text between $$SOE and $$EOE."""
    body = result[result.index("$$SOE") + 5 : result.index("$$EOE")]
    out = []
    for line in body.strip().splitlines():
        parts = [p.strip() for p in line.split(",")]
        out.append((float(parts[0]), float(parts[2]), float(parts[3]), float(parts[4])))
    return out


def simplify(points: list[tuple[float, float, float, float]], tol: float) -> list[int]:
    """Indices of the samples to keep so that straight lines between kept samples, followed at
    the same pace in time, never stray more than `tol` AU from the real trajectory
    (Douglas-Peucker on position as a function of time)."""
    n = len(points)
    if n <= 2:
        return list(range(n))
    keep = {0, n - 1}
    stack = [(0, n - 1)]
    while stack:
        lo, hi = stack.pop()
        t0, x0, y0, z0 = points[lo]
        t1, x1, y1, z1 = points[hi]
        worst, at = 0.0, -1
        for k in range(lo + 1, hi):
            t, x, y, z = points[k]
            f = (t - t0) / (t1 - t0)
            d = math.dist((x, y, z), (x0 + (x1 - x0) * f, y0 + (y1 - y0) * f, z0 + (z1 - z0) * f))
            if d > worst:
                worst, at = d, k
        if worst > tol:
            keep.add(at)
            stack += [(lo, at), (at, hi)]
    return sorted(keep)


def _wd_rows(raw: dict) -> list[dict]:
    return [{k: v["value"] for k, v in r.items()} for r in raw["results"]["bindings"]]


def bodies_facts(raw: dict) -> dict[str, dict]:
    """Norwegian name -> mass (kg), equatorial radius (m, the largest value given) and titles."""
    out: dict[str, dict] = {}
    for r in _wd_rows(raw):
        q = r["item"].rsplit("/", 1)[-1]
        e = out.setdefault(BODIES[q], {"wd": q})
        if r.get("mass"):
            e["masse"] = float(r["mass"])
        if r.get("radius"):
            e["radius"] = max(e.get("radius", 0.0), float(r["radius"]))
        for key, src in (("no", "nowiki"), ("en", "enwiki")):
            if r.get(src):
                e[key] = r[src].rsplit("/wiki/", 1)[-1]
        e.setdefault("label_en", r.get("label_en"))
    return out


def craft_facts(raw: dict) -> dict[str, dict]:
    """COSPAR designation -> launch date, operator and titles, from one item per designation (the
    one with an English article, then the lowest Q number), never a mix of several."""
    rows = _wd_rows(raw)
    qnum = lambda r: int(r["item"].rsplit("/Q", 1)[-1])  # noqa: E731
    best: dict[str, tuple] = {}
    for r in rows:
        rank = (0 if r.get("enwiki") else 1, qnum(r))
        best[r["cospar"]] = min(best.get(r["cospar"], rank), rank)
    out: dict[str, dict] = {}
    for r in rows:
        if qnum(r) != best[r["cospar"]][1]:
            continue
        e = out.setdefault(r["cospar"], {"wd": r["item"].rsplit("/", 1)[-1], "op": []})
        if r.get("operatorLabel") and r["operatorLabel"] not in e["op"]:
            e["op"].append(r["operatorLabel"])
        if r.get("launch"):
            e.setdefault("start", r["launch"][:10])
        for key, src in (("nb", "label_nb"), ("no", "nowiki"), ("en", "enwiki")):
            if r.get(src) and key not in e:
                e[key] = r[src].rsplit("/wiki/", 1)[-1] if key != "nb" else r[src]
    for e in out.values():
        e["op"] = ", ".join(e["op"][:2])
    return out


def build(raw: Path = RAW, out: Path = OUT) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    elements = planet_elements((raw / "approx.html").read_text())
    facts = bodies_facts(json.loads((raw / "wikidata-kropper.json").read_text()))
    planets = [
        {"navn": name, "el": elements[name], **facts.get(name, {})} for name in PLANET_ROWS.values()
    ]
    sun = facts.get("Sola", {})

    responses = [json.loads((raw / f"sbdb-{k}.json").read_text()) for k in SELECTION]
    small = small_bodies(responses)
    # Pluto is a small body in the database; its facts come from Wikidata like the planets'.
    count = json.loads((raw / "sbdb-antall.json").read_text())["info"]["count"]

    cfacts = craft_facts(json.loads((raw / "wikidata-sonder.json").read_text()))
    craft = []
    for target, name, cospar, _ in CRAFT:
        pts = horizons_vectors(json.loads((raw / f"craft{target}.json").read_text())["result"])
        keep = simplify(pts, 2e-4)
        t0 = pts[0][0]
        f = dict(cfacts.get(cospar, {}))
        f.setdefault("en", CRAFT_WIKI.get(name, "").replace(" ", "_") or None)
        jpl_start = (
            (datetime(2000, 1, 1, 12, tzinfo=UTC) + timedelta(days=t0 - J2000)).date().isoformat()
        )
        craft.append({
            "navn": name, "id": target, "cospar": cospar, **f, "start_jpl": jpl_start,
            "t0": t0 - J2000, "t1": pts[-1][0] - J2000,
            "t": [round(pts[k][0] - t0, 3) for k in keep],
            "p": [round(c, 5) for k in keep for c in pts[k][1:]],
            "fra": len(pts),
        })  # fmt: skip

    n_small = len(small["navn"])
    meta = {
        "hentet": datetime.fromtimestamp((raw / "sbdb-store.json").stat().st_mtime, UTC).isoformat(timespec="minutes"),
        "grupper": GROUPS,
        "klasser": CLASS_NO,
        "antall": n_small,
        "per_gruppe": [Counter(small["gruppe"])[k] for k in range(len(GROUPS))],
        "kjente": sum(int(v) for v in count.values()),
        "sola": sun,
        "pluto": facts.get("Pluto", {}),
        "dverger": DWARFS,
    }  # fmt: skip
    files = {"meta.json": meta, "planeter.json": planets, "smaa.json": small, "sonder.json": craft}
    for name, data in files.items():
        (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    sizes = {name: (out / name).stat().st_size for name in files}
    print(f"{n_small} småplaneter av {meta['kjente']} kjente, {len(craft)} sonder; filer: "
          + ", ".join(f"{k} {v / 1e3:.0f} kB" for k, v in sizes.items()))  # fmt: skip
    print("  grupper:", dict(zip(GROUPS, meta["per_gruppe"], strict=True)))
    print("  sonder:", ", ".join(f"{c['navn']} {len(c['t'])}/{c['fra']}" for c in craft))
    return files


def main(argv: list[str] | None = None) -> None:
    args = sys.argv[1:] if argv is None else argv
    if not args or args[0] not in ("fetch", "build"):
        raise SystemExit("bruk: python -m orbit.sol fetch [planeter smaa sonder wikidata] | build")
    fetch(args[1:]) if args[0] == "fetch" else build()


if __name__ == "__main__":
    main()
