import re
from datetime import date, timedelta

import numpy as np

from features.build import FEATURES, cohort_to_raw, empty_raw
from synth.generator import simulate_cohort

ENUM = {"epds", "anxiety", "mood", "sleep", "energy", "language", "voice", "wearable", "drift", "engagement"}
INTERNAL = set(FEATURES) | {"drift_", "txt_", "vox_", "wear_", "eng_", "rat_", "epds_", "lex_", "emb", "cusum",
                            "bocpd", "shap", "wsleep", "whrv", "wsteps", "wrhr"}


def test_explanations_plain_language(predictor):
    c = simulate_cohort(40, 99, 84)
    raw_all = cohort_to_raw(c, predictor.featurizer)
    dates = [date(2026, 1, 1) + timedelta(days=i) for i in range(84)]
    n_checked = 0
    for i in range(40):
        raw = {k: v[i:i + 1] for k, v in raw_all.items()}
        for s in predictor.score_days(raw, dates, f"t{i}", day_idx=[13, 40, 83]):
            assert 1 <= len(s["explanations"]) <= 5
            for e in s["explanations"]:
                n_checked += 1
                t = e["text"]
                assert e["signal"] in ENUM and e["direction"] in ("raises", "lowers")
                assert "diagnos" not in t.lower()
                assert not any(tok in t for tok in INTERNAL), t
                assert not re.search(r"\b[a-z]+_[a-z0-9_]+\b", t), t
                assert "nan" not in t.lower().split()
    assert n_checked > 100


def test_explanation_uses_values(predictor):
    """A mother with a clear mood drop gets a baseline-relative sentence with a percentage."""
    D = 40
    raw = empty_raw(1, D)
    raw["checkin"][0] = True
    for k in ("mood", "sleep", "energy"):
        raw[k][0] = np.r_[np.full(20, 4.0), np.full(20, 2.0)]
    dates = [date(2026, 1, 1) + timedelta(days=i) for i in range(D)]
    s = predictor.score_days(raw, dates, "x")[0]
    texts = " ".join(e["text"] for e in s["explanations"])
    assert "%" in texts and "baseline" in texts
    assert s["drift"]["drifting"] is True
