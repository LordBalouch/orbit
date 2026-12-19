"""The countries and cities for the place card (orbit/steder.py and public/data/steder.json)."""

import json
from pathlib import Path

from orbit.steder import cities, countries, ring

PUBLISHED = Path(__file__).resolve().parent.parent / "public" / "data" / "steder.json"


def inside(rings: list[list[float]], lon: float, lat: float) -> bool:
    """Even-odd over all rings, as the page does it."""
    hit = False
    for r in rings:
        pts = list(zip(r[0::2], r[1::2], strict=True))
        for (xi, yi), (xj, yj) in zip(pts, pts[-1:] + pts[:-1], strict=True):
            if (yi > lat) != (yj > lat) and lon < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                hit = not hit
    return hit


def test_a_ring_is_thinned_and_closed():
    r = ring([[0, 0], [0.01, 0], [1, 0], [1, 1], [0, 1]], 0.05)
    assert r[:2] == r[-2:]
    assert [0.01, 0] not in [r[i : i + 2] for i in range(0, len(r), 2)]


def test_countries_take_the_code_that_is_set():
    f = {"properties": {"ISO_A2": "-99", "ISO_A2_EH": "NO", "NAME": "Norway", "NAME_EN": "Norway"},
         "geometry": {"type": "Polygon", "coordinates": [[[5, 58], [31, 58], [31, 71], [5, 71], [5, 58]]]}}  # fmt: skip
    (c,) = countries([f])
    assert c["iso"] == "NO" and c["b"] == [5, 58, 31, 71]


def test_cities_are_biggest_first():
    def f(name, pop):
        return {"properties": {"NAME": name, "POP_MAX": pop, "TIMEZONE": "Europe/Oslo", "ISO_A2": "NO"},
                "geometry": {"coordinates": [10, 60]}}  # fmt: skip

    assert [c[0] for c in cities([f("Bergen", 2), f("Oslo", 9)])] == ["Oslo", "Bergen"]


def test_published_places_put_oslo_in_norway():
    data = json.loads(PUBLISHED.read_text())
    norway = next(c for c in data["land"] if c["iso"] == "NO")
    assert inside(norway["p"], 10.75, 59.91)
    assert not inside(norway["p"], 18.07, 59.33)  # Stockholm
    oslo = next(c for c in data["byer"] if c[0] == "Oslo")
    assert oslo[4] == "Europe/Oslo" and oslo[6] == 1
    assert len(data["land"]) > 200 and len(data["byer"]) > 1000
