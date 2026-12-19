"""The weather on the globe on level 1: wind, temperature and rain over the whole Earth, from the
American weather model GFS (NOAA), every three hours for the next day. The page draws the wind as
streams and colours the Earth by temperature or rain.

    python -m orbit.vaer        # to public/data/vaer.json and public/data/vaer.bin

The model is fetched from ERDDAP at PacIOOS (University of Hawaii), which serves GFS on a
0.5 degree grid as plain text, with NOAA CoastWatch as a reserve. Every third point is kept, so
the grid is 1.5 degrees: 121 rows from the North Pole to the South Pole and 240 columns east from
Greenwich. Free and without a key; the data may be used and shared freely.

vaer.bin is STEPS blocks of four layers, each layer one byte per grid point, row by row from the
north:

    wind east   signed, 0.5 m/s per step
    wind north  signed, 0.5 m/s per step
    temperature signed, whole degrees Celsius at 2 m
    rain        unsigned, round(40 * sqrt(mm per hour)), so 255 is about 40 mm per hour
"""

import datetime as dt
import json
import math
import sys
import urllib.parse

from .fetch import ROOT, get

OUT_META = ROOT / "public" / "data" / "vaer.json"
OUT_BIN = ROOT / "public" / "data" / "vaer.bin"
SERVERS = [
    ("https://pae-paha.pacioos.hawaii.edu/erddap/griddap/ncep_global", "PacIOOS ERDDAP"),
    ("https://coastwatch.pfeg.noaa.gov/erddap/griddap/NCEP_Global_Best", "NOAA CoastWatch ERDDAP"),
]
VARS = ["ugrd10m", "vgrd10m", "tmp2m", "pratesfc"]
STRIDE = 3  # of the 0.5 degree grid: 1.5 degrees
STEP_H = 3
STEPS = 9  # now and every three hours for a day
NLAT, NLON = 121, 240
DEG = 0.5 * STRIDE


def floor_3h(t: dt.datetime) -> dt.datetime:
    return t.replace(hour=t.hour - t.hour % STEP_H, minute=0, second=0, microsecond=0)


def query(base: str, t0: dt.datetime) -> str:
    t1 = t0 + dt.timedelta(hours=STEP_H * (STEPS - 1))
    ts = f"({t0:%Y-%m-%dT%H:%M:%SZ}):1:({t1:%Y-%m-%dT%H:%M:%SZ})"
    sel = f"[{ts}][(-90):{STRIDE}:(90)][(0):{STRIDE}:(359.5)]"
    return f"{base}.csv0?" + ",".join(urllib.parse.quote(v + sel, safe=",") for v in VARS)


def clamp(v: float, lo: int, hi: int) -> int:
    return max(lo, min(hi, round(v)))


def pack(text: str, t0: dt.datetime) -> tuple[bytes, list[str]]:
    """The CSV rows (time, lat, lon, u, v, T, rain) into the byte layers. Every point of every
    step must be there and be a number; otherwise this raises, and nothing is written."""
    n = NLAT * NLON
    layers = [bytearray(n * 4) for _ in range(STEPS)]
    seen = [bytearray(n) for _ in range(STEPS)]
    times: dict[str, int] = {}
    for line in text.splitlines():
        if not line:
            continue
        t, lat, lon, u, v, temp, rain = line.split(",")
        k = times.setdefault(t, len(times))
        if k >= STEPS:
            raise ValueError(f"flere tidspunkt enn {STEPS}")
        row = round((90 - float(lat)) / DEG)
        col = round(float(lon) / DEG) % NLON
        values = [float(u), float(v), float(temp), float(rain)]
        if any(math.isnan(x) or abs(x) > 1e8 for x in values):
            raise ValueError(f"mangler verdi i {t} {lat} {lon}")
        i = row * NLON + col
        block = layers[k]
        block[i] = clamp(values[0] * 2, -127, 127) & 0xFF
        block[n + i] = clamp(values[1] * 2, -127, 127) & 0xFF
        block[2 * n + i] = clamp(values[2] - 273.15, -127, 127) & 0xFF
        block[3 * n + i] = clamp(40 * math.sqrt(max(0.0, values[3]) * 3600), 0, 255)
        seen[k][i] = 1
    if len(times) != STEPS:
        raise ValueError(f"fikk {len(times)} tidspunkt, ventet {STEPS}")
    if any(sum(s) != n for s in seen):
        raise ValueError("ikke alle punktene i rutenettet kom")
    first = sorted(times, key=times.get)[0]
    if first != f"{t0:%Y-%m-%dT%H:%M:%SZ}":
        raise ValueError(f"første tidspunkt er {first}, ventet {t0:%Y-%m-%dT%H:%M:%SZ}")
    return b"".join(layers), sorted(times, key=times.get)


def fetch(now: dt.datetime | None = None) -> dict:
    t0 = floor_3h(now or dt.datetime.now(dt.UTC))
    errors = []
    for base, name in SERVERS:
        try:
            text = get(query(base, t0), timeout=300).decode()
            data, times = pack(text, t0)
        except (OSError, ValueError) as err:
            errors.append(f"{name}: {err}")
            continue
        meta = {
            "fra": times[0], "steg_timer": STEP_H, "steg": STEPS, "rader": NLAT, "kolonner": NLON,
            "grader": DEG, "modell": "GFS (NOAA/NCEP)", "kilde": name,
            "hentet": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        }  # fmt: skip
        OUT_BIN.write_bytes(data)
        OUT_META.write_text(json.dumps(meta, ensure_ascii=False))
        print(f"Været fra {times[0]}, {STEPS} steg, {len(data) // 1000} kB, fra {name}")
        return meta
    raise RuntimeError("Fikk ikke hentet været: " + "; ".join(errors))


if __name__ == "__main__":
    fetch()
    sys.exit(0)
