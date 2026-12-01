import json

import pytest

from core.settings import EPDS_CUTOFF, PERSONAS_PATH
from personas.build import PERSONAS, checks, score_persona, simulate


def test_meera_money_shot(predictor):
    """Meera is flagged elevated >= 7 days BEFORE her weekly EPDS first reaches 13 (fixed seed)."""
    res = score_persona("meera", predictor, explain=False)
    fe, e13 = res["first_elevated_day"], res["epds13_day"]
    assert fe is not None and e13 is not None
    assert e13 - fe >= 7, (fe, e13)
    assert fe >= 18                                  # not flagged before her decline begins
    assert all(t >= 2 for t in res["tiers"][fe + 2:])


def test_ananya_stays_low(predictor):
    res = score_persona("ananya", predictor, explain=False)
    assert max(res["tiers"][13:]) <= 1 and res["first_elevated_day"] is None


def test_lakshmi_crisis_day(predictor):
    cd = PERSONAS["lakshmi"]["crisis_day"]
    sim = simulate("lakshmi")
    assert sim["obs"]["epds"][cd - 1, 9] > 0
    assert "better off without me" in sim["obs"]["text"][cd - 1]
    res = score_persona("lakshmi", predictor, sim, explain=False)
    assert res["tiers"][cd - 1] == 3
    assert checks("lakshmi", res)


def test_personas_json_written_and_consistent():
    if not PERSONAS_PATH.exists():
        pytest.skip("personas.json missing - run `make personas`")
    d = json.loads(PERSONAS_PATH.read_text(encoding="utf-8"))
    assert set(d["personas"]) == {"ananya", "meera", "lakshmi"} and d["synthetic"] is True
    m = d["personas"]["meera"]
    assert len(m["days"]) == 56 and m["summary"]["leadDays"] >= 7
    totals = [x["epds"]["total"] for x in m["days"] if x["epds"]]
    assert max(totals) >= EPDS_CUTOFF
    for p in d["personas"].values():
        for day in p["days"]:
            s = day["score"]
            assert s["synthetic"] is True and 0 <= s["ciLow"] <= s["probability"] <= s["ciHigh"] <= 1
            for e in s["explanations"]:
                assert "diagnos" not in e["text"].lower()
