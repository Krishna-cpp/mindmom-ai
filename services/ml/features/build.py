"""Causal per-day feature construction, vectorised over mothers.

Single code path for training (synthetic cohort tensors) and serving (API records -> N=1 tensors):
`build_features(raw)` returns X (N, D, F) where row [i, t] only uses data up to day t, so the
API simply scores the last day.

Raw tensor dict ("raw"):
  checkin (N,D) bool, mood/sleep/energy (N,D) float (NaN missing),
  textf (N,D,len(TEXT_FEATURES)), prosody (N,D,len(PROSODY_FIELDS)),
  wearable (N,D,len(WEARABLE_FIELDS)), epds (N,D,10)
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np

from core.settings import BASELINE_OBS
from drift.baseline import personal_baseline, rolling_mean, rolling_slope, sustained_days
from drift.bocpd import bocpd_gaussian
from drift.cusum import cusum_upper
from features.text import CATEGORIES, N_EMB, TEXT_FEATURES
from synth.generator import EPDS_ANX_IDX, PROSODY_FIELDS, WEARABLE_FIELDS

PI = {f: i for i, f in enumerate(PROSODY_FIELDS)}
WI = {f: i for i, f in enumerate(WEARABLE_FIELDS)}
TI = {f: i for i, f in enumerate(TEXT_FEATURES)}


@dataclass(frozen=True)
class SignalSpec:
    name: str          # internal drift signal id
    direction: float   # +1: higher is worse, -1: lower is worse
    pop_sd: float      # population within-person SD used for baseline shrinkage
    window: int        # rolling window (days) for the level / z-score
    n_base: int        # observations forming the personal baseline
    explain: str       # Explanation.signal it maps to


SIGNALS = [
    SignalSpec("mood", -1, 0.8, 7, BASELINE_OBS, "mood"),
    SignalSpec("sleep", -1, 0.85, 7, BASELINE_OBS, "sleep"),
    SignalSpec("energy", -1, 0.85, 7, BASELINE_OBS, "energy"),
    SignalSpec("language", +1, 0.9, 14, 5, "language"),
    SignalSpec("voice", +1, 0.7, 14, 5, "voice"),
    SignalSpec("wsleep", -1, 0.75, 7, BASELINE_OBS, "wearable"),
    SignalSpec("whrv", -1, 5.5, 7, BASELINE_OBS, "wearable"),
    SignalSpec("wsteps", -1, 1000.0, 7, BASELINE_OBS, "wearable"),
    SignalSpec("wrhr", +1, 2.7, 7, BASELINE_OBS, "wearable"),
]
SIG = {s.name: s for s in SIGNALS}
DRIFT_STATS = ["z", "slope", "cusum", "cp", "sus"]
VOICE_LEVELS = {"pitchStdHz": "pitchstd", "pitchRangeSemitones": "pitchrange", "pauseRatio": "pause",
                "speechRateProxy": "rate", "energyStdDb": "energystd", "pitchMeanHz": "pitchmean",
                "voicedRatio": "voiced"}
WEAR_LEVELS = {"sleepHours": "sleephours", "sleepEfficiency": "efficiency", "restingHr": "resthr",
               "hrvRmssd": "hrv", "steps": "steps"}


def voice_flatness(P: np.ndarray) -> np.ndarray:
    """Per-recording 'flatness' composite (higher = flatter / slower / more pausing).
    Scaled by approximate between-recording SDs; the personal baseline removes speaker offsets."""
    with np.errstate(invalid="ignore"):
        return (-P[..., PI["pitchStdHz"]] / 7.0 - P[..., PI["pitchRangeSemitones"]] / 2.2
                + P[..., PI["pauseRatio"]] / 0.06 - P[..., PI["speechRateProxy"]] / 0.5
                - P[..., PI["energyStdDb"]] / 1.8) / 5.0 * 2.0


def signal_series(raw: dict) -> dict[str, np.ndarray]:
    W = raw["wearable"]
    return {
        "mood": raw["mood"], "sleep": raw["sleep"], "energy": raw["energy"],
        "language": raw["textf"][..., TI["neg_score"]],
        "voice": voice_flatness(raw["prosody"]),
        "wsleep": W[..., WI["sleepHours"]], "whrv": W[..., WI["hrvRmssd"]],
        "wsteps": W[..., WI["steps"]], "wrhr": W[..., WI["restingHr"]],
    }


def _ffill_index(done: np.ndarray) -> np.ndarray:
    N, D = done.shape
    idx = np.where(done, np.arange(D)[None, :], -1)
    return np.maximum.accumulate(idx, axis=1)


def _gather(a: np.ndarray, idx: np.ndarray) -> np.ndarray:
    """a (N,D,...) gathered at per-(n,t) day index idx (N,D); -1 -> NaN."""
    N, D = idx.shape
    safe = np.clip(idx, 0, None)
    out = a[np.arange(N)[:, None], safe].astype(float)
    bad = idx < 0
    out[bad] = np.nan
    return out


def drift_signal(x: np.ndarray, spec: SignalSpec) -> dict[str, np.ndarray]:
    """Baseline-deviation features for one signal: z, slope, CUSUM, BOCPD, sustained days."""
    obs = ~np.isnan(x)
    bmean, bsd, bn, est = personal_baseline(x, spec.n_base, spec.pop_sd)
    cc = np.cumsum(obs, 1)
    post = obs & (cc > spec.n_base)                  # observations after the baseline window
    with np.errstate(invalid="ignore"):
        zobs = np.where(post, spec.direction * (x - bmean) / bsd, np.nan)
        lvl, nwin = rolling_mean(x, spec.window)
        z = np.where(est, spec.direction * (lvl - bmean) / bsd, np.nan)
        slope = rolling_slope(x, 14) * 14.0 * spec.direction / bsd
    slope = np.where(est, slope, np.nan)
    cus = cusum_upper(zobs)
    _, cp_adv, cp_start = bocpd_gaussian(zobs)
    sus = sustained_days(z, 1.0).astype(float)
    sus[~est] = np.nan
    return {"z": z, "slope": slope, "cusum": cus, "cp": cp_adv, "sus": sus, "level": lvl, "nwin": nwin,
            "base_mean": np.where(est, bmean, np.nan), "base_sd": np.where(est, bsd, np.nan),
            "base_n": bn, "cp_start": cp_start, "raw": x}


def feature_names() -> list[str]:
    names = ["epds_total", "epds_anx", "epds_delta", "epds_anx_delta", "epds_max", "epds_n",
             "epds_days_since", "epds_ge13_ever"] + [f"epds_i{k}" for k in range(1, 11)]
    names += ["rat_mood_7", "rat_sleep_7", "rat_energy_7", "rat_mood_3"]
    names += ["eng_rate14", "eng_days_since", "eng_n_total", "eng_ratio", "eng_text_rate14", "eng_voice_n14"]
    names += [f"txt_{c}_14" for c in CATEGORIES] + ["txt_sentiment_14", "txt_neg_14"]
    names += [f"txt_emb{i}_14" for i in range(N_EMB)]
    names += [f"vox_{v}_14" for v in VOICE_LEVELS.values()]
    names += [f"wear_{v}_7" for v in WEAR_LEVELS.values()]
    names += [f"drift_{s.name}_{st}" for s in SIGNALS for st in DRIFT_STATS]
    names += ["drift_n_signals", "drift_max_cp"]
    return names


FEATURES = feature_names()


def feature_group(name: str) -> str:
    """Ablation group of a feature."""
    if name.startswith("epds_"):
        return "epds"
    if name.startswith("txt_"):
        return "text"
    if name.startswith("vox_"):
        return "voice"
    if name.startswith("drift_"):
        sig = name.split("_")[1]
        return "wearable" if sig in ("wsleep", "whrv", "wsteps", "wrhr") else "drift"
    if name.startswith("wear_"):
        return "wearable"
    return "ratings_engagement"


def explain_signal(name: str) -> str:
    """Explanation.signal (shared contract enum) a feature contributes to."""
    if name.startswith("epds_"):
        return "anxiety" if name in ("epds_anx", "epds_anx_delta", "epds_i3", "epds_i4", "epds_i5") else "epds"
    if name.startswith("txt_"):
        return "language"
    if name.startswith("vox_"):
        return "voice"
    if name.startswith("wear_"):
        return "wearable"
    if name.startswith("rat_"):
        return name.split("_")[1]
    if name.startswith("eng_"):
        return "engagement"
    if name.startswith("drift_"):
        parts = name.split("_")
        if parts[1] in ("n", "max"):
            return "drift"
        spec = SIG[parts[1]]
        if parts[2] in ("z", "slope"):
            return spec.explain
        return "drift"
    return "drift"


def build_features(raw: dict, return_aux: bool = False):
    """Return X (N, D, F) float32 [and aux dict of per-signal drift arrays for explanations/charts]."""
    chk = raw["checkin"].astype(bool)
    N, D = chk.shape
    E = raw["epds"]
    done = ~np.isnan(E[..., 0])
    tot = np.where(done, np.nansum(E, axis=2), np.nan)
    anx = np.where(done, np.nansum(E[..., EPDS_ANX_IDX], axis=2), np.nan)
    li = _ffill_index(done)
    prev_src = np.concatenate([np.full((N, 1), -1), li[:, :-1]], axis=1)
    pi = np.where(li >= 0, np.take_along_axis(prev_src, np.clip(li, 0, None), axis=1), -1)
    f: dict[str, np.ndarray] = {}
    f["epds_total"] = _gather(tot, li)
    f["epds_anx"] = _gather(anx, li)
    f["epds_delta"] = f["epds_total"] - _gather(tot, pi)
    f["epds_anx_delta"] = f["epds_anx"] - _gather(anx, pi)
    with np.errstate(invalid="ignore"):
        f["epds_max"] = np.fmax.accumulate(tot, axis=1)
    f["epds_n"] = np.cumsum(done, 1).astype(float)
    f["epds_days_since"] = np.where(li >= 0, np.arange(D)[None, :] - li, np.nan)
    f["epds_ge13_ever"] = np.where(li >= 0, (np.nan_to_num(f["epds_max"]) >= 13).astype(float), np.nan)
    items = _gather(E, li)
    for k in range(10):
        f[f"epds_i{k+1}"] = items[..., k]

    f["rat_mood_7"] = rolling_mean(raw["mood"], 7)[0]
    f["rat_sleep_7"] = rolling_mean(raw["sleep"], 7)[0]
    f["rat_energy_7"] = rolling_mean(raw["energy"], 7)[0]
    f["rat_mood_3"] = rolling_mean(raw["mood"], 3)[0]

    # engagement (relative to the first record so the API's date offset does not matter)
    any_rec = chk | done | ~np.isnan(raw["wearable"][..., 0])
    first = np.where(any_rec.any(1), np.argmax(any_rec, 1), D)
    tt = np.arange(D)[None, :]
    age = tt - first[:, None] + 1                      # days since first record (>=1 when active)
    cs =np.cumsum(chk, 1)
    c14 = cs - np.concatenate([np.zeros((N, 14)), cs[:, :-14]], axis=1) if D > 14 else cs
    with np.errstate(invalid="ignore", divide="ignore"):
        denom = np.clip(np.minimum(14, age), 1, None)
        f["eng_rate14"] = np.where(age >= 1, c14 / denom, np.nan)
        lc = _ffill_index(chk)
        f["eng_days_since"] = np.where(lc >= 0, tt - lc, np.nan)
        f["eng_n_total"] = np.where(age >= 1, cs.astype(float), np.nan)
        base_rate = np.array([chk[i, first[i]: first[i] + 14].mean() if first[i] < D else np.nan for i in range(N)])
        ratio = f["eng_rate14"] / np.maximum(base_rate[:, None], 0.05)
        f["eng_ratio"] = np.where(age >= 21, ratio, np.nan)
        has_t = ~np.isnan(raw["textf"][..., 0])
        ts = np.cumsum(has_t, 1)
        t14 = ts - np.concatenate([np.zeros((N, 14)), ts[:, :-14]], axis=1) if D > 14 else ts
        f["eng_text_rate14"] = np.where(c14 > 0, t14 / np.maximum(c14, 1), np.nan)
        has_v = ~np.isnan(raw["prosody"][..., PI["pitchStdHz"]])
        vs = np.cumsum(has_v, 1)
        f["eng_voice_n14"] = np.where(age >= 1, (vs - np.concatenate([np.zeros((N, 14)), vs[:, :-14]], axis=1))
                                      if D > 14 else vs, np.nan).astype(float)

    TF = raw["textf"]
    for c in CATEGORIES:
        f[f"txt_{c}_14"] = rolling_mean(TF[..., TI[f"lex_{c}"]], 14)[0]
    f["txt_sentiment_14"] = rolling_mean(TF[..., TI["sentiment"]], 14)[0]
    f["txt_neg_14"] = rolling_mean(TF[..., TI["neg_score"]], 14)[0]
    for i in range(N_EMB):
        f[f"txt_emb{i}_14"] = rolling_mean(TF[..., TI[f"emb{i}"]], 14)[0]
    for fld, short in VOICE_LEVELS.items():
        f[f"vox_{short}_14"] = rolling_mean(raw["prosody"][..., PI[fld]], 14)[0]
    for fld, short in WEAR_LEVELS.items():
        f[f"wear_{short}_7"] = rolling_mean(raw["wearable"][..., WI[fld]], 7)[0]

    series = signal_series(raw)
    aux = {}
    n_drift = np.zeros((N, D))
    max_cp = np.full((N, D), np.nan)
    for spec in SIGNALS:
        d = drift_signal(series[spec.name], spec)
        aux[spec.name] = d
        for st in DRIFT_STATS:
            f[f"drift_{spec.name}_{st}"] = d[st]
        flag = (np.nan_to_num(d["sus"]) >= 3) & ((np.nan_to_num(d["cp"]) >= 0.5) | (np.nan_to_num(d["cusum"]) >= 4))
        n_drift += flag
        max_cp = np.fmax(max_cp, d["cp"])
    f["drift_n_signals"] = n_drift
    f["drift_max_cp"] = max_cp

    X = np.stack([f[n] for n in FEATURES], axis=2).astype(np.float32)
    if return_aux:
        aux["_age"] = age
        return X, aux
    return X


# ----------------------------------------------------------------------------------------------
# Raw-tensor constructors
# ----------------------------------------------------------------------------------------------
def cohort_to_raw(cohort: dict, featurizer, rows: np.ndarray | None = None) -> dict:
    """Slice a simulated cohort (optionally a subset of rows) into a raw tensor dict, computing
    text features for every text (cached per unique string)."""
    sel = slice(None) if rows is None else rows
    text = cohort["text"][sel]
    N, D = text.shape
    textf = np.full((N, D, len(TEXT_FEATURES)), np.nan)
    flat = text.ravel()
    nz = np.flatnonzero(np.array([t is not None for t in flat]))
    if len(nz):
        uniq, inv = np.unique(np.array([flat[i] for i in nz], dtype=object), return_inverse=True)
        feats = featurizer.transform(list(uniq))
        tf2 = textf.reshape(N * D, -1)
        tf2[nz] = feats[inv]
        textf = tf2.reshape(N, D, -1)
    return {
        "checkin": cohort["checkin"][sel], "mood": cohort["mood"][sel], "sleep": cohort["sleep"][sel],
        "energy": cohort["energy"][sel], "textf": textf, "prosody": cohort["prosody"][sel],
        "wearable": cohort["wearable"][sel], "epds": cohort["epds"][sel],
    }


def empty_raw(N: int, D: int) -> dict:
    return {
        "checkin": np.zeros((N, D), bool), "mood": np.full((N, D), np.nan), "sleep": np.full((N, D), np.nan),
        "energy": np.full((N, D), np.nan), "textf": np.full((N, D, len(TEXT_FEATURES)), np.nan),
        "prosody": np.full((N, D, len(PROSODY_FIELDS)), np.nan),
        "wearable": np.full((N, D, len(WEARABLE_FIELDS)), np.nan), "epds": np.full((N, D, 10), np.nan),
    }
