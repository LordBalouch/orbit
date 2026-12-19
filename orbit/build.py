"""Turn the raw downloads into the small files the page reads (public/data/).

    python -m orbit.build

Everything the page shows as a number is computed here or in the browser from these files;
nothing is typed in by hand. Orbit facts (height, inclination, period, class) come from the
orbital elements; owner, launch date and site from the catalogue; history from the catalogue.
"""

import csv
import html
import json
import math
import re
import sys
from array import array
from collections import Counter, defaultdict
from datetime import UTC, date, datetime
from pathlib import Path

from .fetch import DEBRIS, RAW, ROOT

OUT = ROOT / "public" / "data"
EARTH_RADIUS = 6378.137  # km, WGS-72 as used by SGP4
MU = 398600.8  # km^3/s^2, WGS-72

# Constellation by name. Order matters: the first rule that matches wins.
FAMILIES = [
    ("Starlink", r"^STARLINK"), ("OneWeb", r"^ONEWEB"), ("Kuiper", r"^KUIPER"),
    ("Qianfan", r"^QIANFAN"), ("Guowang", r"^HULIANWANG"), ("Iridium", r"^IRIDIUM"),
    ("Globalstar", r"^GLOBALSTAR"), ("Orbcomm", r"^ORBCOMM"),
    ("GPS", r"^NAVSTAR|^GPS\b"), ("GLONASS", r"GLONASS"), ("Galileo", r"GALILEO"),
    ("BeiDou", r"^BEIDOU"), ("NavIC", r"^IRNSS|NAVIC"), ("QZSS", r"^QZS"),
    ("Planet", r"^FLOCK|^SKYSAT|^PELICAN|^TANAGER"), ("Spire", r"^LEMUR"),
    ("Yaogan", r"^YAOGAN"), ("Romstasjoner", r"^ISS \(|^CSS \(|^TIANHE|^TIANGONG"),
]  # fmt: skip
# The four colours on the globe. Index into GROUPS; everything else active is "Øvrige".
GROUPS = ["Starlink", "Andre bredbåndssvermer", "Navigasjon", "Øvrige aktive"]
GROUPS_EN = ["Starlink", "Other broadband swarms", "Navigation", "Other active"]
GROUP_OF = {"Starlink": 0, "OneWeb": 1, "Kuiper": 1, "Qianfan": 1, "Guowang": 1,
            "GPS": 2, "GLONASS": 2, "Galileo": 2, "BeiDou": 2, "NavIC": 2, "QZSS": 2}  # fmt: skip

EVENTS = {
    "fengyun": {"navn": "Antisatellittest 2007", "dato": "2007-01-11", "fra": ["1999-025"],
                "tekst": "Kina skjøt ned sin egen værsatellitt Fengyun-1C med et missil, omtrent "
                         "865 km over bakken. Det er den største enkelthendelsen som har laget "
                         "rusk i bane.",
                "navn_en": "Anti-satellite test 2007",
                "tekst_en": "China shot down its own weather satellite Fengyun-1C with a missile, about "
                            "865 km above the ground. It is the largest single event to have made "
                            "debris in orbit."},
    "kollisjon": {"navn": "Kollisjonen 2009", "dato": "2009-02-10", "fra": ["1993-036", "1997-051"],
                  "tekst": "Den amerikanske kommunikasjonssatellitten Iridium 33 og den nedlagte "
                           "russiske Kosmos 2251 traff hverandre omtrent 790 km over Sibir. Det var "
                           "første gang to satellitter kolliderte ved et uhell.",
                  "navn_en": "The 2009 collision",
                  "tekst_en": "The American communications satellite Iridium 33 and the defunct "
                              "Russian Kosmos 2251 hit each other about 790 km above Siberia. It was "
                              "the first time two satellites collided by accident."},
    "kosmos1408": {"navn": "Antisatellittest 2021", "dato": "2021-11-15", "fra": ["1982-092"],
                   "tekst": "Russland skjøt ned sin egen nedlagte satellitt Kosmos 1408, omtrent "
                            "480 km over bakken. Banen var så lav at det meste av ruskene har "
                            "falt ned igjen.",
                   "navn_en": "Anti-satellite test 2021",
                   "tekst_en": "Russia shot down its own defunct satellite Kosmos 1408, about "
                               "480 km above the ground. The orbit was so low that most of the "
                               "debris has fallen back down."},
}  # fmt: skip
EVENT_OF = {intdes: key for key, e in EVENTS.items() for intdes in e["fra"]}
assert set(EVENT_OF) == set(DEBRIS)

# The owners most objects belong to, in Norwegian. The rest keep CelesTrak's English name.
OWNER_NO = {
    "US": "USA", "PRC": "Kina", "CIS": "Sovjetunionen / Russland", "UK": "Storbritannia",
    "FR": "Frankrike", "JPN": "Japan", "IND": "India", "ESA": "Den europeiske romfartsorganisasjonen (ESA)",
    "NOR": "Norge", "GER": "Tyskland", "IT": "Italia", "CA": "Canada", "SPN": "Spania",
    "ISS": "Den internasjonale romstasjonen", "SKOR": "Sør-Korea", "ISRA": "Israel",
    "AUS": "Australia", "SWED": "Sverige", "FIN": "Finland", "DEN": "Danmark", "NETH": "Nederland",
    "BRAZ": "Brasil", "ARGN": "Argentina", "TURK": "Tyrkia", "UAE": "De forente arabiske emirater",
    "SAUD": "Saudi-Arabia", "SWTZ": "Sveits", "LUXE": "Luxembourg", "LTU": "Litauen",
    "TBD": "Ikke fastsatt ennå", "ROC": "Taiwan", "GREC": "Hellas", "ITSO": "Intelsat",
    "EUTE": "Eutelsat", "O3B": "O3b (SES)", "POL": "Polen", "MEX": "Mexico", "INDO": "Indonesia",
}  # fmt: skip
# The same owners in English, short, for the English page.
OWNER_EN = {
    "US": "USA", "PRC": "China", "CIS": "Soviet Union / Russia", "UK": "United Kingdom",
    "FR": "France", "JPN": "Japan", "IND": "India", "ESA": "European Space Agency (ESA)",
    "NOR": "Norway", "GER": "Germany", "IT": "Italy", "CA": "Canada", "SPN": "Spain",
    "ISS": "International Space Station", "SKOR": "South Korea", "ISRA": "Israel",
    "AUS": "Australia", "SWED": "Sweden", "FIN": "Finland", "DEN": "Denmark", "NETH": "Netherlands",
    "BRAZ": "Brazil", "ARGN": "Argentina", "TURK": "Turkey", "UAE": "United Arab Emirates",
    "SAUD": "Saudi Arabia", "SWTZ": "Switzerland", "LUXE": "Luxembourg", "LTU": "Lithuania",
    "TBD": "Not yet decided", "ROC": "Taiwan", "GREC": "Greece", "ITSO": "Intelsat",
    "EUTE": "Eutelsat", "O3B": "O3b (SES)", "POL": "Poland", "MEX": "Mexico", "INDO": "Indonesia",
}  # fmt: skip
assert set(OWNER_EN) == set(OWNER_NO)


def read_tle(text: str) -> list[tuple[str, str, str]]:
    """Name, line 1, line 2 for each object in a three-line TLE file."""
    lines = [x.rstrip() for x in text.splitlines() if x.strip()]
    out = []
    i = 0
    while i + 2 < len(lines):
        name, l1, l2 = lines[i], lines[i + 1], lines[i + 2]
        if not (l1.startswith("1 ") and l2.startswith("2 ")):
            raise ValueError(f"Not a TLE at line {i}: {name!r}")
        out.append((name.strip(), l1, l2))
        i += 3
    return out


def elements(l1: str, l2: str) -> dict:
    """Orbit facts from the two element lines (fixed columns, see the TLE format)."""
    incl = float(l2[8:16])
    ecc = float("0." + l2[26:33].strip())
    revs = float(l2[52:63])  # revolutions per day
    n = revs * 2 * math.pi / 86400
    a = (MU / n**2) ** (1 / 3)
    year = int(l1[18:20])
    epoch = datetime(2000 + year if year < 57 else 1900 + year, 1, 1, tzinfo=UTC).timestamp()
    epoch += (float(l1[20:32]) - 1) * 86400
    perigee, apogee = a * (1 - ecc) - EARTH_RADIUS, a * (1 + ecc) - EARTH_RADIUS
    return {"helning": round(incl, 2), "eks": ecc, "periode": round(1440 / revs, 2),
            "hoyde": round(a - EARTH_RADIUS), "perigeum": round(perigee), "apogeum": round(apogee),
            "epoke": round(epoch)}  # fmt: skip


def orbit_class(e: dict) -> str:
    """LEO below 2 000 km, GEO near a sidereal day and round, HEO very elongated, MEO between."""
    if e["eks"] > 0.25:
        return "HEO"
    if e["apogeum"] < 2000:
        return "LEO"
    if abs(e["periode"] - 1436.1) < 30 and e["eks"] < 0.05:
        return "GEO"
    return "MEO"


def family(name: str) -> str:
    for fam, pattern in FAMILIES:
        if re.search(pattern, name):
            return fam
    return ""


def read_satcat(text: str) -> dict[int, dict]:
    return {int(r["NORAD_CAT_ID"]): r for r in csv.DictReader(text.splitlines())}


def read_codes(page: str) -> dict[str, str]:
    """Code -> name from CelesTrak's owner or launch-site table."""
    rows = re.findall(r"<td>(?:<a [^>]*>)?\s*([A-Z0-9/]+)\s*(?:</a>)?\s*</td>\s*<td>(.*?)</td>",
                      page, flags=re.S)  # fmt: skip
    out = {}
    for code, name in rows:
        name = re.sub(r"<br>.*", "", name, flags=re.S)
        name = html.unescape(re.sub(r"<[^>]+>", "", name)).strip()
        if name:
            out[code] = name
    return out


def read_wikidata(rows: list[dict]) -> dict[int, dict]:
    """NORAD number -> the facts we show, merged when an item has several operators or images.

    A few numbers belong to more than one item (the ISS and its first module Zarya both carry
    25544). The facts then come from one item only, never a mix: the one with the lowest Q number,
    which is usually the main article."""
    qnum = lambda r: int(r["item"]["value"].rsplit("/Q", 1)[-1])  # noqa: E731
    chosen: dict[int, int] = {}
    for r in rows:
        try:
            norad = int(r["norad"]["value"])
        except ValueError:
            continue
        chosen[norad] = min(chosen.get(norad, qnum(r)), qnum(r))
    out: dict[int, dict] = {}
    for r in rows:
        try:
            norad = int(r["norad"]["value"])
        except ValueError:
            continue
        if qnum(r) != chosen[norad]:
            continue
        v = lambda k, r=r: r.get(k, {}).get("value")  # noqa: E731
        e = out.setdefault(norad, {"wd": v("item").rsplit("/", 1)[-1], "op": []})
        for key, src in (("nb", "label_nb"), ("en", "label_en"), ("img", "image")):
            if v(src) and key not in e:
                e[key] = v(src)
        for key, src in (("no", "nowiki"), ("enw", "enwiki")):
            if v(src) and key not in e:
                e[key] = v(src).rsplit("/wiki/", 1)[-1]
        if v("operatorLabel") and v("operatorLabel") not in e["op"]:
            e["op"].append(v("operatorLabel"))
    for e in out.values():
        e["op"] = ", ".join(e["op"][:2])
        if not e["op"]:
            del e["op"]
    return out


# The catalogue's orbit types for anything that has been in orbit round the Earth: still in orbit
# (ORB), docked (DOC), fallen down (IMP, for "impact") and landed (LAN). Leaving out IMP and LAN
# would leave out everything that has since come down, and the past would look emptier.
WAS_IN_ORBIT = ("ORB", "DOC", "IMP", "LAN")
TYPES = {"PAY": "Satellitter", "R/B": "Rakettrinn", "DEB": "Rusk", "UNK": "Ukjent"}


def history(satcat: dict[int, dict], last_year: int) -> dict:
    """Objects in Earth orbit at the end of each year, by type, from the whole catalogue (also
    objects that have since fallen down); and payloads launched per year."""
    types = TYPES
    years = list(range(1957, last_year + 1))
    alive = {t: [0] * len(years) for t in types.values()}
    launched = [0] * len(years)
    for r in satcat.values():
        if r["ORBIT_CENTER"] != "EA" or not r["LAUNCH_DATE"] or r["ORBIT_TYPE"] not in WAS_IN_ORBIT:
            continue
        start = int(r["LAUNCH_DATE"][:4])
        end = int(r["DECAY_DATE"][:4]) if r["DECAY_DATE"] else None
        kind = types.get(r["OBJECT_TYPE"], "Ukjent")
        for i, y in enumerate(years):
            # In orbit at the end of year y: launched by then, not fallen down within it.
            if start <= y and (end is None or end > y):
                alive[kind][i] += 1
        if r["OBJECT_TYPE"] == "PAY" and start in years:
            launched[years.index(start)] += 1
    return {"år": years, "i_bane": alive, "satellitter_skutt_opp": launched}


TM_START = date(1957, 1, 1)
TM_TYPES = list(TYPES)  # PAY, R/B, DEB, UNK


def time_machine(satcat: dict[int, dict]) -> tuple[bytes, dict]:
    """Everything that has been in orbit round the Earth, for the time machine on level 1: when
    it went up and came down (days from 1957), its inclination, apogee and perigee, and its type.

    Columns, little-endian: launch and decay (uint16 days; 65535 = still up), inclination
    (uint16, hundredths of a degree), apogee and perigee (uint16, units of 10 km), then type
    (uint8, index in TM_TYPES). The orbit is the last one the catalogue has: for anything that
    has come down, its final orbit, which may be lower than where it spent most of its time."""
    rows = []
    missing = 0
    for _, r in sorted(satcat.items()):
        if r["ORBIT_CENTER"] != "EA" or not r["LAUNCH_DATE"] or r["ORBIT_TYPE"] not in WAS_IN_ORBIT:
            continue
        try:
            inc, apo, peri = float(r["INCLINATION"]), float(r["APOGEE"]), float(r["PERIGEE"])
        except ValueError:
            missing += 1
            continue
        up = (date.fromisoformat(r["LAUNCH_DATE"]) - TM_START).days
        down = (date.fromisoformat(r["DECAY_DATE"]) - TM_START).days if r["DECAY_DATE"] else 65535
        peri = max(peri, 100.0)  # a few catalogue orbits dip below the ground
        apo = max(apo, peri)
        rows.append((up, min(down, 65535), round(inc * 100), min(65535, round(apo / 10)), min(65535, round(peri / 10)),
                     TM_TYPES.index(r["OBJECT_TYPE"]) if r["OBJECT_TYPE"] in TM_TYPES else 3))  # fmt: skip
    n = len(rows)
    cols = [array("H", [row[k] for row in rows]) for k in range(5)] + [
        array("B", [row[5] for row in rows])
    ]
    if sys.byteorder != "little":
        for c in cols:
            c.byteswap()
    data = b"".join(c.tobytes() for c in cols)
    meta = {"n": n, "start": TM_START.isoformat(), "typer": [TYPES[t] for t in TM_TYPES], "uten_bane": missing,
            "kolonner": ["opp", "ned", "helning", "apogeum", "perigeum", "type"]}  # fmt: skip
    return data, meta


def coastline(features: list[dict], step: float = 0.04) -> list[list[float]]:
    """Polylines as flat [lon, lat, lon, lat, ...], dropping points closer than `step` degrees."""
    out = []
    for f in features:
        geom = f["geometry"]
        parts = {"LineString": [geom["coordinates"]], "MultiLineString": geom["coordinates"],
                 "Polygon": geom["coordinates"],
                 "MultiPolygon": [ring for poly in geom["coordinates"] for ring in poly]}[geom["type"]]  # fmt: skip
        for part in parts:
            flat, last = [], None
            for lon, lat in part:
                if last and abs(lon - last[0]) < step and abs(lat - last[1]) < step:
                    continue
                flat += [round(lon, 2), round(lat, 2)]
                last = (lon, lat)
            if len(flat) >= 4:
                out.append(flat)
    return out


def launches(data: dict, keep: int = 12) -> list[dict]:
    out = []
    for r in data.get("results", [])[:keep]:
        pad = r.get("pad") or {}
        mission = r.get("mission") or {}
        rocket = ((r.get("rocket") or {}).get("configuration") or {}).get("full_name")
        out.append({"navn": r.get("name"), "tid": r.get("net"), "status": (r.get("status") or {}).get("abbrev"),
                    "rakett": rocket, "hvem": (r.get("launch_service_provider") or {}).get("name"),
                    "sted": pad.get("name"), "omrade": (pad.get("location") or {}).get("name"),
                    "lat": float(pad["latitude"]) if pad.get("latitude") else None,
                    "lon": float(pad["longitude"]) if pad.get("longitude") else None,
                    "oppdrag": mission.get("name"), "bane": (mission.get("orbit") or {}).get("name"),
                    "om": (mission.get("description") or "")[:400], "bilde": r.get("image"),
                    "lenke": r.get("url")})  # fmt: skip
    return out


def objects(tles: list[tuple[str, str, str, str]], satcat: dict, wiki: dict) -> tuple[dict, list]:
    """Columns for every object: one list per field, the same index in each."""
    cols = defaultdict(list)
    wiki_rows: list[dict] = []
    wiki_index: dict[int, int] = {}
    for name, l1, l2, event in tles:
        norad = int(l1[2:7])
        cat = satcat.get(norad, {})
        e = elements(l1, l2)
        fam = family(name)
        if norad in wiki and norad not in wiki_index:
            wiki_index[norad] = len(wiki_rows)
            wiki_rows.append(wiki[norad])
        cols["navn"].append(name)
        cols["norad"].append(norad)
        cols["cospar"].append(cat.get("OBJECT_ID", ""))
        cols["l1"].append(l1)
        cols["l2"].append(l2)
        cols["type"].append(cat.get("OBJECT_TYPE") or ("DEB" if " DEB" in name else "UNK"))
        cols["eier"].append(cat.get("OWNER", ""))
        cols["start"].append(cat.get("LAUNCH_DATE", ""))
        cols["sted"].append(cat.get("LAUNCH_SITE", ""))
        cols["rcs"].append(float(cat["RCS"]) if cat.get("RCS") else None)
        cols["familie"].append(fam)
        cols["gruppe"].append(-1 if event else GROUP_OF.get(fam, 3))
        cols["hendelse"].append(event)
        cols["bane"].append(orbit_class(e))
        for k in ("hoyde", "perigeum", "apogeum", "helning", "periode", "epoke"):
            cols[k].append(e[k])
        cols["wiki"].append(wiki_index.get(norad, -1))
    return dict(cols), wiki_rows


def build(raw: Path = RAW, out: Path = OUT) -> dict:
    out.mkdir(parents=True, exist_ok=True)
    satcat = read_satcat((raw / "satcat.csv").read_text())
    wiki = read_wikidata(json.loads((raw / "wikidata.json").read_text())["results"]["bindings"])
    seen: set[int] = set()
    tles = []
    for name, l1, l2 in read_tle((raw / "active.tle").read_text()):
        seen.add(int(l1[2:7]))
        tles.append((name, l1, l2, ""))
    for intdes, event in EVENT_OF.items():
        for name, l1, l2 in read_tle((raw / f"debris-{intdes}.tle").read_text()):
            if int(l1[2:7]) not in seen:
                seen.add(int(l1[2:7]))
                tles.append((name, l1, l2, event))
    cols, wiki_rows = objects(tles, satcat, wiki)

    owners = read_codes((raw / "sources.html").read_text(errors="replace"))
    owners.update({k: v for k, v in OWNER_NO.items() if k in owners or k in set(cols["eier"])})
    sites = read_codes((raw / "launchsites.html").read_text(errors="replace"))
    used_owners, used_sites = set(cols["eier"]), set(cols["sted"])

    events = {}
    for key, e in EVENTS.items():
        rows = [r for r in satcat.values() if any(r["OBJECT_ID"].startswith(p) for p in e["fra"])]
        events[key] = {**{k: v for k, v in e.items() if k != "fra"},
                       "i_katalogen": len(rows), "i_bane": sum(1 for r in rows if not r["DECAY_DATE"]),
                       "vist": sum(1 for h in cols["hendelse"] if h == key)}  # fmt: skip

    fetched = datetime.fromtimestamp((raw / "active.tle").stat().st_mtime, UTC)
    meta = {"hentet": fetched.isoformat(timespec="minutes"), "antall": len(cols["norad"]),
            "aktive": sum(1 for h in cols["hendelse"] if not h), "grupper": GROUPS, "grupper_en": GROUPS_EN,
            "familier": [f for f, _ in FAMILIES], "hendelser": events,
            "eiere": {k: v for k, v in owners.items() if k in used_owners},
            # English for the owners that have a Norwegian name; the rest are CelesTrak's own.
            "eiere_en": {k: v for k, v in OWNER_EN.items() if k in used_owners},
            "steder": {k: v for k, v in sites.items() if k in used_sites},
            "wiki": wiki_rows}  # fmt: skip
    earth = {"kyst": coastline(json.loads((raw / "coastline.geojson").read_text())["features"]),
             "norge": coastline(json.loads((raw / "norway.geojson").read_text())["features"], 0.02)}  # fmt: skip
    if (raw / "borders.geojson").exists():
        earth["grenser"] = coastline(
            json.loads((raw / "borders.geojson").read_text())["features"], 0.05
        )
    files = {
        "objekter.json": cols,
        "meta.json": meta,
        "historikk.json": history(satcat, date.today().year),
        # The page fetches the launches itself; this copy is only for when that fails, so a
        # missing download (the API has a quota) leaves it empty instead of stopping the build.
        "oppskytinger.json": launches(json.loads((raw / "launches.json").read_text()))
        if (raw / "launches.json").exists()
        else [],
        "jorda.json": earth,
    }
    tm, tm_meta = time_machine(satcat)
    (out / "tidsmaskin.bin").write_bytes(tm)
    files["tidsmaskin.json"] = tm_meta
    for name, data in files.items():
        (out / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    sizes = {name: (out / name).stat().st_size for name in files}
    print(f"{meta['antall']} objekter ({meta['aktive']} aktive), "
          f"{len(wiki_rows)} med Wikidata; filer: "
          + ", ".join(f"{k} {v / 1e3:.0f} kB" for k, v in sizes.items()))  # fmt: skip
    print("  grupper:", Counter(cols["gruppe"]).most_common())
    print("  baner:", Counter(cols["bane"]).most_common())
    return files


if __name__ == "__main__":
    build()
