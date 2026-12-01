"""Scoring-point dataset assembly from the synthetic cohort.

Design (documented in the eval report):
* Split BY MOTHER, 60/20/20 train/val/test, stratified on the mother-level episode label.
* Each mother contributes one row per scoring day in SCORING_DAYS (14, 21, ..., 84).
* Label y(m, t) = 1 if mother m's latent episode onset <= min(t + LABEL_HORIZON_DAYS, 84), i.e. the
  episode is already under way or begins within the next week (LABEL_HORIZON_DAYS=7) of the
  12-week window. (Horizon 7 chosen after comparing 0/7/14/28: at 14-28 days many positives are not yet
  observable, forcing a very low threshold and ~96% of healthy mothers flagged at least once when scored
  daily; at 0 days the task is near-trivial on synthetic data.)
  Rows where the episode is already under way are kept (the model must keep flagging them), but we
  also report metrics on the "not yet detected" subset: rows with no EPDS >= 13 on or before t.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

from core.settings import DATA_SEED, LABEL_HORIZON_DAYS, N_DAYS, SCORING_DAYS
from features.build import FEATURES, build_features, cohort_to_raw


def split_mothers(meta: pd.DataFrame, seed: int = DATA_SEED) -> pd.Series:
    idx = meta.index.values
    y = meta["label_ep84"].values
    tr, rest = train_test_split(idx, test_size=0.4, stratify=y, random_state=seed)
    va, te = train_test_split(rest, test_size=0.5, stratify=y[rest], random_state=seed)
    split = pd.Series("train", index=meta.index)
    split[va] = "val"
    split[te] = "test"
    return split


def labels_for(onset: np.ndarray, days: np.ndarray, horizon: int = LABEL_HORIZON_DAYS,
               last_day: int = N_DAYS) -> np.ndarray:
    on = np.asarray(onset)
    return ((on > 0) & (on <= np.minimum(np.asarray(days) + horizon, last_day))).astype(int)


def build_scoring_rows(cohort: dict, featurizer, rows: np.ndarray | None = None,
                       days=SCORING_DAYS, chunk: int = 1000, horizon: int = LABEL_HORIZON_DAYS):
    """Compute features for the given mothers and return (X rows, row-meta DataFrame)."""
    meta = cohort["meta"]
    rows = np.arange(len(meta)) if rows is None else np.asarray(rows)
    Xs, metas = [], []
    di = np.asarray(days) - 1
    for s in range(0, len(rows), chunk):
        r = rows[s: s + chunk]
        X = build_features(cohort_to_raw(cohort, featurizer, r))
        Xs.append(X[:, di, :].reshape(-1, X.shape[2]))
        m = meta.iloc[r]
        rep = m.loc[m.index.repeat(len(di))].reset_index(drop=True)
        rep["day"] = np.tile(np.asarray(days), len(r))
        rep["row"] = np.repeat(r, len(di))
        metas.append(rep)
    X = np.concatenate(Xs)
    rm = pd.concat(metas, ignore_index=True)
    rm["y"] = labels_for(rm["onset_day"].values, rm["day"].values, horizon)
    ge13 = X[:, FEATURES.index("epds_ge13_ever")]
    rm["pre_detection"] = ~(np.nan_to_num(ge13) >= 1)
    return X, rm
