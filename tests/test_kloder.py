"""The surface maps of the globes on level 2: every map named in src/scripts/sol/main.js exists,
is an equirectangular picture (twice as wide as high), and is credited in the README."""

import re
import struct
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MAIN = (ROOT / "src" / "scripts" / "sol" / "main.js").read_text(encoding="utf-8")
MAPS = ROOT / "public" / "img" / "kloder"


def jpeg_size(path: Path):
    data = path.read_bytes()
    k = 2
    while k < len(data):
        if data[k] != 0xFF:
            k += 1
            continue
        marker = data[k + 1]
        if marker in (0xC0, 0xC1, 0xC2):
            h, w = struct.unpack(">HH", data[k + 5 : k + 9])
            return w, h
        k += 2 + struct.unpack(">H", data[k + 2 : k + 4])[0]
    raise ValueError(f"no size in {path}")


def named_maps():
    block = MAIN[MAIN.index("const MAP = {") : MAIN.index("const UNSEEN")]
    return re.findall(r'(\w+|"[^"]+"|Månen): \{ f: "([^"]+)"', block)


def test_every_map_exists_and_is_two_to_one():
    maps = named_maps()
    # 8 planets, 21 moons and Pluto
    assert len(maps) == 30
    for name, f in maps:
        path = (MAPS / f"{f}.jpg").resolve()
        assert path.exists(), name
        w, h = jpeg_size(path)
        assert w == 2 * h, (name, w, h)
        assert w >= 720, (name, w)


def test_the_ring_and_the_credits():
    assert (MAPS / "saturn-ring.png").exists()
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    for source in ("Solar System Scope", "USGS Astrogeology", "DLR"):
        assert source in readme
