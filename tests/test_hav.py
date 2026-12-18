import urllib.parse

import pytest

from orbit.hav import FETCH_COLS, FETCH_ROWS, LAT0, LON0, NLAT, NLON, STEP, pack, query


def csv(skip=None, land=(), ice=None):
    """A whole 0.5 degree grid: 10 °C sea, +0.5 from normal, no ice, except as asked."""
    rows = []
    for r in range(FETCH_ROWS):
        lat = round(LAT0 - r * STEP, 3)
        for c in range(FETCH_COLS):
            if (r, c) == skip:
                continue
            lon = round(LON0 + c * STEP, 3)
            if (r, c) in land:
                rows.append(f"2026-12-16T12:00:00Z,{lat},{lon},NaN,NaN,NaN")
            elif ice and (r, c) in ice:
                rows.append(f"2026-12-16T12:00:00Z,{lat},{lon},-1.8,NaN,{ice[(r, c)]}")
            else:
                rows.append(f"2026-12-16T12:00:00Z,{lat},{lon},10.0,0.5,NaN")
    return "\n".join(rows)


def test_query_asks_for_the_last_day_every_tenth_point():
    q = query("https://x/erddap/griddap/dhw_5km")
    assert q.startswith("https://x/erddap/griddap/dhw_5km.csv0?CRW_SST")
    assert (
        urllib.parse.unquote(q).count("[(last)][(89.975):10:(-89.975)][(-179.975):10:(179.975)]")
        == 3
    )


def test_pack_whole_grid_into_three_layers():
    data, stats = pack(csv(land={(0, 0)}))
    n = NLAT * NLON
    assert len(data) == 3 * n
    assert data[0] == 255 and data[n] == 0x80 and data[2 * n] == 255  # land at the first point
    assert data[1] == round(12 * 7)  # 10 °C sea
    assert data[n + 1] == 5  # +0.5 °C
    assert stats["dag"] == "2026-12-16"
    assert stats["snitt_c"] == 10.0 and stats["avvik_c"] == 0.5
    assert stats["is_nord_mkm2"] == 0 and stats["is_sor_mkm2"] == 0


def test_sea_ice_counts_from_fifteen_per_cent():
    # Two points near the North Pole: one with 80 % ice, one with 10 % (does not count).
    _, stats = pack(csv(ice={(2, 0): 0.8, (2, 1): 0.1}))
    cell = (6371 * 0.5 * 3.141592653589793 / 180) ** 2 * 0.017  # cos(89°) ≈ 0.017
    assert stats["is_nord_mkm2"] == pytest.approx(cell / 1e6, abs=0.01)
    assert stats["is_sor_mkm2"] == 0


def test_a_missing_point_writes_nothing():
    with pytest.raises(ValueError, match="punkter"):
        pack(csv(skip=(100, 100)))
