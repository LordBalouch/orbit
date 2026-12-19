"""Theories: the worked-out pictures in src/scripts/teorier/fysikk.js, run in Node."""

import json
import shutil
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parent.parent


def run(body: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    url = (ROOT / "src" / "scripts" / "teorier" / "fysikk.js").as_uri()
    code = f"import * as F from {json.dumps(url)};{body}"
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_the_standard_universe_is_13_8_billion_years_old_and_never_ends():
    f = run(
        "const f = F.fate({parts: [{O: 0.3111, w: 0}, {O: 0.6889, w: -1}], tMin: -16, tMax: 60});"
        "console.log(JSON.stringify({age: f.age, end: f.end}))"
    )
    # Planck 2018 gives 13.787 ± 0.020 billion years.
    assert f["age"] == pytest.approx(13.79, abs=0.05)
    assert f["end"] is None


def test_phantom_energy_ends_in_a_big_rip():
    f = run(
        "const f = F.fate({parts: [{O: 0.3111, w: 0}, {O: 0.6889, w: -1.5}], tMax: 60});"
        "console.log(JSON.stringify({end: f.end, t: f.tEnd}))"
    )
    # Caldwell et al. 2003: t_rip ≈ 2/(3|1+w| H0 √(1−Ωm)) ≈ 23 Gyr. The scale factor
    # reaches 1000 a little before the singularity.
    assert f["end"] == "rip"
    assert 21 < f["t"] < 23.5


def test_a_closed_universe_falls_back():
    f = run(
        "const f = F.fate({parts: [{O: 3, w: 0}], tMax: 80});"
        "const top = Math.max(...f.pts.map((p) => p[1]));"
        "console.log(JSON.stringify({end: f.end, t: f.tEnd, top}))"
    )
    assert f["end"] == "crunch"
    assert 35 < f["t"] < 50
    # Matter only with Ω = 3: a_max = Ω/(Ω−1) = 1.5.
    assert f["top"] == pytest.approx(1.5, abs=0.01)


def test_rotation_curves():
    v = run(
        "console.log(JSON.stringify({n: F.newton(40), m: F.mond(40), d: F.dark(40),"
        " far: F.mond(2000), M: 6e10}))"
    )
    # Far out MOND flattens at (G M a0)^(1/4).
    flat = (4.30091e-6 * v["M"] * 1.2e-10 / (1e6 / 3.0857e19)) ** 0.25
    assert v["far"] == pytest.approx(flat, rel=0.01)
    assert flat == pytest.approx(176, abs=1)
    # Without dark matter or MOND the curve falls; with either it stays high.
    assert v["n"] < 90
    assert v["m"] > 170 and v["d"] > 150


def test_flamm_and_the_hubble_values():
    z, h0 = run(
        "console.log(JSON.stringify([[F.flamm(0.5), F.flamm(1), F.flamm(2)], F.H0_MEASURED]))"
    )
    assert z == [0, 0, 2]
    early = [m for m in h0 if m["early"]]
    late = [m for m in h0 if not m["early"]]
    # The tension: SH0ES lies more than 4 σ above Planck.
    planck = next(m for m in early if m["key"] == "planck")
    shoes = next(m for m in late if m["key"] == "shoes")
    gap = (shoes["value"] - planck["value"]) / (planck["err"] ** 2 + shoes["err"] ** 2) ** 0.5
    assert gap > 4
