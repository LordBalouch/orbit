import datetime as dt

from orbit.moter import approaches, days_left, decaying, name

NOW = dt.datetime(2026, 12, 18, 12, tzinfo=dt.UTC)


def row(a, b, t, km, kms, p="1.0E-03", n1="SAT A [+]", n2="SAT B [-]"):
    return {
        "NORAD_CAT_ID_1": str(a),
        "OBJECT_NAME_1": n1,
        "NORAD_CAT_ID_2": str(b),
        "OBJECT_NAME_2": n2,
        "TCA": t,
        "TCA_RANGE": str(km),
        "TCA_RELATIVE_SPEED": str(kms),
        "MAX_PROB": p,
    }


def test_name_drops_the_status():
    assert name("ISS (ZARYA) [+]") == "ISS (ZARYA)"
    assert name("STARLINK-1333 [P]") == "STARLINK-1333"
    assert name("CZ-2C DEB") == "CZ-2C DEB"


def test_approaches_keeps_crossings_still_to_come_and_stops_at_1_km():
    rows = [
        row(1, 2, "2026-12-17 10:00:00.000", 0.005, 10.0),  # already past
        row(3, 4, "2026-12-20 10:00:00.000", 0.010, 0.2),  # side by side, not a crossing
        row(5, 6, "2026-12-20 10:00:00.250", 0.020, 14.5, n1="STARLINK-1 [+]"),
        row(6, 5, "2026-12-21 10:00:00.000", 0.300, 9.0),  # the same pair again
        row(7, 8, "2026-12-22 10:00:00.000", 0.900, 7.0),
        row(9, 10, "2026-12-22 10:00:00.000", 1.200, 7.0),  # past 1 km: the list stops here
        row(11, 12, "2026-12-22 10:00:00.000", 0.100, 7.0),
    ]
    got = approaches(rows, NOW, have={5, 8})
    assert [(m["a"]["norad"], m["b"]["norad"]) for m in got["moter"]] == [(5, 6), (7, 8)]
    first = got["moter"][0]
    assert first["t"] == "2026-12-20T10:00:00.250Z"
    assert first["a"] == {"norad": 5, "navn": "STARLINK-1", "kart": True}
    assert first["b"]["kart"] is False
    assert first["km"] == 0.02 and first["kms"] == 14.5 and first["p"] == 1e-3
    assert got["under_1km"] == 3 and got["under_100m"] == 1 and got["med_starlink"] == 1


def test_days_left_is_soon_for_a_low_fast_sinking_orbit():
    epoch = NOW - dt.timedelta(hours=6)
    low = days_left(16.3, 0.0005, 0.02, epoch, NOW)
    high = days_left(15.5, 0.0005, 0.0002, epoch, NOW)
    assert low[0] < 200 and low[2] < 3
    assert high[0] > 300 and high[2] > 30
    assert days_left(15.5, 0.0005, -0.0001, epoch, NOW) is None


def test_decaying_sorts_by_days_and_flags_what_the_page_has():
    head = "OBJECT_NAME,OBJECT_ID,EPOCH,MEAN_MOTION,ECCENTRICITY,MEAN_MOTION_DOT,NORAD_CAT_ID"
    text = "\n".join(
        [
            head,
            "SLOW,2020-001A,2026-12-18T06:00:00.000000,15.6,.0004,.0005,100",
            "FAST,2021-002B,2026-12-18T06:00:00.000000,16.3,.0004,.02,200",
            "RISING,2022-003C,2026-12-18T06:00:00.000000,15.6,.0004,-.0001,300",
        ]
    )
    got = decaying(text, NOW, have={200})
    assert [o["navn"] for o in got] == ["FAST", "SLOW"]
    assert got[0]["kart"] is True and got[0]["cospar"] == "2021-002B"
