from array import array

import pytest

from orbit.build import (
    coastline,
    elements,
    family,
    history,
    orbit_class,
    read_codes,
    read_tle,
    read_wikidata,
    time_machine,
)

# A real element set (Fengyun-1C, the satellite China shot down in 2007), from CelesTrak.
FENGYUN = (
    "FENGYUN 1C",
    "1 25730U 99025A   26348.19069902  .00001885  00000+0  78387-3 0  9998",
    "2 25730  98.8504  64.0277 0013443 100.4065 259.8631 14.27578555423631",
)


def line2(incl: float, ecc: float, revs: float) -> str:
    """A second TLE line with the given inclination, eccentricity and revolutions per day, in
    the fixed columns the format uses (the checksum is not checked here)."""
    return (
        f"2 99999 {incl:8.4f} 100.0000 {round(ecc * 1e7):07d}  10.0000 350.0000 {revs:11.8f}    10"
    )


def test_read_tle_takes_three_lines_per_object_and_refuses_anything_else():
    text = "\n".join(FENGYUN) + "\n" + "\n".join(FENGYUN) + "\n"
    assert read_tle(text) == [FENGYUN, FENGYUN]
    with pytest.raises(ValueError):
        read_tle("FENGYUN 1C\nnot a line\n" + FENGYUN[2])


def test_elements_from_a_real_tle():
    e = elements(FENGYUN[1], FENGYUN[2])
    assert e["helning"] == 98.85
    assert 100.8 < e["periode"] < 100.95  # 1440 / 14.2758 revolutions a day
    assert 780 < e["hoyde"] < 830 and e["perigeum"] < e["hoyde"] < e["apogeum"]
    assert orbit_class(e) == "LEO"


def test_orbit_classes():
    geo = elements(FENGYUN[1], line2(0.05, 0.0002, 1.00273))
    assert orbit_class(geo) == "GEO" and 35700 < geo["hoyde"] < 35900
    gps = elements(FENGYUN[1], line2(55.0, 0.01, 2.0056))
    assert orbit_class(gps) == "MEO"
    molniya = elements(FENGYUN[1], line2(63.4, 0.72, 2.006))
    assert orbit_class(molniya) == "HEO"


def test_families_come_from_the_name_and_do_not_mix_up_look_alikes():
    assert family("STARLINK-31415") == "Starlink"
    assert family("COSMOS 2433 [GLONASS-M]") == "GLONASS"
    assert family("GSAT0101 (GALILEO-PFM)") == "Galileo"
    assert family("GSAT-30") == ""  # an Indian communications satellite, not Galileo
    assert family("NAVSTAR 43 (USA 132)") == "GPS"
    assert family("ISS (ZARYA)") == "Romstasjoner"


def test_owner_and_site_codes_are_read_from_the_tables():
    page = (
        "<tr align=center><td>NOR </td><td>Norway</td></tr>"
        '<tr align=center><td>AB  </td><td><a href="x">Arab Satellite Communications Organization</a></td></tr>'
        '<tr align=center>\n    <td><a href="javascript:x">TYMSC</a></td>\n'
        "    <td>Tyuratam Missile and Space Center, Kazakhstan<br>(Also known as Baikonur Cosmodrome)</td></tr>"
    )
    assert read_codes(page) == {
        "NOR": "Norway",
        "AB": "Arab Satellite Communications Organization",
        "TYMSC": "Tyuratam Missile and Space Center, Kazakhstan",
    }


def test_history_counts_what_is_in_orbit_at_the_end_of_each_year():
    def row(kind, launched, decayed="", center="EA", orbit="ORB"):
        return {"OBJECT_TYPE": kind, "LAUNCH_DATE": launched, "DECAY_DATE": decayed,
                "ORBIT_CENTER": center, "ORBIT_TYPE": orbit}  # fmt: skip

    # The catalogue marks what has come down as IMP (and crewed craft that landed as LAN).
    cat = {1: row("PAY", "1957-10-04", "1958-01-04", orbit="IMP"),  # Sputnik: up in 1957, down in 1958
           2: row("DEB", "1958-03-17"),  # still up
           3: row("PAY", "1959-01-02", center="SU"),  # left Earth's orbit: not counted
           4: row("R/B", "1957-11-03", "1957-12-01", orbit="IMP"),  # up and down within 1957
           5: row("R/B", "1958-05-15", "1960-12-03", orbit="IMP"),  # up for two years
           6: row("PAY", "1959-08-07", "1959-08-08", orbit="LAN")}  # landed the next day  # fmt: skip
    h = history(cat, 1959)
    assert h["år"] == [1957, 1958, 1959]
    assert h["i_bane"]["Satellitter"] == [1, 0, 0]
    assert h["i_bane"]["Rusk"] == [0, 1, 1]
    assert h["i_bane"]["Rakettrinn"] == [0, 1, 1]
    assert h["satellitter_skutt_opp"] == [1, 0, 1]


def test_time_machine_has_what_came_down_too():
    def row(kind, launched, decayed="", orbit="ORB", inc="65.1", apo="938", peri="214"):
        return {"OBJECT_TYPE": kind, "LAUNCH_DATE": launched, "DECAY_DATE": decayed, "ORBIT_CENTER": "EA",
                "ORBIT_TYPE": orbit, "INCLINATION": inc, "APOGEE": apo, "PERIGEE": peri}  # fmt: skip

    cat = {1: row("R/B", "1957-10-04", "1957-12-01", "IMP"), 2: row("PAY", "1958-03-17", inc="34.25", apo="3832", peri="654"),
           3: row("DEB", "1999-01-01", apo=""), 4: row("PAY", "1959-01-02", orbit="LAN", decayed="1959-01-05")}  # fmt: skip
    data, meta = time_machine(cat)
    assert meta["n"] == 3 and meta["uten_bane"] == 1
    n = meta["n"]
    cols = [array("H", data[k * 2 * n : (k + 1) * 2 * n]) for k in range(5)]
    up, down, inc, apo, peri = cols
    assert list(up) == [276, 440, 731]  # days from 1 January 1957
    assert down[0] == 334 and down[1] == 65535  # Vanguard 1 is still up
    assert inc[1] == 3425 and apo[1] == 383 and peri[1] == 65
    assert list(data[10 * n :]) == [1, 0, 0]


def test_wikidata_rows_for_the_same_satellite_are_merged_and_never_mixed_across_items():
    def r(**kw):
        return {k: {"value": v} for k, v in kw.items()}

    rows = [
        r(item="http://www.wikidata.org/entity/Q1", norad="25544", label_en="ISS",
          operatorLabel="NASA", enwiki="https://en.wikipedia.org/wiki/International_Space_Station"),
        r(item="http://www.wikidata.org/entity/Q1", norad="25544", operatorLabel="Roscosmos",
          label_nb="Den internasjonale romstasjonen"),
        r(item="http://www.wikidata.org/entity/Q2", norad="not a number"),
        # A second item with the same number (Zarya, the first module): it must not leak in.
        r(item="http://www.wikidata.org/entity/Q331785", norad="25544", label_nb="Zarja",
          operatorLabel="Roscosmos", nowiki="https://no.wikipedia.org/wiki/Zarja"),
    ]  # fmt: skip
    assert read_wikidata(rows) == {25544: {
        "wd": "Q1", "en": "ISS", "nb": "Den internasjonale romstasjonen", "op": "NASA, Roscosmos",
        "enw": "International_Space_Station"}}  # fmt: skip


def test_coastline_drops_points_closer_than_the_step():
    f = {"geometry": {"type": "LineString", "coordinates": [[0, 0], [0.01, 0.01], [1, 1], [2, 2]]}}
    assert coastline([f], step=0.04) == [[0, 0, 1, 1, 2, 2]]


def test_published_earth_has_the_borders_between_countries():
    import json
    from pathlib import Path

    earth = json.loads((Path(__file__).parent.parent / "public/data/jorda.json").read_text())
    borders = earth["grenser"]
    assert len(borders) > 100
    # The border between Norway and Sweden runs at about 12 degrees east near 60 north.
    pts = [(b[k], b[k + 1]) for b in borders for k in range(0, len(b), 2)]
    assert any(11 < lon < 13 and 59 < lat < 61 for lon, lat in pts)
