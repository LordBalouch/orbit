"""The Earth as it looked yesterday: one global true-colour picture from the VIIRS instrument on
NOAA-20 (or Suomi NPP), from NASA's Global Imagery Browse Services (GIBS), for the globe on
level 1. Free, no key, and new every day.

    python -m orbit.jordbilde        # to public/img/jorda/i-gaar.jpg and public/data/jordbilde.json

A day is complete only once the satellites have flown over the whole Earth, so this asks for
yesterday (UTC), then the day before. A day not yet processed comes back as an almost empty
image of a few kB; that is refused. The picture also has the night side of that day black (the
polar night in winter), which the page fills in with another picture.
"""

import datetime as dt
import json
import sys
import urllib.parse

from .fetch import ROOT, get

OUT_IMG = ROOT / "public" / "img" / "jorda" / "i-gaar.jpg"
OUT_META = ROOT / "public" / "data" / "jordbilde.json"
WMS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
LAYERS = [
    ("VIIRS_NOAA20_CorrectedReflectance_TrueColor", "NOAA-20"),
    ("VIIRS_SNPP_CorrectedReflectance_TrueColor", "Suomi NPP"),
]
MIN_BYTES = 200_000  # a full day is about 500 kB; an empty one about 12 kB


def url(layer: str, day: dt.date, width: int = 2048) -> str:
    q = {"SERVICE": "WMS", "REQUEST": "GetMap", "VERSION": "1.3.0", "LAYERS": layer, "CRS": "EPSG:4326",
         "BBOX": "-90,-180,90,180", "WIDTH": str(width), "HEIGHT": str(width // 2), "FORMAT": "image/jpeg",
         "TIME": day.isoformat()}  # fmt: skip
    return f"{WMS}?{urllib.parse.urlencode(q)}"


def fetch(today: dt.date | None = None) -> dict:
    today = today or dt.datetime.now(dt.UTC).date()
    errors = []
    for back in (1, 2, 3):
        day = today - dt.timedelta(days=back)
        for layer, satellite in LAYERS:
            try:
                data = get(url(layer, day), timeout=180)
            except OSError as err:
                errors.append(f"{day} {satellite}: {err}")
                continue
            if len(data) < MIN_BYTES or not data.startswith(b"\xff\xd8"):
                errors.append(f"{day} {satellite}: bare {len(data)} byte")
                continue
            OUT_IMG.parent.mkdir(parents=True, exist_ok=True)
            OUT_IMG.write_bytes(data)
            meta = {"dato": day.isoformat(), "satellitt": satellite, "lag": layer}
            OUT_META.write_text(json.dumps(meta, ensure_ascii=False))
            print(f"Jorda {day} fra {satellite}: {len(data) // 1000} kB")
            return meta
    raise RuntimeError("Fikk ikke noe bilde av jorda: " + "; ".join(errors))


if __name__ == "__main__":
    fetch()
    sys.exit(0)
