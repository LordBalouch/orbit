"""The landing sites on the Moon (level 2): the list in src/scripts/sol/landinger.js, run in node,
and the sharper map of the Moon that is fetched up close."""

import json
import math
import shutil
import struct
import subprocess
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[1]
JS = ROOT / "src" / "scripts" / "sol" / "landinger.js"


def run_js(script: str):
    if not shutil.which("node"):
        pytest.skip("node is not installed")
    code = f'import {{ LANDINGS, local, distanceKm }} from "{JS.as_uri()}";\n{script}'
    out = subprocess.run(
        ["node", "--input-type=module"], input=code, capture_output=True, text=True, check=True
    )
    return json.loads(out.stdout)


def test_landings_are_complete_and_in_order():
    sites = run_js("console.log(JSON.stringify(LANDINGS));")
    assert len(sites) >= 20
    assert len({s["id"] for s in sites}) == len(sites)
    dates = [s["date"] for s in sites]
    assert dates == sorted(dates)
    for s in sites:
        assert -90 <= s["lat"] <= 90 and -180 <= s["lon"] <= 180
        assert s["kind"] in ("crew", "robot")
        for key in ("who", "place", "text"):
            assert len(s[key]) == 2 and all(s[key]), (s["id"], key)
    crew = [s for s in sites if s["kind"] == "crew"]
    # Six Apollo landings, twelve people on the surface.
    assert [s["name"] for s in crew] == [f"Apollo {n}" for n in (11, 12, 14, 15, 16, 17)]
    # The far side: only Chang'e 4 and 6 have landed there (longitude beyond ±90°).
    far = {s["id"] for s in sites if abs(s["lon"]) > 90}
    assert far == {"change-4", "change-6"}


def test_points_and_distances_on_the_globe():
    got = run_js("""const a = LANDINGS.find((l) => l.id === "apollo-11"), b = LANDINGS.find((l) => l.id === "apollo-12");
console.log(JSON.stringify({ zero: local(0, 0), north: local(90, 0), east: local(0, 90), d: distanceKm(a, b), a, b }));""")
    # Longitude 0 (facing Earth) on x, north on y, east on -z: as the globes on level 2 are built.
    assert got["zero"] == pytest.approx([1, 0, 0], abs=1e-12)
    assert got["north"] == pytest.approx([0, 1, 0], abs=1e-12)
    assert got["east"] == pytest.approx([0, 0, -1], abs=1e-12)
    a, b = got["a"], got["b"]
    p1, p2, dl = math.radians(a["lat"]), math.radians(b["lat"]), math.radians(b["lon"] - a["lon"])
    hav = math.sin((p2 - p1) / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    assert got["d"] == pytest.approx(2 * 1737.4 * math.asin(math.sqrt(hav)), rel=1e-9)
    assert 1400 < got["d"] < 1500  # Apollo 11 to Apollo 12: about 1,450 km


def jpeg_size(path: Path):
    data = path.read_bytes()
    i = 2
    while i < len(data):
        marker, length = data[i + 1], struct.unpack(">H", data[i + 2 : i + 4])[0]
        if marker in (0xC0, 0xC2):
            h, w = struct.unpack(">HH", data[i + 5 : i + 9])
            return w, h
        i += 2 + length
    return None


def test_the_sharper_moon_map_is_there():
    path = ROOT / "public" / "img" / "kloder" / "maanen-4k.jpg"
    assert jpeg_size(path) == (4096, 2048)
    assert path.stat().st_size < 6_000_000
    assert 'hi: "maanen-4k"' in (ROOT / "src" / "scripts" / "sol" / "main.js").read_text()
