"""SHAP TreeExplainer -> per-signal grouped contributions -> plain-language explanations."""
from __future__ import annotations

import warnings

import numpy as np

from explain.templates import render
from features.build import FEATURES, explain_signal

GROUP_OF = np.array([explain_signal(n) for n in FEATURES])
GROUPS = sorted(set(GROUP_OF))


def shap_matrix(explainer, X2: np.ndarray) -> np.ndarray:
    with warnings.catch_warnings():
        warnings.simplefilter("ignore")
        sv = explainer.shap_values(X2)
    if isinstance(sv, list):          # older shap returns [neg, pos]
        sv = sv[1]
    sv = np.asarray(sv)
    if sv.ndim == 3:
        sv = sv[..., 1]
    return sv


def grouped(sv_row: np.ndarray) -> dict[str, float]:
    return {g: float(sv_row[GROUP_OF == g].sum()) for g in GROUPS}


def explanations(sv_row: np.ndarray, x_row: np.ndarray, aux_t: dict, dates: list, k_max: int = 5,
                 min_abs: float = 0.05) -> list[dict]:
    g = grouped(sv_row)
    f = {n: float(v) for n, v in zip(FEATURES, x_row)}
    order = sorted(g.items(), key=lambda kv: -abs(kv[1]))
    picked = [(s, w) for s, w in order if abs(w) >= min_abs][:k_max]
    if len(picked) < 3:
        picked = [(s, w) for s, w in order if abs(w) > 1e-4][:3]
    out = []
    for s, w in order:
        if len(out) >= len(picked):
            break
        if abs(w) <= 1e-4:
            continue
        raises = w > 0
        text = render(str(s), raises, f, aux_t, dates)
        if text is None:
            continue
        out.append({"signal": str(s), "direction": "raises" if raises else "lowers", "weight": round(w, 4),
                    "text": text})
    return out
