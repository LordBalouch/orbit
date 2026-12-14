from orbit.check import problems


def meta(active=15000, total=18000, shown=2000, wiki=True):
    return {"aktive": active, "antall": total, "wiki": [{"wd": "Q1"}] if wiki else [],
            "hendelser": {"fengyun": {"navn": "Antisatellittest 2007", "vist": shown}}}  # fmt: skip


def test_a_build_like_the_live_one_passes():
    assert problems(meta(), meta()) == []
    assert problems(meta(active=14000), meta()) == []  # satellites do come down


def test_a_build_missing_much_of_what_is_live_is_stopped():
    assert len(problems(meta(active=8000, total=11000), meta())) == 2
    assert problems(meta(shown=10), meta()) == [
        "10 ruskbiter fra Antisatellittest 2007, mot 2000 nå"
    ]
    assert problems(meta(wiki=False), meta()) == ["ingen Wikidata-oppføringer"]


def test_without_the_live_data_only_the_floor_applies():
    assert problems(meta(), None) == []
    assert problems(meta(active=300), None) == ["bare 300 aktive satellitter (minst 5000)"]
