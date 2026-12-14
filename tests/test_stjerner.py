import math

import pytest

from orbit.stjerner import (
    K_KMS,
    TYPES,
    galactic,
    habitable_zone,
    iau_names,
    type_of,
    velocity,
)


def test_galactic_axes_point_to_the_centre_and_the_pole():
    # The centre of the Milky Way (Sgr A*) lies on +x, the north galactic pole on +z.
    x, y, z = galactic(266.405, -28.936, 1.0)
    assert x == pytest.approx(1, abs=2e-3) and abs(y) < 2e-3 and abs(z) < 2e-3
    x, y, z = galactic(192.8595, 27.1283, 10.0)
    assert z == pytest.approx(10, abs=1e-3)


def test_velocity_from_proper_motion_and_radial_velocity():
    # Barnard's Star: 10.4 arcsec/yr at a parallax of 547 mas is about 90 km/s across the sky.
    pmra, pmdec, plx = -801.551, 10362.394, 546.976
    v = velocity(269.452, 4.6934, plx, pmra, pmdec, None)
    assert math.hypot(*v) == pytest.approx(K_KMS * math.hypot(pmra, pmdec) / plx, rel=1e-9)
    assert math.hypot(*v) == pytest.approx(90, abs=1)
    # Only a radial velocity, at the galactic pole: straight up.
    assert velocity(192.8595, 27.1283, 10, 0, 0, 25.0)[2] == pytest.approx(25, abs=1e-3)


def test_types_from_colour_and_magnitude():
    name = lambda mg, c: TYPES[type_of(mg, c)]  # noqa: E731
    assert name(4.67, 0.82) == "G (som sola)"  # the Sun
    assert name(1.4, -0.02) == "A"  # Sirius A
    assert name(11.2, 2.9) == "M og kaldere"  # a red dwarf
    assert name(13.0, 0.2) == "Hvite dverger"
    assert name(0.4, 1.2) == "Kjemper"  # the red clump


def test_iau_names_keep_spaces_and_components():
    text = (
        "# comment\n"
        "Barnard's Star    Barnard's Star    GJ 699       V2500 V2500 Oph _    _           9.54  V  87937      _ 269.454023   4.668288 2017-02-01 \n"
        "Proxima Centauri  Proxima Centauri  GJ 551       alf   α     Cen C    14396-6050 11.01  V  70890 999999 217.428953 -62.679484 2016-08-21 * \n"
        "Absolutno         Absolutno         XO-5         _     _     Lyn _    _          11.95  G      _      _ 116.716506  39.094572 2019-12-17 \n"
    )
    rows = iau_names(text)
    assert [r["navn"] for r in rows] == ["Barnard's Star", "Proxima Centauri", "Absolutno"]
    assert rows[0]["betegnelse"] == "GJ 699" and rows[0]["hip"] == 87937
    assert rows[1]["kort"] == "α Cen C"
    assert rows[2]["hip"] is None and rows[2]["kort"] == "XO-5"


def test_habitable_zone_for_the_sun_and_from_radius_and_temperature():
    assert habitable_zone(0.0, None, None) == pytest.approx([0.993, 1.705], abs=1e-3)
    # Same star given by radius and temperature instead of luminosity.
    assert habitable_zone(None, 1.0, 5772) == pytest.approx([0.993, 1.705], abs=1e-3)
    assert habitable_zone(None, None, 5772) is None
