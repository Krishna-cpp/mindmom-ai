"""Load a versioned artifact and produce ScoreResponse-shaped dicts.

Probability = causal mean of the last SMOOTH_DAYS (3) daily calibrated probabilities - this damps
day-to-day flicker of the tier. Thresholds were chosen on validation using the same smoothing.

Confidence band (ciLow/ciHigh): 5th-95th percentile of the isotonic-calibrated predictions of 15
LightGBM models trained on bootstrap resamples of training MOTHERS (model uncertainty), always
containing the point estimate, then widened by a data-sufficiency term
    extra = 0.30 * (1 - sufficiency),  sufficiency = 0.7*min(1, checkIns/14) + 0.3*min(1, EPDS/2)
so a new mother with 2 check-ins gets a wide band. This is a heuristic uncertainty band, NOT a
calibrated predictive interval.
"""
from __future__ import annotations

import math
from pathlib import Path

import joblib
import numpy as np
import shap

from core.settings import ARTIFACT_DIR
from drift.state import aux_at, drift_state
from explain.shap_explain import explanations, shap_matrix
from features.build import FEATURES, build_features
from core.settings import SMOOTH_DAYS
from models.learners import smooth_causal, tier_of

FI = {n: i for i, n in enumerate(FEATURES)}
P_MIN, P_MAX = 0.01, 0.99


class Predictor:
    def __init__(self, path: Path | str = ARTIFACT_DIR / "model.joblib"):
        self.b = joblib.load(path)
        assert self.b["features"] == FEATURES, "artifact feature list does not match code"
        self.version = self.b["version"]
        self.th = self.b["thresholds"]
        self.featurizer = self.b["featurizer"]
        self.explainer = shap.TreeExplainer(self.b["lgbm"])

    # ---- core ----
    def proba(self, X2: np.ndarray) -> np.ndarray:
        # clipped to [0.01, 0.99]: isotonic steps can hit exactly 0/1, which overstates certainty
        return np.clip(self.b["iso"].predict(self.b["lgbm"].predict_proba(X2)[:, 1]), P_MIN, P_MAX)

    def proba_lr(self, X2: np.ndarray) -> np.ndarray:
        return self.b["iso_lr"].predict(self.b["lr"].predict_proba(X2)[:, 1])

    def band(self, X2: np.ndarray, p: np.ndarray):
        bag = np.clip(np.stack([self.b["iso"].predict(m.predict_proba(X2)[:, 1]) for m in self.b["bags"]], 1),
                      P_MIN, P_MAX)
        lo, hi = np.percentile(bag, 5, axis=1), np.percentile(bag, 95, axis=1)
        n_chk = np.nan_to_num(X2[:, FI["eng_n_total"]])
        n_ep = np.nan_to_num(X2[:, FI["epds_n"]])
        suff = 0.7 * np.minimum(1, n_chk / 14) + 0.3 * np.minimum(1, n_ep / 2)
        extra = 0.30 * (1 - suff)
        return np.clip(np.minimum(lo, p) - extra, 0, 1), np.clip(np.maximum(hi, p) + extra, 0, 1)

    def tier(self, p: float, x_row: np.ndarray) -> str:
        t = tier_of(p, self.th)
        i10 = x_row[FI["epds_i10"]]
        if not math.isnan(i10) and i10 > 0:          # safety floor
            t = "urgent"
        return t

    # ---- public ----
    def score_days(self, raw: dict, dates: list, pseudo_id: str, day_idx: list[int] | None = None,
                   explain: bool = True) -> list[dict]:
        """Score one mother (raw N=1) at the given day indices (default: last day)."""
        X, aux = build_features(raw, return_aux=True)
        D = X.shape[1]
        day_idx = [D - 1] if day_idx is None else list(day_idx)
        X2 = X[0, day_idx, :].astype(float)
        p_daily = self.proba(X[0].astype(float))                      # every day up to the last
        p = smooth_causal(p_daily[None, :], SMOOTH_DAYS)[0, day_idx]   # tiers use the 3-day causal mean
        lo, hi = self.band(X2, p)
        sv = shap_matrix(self.explainer, X2) if explain else None
        out = []
        for j, t in enumerate(day_idx):
            aux_t = aux_at(aux, t)
            out.append({
                "pseudoId": pseudo_id,
                "probability": round(float(p[j]), 4),
                "ciLow": round(float(lo[j]), 4),
                "ciHigh": round(float(hi[j]), 4),
                "tier": self.tier(float(p[j]), X2[j]),
                "modelVersion": self.version,
                "explanations": explanations(sv[j], X2[j], aux_t, dates) if explain else [],
                "drift": drift_state(aux, t, dates),
                "synthetic": True,
            })
        return out
