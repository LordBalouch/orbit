import datetime as dt
from urllib.parse import parse_qs, urlparse

import pytest

from orbit import jordbilde


def test_asks_for_the_whole_earth_on_one_day():
    q = parse_qs(urlparse(jordbilde.url("LAYER", dt.date(2026, 12, 15))).query)
    assert q["BBOX"] == ["-90,-180,90,180"] and q["TIME"] == ["2026-12-15"]
    assert q["WIDTH"] == ["2048"] and q["HEIGHT"] == ["1024"]


def test_refuses_an_empty_day_and_takes_the_one_before(tmp_path, monkeypatch):
    monkeypatch.setattr(jordbilde, "OUT_IMG", tmp_path / "i-gaar.jpg")
    monkeypatch.setattr(jordbilde, "OUT_META", tmp_path / "jordbilde.json")
    full = b"\xff\xd8" + b"x" * 300_000
    # Yesterday is not processed yet (a tiny image); the day before is complete.
    monkeypatch.setattr(
        jordbilde,
        "get",
        lambda u, timeout=0: full if "2026-12-14" in u else b"\xff\xd8" + b"x" * 12_000,
    )
    meta = jordbilde.fetch(dt.date(2026, 12, 16))
    assert meta["dato"] == "2026-12-14" and meta["satellitt"] == "NOAA-20"
    assert (tmp_path / "i-gaar.jpg").read_bytes() == full


def test_fails_when_no_day_is_complete(tmp_path, monkeypatch):
    monkeypatch.setattr(jordbilde, "OUT_IMG", tmp_path / "i-gaar.jpg")
    monkeypatch.setattr(jordbilde, "OUT_META", tmp_path / "jordbilde.json")
    monkeypatch.setattr(jordbilde, "get", lambda u, timeout=0: b"")
    with pytest.raises(RuntimeError):
        jordbilde.fetch(dt.date(2026, 12, 16))
    assert not (tmp_path / "i-gaar.jpg").exists()
