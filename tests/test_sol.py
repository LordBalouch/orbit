import json
import math
import shutil
import subprocess
from pathlib import Path

import pytest

from orbit.sol import (
    coverage_limit,
    craft_facts,
    display_name,
    horizons_vectors,
    planet_elements,
    simplify,
    small_bodies,
)

ROOT = Path(__file__).resolve().parent.parent
SOL = ROOT / "docs" / "data" / "sol"

TABLE = """<h4>Table 1</h4><pre>
               a              e               I                L            long.peri.      long.node.
-----------------------------------------------------------------------------------------------------------
Mercury   0.38709927      0.20563593      7.00497902      252.25032350     77.45779628     48.33076593
          0.00000037      0.00001906     -0.00594749   149472.67411175      0.16047689     -0.12534081
Venus     0.72333566      0.00677672      3.39467605      181.97909950    131.60246718     76.67984255
          0.00000390     -0.00004107     -0.00078890    58517.81538729      0.00268329     -0.27769418
EM Bary   1.00000261      0.01671123     -0.00001531      100.46457166    102.93768193      0.0
          0.00000562     -0.00004392     -0.01294668    35999.37244981      0.32327364      0.0
Mars      1.52371034      0.09339410      1.84969142       -4.55343205    -23.94362959     49.55953891
          0.00001847      0.00007882     -0.00813131    19140.30268499      0.44441088     -0.29257343
Jupiter   5.20288700      0.04838624      1.30439695       34.39644051     14.72847983    100.47390909
         -0.00011607     -0.00013253     -0.00183714     3034.74612775      0.21252668      0.20469106
Saturn    9.53667594      0.05386179      2.48599187       49.95424423     92.59887831    113.66242448
         -0.00125060     -0.00050991      0.00193609     1222.49362201     -0.41897216     -0.28867794
Uranus   19.18916464      0.04725744      0.77263783      313.23810451    170.95427630     74.01692503
         -0.00196176     -0.00004397     -0.00242939      428.48202785      0.40805281      0.04240589
Neptune  30.06992276      0.00859048      1.77004347      -55.12002969     44.96476227    131.78422574
          0.00026291      0.00005105      0.00035372      218.45945325     -0.32241464     -0.00508664
------------------------------------------------------------------------------------------------------
EM Bary = Earth/Moon Barycenter
</pre><h4>Table 2a</h4>"""


def test_planet_table_gives_twelve_numbers_per_planet_and_skips_the_footnote():
    el = planet_elements(TABLE)
    assert list(el) == ["Merkur", "Venus", "Jorda", "Mars", "Jupiter", "Saturn", "Uranus", "Neptun"]
    assert el["Jorda"][:2] == [1.00000261, 0.01671123] and el["Jorda"][11] == 0.0
    assert el["Neptun"][3] == -55.12002969 and len(el["Mars"]) == 12


def test_display_names():
    assert display_name("     1 Ceres (A801 AA)") == "1 Ceres"
    assert display_name("       (2021 AN28)") == "2021 AN28"
    assert display_name("    1P/Halley") == "1P/Halley"
    assert display_name("136199 Eris (2003 UB313)") == "136199 Eris"
    assert display_name("65407 (2002 RP120)") == "65407 (2002 RP120)"


def test_small_bodies_are_merged_grouped_and_given_a_mean_anomaly():
    fields = ["spkid", "full_name", "pdes", "name", "prefix", "kind", "class", "neo", "pha", "a", "e",
              "i", "om", "w", "ma", "tp", "epoch", "H", "diameter", "albedo"]  # fmt: skip
    ceres = [20000001, "     1 Ceres (A801 AA)", "1", "Ceres", None, "an", "MBA", "N", "N", "2.7655",
             "0.0797", "10.588", "80.25", "73.29", "274.42", "2461000.5", "2461200.5", "3.34", "939.4", "0.09"]  # fmt: skip
    halley = [1000036, "    1P/Halley", "1P", "Halley", "P", "cn", "HTC", "Y", None, "17.93", "0.9679",
              "162.19", "59.10", "112.24", None, "2446469.97", "2439875.5", None, "11.0", "0.04"]  # fmt: skip
    oumuamua = [3788040, "'Oumuamua", "1I", None, "I", "au", "HYA", "N", "N", "-1.27", "1.2", "122.7",
                "24.6", "241.8", "0", "2458006.0", "2458080.5", "22.1", None, None]  # fmt: skip
    resp = {"fields": fields, "data": [ceres, halley, oumuamua]}
    cols = small_bodies([resp, {"fields": fields, "data": [ceres]}])
    assert cols["navn"] == [
        "1 Ceres",
        "1P/Halley",
    ]  # the duplicate and the hyperbolic orbit are gone
    assert cols["gruppe"] == [1, 5] and cols["dverg"] == [1, 0]
    assert cols["wiki"] == ["1_Ceres", "1P/Halley"]
    assert cols["ep"] == [9655.5, -11669.5]
    # Halley has no mean anomaly; it comes from the time of perihelion: n * (epoch - tp).
    n = 0.9856076686 / 17.93**1.5
    assert cols["ma"][1] == pytest.approx((n * (2439875.5 - 2446469.97)) % 360, abs=1e-3)


def test_horizons_vectors_and_coverage_messages():
    text = "head\n$$SOE\n2443392.5, A.D. 1977-Sep-06 00:00:00.0000,  9.6E-01, -2.8E-01,  1.7E-04,\n$$EOE\ntail"
    assert horizons_vectors(text) == [(2443392.5, 0.96, -0.28, 0.00017)]
    msg = (
        'No ephemeris for target "Cassini (spacecraft)" prior to A.D. 1997-OCT-15 09:27:11.5724 TDB'
    )
    assert coverage_limit(msg) == ("prior to", "1997-10-15 09:27")
    assert coverage_limit("after A.D. 2017-SEP-15 10:31:00.0000 TDB") == (
        "after",
        "2017-09-15 10:31",
    )
    assert coverage_limit("something else") is None


def test_simplify_keeps_the_trajectory_within_the_tolerance():
    # A circle of radius 1 AU sampled daily: kept points must reproduce every sample within tol.
    pts = [(d, math.cos(d / 58.1), math.sin(d / 58.1), 0.0) for d in range(366)]
    straight = [(d, 0.01 * d, 0.0, 0.0) for d in range(100)]
    assert simplify(straight, 1e-6) == [0, 99]
    keep = simplify(pts, 2e-4)
    # Within 2e-4 AU a chord on a 1 AU circle can span about 2.3 days: roughly every other sample.
    assert 150 < len(keep) < 300
    for lo, hi in zip(keep, keep[1:], strict=False):
        for k in range(lo, hi):
            f = (pts[k][0] - pts[lo][0]) / (pts[hi][0] - pts[lo][0])
            p = [pts[lo][j] + (pts[hi][j] - pts[lo][j]) * f for j in (1, 2, 3)]
            assert math.dist(p, pts[k][1:]) <= 2e-4


def test_craft_facts_come_from_one_item_per_designation():
    def r(**kw):
        return {k: {"value": v} for k, v in kw.items()}

    raw = {"results": {"bindings": [
        r(item="http://www.wikidata.org/entity/Q900", cospar="1997-061A", label_en="Cassini", launch="1997-10-15T00:00:00Z"),
        r(item="http://www.wikidata.org/entity/Q800", cospar="1997-061A", label_en="Huygens",
          enwiki="https://en.wikipedia.org/wiki/Huygens_(spacecraft)", operatorLabel="ESA"),
    ]}}  # fmt: skip
    # The item with an English article wins, even with a higher Q number, and nothing is mixed in.
    assert craft_facts(raw) == {
        "1997-061A": {"wd": "Q800", "op": "ESA", "en": "Huygens_(spacecraft)"}
    }


# ---------- the page's own arithmetic (docs/js/sol/kepler.js), against JPL Horizons ----------

# Heliocentric ecliptic J2000 vectors in AU, from the Horizons API (fetched 2026-12-14).
HORIZONS = {
    ("Mars", 2443392.5): (0.8799623983, 1.1909381865, 0.0032656789),
    ("Mars", 2461388.5): (-0.8263492616, 1.4091489640, 0.0497923192),
    ("Jupiter", 2443392.5): (0.6999325946, 5.0492830718, -0.0364437470),
    ("Jupiter", 2461388.5): (-3.8983092140, 3.6345868801, 0.0721215340),
    ("Jorda", 2443392.5): (0.9669740516, -0.2844466713, -0.0000092407),  # Earth-Moon barycentre
    ("Jorda", 2461388.5): (0.1435099736, 0.9739186845, -0.0000617075),
    ("Neptun", 2461388.5): (29.8240038254, 1.6133263162, -0.7205136980),
}
SMALL = {  # 100 days after the elements' epoch
    "1 Ceres": (0.4280430271, 2.6500396994, 0.0050411643),
    "136199 Eris": (85.0893554301, 39.6848227516, -17.2567093092),
    "433 Eros": (-0.2400610023, -1.6290945844, -0.2134026681),
}
CRAFT = {("Voyager 1", 2444239.7): (-6.5748157875, 2.0778320395, 0.2244570147),
         ("Parker Solar Probe", 2461388.3): (0.2210409819, -0.3752596084, -0.0179328249)}  # fmt: skip


def run_js(script: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "docs" / "js" / "sol" / "kepler.js").as_uri()
    code = f"import * as K from {json.dumps(url)}; import fs from 'node:fs';\n{script}"
    out = subprocess.run(
        ["node", "--input-type=module", "-e", code], capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_planets_on_the_page_match_horizons():
    planets = {p["navn"]: p["el"] for p in json.loads((SOL / "planeter.json").read_text())}
    cases = [[name, jd, planets[name]] for (name, jd) in HORIZONS]
    got = run_js(
        f"console.log(JSON.stringify({json.dumps(cases)}.map(([n, jd, el]) => K.planetPosition(el, jd))))"
    )
    for (key, want), p in zip(HORIZONS.items(), got, strict=True):
        # Table 1 is an approximation (JPL gives errors of up to a few hundred arcseconds for
        # the outer planets): within 0.1 % of the distance from the Sun is good to a pixel.
        assert math.dist(p, want) < 1e-3 * math.hypot(*want) + 2e-4, (key, p, want)


def test_small_bodies_on_the_page_match_horizons_near_their_epoch():
    d = json.loads((SOL / "smaa.json").read_text())
    rows = [
        [d[k][d["navn"].index(name)] for k in ("a", "e", "i", "om", "w", "ma", "ep")]
        for name in SMALL
    ]
    got = run_js(
        f"console.log(JSON.stringify({json.dumps(rows)}.map((r) => K.smallBodyPosition(...r, 2451545 + r[6] + 100))))"
    )
    for (name, want), p in zip(SMALL.items(), got, strict=True):
        assert math.dist(p, want) < 2e-3 * math.hypot(*want), (name, p, want)


def test_spacecraft_between_samples_match_horizons():
    craft = {c["navn"]: c for c in json.loads((SOL / "sonder.json").read_text())}
    cases = [[craft[name], jd] for (name, jd) in CRAFT]
    got = run_js(
        f"console.log(JSON.stringify({json.dumps(cases)}.map(([c, jd]) => K.craftPosition(c, jd))))"
    )
    for (key, want), p in zip(CRAFT.items(), got, strict=True):
        assert math.dist(p, want) < 5e-4, (key, p, want)
