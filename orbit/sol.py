"""Level 2, the solar system: download the sources and build the files the page reads.

    python -m orbit.sol fetch     # to data/raw/sol/ (not in git)
    python -m orbit.sol build     # to public/data/sol/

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
OUT = ROOT / "public" / "data" / "sol"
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
# The large moons: JPL code, Norwegian name, the body they orbit, its Horizons centre, and the
# Wikipedia titles (Norwegian, English).
MOONS = [
    (301, "Månen", "Jorda", 399, "Månen", "Moon"),
    (401, "Phobos", "Mars", 499, "Phobos (måne)", "Phobos (moon)"),
    (402, "Deimos", "Mars", 499, "Deimos (måne)", "Deimos (moon)"),
    (501, "Io", "Jupiter", 599, "Io (måne)", "Io (moon)"),
    (502, "Europa", "Jupiter", 599, "Europa (måne)", "Europa (moon)"),
    (503, "Ganymedes", "Jupiter", 599, "Ganymedes (måne)", "Ganymede (moon)"),
    (504, "Kallisto", "Jupiter", 599, "Kallisto (måne)", "Callisto (moon)"),
    (601, "Mimas", "Saturn", 699, "Mimas (måne)", "Mimas (moon)"),
    (602, "Enceladus", "Saturn", 699, "Enceladus (måne)", "Enceladus"),
    (603, "Tethys", "Saturn", 699, "Tethys (måne)", "Tethys (moon)"),
    (604, "Dione", "Saturn", 699, "Dione (måne)", "Dione (moon)"),
    (605, "Rhea", "Saturn", 699, "Rhea (måne)", "Rhea (moon)"),
    (606, "Titan", "Saturn", 699, "Titan (måne)", "Titan (moon)"),
    (608, "Iapetus", "Saturn", 699, "Iapetus (måne)", "Iapetus (moon)"),
    (705, "Miranda", "Uranus", 799, "Miranda (måne)", "Miranda (moon)"),
    (701, "Ariel", "Uranus", 799, "Ariel (måne)", "Ariel (moon)"),
    (702, "Umbriel", "Uranus", 799, "Umbriel", "Umbriel (moon)"),
    (703, "Titania", "Uranus", 799, "Titania (måne)", "Titania (moon)"),
    (704, "Oberon", "Uranus", 799, "Oberon (måne)", "Oberon (moon)"),
    (801, "Triton", "Neptun", 899, "Triton (måne)", "Triton (moon)"),
    (901, "Charon", "Pluto", 999, "Charon (måne)", "Charon (moon)"),
]
MOON_STEP = 73  # days between the sampled orbits: five a year

SENTRY = "https://ssd-api.jpl.nasa.gov/sentry.api"
CAD = "https://ssd-api.jpl.nasa.gov/cad.api"
SBDB_ONE = "https://ssd-api.jpl.nasa.gov/sbdb.api"
# The near-Earth lists: the highest impact risk (Sentry, by the cumulative Palermo scale), the
# closest approaches in the next hundred years by objects of about 50 m or more (H up to 24),
# and the next approaches within 0.05 AU (19 times the Moon's distance), whatever the size.
NEAR_N = 20
CAD_CLOSEST = {"dist-max": "0.02", "date-min": "now", "date-max": "+36525", "body": "Earth",
               "sort": "dist", "h-max": "24", "fullname": "true"}  # fmt: skip
CAD_NEXT = {"dist-max": "0.05", "date-min": "now", "date-max": "+730", "body": "Earth",
            "sort": "date", "fullname": "true"}  # fmt: skip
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


def fetch_moons() -> None:
    """Each moon's orbit round its planet (ecliptic J2000), five times a year from 1957 to 2050."""
    for code, name, _, centre, *_ in MOONS:
        query = {"format": "json", "COMMAND": f"'{code}'", "OBJ_DATA": "'NO'", "MAKE_EPHEM": "'YES'",
                 "EPHEM_TYPE": "'ELEMENTS'", "CENTER": f"'500@{centre}'", "START_TIME": "'1957-01-01'",
                 "STOP_TIME": "'2051-03-01'", "STEP_SIZE": f"'{MOON_STEP} d'", "OUT_UNITS": "'KM-D'",
                 "CSV_FORMAT": "'YES'", "REF_PLANE": "'ECLIPTIC'"}  # fmt: skip
        d = json.loads(get(f"{HORIZONS}?{urllib.parse.urlencode(query)}", timeout=300))
        if "$$SOE" not in d.get("result", ""):
            raise RuntimeError(f"Horizons, {name}: {(d.get('error') or d.get('result', ''))[:300]}")
        _save(f"maane{code}.json", json.dumps(d).encode())
        time.sleep(1)
    _save("maaner-fysikk.html", get("https://ssd.jpl.nasa.gov/sats/phys_par/"))


def fetch_near() -> None:
    """The risk list, the close approaches, and the orbit of every object on the lists."""
    sentry = get(SENTRY)
    closest = get(f"{CAD}?{urllib.parse.urlencode(CAD_CLOSEST)}")
    nxt = get(f"{CAD}?{urllib.parse.urlencode(CAD_NEXT)}")
    lists = near_lists(json.loads(sentry), json.loads(closest), json.loads(nxt))
    orbits = {}
    for des in sorted({d for ds in lists.values() for d in ds}):
        query = {"sstr": des, "phys-par": "1", "full-prec": "1"}
        orbits[des] = json.loads(get(f"{SBDB_ONE}?{urllib.parse.urlencode(query)}"))
        time.sleep(0.5)
    _save("naer.json", json.dumps({"sentry": json.loads(sentry), "naermest": json.loads(closest),
                                   "neste": json.loads(nxt), "baner": orbits}).encode())  # fmt: skip


def near_lists(sentry: dict, closest: dict, nxt: dict) -> dict[str, list[str]]:
    """The designations on each list, in order."""
    risk = sorted(sentry["data"], key=lambda r: -float(r["ps_cum"]))

    def first(rows):  # noqa: E306
        out = []
        for r in rows:
            if r[0] not in out:
                out.append(r[0])
        return out[:NEAR_N]

    return {"risiko": [r["des"] for r in risk[:NEAR_N]], "naermest": first(closest["data"]),
            "neste": first(nxt["data"])}  # fmt: skip


def fetch(steps: list[str]) -> None:
    RAW.mkdir(parents=True, exist_ok=True)
    all_steps = {"planeter": fetch_planets, "smaa": fetch_small_bodies, "sonder": fetch_craft,
                 "wikidata": fetch_wikidata, "maaner": fetch_moons, "naer": fetch_near}  # fmt: skip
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


def html_rows(page: str) -> list[list[str]]:
    """The cells of every table row in an HTML page, as text."""
    rows = []
    for tr in re.findall(r"<tr[^>]*>(.*?)</tr>", page, re.S):
        cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", tr, re.S)
        rows.append(
            [re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", c))).strip() for c in cells]
        )
    return rows


def horizons_elements(result: str) -> list[dict]:
    """Osculating elements from a Horizons ELEMENTS table (CSV): JD, e, i, node, peri, M, n, a."""
    body = result[result.index("$$SOE") + 5 : result.index("$$EOE")]
    out = []
    for line in body.strip().splitlines():
        f = [x.strip() for x in line.split(",")]
        out.append({"jd": float(f[0]), "e": float(f[2]), "i": float(f[4]), "om": float(f[5]),
                    "w": float(f[6]), "n": float(f[8]), "ma": float(f[9]), "a": float(f[11])})  # fmt: skip
    return out


def unwrap_moon(rows: list[dict]) -> dict:
    """Make the angles continuous between samples. The mean longitude goes round many times
    between two samples (Phobos some 230 times in 73 days): the number of turns comes from the
    mean motion, the rest from the two longitudes."""
    lam, om, w = [], [], []
    for k, r in enumerate(rows):
        lr = (r["om"] + r["w"] + r["ma"]) % 360
        if not k:
            lam.append(lr), om.append(r["om"]), w.append(r["w"])
            continue
        prev = rows[k - 1]
        dt = r["jd"] - prev["jd"]
        expected = (prev["n"] + r["n"]) / 2 * dt
        raw_d = (lr - lam[-1]) % 360
        lam.append(lam[-1] + raw_d + 360 * round((expected - raw_d) / 360))
        om.append(om[-1] + ((r["om"] - prev["om"] + 180) % 360 - 180))
        w.append(w[-1] + ((r["w"] - prev["w"] + 180) % 360 - 180))
    return {"t0": round(rows[0]["jd"] - J2000, 4), "dt": round(rows[1]["jd"] - rows[0]["jd"], 4),
            "a": [round(r["a"], 1) for r in rows], "e": [round(r["e"], 6) for r in rows],
            "i": [round(r["i"], 5) for r in rows], "om": [round(x, 5) for x in om],
            "w": [round(x, 4) for x in w], "l": [round(x, 5) for x in lam]}  # fmt: skip


def moons(raw: Path) -> list[dict]:
    radius = {}
    for r in html_rows((raw / "maaner-fysikk.html").read_text()):
        if len(r) >= 5 and r[2].isdigit():
            radius[int(r[2])] = float(r[4].split()[0].replace("±", "")) if r[4] else None
    out = []
    for code, name, parent, _, no, en in MOONS:
        d = json.loads((raw / f"maane{code}.json").read_text())
        out.append({"navn": name, "kode": code, "forelder": parent, "r": radius.get(code),
                    "no": no, "en": en, **unwrap_moon(horizons_elements(d["result"]))})  # fmt: skip
    return out


def _diameter_from_h(h: float, albedo: float) -> float:
    """Diameter in km from absolute magnitude and albedo (the usual relation)."""
    return 1329 / math.sqrt(albedo) * 10 ** (-h / 5)


def near_objects(raw: dict, hentet: str) -> dict:
    """The near-Earth file: each object on the lists with its orbit, its risk entry and its
    close approaches, and the three lists as indices into the objects."""
    lists = near_lists(raw["sentry"], raw["naermest"], raw["neste"])
    risk = {r["des"]: r for r in raw["sentry"]["data"]}
    approaches: dict[str, list] = {}
    for src in (raw["naermest"], raw["neste"]):
        f = src["fields"]
        for row in src["data"]:
            r = dict(zip(f, row, strict=True))
            a = {"jd": float(r["jd"]), "cd": r["cd"], "d": float(r["dist"]), "dmin": float(r["dist_min"]),
                 "dmax": float(r["dist_max"]), "v": float(r["v_rel"])}  # fmt: skip
            if all(abs(x["jd"] - a["jd"]) > 0.01 for x in approaches.setdefault(r["des"], [])):
                approaches[r["des"]].append(a)
    objects, index = [], {}
    for des in sorted({d for ds in lists.values() for d in ds}):
        sb = raw["baner"].get(des)
        if not sb or "orbit" not in sb:
            continue
        el = {e["name"]: e["value"] for e in sb["orbit"]["elements"]}
        e = float(el["e"])
        if e >= 1:
            continue
        phys = {p["name"]: p["value"] for p in sb.get("phys_par", [])}
        h = _f(phys.get("H")) or _f(risk.get(des, {}).get("h"))
        diam = _f(phys.get("diameter")) or _f(risk.get(des, {}).get("diameter"))
        rk = risk.get(des)
        index[des] = len(objects)
        objects.append({
            "des": des, "navn": display_name(sb["object"]["fullname"]), "pha": bool(sb["object"].get("pha")),
            "el": [float(el["a"]), e, float(el["i"]), float(el["om"]), float(el["w"]), float(el["ma"]),
                   round(float(sb["orbit"]["epoch"]) - J2000, 4)],
            "H": h, "d": diam,
            # Without a measured size: the range for a dark (5 %) to a bright (25 %) surface.
            "d_omr": None if diam or h is None else [round(_diameter_from_h(h, 0.25), 4), round(_diameter_from_h(h, 0.05), 4)],
            "risiko": None if not rk else {
                "ip": float(rk["ip"]), "ps": float(rk["ps_cum"]), "ts": int(rk["ts_max"] or 0), "aar": rk["range"],
                "n": int(rk["n_imp"]), "v": _f(rk.get("v_inf")), "sist_sett": rk["last_obs"]},
            "pass": sorted(approaches.get(des, []), key=lambda a: a["jd"]),
        })  # fmt: skip

    def pick(name, with_pass):  # noqa: E306
        out = []
        src = raw["naermest"] if name == "naermest" else raw["neste"]
        for des in lists[name]:
            if des not in index:
                continue
            item = {"k": index[des]}
            if with_pass:  # the approach that put it on the list
                row = next(r for r in src["data"] if r[0] == des)
                jd = float(row[src["fields"].index("jd")])
                item["p"] = next(
                    j for j, a in enumerate(objects[index[des]]["pass"]) if abs(a["jd"] - jd) < 0.01
                )
            out.append(item)
        return out

    return {"hentet": hentet, "objekter": objects,
            "lister": {"risiko": pick("risiko", False), "naermest": pick("naermest", True), "neste": pick("neste", True)},
            "sentry_antall": len(raw["sentry"]["data"])}  # fmt: skip


def build_near(raw: Path = RAW, out: Path = OUT) -> dict:
    data = json.loads((raw / "naer.json").read_text())
    hentet = datetime.fromtimestamp((raw / "naer.json").stat().st_mtime, UTC).strftime(
        "%Y-%m-%dT%H:%M+00:00"
    )
    near = near_objects(data, hentet)
    if len(near["objekter"]) < 20:
        raise RuntimeError(f"Bare {len(near['objekter'])} objekter nær jorda. Beholder de gamle.")
    (out / "naer.json").write_text(json.dumps(near, ensure_ascii=False, separators=(",", ":")))
    print(f"  naer.json: {len(near['objekter'])} objekter, "
          + ", ".join(f"{k} {len(v)}" for k, v in near["lister"].items()))  # fmt: skip
    return near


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
    files = {"meta.json": meta, "planeter.json": planets, "smaa.json": small, "sonder.json": craft,
             "maaner.json": moons(raw)}  # fmt: skip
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
    if not args or args[0] not in ("fetch", "build", "naer"):
        raise SystemExit(
            "bruk: python -m orbit.sol fetch [planeter smaa sonder wikidata maaner naer] | build | naer"
        )
    if args[0] == "fetch":
        fetch(args[1:])
    elif args[0] == "naer":  # the near-Earth lists alone, as the twice-daily job does
        RAW.mkdir(parents=True, exist_ok=True)
        fetch_near()
        build_near()
    else:
        build()
        build_near()


if __name__ == "__main__":
    main()
