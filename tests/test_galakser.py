import math

import pytest

from orbit.galakser import (
    C_KMS,
    GROUPS,
    galactic_xyz,
    group_of,
    lookback_myr,
    nice_name,
    redshift_distance,
    rows_of,
    ungc_name,
)


def test_vizier_rows_skip_comments_units_and_dashes():
    text = "#comment\n\nID\tcz\tCAT\n \tkm/s\t \n----\t---\t---\nA1\t 1307\tMESSIER_087\nA2\t-300\tNGC_0253\n"
    assert rows_of(text) == [
        {"ID": "A1", "cz": "1307", "CAT": "MESSIER_087"},
        {"ID": "A2", "cz": "-300", "CAT": "NGC_0253"},
    ]
    assert rows_of("#only comments\n") == []
    # Pipe-separated answers (the wrong format) are refused, not misread.
    assert rows_of("a|b\nx|y\n---|---\n1|2\n") == []


def test_names_from_the_catalogues():
    assert nice_name("MESSIER_031") == "M31"
    assert nice_name("MESSIER_051a") == "M51a"
    assert nice_name("NGC_6166_NED01") == "NGC 6166"
    assert nice_name("ESO_137-_G_006") == "ESO 137-G006"
    assert nice_name("12593570+2757333") == "" and nice_name("g1036428-273140") == ""
    assert ungc_name("MESSIER031") == ("Andromedagalaksen", "Andromeda Galaxy")
    assert ungc_name("NGC0185") == ("NGC 185", "NGC 185")
    assert ungc_name("MESSIER032") == ("M32", "Messier 32")
    assert ungc_name("WLM") == ("WLM", "WLM")


def test_galaxy_types_from_t_type():
    name = lambda t: GROUPS[group_of(t)]  # noqa: E731
    assert (
        name(3) == "Spiraler"
        and name(-5) == "Elliptiske"
        and name(-3) == "Linseformede og sfæroidale"
    )
    assert name(10) == "Irregulære" and name(98) == "Ukjent type" and name(None) == "Ukjent type"


def test_distance_and_light_travel_time_from_redshift():
    # Flat universe, H0 = 70, 30 % matter: the usual calculators give 418 Mpc and 1.30 Gyr at z = 0.1.
    assert redshift_distance(0.1 * C_KMS) == pytest.approx(418.5, abs=0.5)
    assert lookback_myr(0.1 * C_KMS) == pytest.approx(1301, abs=3)
    # Close by, Hubble's law: d = cz / H0, and the light time is the distance over c.
    assert redshift_distance(700) == pytest.approx(10.0, rel=2e-3)
    assert lookback_myr(700) == pytest.approx(10.0 * 3.2616, rel=3e-3)


def test_galactic_coordinates():
    x, y, z = galactic_xyz(0, 0, 8.2)
    assert (x, y, z) == pytest.approx((8.2, 0, 0))
    assert galactic_xyz(90, 0, 1)[1] == pytest.approx(1)
    assert galactic_xyz(0, 90, 1)[2] == pytest.approx(1)
    assert math.hypot(*galactic_xyz(121.17, -21.57, 0.77)) == pytest.approx(0.77)
