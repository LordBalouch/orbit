import datetime as dt

import pytest

from orbit import vaer
from orbit.vaer import DEG, NLAT, NLON, STEPS, floor_3h, pack, query

T0 = dt.datetime(2026, 12, 16, 18, tzinfo=dt.UTC)


def csv(skip=None, nan=None):
    rows = []
    for k in range(STEPS):
        t = (T0 + dt.timedelta(hours=3 * k)).strftime("%Y-%m-%dT%H:%M:%SZ")
        for r in range(NLAT):
            lat = 90 - r * DEG
            for c in range(NLON):
                if (k, r, c) == skip:
                    continue
                u = "NaN" if (k, r, c) == nan else "-3.2"
                rows.append(f"{t},{lat},{c * DEG},{u},10.4,253.4,0.0004")
    return "\n".join(rows)


def test_floor_3h():
    assert floor_3h(dt.datetime(2026, 1, 1, 20, 48, 3, tzinfo=dt.UTC)).hour == 18
    assert floor_3h(dt.datetime(2026, 1, 1, 0, 5, tzinfo=dt.UTC)).hour == 0


def test_query_asks_for_a_day_every_third_point():
    q = query("https://x/erddap/griddap/gfs", T0)
    assert q.startswith("https://x/erddap/griddap/gfs.csv0?ugrd10m")
    assert "2026-12-16T18%3A00%3A00Z" in q and "2026-12-17T18%3A00%3A00Z" in q
    assert q.count("%3A3%3A") >= 8  # stride 3 on lat and lon for all four variables


def test_pack_layers():
    data, times = pack(csv(), T0)
    n = NLAT * NLON
    assert len(data) == STEPS * 4 * n and len(times) == STEPS
    last = (STEPS - 1) * 4 * n
    assert data[last] == (-6) & 0xFF  # -3.2 m/s in half metres per second
    assert data[last + n] == 21  # 10.4 m/s
    assert data[last + 2 * n] == (-20) & 0xFF  # 253.4 K is -19.75 C
    assert data[last + 3 * n] == 48  # 0.0004 kg/m2/s = 1.44 mm/h, 40 * 1.2


def test_pack_refuses_holes_and_missing_values():
    with pytest.raises(ValueError):
        pack(csv(skip=(3, 10, 10)), T0)
    with pytest.raises(ValueError):
        pack(csv(nan=(0, 0, 0)), T0)
    with pytest.raises(ValueError):
        pack(csv(), T0 + dt.timedelta(hours=3))


def test_fetch_falls_back_and_writes(tmp_path, monkeypatch):
    monkeypatch.setattr(vaer, "OUT_BIN", tmp_path / "v.bin")
    monkeypatch.setattr(vaer, "OUT_META", tmp_path / "v.json")
    good = csv().encode()

    def get(url, timeout):
        if "pacioos" in url:
            raise OSError("nede")
        return good

    monkeypatch.setattr(vaer, "get", get)
    meta = vaer.fetch(T0 + dt.timedelta(minutes=48))
    assert meta["kilde"].startswith("NOAA") and meta["fra"] == "2026-12-16T18:00:00Z"
    assert (tmp_path / "v.bin").stat().st_size == STEPS * 4 * NLAT * NLON
