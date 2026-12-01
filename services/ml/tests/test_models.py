import json

import numpy as np

from core.settings import THRESHOLDS_PATH
from features.build import FEATURES
from models.learners import choose_thresholds, fit_isotonic, smooth_causal, tier_of


def test_isotonic_is_monotonic(predictor):
    grid = np.linspace(0, 1, 501)
    for iso in (predictor.b["iso"], predictor.b["iso_lr"]):
        out = iso.predict(grid)
        assert np.all(np.diff(out) >= -1e-12)
        assert out.min() >= 0 and out.max() <= 1


def test_isotonic_fit_monotonic_synthetic():
    rng = np.random.default_rng(0)
    p = rng.random(2000)
    y = (rng.random(2000) < p).astype(int)
    out = fit_isotonic(p, y).predict(np.sort(p))
    assert np.all(np.diff(out) >= 0)


def test_thresholds_ordered_and_persisted(predictor):
    th = predictor.th
    assert 0 < th["watch"] < th["elevated"] < th["urgent"] < 1
    cfg = json.loads(THRESHOLDS_PATH.read_text())
    assert cfg["thresholds"] == th
    assert cfg["operatingPoint"]["valSensitivityElevated"] >= 0.90
    assert tier_of(th["elevated"], th) == "elevated" and tier_of(0.0, th) == "low"


def test_choose_thresholds_meets_sensitivity():
    rng = np.random.default_rng(1)
    y = (rng.random(5000) < 0.2).astype(int)
    p = np.clip(0.2 + 0.4 * y + rng.normal(0, 0.2, 5000), 0, 1)
    th = choose_thresholds(p, y)
    assert (p[y == 1] >= th["elevated"]).mean() >= 0.90


def test_smoothing_is_causal_mean():
    P = np.array([[0.0, 0.3, 0.6, 0.9]])
    np.testing.assert_allclose(smooth_causal(P, 3), [[0.0, 0.15, 0.3, 0.6]])


def test_artifact_features_match_code(predictor):
    assert predictor.b["features"] == FEATURES
