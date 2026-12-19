"""The sea on the globe on level 1: the temperature of the sea surface, how far it is from normal
for the time of year (marine heatwaves), and the sea ice, from NOAA Coral Reef Watch's daily
satellite analysis (5 km). The page colours the sea by one of the three, in the weather view.

    python -m orbit.hav        # to public/data/hav.json and public/data/hav.bin

The analysis is fetched from ERDDAP at PacIOOS (University of Hawaii) as plain text, every tenth
point (0.5 degrees), free and without a key. The sea ice extent (the area of sea with at least
15 % ice, as the ice services count it) is worked out from that grid; the page gets every other
point of it, 1 degree: 180 rows from the north and 360 columns from 180° W.

hav.bin is three layers, one byte per grid point, row by row from the north:

    temperature  round((°C + 2) * 7), 0 to 254; 255 is land
    anomaly      signed, tenths of a degree from normal, ±12.7; -128 is land
    ice          per cent of the sea covered by ice, 0 to 100; 255 is open sea or land
"""

import datetime as dt
import json
import math
import sys
import urllib.parse

from .fetch import ROOT, get

OUT_META = ROOT / "public" / "data" / "hav.json"
OUT_BIN = ROOT / "public" / "data" / "hav.bin"
SERVER = ("https://pae-paha.pacioos.hawaii.edu/erddap/griddap/dhw_5km", "PacIOOS ERDDAP")
VARS = ["CRW_SST", "CRW_SSTANOMALY", "CRW_SEAICE"]
STRIDE = 10  # of the 0.05 degree grid: 0.5 degrees
STEP = 0.05 * STRIDE
FETCH_ROWS, FETCH_COLS = 360, 720
NLAT, NLON = 180, 360  # what the page gets: every other point, 1 degree
LAT0, LON0 = 89.975, -179.975
R_KM = 6371.0


def query(base: str) -> str:
    sel = f"[(last)][({LAT0}):{STRIDE}:({-LAT0})][({LON0}):{STRIDE}:({-LON0})]"
    return f"{base}.csv0?" + ",".join(urllib.parse.quote(v + sel, safe=",") for v in VARS)


def num(s: str) -> float | None:
    v = float(s)
    return None if math.isnan(v) or abs(v) > 1e8 else v


def pack(text: str) -> tuple[bytes, dict]:
    """The CSV rows (time, lat, lon, sst, anomaly, ice) into the page's byte layers and the
    numbers for the panel. Every point of the 0.5 degree grid must be there; otherwise this
    raises, and nothing is written."""
    n = NLAT * NLON
    out = bytearray(n * 3)
    out[0:n] = b"\xff" * n
    out[n : 2 * n] = b"\x80" * n
    out[2 * n :] = b"\xff" * n
    seen = 0
    day = None
    ice_km2 = {"nord": 0.0, "sor": 0.0}
    sea = {"areal": 0.0, "sst": 0.0, "avvik": 0.0}
    warm = None
    for line in text.splitlines():
        if not line:
            continue
        t, lat_s, lon_s, sst_s, anom_s, ice_s = line.split(",")
        day = day or t
        lat, lon = float(lat_s), float(lon_s)
        row, col = round((LAT0 - lat) / STEP), round((lon - LON0) / STEP)
        if not (0 <= row < FETCH_ROWS and 0 <= col < FETCH_COLS):
            raise ValueError(f"punkt utenfor rutenettet: {lat} {lon}")
        seen += 1
        sst, anom, ice = num(sst_s), num(anom_s), num(ice_s)
        area = (R_KM * math.radians(STEP)) ** 2 * math.cos(math.radians(lat))
        if ice is not None and ice >= 0.15:
            ice_km2["nord" if lat > 0 else "sor"] += area
        if sst is not None and (ice is None or ice < 0.15):
            sea["areal"] += area
            sea["sst"] += sst * area
            if anom is not None:
                sea["avvik"] += anom * area
            if warm is None or sst > warm[0]:
                warm = (sst, round(lat, 2), round(lon, 2))
        if row % 2 or col % 2:
            continue
        i = (row // 2) * NLON + col // 2
        if sst is not None:
            out[i] = max(0, min(254, round((sst + 2) * 7)))
        if anom is not None:
            out[n + i] = max(-127, min(127, round(anom * 10))) & 0xFF
        if ice is not None and ice > 0:
            out[2 * n + i] = max(0, min(100, round(ice * 100)))
    if seen != FETCH_ROWS * FETCH_COLS:
        raise ValueError(f"fikk {seen} punkter, ventet {FETCH_ROWS * FETCH_COLS}")
    if not sea["areal"]:
        raise ValueError("ingen hav med temperatur")
    stats = {
        "dag": day[:10],
        "is_nord_mkm2": round(ice_km2["nord"] / 1e6, 2),
        "is_sor_mkm2": round(ice_km2["sor"] / 1e6, 2),
        "snitt_c": round(sea["sst"] / sea["areal"], 2),
        "avvik_c": round(sea["avvik"] / sea["areal"], 2),
        "varmest": {"c": round(warm[0], 1), "lat": warm[1], "lon": warm[2]},
    }
    return bytes(out), stats


def fetch() -> dict:
    base, name = SERVER
    text = get(query(base), timeout=300).decode()
    data, stats = pack(text)
    meta = {
        **stats, "rader": NLAT, "kolonner": NLON, "grader": 1, "lat0": LAT0, "lon0": LON0,
        "kilde": "NOAA Coral Reef Watch (5 km, daglig)", "server": name,
        "hentet": dt.datetime.now(dt.UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
    }  # fmt: skip
    OUT_BIN.write_bytes(data)
    OUT_META.write_text(json.dumps(meta, ensure_ascii=False))
    print(f"Havet {stats['dag']}: snitt {stats['snitt_c']} °C, avvik {stats['avvik_c']:+} °C, "
          f"is {stats['is_nord_mkm2']} / {stats['is_sor_mkm2']} mill. km², {len(data) // 1000} kB")  # fmt: skip
    return meta


if __name__ == "__main__":
    fetch()
    sys.exit(0)
