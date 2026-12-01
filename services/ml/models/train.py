"""python -m models.train -> trains LR + LightGBM late-fusion, isotonic calibration, bootstrap bag,
tier thresholds; writes artifacts/v<ver>/model.joblib and config/thresholds.json."""
from __future__ import annotations

import json
import time

import joblib
import numpy as np

from core.settings import (ARTIFACT_DIR, COHORT_PATH, DATA_SEED, FEATURES_PATH, LABEL_HORIZON_DAYS,
                           MODEL_VERSION, SCORING_DAYS, SMOOTH_DAYS, THRESHOLDS_PATH)
from features.build import FEATURES, build_features, cohort_to_raw
from features.text import TextFeaturizer
from models.dataset import build_scoring_rows, split_mothers
from models.learners import (choose_thresholds, fit_isotonic, make_lgbm, make_lr, ppv_at, sens_at,
                             smooth_causal)

P_MIN, P_MAX = 0.01, 0.99

N_BAGS = 15


def smoothed_at_scoring(cohort, featurizer, rows_m, rm_sub, proba_fn):
    """Causal SMOOTH_DAYS-mean of daily calibrated probabilities, read off at each row's scoring day."""
    X3 = build_features(cohort_to_raw(cohort, featurizer, rows_m)).astype(float)
    N, D, F = X3.shape
    P = smooth_causal(proba_fn(X3.reshape(-1, F)).reshape(N, D), SMOOTH_DAYS)
    pos = {m: i for i, m in enumerate(rows_m)}
    return P[[pos[r] for r in rm_sub["row"].values], rm_sub["day"].values - 1]


def bootstrap_rows(rm, train_mask, rng):
    mothers = rm.loc[train_mask, "row"].unique()
    pick = rng.choice(mothers, size=len(mothers), replace=True)
    by = rm[train_mask].groupby("row").indices
    return np.concatenate([np.flatnonzero(train_mask)[by[m]] for m in pick])


def main() -> None:
    t0 = time.time()
    cohort = joblib.load(COHORT_PATH)
    meta = cohort["meta"]
    split = split_mothers(meta)
    tr_m = np.flatnonzero(split.values == "train")
    texts = sorted({t for t in cohort["text"][tr_m].ravel() if t is not None})
    featurizer = TextFeaturizer(seed=DATA_SEED).fit(texts)
    X, rm = build_scoring_rows(cohort, featurizer)
    rm["split"] = split.values[rm["row"].values]
    joblib.dump({"X": X, "rm": rm, "features": FEATURES}, FEATURES_PATH, compress=3)
    print(f"[train] features {X.shape} in {time.time()-t0:.1f}s; positive rate {rm['y'].mean():.3f}")

    y = rm["y"].values
    tr, va = (rm["split"] == "train").values, (rm["split"] == "val").values
    lgbm = make_lgbm(DATA_SEED).fit(X[tr], y[tr])
    lr = make_lr().fit(X[tr], y[tr])
    p_va = lgbm.predict_proba(X[va])[:, 1]
    p_va_lr = lr.predict_proba(X[va])[:, 1]
    iso = fit_isotonic(p_va, y[va])
    iso_lr = fit_isotonic(p_va_lr, y[va])
    va_m = np.flatnonzero(split.values == "val")
    pc = smoothed_at_scoring(cohort, featurizer, va_m, rm[va], lambda Z: np.clip(
        iso.predict(lgbm.predict_proba(Z)[:, 1]), P_MIN, P_MAX))
    pc_lr = smoothed_at_scoring(cohort, featurizer, va_m, rm[va], lambda Z: np.clip(
        iso_lr.predict(lr.predict_proba(Z)[:, 1]), P_MIN, P_MAX))
    th = choose_thresholds(pc, y[va])
    th_lr = choose_thresholds(pc_lr, y[va])
    print(f"[train] thresholds {th}; val sens@elevated={sens_at(pc, y[va], th['elevated']):.3f} "
          f"ppv@elevated={ppv_at(pc, y[va], th['elevated']):.3f}")

    rng = np.random.default_rng(DATA_SEED)
    bags = []
    for b in range(N_BAGS):
        idx = bootstrap_rows(rm, tr, rng)
        bags.append(make_lgbm(DATA_SEED + 1 + b, n_estimators=250).fit(X[idx], y[idx]))
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)
    bundle = {
        "version": MODEL_VERSION, "features": FEATURES, "featurizer": featurizer, "lgbm": lgbm, "lr": lr,
        "iso": iso, "iso_lr": iso_lr, "bags": bags, "thresholds": th, "thresholds_lr": th_lr,
        "label_horizon_days": LABEL_HORIZON_DAYS, "smooth_days": SMOOTH_DAYS, "scoring_days": SCORING_DAYS, "data_seed": DATA_SEED,
    }
    joblib.dump(bundle, ARTIFACT_DIR / "model.joblib", compress=3)
    THRESHOLDS_PATH.parent.mkdir(parents=True, exist_ok=True)
    THRESHOLDS_PATH.write_text(json.dumps({
        "modelVersion": MODEL_VERSION,
        "probability": f"mean of the last {SMOOTH_DAYS} daily isotonic-calibrated LightGBM probabilities (clipped "
                       f"0.01-0.99) that an episode is under way or starts within {LABEL_HORIZON_DAYS} days "
                       "(synthetic label)",
        "tiers": {"low": [0.0, th["watch"]], "watch": [th["watch"], th["elevated"]],
                  "elevated": [th["elevated"], th["urgent"]], "urgent": [th["urgent"], 1.0]},
        "thresholds": th,
        "operatingPoint": {
            "rule": "elevated = highest cut-off with validation sensitivity >= 0.90 for 'elevated or above'; "
                    "watch = highest cut-off with sensitivity >= 0.97; urgent = lowest cut-off above elevated "
                    "with validation PPV >= 0.80.",
            "justification": "Screening context: a missed decline is costlier than an extra ASHA/counsellor "
                             "check-in, so the elevated flag is tuned for sensitivity >= 0.90 and specificity is "
                             "reported honestly. 'urgent' is reserved for high-confidence cases. EPDS item 10 > 0 "
                             "forces tier 'urgent' as a safety floor (the web app also hard-triggers crisis flow).",
            "valSensitivityElevated": round(sens_at(pc, y[va], th["elevated"]), 4),
            "valPpvElevated": round(ppv_at(pc, y[va], th["elevated"]), 4),
            "valPpvUrgent": round(ppv_at(pc, y[va], th["urgent"]), 4),
        },
        "safetyFloor": {"epdsItem10Positive": "urgent"},
        "synthetic": True,
    }, indent=2))
    print(f"[train] done in {time.time()-t0:.1f}s -> {ARTIFACT_DIR}")


if __name__ == "__main__":
    main()
