"""The countries and cities for the place card on level 1.

Natural Earth 1:50m: the countries' outlines (to find the country under the pointer and draw
it lit) and the populated places (the nearest city, with its time zone). They seldom change, so
this is run by hand, not in the daily job:

    python -m orbit.steder

Writes public/data/steder.json:
- land: [{iso, en, b: [west, south, east, north], p: [[lon, lat, lon, lat, ...], ...]}], all
  the rings of each country (outer rings and holes; the page counts crossings, so holes work);
- byer: [[name, lon, lat, population, time zone or "", iso, 1 if capital]].
"""

import json
from pathlib import Path

from orbit.fetch import NATURAL_EARTH, get

OUT = Path(__file__).resolve().parent.parent / "public" / "data" / "steder.json"


def ring(points: list, step: float) -> list[float]:
    """A ring as flat [lon, lat, ...], dropping points closer than `step` degrees, closed."""
    flat, last = [], None
    for lon, lat in points:
        if last and abs(lon - last[0]) < step and abs(lat - last[1]) < step:
            continue
        flat += [round(lon, 2), round(lat, 2)]
        last = (lon, lat)
    if len(flat) >= 6 and flat[:2] != flat[-2:]:
        flat += flat[:2]
    return flat if len(flat) >= 8 else []


def countries(features: list[dict], step: float = 0.15) -> list[dict]:
    out = []
    for f in features:
        p, g = f["properties"], f["geometry"]
        iso = p.get("ISO_A2_EH") if p.get("ISO_A2") in (None, "-99") else p["ISO_A2"]
        polys = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        # Small islands and states keep every point rather than vanish.
        rings = [r for poly in polys for r in (ring(x, step) or ring(x, 0) for x in poly) if r]
        if not rings:
            continue
        lons = [v for r in rings for v in r[0::2]]
        lats = [v for r in rings for v in r[1::2]]
        out.append({"iso": iso if iso and iso != "-99" else "", "en": p.get("NAME_EN") or p["NAME"],
                    "b": [min(lons), min(lats), max(lons), max(lats)], "p": rings})  # fmt: skip
    return out


def cities(features: list[dict]) -> list[list]:
    out = []
    for f in features:
        p = f["properties"]
        lon, lat = f["geometry"]["coordinates"][:2]
        iso = p.get("ISO_A2") if p.get("ISO_A2") not in (None, "-99") else ""
        capital = 1 if p.get("ADM0CAP") or p.get("FEATURECLA") == "Admin-0 capital" else 0
        out.append([p["NAME"], round(lon, 3), round(lat, 3), int(p.get("POP_MAX") or 0),
                    p.get("TIMEZONE") or "", iso, capital])  # fmt: skip
    return sorted(out, key=lambda c: -c[3])


def main() -> None:
    land = json.loads(get(NATURAL_EARTH + "ne_50m_admin_0_countries.geojson"))["features"]
    places = json.loads(get(NATURAL_EARTH + "ne_50m_populated_places.geojson"))["features"]
    data = {"land": countries(land), "byer": cities(places)}
    OUT.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")))
    print(
        f"{OUT.name}: {len(data['land'])} land, {len(data['byer'])} byer, {OUT.stat().st_size // 1024} kB"
    )


if __name__ == "__main__":
    main()
