"""Causal personal baselines and rolling statistics, vectorised over mothers.

All functions take arrays shaped (N, D) (mothers x days) with NaN for missing observations and
only use information up to and including day t when producing the value for day t.
"""
from __future__ import annotations

import numpy as np


def _shift(a: np.ndarray, w: int) -> np.ndarray:
    """Shift right along axis 1 by w, padding with zeros (for windowed cumulative sums)."""
    out = np.zeros_like(a)
    if w < a.shape[1]:
        out[:, w:] = a[:, :-w]
    return out


def rolling_mean(x: np.ndarray, w: int) -> tuple[np.ndarray, np.ndarray]:
    """Trailing-window mean over observed values (window = last w days incl. today) and count."""
    obs = ~np.isnan(x)
    v = np.where(obs, x, 0.0)
    cs, cc = np.cumsum(v, 1), np.cumsum(obs, 1)
    s, n = cs - _shift(cs, w), cc - _shift(cc, w)
    with np.errstate(invalid="ignore", divide="ignore"):
        m = np.where(n > 0, s / np.maximum(n, 1), np.nan)
    return m, n


def rolling_slope(x: np.ndarray, w: int, min_n: int = 4) -> np.ndarray:
    """Least-squares slope (units/day) over observed values in the trailing w-day window."""
    N, D = x.shape
    obs = ~np.isnan(x)
    tt = np.broadcast_to(np.arange(D, dtype=float), (N, D))
    v = np.where(obs, x, 0.0)
    t = np.where(obs, tt, 0.0)
    sums = {}
    for k, a in {"n": obs.astype(float), "x": t, "y": v, "xy": t * v, "xx": t * t}.items():
        c = np.cumsum(a, 1)
        sums[k] = c - _shift(c, w)
    n = sums["n"]
    den = n * sums["xx"] - sums["x"] ** 2
    with np.errstate(invalid="ignore", divide="ignore"):
        sl = (n * sums["xy"] - sums["x"] * sums["y"]) / den
    return np.where((n >= min_n) & (den > 1e-9), sl, np.nan)


def personal_baseline(x: np.ndarray, n_base: int = 7, pop_sd: float = 1.0, k_shrink: float = 5.0,
                      min_obs: int | None = None):
    """Per-mother baseline from her first `n_base` observed values (causal).

    Returns (mean, sd_eff, n_used, established), each (N, D). sd_eff is an empirical-Bayes shrinkage
    of her baseline SD toward the population SD: sqrt((n*sd^2 + k*pop_sd^2)/(n+k)) - this avoids
    exploding z-scores for mothers whose first week happened to be unusually flat.
    `established` is True from the day her n_base-th observation arrives.
    """
    min_obs = n_base if min_obs is None else min_obs
    obs = ~np.isnan(x)
    cc = np.cumsum(obs, 1)
    inb = obs & (cc <= n_base)
    v = np.where(inb, x, 0.0)
    bs, bq, bn = np.cumsum(v, 1), np.cumsum(v * v, 1), np.cumsum(inb, 1).astype(float)
    with np.errstate(invalid="ignore", divide="ignore"):
        mean = bs / bn
        var = np.maximum(bq / bn - mean ** 2, 0.0)
    var = np.nan_to_num(var)
    sd = np.sqrt((bn * var + k_shrink * pop_sd ** 2) / (bn + k_shrink))
    est = bn >= min_obs
    mean = np.where(bn > 0, mean, np.nan)
    return mean, sd, bn.astype(int), est


def sustained_days(z: np.ndarray, thr: float = 1.0) -> np.ndarray:
    """Number of consecutive days (ending today) with z >= thr. A missing day (NaN z) neither
    extends nor breaks the run when the previous rolling value carried over; we treat NaN as a break."""
    N, D = z.shape
    out = np.zeros((N, D), dtype=int)
    run = np.zeros(N, dtype=int)
    for t in range(D):
        hit = np.nan_to_num(z[:, t], nan=-np.inf) >= thr
        run = np.where(hit, run + 1, 0)
        out[:, t] = run
    return out
