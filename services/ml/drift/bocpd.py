"""Bayesian Online Change-Point Detection (Adams & MacKay, 2007), hand-rolled and vectorised
over mothers.

Model: observations are standardised against the mother's personal baseline, so within a segment
x_t ~ N(mu, obs_var) with unknown segment mean mu (conjugate Gaussian prior). Constant hazard H.

* The first ("baseline") segment starts with a tight prior mu ~ N(0, init_var) because the data are
  standardised by that very baseline.
* New segments start with a vague prior mu ~ N(0, new_var).
* Convention: when a change happens at t, x_t is the first observation of the new segment.

Outputs per day (N, D):
  cp_prob     P(at least one change since monitoring began) = 1 - P(run started at first obs)
  cp_adverse  the same mass restricted to segments whose posterior mean is > `adverse_mu`
              (i.e. a change in the *worse* direction)
  cp_start    day index (0-based) where the most probable post-baseline segment began, or -1
Missing days (NaN) leave the posterior unchanged.
"""
from __future__ import annotations

import numpy as np

_SQ2PI = np.sqrt(2 * np.pi)


def _npdf(x, mu, var):
    return np.exp(-0.5 * (x - mu) ** 2 / var) / (_SQ2PI * np.sqrt(var))


def bocpd_gaussian(z, hazard: float = 1 / 60, init_var: float = 1 / 7, new_var: float = 1.0,
                   obs_var: float = 1.0, adverse_mu: float = 0.3, clip: float = 8.0):
    z = np.asarray(z, dtype=float)
    if z.ndim == 1:
        z = z[None, :]
    N, D = z.shape
    R = np.zeros((N, D + 1))
    MU = np.zeros((N, D + 1))
    VAR = np.full((N, D + 1), init_var)
    R[:, 0] = 1.0
    n_obs = np.zeros(N, dtype=int)
    obs_day = np.full((N, D), -1, dtype=int)
    cp_prob = np.full((N, D), np.nan)
    cp_adv = np.full((N, D), np.nan)
    cp_start = np.full((N, D), -1, dtype=int)
    rows = np.arange(N)
    ar = np.arange(D + 1)[None, :]
    for t in range(D):
        x = z[:, t]
        ok = ~np.isnan(x)
        if ok.any():
            idx = rows[ok]
            xi = np.clip(x[ok], -clip, clip)[:, None]
            m = int(n_obs[ok].max()) + 1
            m = min(m, D)
            Ro, Mo, Vo = R[idx, :m], MU[idx, :m], VAR[idx, :m]
            lik_old = _npdf(xi, Mo, Vo + obs_var)
            lik_new = _npdf(xi[:, 0], 0.0, new_var + obs_var)
            grow = Ro * lik_old * (1 - hazard)
            cp0 = Ro.sum(1) * hazard * lik_new
            newR = np.zeros((len(idx), m + 1))
            newR[:, 1:] = grow
            newR[:, 0] = cp0
            newR /= np.maximum(newR.sum(1, keepdims=True), 1e-300)
            pv = 1.0 / (1.0 / Vo + 1.0 / obs_var)
            pm = pv * (Mo / Vo + xi / obs_var)
            nv0 = 1.0 / (1.0 / new_var + 1.0 / obs_var)
            newM = np.zeros_like(newR)
            newV = np.full_like(newR, init_var)
            newM[:, 1:], newV[:, 1:] = pm, pv
            newM[:, 0], newV[:, 0] = nv0 * xi[:, 0] / obs_var, nv0
            R[idx, : m + 1], MU[idx, : m + 1], VAR[idx, : m + 1] = newR, newM, newV
            obs_day[idx, n_obs[idx]] = t
            n_obs[idx] += 1
        started = n_obs > 0
        if started.any():
            idx = rows[started]
            n = n_obs[idx]
            full = R[idx, n]
            cp_prob[idx, t] = 1.0 - full
            post = np.where(ar < n[:, None], R[idx], 0.0)
            cp_adv[idx, t] = np.where(MU[idx] > adverse_mu, post, 0.0).sum(1)
            rmap = np.argmax(post, axis=1)
            start_k = np.clip(n - 1 - rmap, 0, D - 1)
            has = post.max(1) > 1e-6
            cp_start[idx, t] = np.where(has, obs_day[idx, start_k], -1)
    return np.clip(cp_prob, 0, 1), np.clip(cp_adv, 0, 1), cp_start
