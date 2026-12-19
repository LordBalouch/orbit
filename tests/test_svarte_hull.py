import json
import math
import shutil
import subprocess
from pathlib import Path

import pytest

from orbit.svarte_hull import (
    SGR_A,
    galaxy_bhs,
    kepler_position,
    kind_of,
    mergers,
    orbit_vectors,
    s_stars,
    sky_basis,
    speed_kms,
)

ROOT = Path(__file__).resolve().parents[1]
S2_ROW = "Star\tf_Star\ta\te\ti\tOmega\tw\tTp\tPer\tSpT\tKmag\n\t\tarcsec\t\tdeg\tdeg\tdeg\tyr\tyr\t\tmag\n----\t-\t---\t---\t---\t---\t---\t---\t---\t-\t---\nS2\t\t0.1255\t0.8839\t134.18\t226.94\t65.51\t2002.33\t16.00\te\t13.95\n"


def dot(a, b):
    return sum(x * y for x, y in zip(a, b, strict=True))


def test_sky_frame_points_at_the_galactic_centre():
    north, east, away = sky_basis(SGR_A["ra"], SGR_A["dec"])
    # Sagittarius A* is almost exactly towards galactic longitude 0, latitude 0.
    assert away[0] == pytest.approx(1, abs=2e-3)
    for a, b in [(north, east), (north, away), (east, away)]:
        assert dot(a, b) == pytest.approx(0, abs=1e-12)
    for v in (north, east, away):
        assert dot(v, v) == pytest.approx(1)


def test_orbit_vectors_are_orthonormal():
    p, q = orbit_vectors(134.18, 226.94, 65.51, sky_basis(SGR_A["ra"], SGR_A["dec"]))
    assert (
        dot(p, p) == pytest.approx(1)
        and dot(q, q) == pytest.approx(1)
        and dot(p, q) == pytest.approx(0, abs=1e-12)
    )


def test_s2_closest_approach_and_top_speed():
    (s2,) = s_stars(S2_ROW)
    # 0.1255 arcsec at 8.32 kpc is 1044 AU; it comes within 121 AU, about three times Pluto's
    # distance from the Sun, and reaches about 7 700 km/s (2.6 % of light speed; GRAVITY
    # measured 7 650 km/s at the 2018 pericentre).
    assert s2["a"] == pytest.approx(1044.2, abs=0.1)
    assert s2["rp"] == pytest.approx(121.2, abs=0.1)
    assert s2["vmax"] == pytest.approx(7650, rel=0.02)
    assert math.hypot(*kepler_position(s2, s2["Tp"])) == pytest.approx(s2["rp"], abs=0.01)
    assert math.hypot(*kepler_position(s2, s2["Tp"] + s2["P"] / 2)) == pytest.approx(
        s2["a"] * (1 + s2["e"]), rel=1e-6
    )
    # The 2018 pericentre.
    assert s2["Tp"] + s2["P"] == pytest.approx(2018.33, abs=0.01)


def test_speed_is_vis_viva():
    # The Earth: 29.78 km/s at 1 AU round one solar mass.
    assert speed_kms(1, 1, 1) == pytest.approx(29.78, abs=0.01)


def test_galaxy_masses_mark_upper_limits():
    text = ("Name\tDist\tlogBHMass\tE_logBHMass\te_logBHMass\tMeth\t_RA\t_DE\n\tMpc\t\t\t\t\tdeg\tdeg\n"
            "---\t---\t---\t---\t---\t---\t---\t---\n"
            "NGC4486\t16.7\t9.58\t0.10\t0.10\tgas\t187.70593\t+12.39112\n"
            "NGC0205\t0.7\t0.00\t4.34\t0.00\tstar\t010.09198\t+41.68530\n"
            "NGC0300\t2.2\t2.00\t3.00\t2.00\tstar\t013.72283\t-37.68439\n")  # fmt: skip
    rows = {b["navn"]: b for b in galaxy_bhs(text)}
    assert rows["M87"]["logM"] == 9.58 and not rows["M87"]["grense"]
    assert rows["NGC 205"]["grense"] and rows["NGC 205"]["logM"] == 4.34
    assert rows["NGC 300"]["grense"] and rows["NGC 300"]["logM"] == 5.0
    assert math.hypot(*rows["M87"]["p"]) == pytest.approx(16.7, rel=1e-3)


def test_mergers_and_their_kinds():
    assert kind_of(35, 30) == "BBH" and kind_of(8, 1.4) == "NSBH" and kind_of(1.46, 1.27) == "BNS"
    ev = {"GW150914-v3": {"commonName": "GW150914", "mass_1_source": 34.6, "mass_2_source": 30.0, "final_mass_source": 61.5,
          "luminosity_distance": 440, "redshift": 0.09, "chirp_mass_source": 28.6, "network_matched_filter_snr": 26,
          "catalog.shortName": "GWTC-2.1-confident"},
          "GW200105": {"commonName": "GW200105", "mass_1_source": None, "mass_2_source": None, "luminosity_distance": None}}  # fmt: skip
    m = mergers({"events": ev})
    assert m["navn"] == ["GW150914"] and m["dato"] == ["2015-09-14"] and m["type"] == ["BBH"]


# ---------- the page's physics (JavaScript), against the same numbers ----------


def run_js(script: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "svarte" / "fysikk.js").as_uri()
    code = f"import * as F from {json.dumps(url)};\n{script}"
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_s_star_positions_on_the_page_match_python():
    (s2,) = s_stars(S2_ROW)
    years = [2002.33, 2010.7, 2018.33, 2026.96, 2041.5]
    got = run_js(
        f"const s = {json.dumps(s2)}; console.log(JSON.stringify({json.dumps(years)}.map((y) => F.sStar(s, y))));"
    )
    for y, p in zip(years, got, strict=True):
        assert p == pytest.approx(kepler_position(s2, y), abs=1e-6)


def test_chirp_of_gw150914():
    r = run_js("""
      const mc = F.chirpMass(34.6, 30.0), z = 0.09;
      console.log(JSON.stringify({ mc, tau35: F.tauOf(35, mc * (1 + z)), isco: F.fIsco(64.6), ring: F.ringdown(61.5 * (1 + z)).f,
        sepIsco: F.separationAt(F.fIsco(64.6), 64.6), sepTau: F.separation(F.tauOf(F.fIsco(64.6), mc), 34.6, 30.0),
        lb: F.lookbackMyr(0.1), rad: F.radiated(34.6, 30.0, 61.5).dm }));""")
    assert r["mc"] == pytest.approx(28.0, abs=0.1)
    # From 35 Hz to the merger takes about 0.2 s (Abbott et al. 2016: "0.2 s").
    assert 0.12 < r["tau35"] < 0.25
    # The innermost stable orbit is six times G M / c^2, both ways of working it out.
    assert r["sepIsco"] == pytest.approx(6 * 64.6 * 1.476625, rel=1e-6)
    assert r["sepTau"] == pytest.approx(r["sepIsco"], rel=1e-6)
    # It rang at about 250 Hz.
    assert 230 < r["ring"] < 280
    assert r["lb"] == pytest.approx(1301, abs=3)
    assert r["rad"] == pytest.approx(3.1)


def test_exact_light_paths_round_the_hole():
    r = run_js("""
      const r0 = 1e6, out = {};
      for (const b of [20, 100, 1000]) {
        const psi = Math.asin((b * Math.sqrt(1 - 1 / r0)) / r0);
        out[b] = F.lightPath(r0, psi).end - (Math.PI - psi);
      }
      const pc = F.criticalAngle(20);
      out.inside = F.lightPath(20, pc * 0.99).end;
      out.outside = F.lightPath(20, pc * 1.01).end;
      out.closer = F.lightPath(20, pc + 1e-6).end;
      out.pc = pc;
      console.log(JSON.stringify(out));""")
    # Far from the hole the bending is 2 Rs / b plus 15 pi / 16 (Rs / b)^2 (the second order).
    for b in (20, 100, 1000):
        assert r[str(b)] == pytest.approx(2 / b + 15 * math.pi / 16 / b**2, rel=0.01)
    # Just inside the critical angle the ray falls in; just outside it winds round and escapes,
    # the more turns the closer it is.
    assert r["inside"] < 0 < r["outside"] < r["closer"]
    assert r["closer"] > 2 * math.pi
    # The shadow's edge seen from 20 Rs: sin(psi) = 27^0.5 / 2 * (1 - 1/20)^0.5 / 20.
    assert math.sin(r["pc"]) == pytest.approx(math.sqrt(27) / 2 * math.sqrt(1 - 1 / 20) / 20)
