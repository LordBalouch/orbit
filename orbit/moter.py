"""Close calls on level 1: the closest approaches between objects in orbit over the next week,
from CelesTrak's SOCRATES, and what is about to fall back to Earth, from CelesTrak's list of
decaying objects.

    python -m orbit.moter      # to public/data/moter.json

SOCRATES works out every approach within 5 km for the next seven days, twice a day, sorted by
how close. Only the start of the list (about 20 MB in all) is read, down to 1 km. Two objects
that pass each other slower than 1 km/s fly side by side (satellites just launched together, or
docked), not across each other's path, and are left out.

When a decaying object comes down is worked out from how fast its orbit is shrinking, as
the elements say (the change in mean motion), in an atmosphere that thickens tenfold every
SCALE_KM * ln 10 km on the way down. It is rough: the Sun's activity changes the air from day to
day, so the page gives it as about so many days.
"""

import csv
import datetime as dt
import io
import json
import math
import sys
import urllib.request

from .fetch import _CTX, ROOT, UA, get

OUT = ROOT / "public" / "data" / "moter.json"
OBJECTS = ROOT / "public" / "data" / "objekter.json"
SOCRATES = "https://celestrak.org/SOCRATES/sort-minRange.csv"
DECAYING = "https://celestrak.org/NORAD/elements/gp.php?SPECIAL=DECAYING&FORMAT=csv"
MAX_KM = 1.0
MIN_SPEED = 1.0  # km/s
KEEP = 40
KEEP_DECAY = 20
RE = 6378.137
MU = 398600.4418
SCALE_KM = 30.0  # density scale height, about right between 150 and 250 km
END_KM = 120.0  # below this an object is gone within a turn or two


def name(s: str) -> str:
    """SOCRATES puts the status after the name: 'ISS (ZARYA) [+]'."""
    return s.rsplit(" [", 1)[0].strip() if s.rstrip().endswith("]") else s.strip()


def approaches(rows, now: dt.datetime, have: set[int]) -> dict:
    """The rows of sort-minRange.csv (dicts, sorted by distance) into the closest crossings still
    to come, within MAX_KM, and the counts."""
    out, seen, count, near, starlink = [], set(), 0, 0, 0
    for row in rows:
        km = float(row["TCA_RANGE"])
        if km >= MAX_KM:
            break
        tca = dt.datetime.fromisoformat(row["TCA"]).replace(tzinfo=dt.UTC)
        speed = float(row["TCA_RELATIVE_SPEED"])
        if tca < now or speed < MIN_SPEED:
            continue
        a, b = int(row["NORAD_CAT_ID_1"]), int(row["NORAD_CAT_ID_2"])
        count += 1
        near += km < 0.1
        n1, n2 = name(row["OBJECT_NAME_1"]), name(row["OBJECT_NAME_2"])
        starlink += "STARLINK" in n1 or "STARLINK" in n2
        key = (min(a, b), max(a, b))
        if len(out) >= KEEP or key in seen:
            continue
        seen.add(key)
        out.append(
            {
                "t": tca.strftime("%Y-%m-%dT%H:%M:%S.") + f"{tca.microsecond // 1000:03d}Z",
                "km": km,
                "kms": speed,
                "p": float(row["MAX_PROB"]),
                "a": {"norad": a, "navn": n1, "kart": a in have},
                "b": {"norad": b, "navn": n2, "kart": b in have},
            }
        )
    return {"moter": out, "under_1km": count, "under_100m": near, "med_starlink": starlink}


def days_left(n: float, e: float, ndot2: float, epoch: dt.datetime, now: dt.datetime):
    """Mean motion (rev/day), eccentricity and the TLE's first derivative (half the change in
    mean motion, rev/day²) into (perigee km, apogee km, days left from now), or None for an
    orbit that is not shrinking."""
    w = n * 2 * math.pi / 86400
    a = (MU / (w * w)) ** (1 / 3)
    peri, apo = a * (1 - e) - RE, a * (1 + e) - RE
    ndot = 2 * ndot2
    if ndot <= 0:
        return None
    shrink = (2 / 3) * a * ndot / n  # km/day
    h = (peri + apo) / 2
    days = SCALE_KM / shrink * (1 - math.exp(-max(0.0, h - END_KM) / SCALE_KM))
    days -= (now - epoch).total_seconds() / 86400
    return round(peri), round(apo), max(0.0, round(days, 1))


def decaying(text: str, now: dt.datetime, have: set[int]) -> list[dict]:
    out = []
    for row in csv.DictReader(io.StringIO(text)):
        epoch = dt.datetime.fromisoformat(row["EPOCH"]).replace(tzinfo=dt.UTC)
        got = days_left(
            float(row["MEAN_MOTION"]),
            float(row["ECCENTRICITY"]),
            float(row["MEAN_MOTION_DOT"]),
            epoch,
            now,
        )
        if not got:
            continue
        norad = int(row["NORAD_CAT_ID"])
        out.append(
            {
                "norad": norad,
                "navn": row["OBJECT_NAME"].strip(),
                "cospar": row["OBJECT_ID"].strip(),
                "peri": got[0],
                "apo": got[1],
                "dager": got[2],
                "kart": norad in have,
            }
        )
    out.sort(key=lambda o: (o["dager"], o["peri"]))
    return out[:KEEP_DECAY]


def socrates_rows():
    """Read the sorted list only as far as it is needed, not the whole 20 MB."""
    request = urllib.request.Request(SOCRATES, headers=UA)
    with urllib.request.urlopen(request, timeout=180, context=_CTX) as r:
        for row in csv.DictReader(io.TextIOWrapper(r, encoding="utf-8")):
            yield row
            if float(row["TCA_RANGE"]) >= MAX_KM:
                return


def fetch() -> dict:
    now = dt.datetime.now(dt.UTC)
    have = set(json.loads(OBJECTS.read_text())["norad"]) if OBJECTS.exists() else set()
    data = approaches(socrates_rows(), now, have)
    if not data["moter"]:
        raise RuntimeError("SOCRATES gave no close approaches")
    data["faller"] = decaying(get(DECAYING).decode(), now, have)
    data = {"hentet": now.strftime("%Y-%m-%dT%H:%MZ"), **data}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n")
    m = data["moter"][0]
    print(
        f"  moter.json: {data['under_1km']} under 1 km ({data['under_100m']} under 100 m), "
        f"nærmest {m['a']['navn']} – {m['b']['navn']} {m['km'] * 1000:.0f} m; "
        f"{len(data['faller'])} som faller",
        flush=True,
    )
    return data


if __name__ == "__main__":
    fetch()
    sys.exit(0)
