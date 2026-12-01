"""Model factories, calibration and threshold selection."""
from __future__ import annotations

import numpy as np
from lightgbm import LGBMClassifier
from sklearn.impute import SimpleImputer
from sklearn.isotonic import IsotonicRegression
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

LGBM_PARAMS = dict(objective="binary", n_estimators=400, learning_rate=0.04, num_leaves=31,
                   min_child_samples=40, subsample=0.8, subsample_freq=1, colsample_bytree=0.7,
                   reg_lambda=1.0, verbose=-1, n_jobs=4, deterministic=True, force_row_wise=True)


def make_lgbm(seed: int, **kw) -> LGBMClassifier:
    return LGBMClassifier(random_state=seed, **{**LGBM_PARAMS, **kw})


def make_lr() -> object:
    # Missing-value indicators let the linear model learn "no voice", "no wearable", etc.
    return make_pipeline(SimpleImputer(strategy="median", add_indicator=True, keep_empty_features=True),
                         StandardScaler(), LogisticRegression(C=0.1, max_iter=3000))


def fit_isotonic(p_raw: np.ndarray, y: np.ndarray) -> IsotonicRegression:
    iso = IsotonicRegression(y_min=0.0, y_max=1.0, out_of_bounds="clip", increasing=True)
    iso.fit(p_raw, y)
    return iso


def sens_at(p, y, t):
    pos = y == 1
    return float((p[pos] >= t).mean()) if pos.any() else float("nan")


def ppv_at(p, y, t):
    f = p >= t
    return float(y[f].mean()) if f.any() else float("nan")


def choose_thresholds(p: np.ndarray, y: np.ndarray, sens_elevated: float = 0.90, sens_watch: float = 0.97,
                      ppv_urgent: float = 0.80) -> dict:
    """Pick tier cut-offs on (calibrated) validation probabilities.

    elevated: the HIGHEST cut-off whose sensitivity for 'elevated or above' is >= sens_elevated.
    watch:    the highest cut-off with sensitivity >= sens_watch (capped below elevated).
    urgent:   the lowest cut-off above elevated whose PPV >= ppv_urgent (fallback 0.85).
    """
    cands = np.unique(np.round(p, 6))
    cands = np.sort(cands)[::-1]

    def highest_with_sens(target):
        for t in cands:
            if sens_at(p, y, t) >= target:
                return float(t)
        return float(cands[-1])

    t_el = highest_with_sens(sens_elevated)
    t_w = min(highest_with_sens(sens_watch), t_el * 0.999)
    t_u = None
    for t in sorted(cands):
        if t > t_el and ppv_at(p, y, t) >= ppv_urgent and (p >= t).sum() >= 20:
            t_u = float(t)
            break
    if t_u is None:
        t_u = max(0.85, t_el + 1e-3)
    return {"watch": round(t_w, 6), "elevated": round(t_el, 6), "urgent": round(t_u, 6)}


def tier_of(p: float, th: dict) -> str:
    if p >= th["urgent"]:
        return "urgent"
    if p >= th["elevated"]:
        return "elevated"
    if p >= th["watch"]:
        return "watch"
    return "low"


TIER_ORDER = {"low": 0, "watch": 1, "elevated": 2, "urgent": 3}


def tiers_vec(p: np.ndarray, th: dict) -> np.ndarray:
    out = np.zeros(len(p), dtype=int)
    out[p >= th["watch"]] = 1
    out[p >= th["elevated"]] = 2
    out[p >= th["urgent"]] = 3
    return out


def smooth_causal(P: np.ndarray, w: int) -> np.ndarray:
    """Causal trailing mean over the last w days along axis 1 (fewer at the start)."""
    cs = np.cumsum(P, axis=1)
    out = cs.copy()
    out[:, w:] = cs[:, w:] - cs[:, :-w]
    n = np.minimum(np.arange(1, P.shape[1] + 1), w)
    return out / n[None, :]
