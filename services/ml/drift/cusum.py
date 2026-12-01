"""One-sided (upper) CUSUM on standardised, direction-aligned observations (Page, 1954)."""
from __future__ import annotations

import numpy as np


def cusum_upper(z: np.ndarray, k: float = 0.5, cap: float = 50.0) -> np.ndarray:
    """S_t = max(0, S_{t-1} + z_t - k) on observed days; carried forward on missing days.

    z: (N, D) standardised deviations where positive = adverse direction; NaN = no observation
    (or baseline not yet established). Returns (N, D), NaN before the first valid observation.
    """
    z = np.asarray(z, dtype=float)
    if z.ndim == 1:
        z = z[None, :]
    N, D = z.shape
    out = np.full((N, D), np.nan)
    S = np.zeros(N)
    started = np.zeros(N, bool)
    for t in range(D):
        zt = z[:, t]
        ok = ~np.isnan(zt)
        S = np.where(ok, np.minimum(np.maximum(0.0, S + np.nan_to_num(zt) - k), cap), S)
        started |= ok
        out[:, t] = np.where(started, S, np.nan)
    return out
