"""Deterministic (seeded) synthetic postpartum cohort generator.

Each mother has a latent daily depressive severity s(t) in [0, ~1.2] and anxiety a(t), drawn
from one of five trajectory classes. Observations (micro-ratings, text, voice prosody,
wearable, weekly EPDS) are generated from s/a with realistic, MNAR missingness.

Randomness is split per mother into a *latent* stream (profile + trajectory) and an
*observation* stream, so robustness experiments can re-draw observations under different
noise/missingness for the same latent mothers.

See synth/assumptions.py for every assumption and its literature basis. SYNTHETIC DATA ONLY.
"""
from __future__ import annotations

from dataclasses import dataclass, asdict

import numpy as np
import pandas as pd

from synth import texts as T

CLASSES = ["stable", "baby_blues_resolving", "gradual_decline", "acute", "anxious_predominant"]
CLASS_P = np.array([0.56, 0.20, 0.12, 0.05, 0.07])
LANGS = ["en", "hi", "kn", "hinglish"]
LANG_P = [0.25, 0.30, 0.25, 0.20]
AGE_BANDS = ["<20", "20-24", "25-29", "30-34", "35+"]
AGE_P = [0.08, 0.32, 0.33, 0.19, 0.08]
LITERACY = ["low", "med", "high"]
LIT_P = [0.30, 0.40, 0.30]

PROSODY_FIELDS = [
    "durationSec", "pitchMeanHz", "pitchStdHz", "pitchRangeSemitones", "voicedRatio", "pauseRatio",
    "speechRateProxy", "energyMeanDb", "energyStdDb", "jitterProxy", "shimmerProxy",
    "spectralCentroidHz", "spectralFlatness",
]
WEARABLE_FIELDS = ["sleepHours", "sleepEfficiency", "restingHr", "hrvRmssd", "steps"]

EPISODE_THRESHOLD = 0.5
EPISODE_MIN_DAY = 14          # blues window excluded (DSM duration >= 2 weeks)
EPDS_DAYS_EVERY = 7

LIT_CHECKIN = {"low": 0.62, "med": 0.78, "high": 0.88}
LIT_NOISE = {"low": 0.95, "med": 0.75, "high": 0.60}
LIT_TEXT = {"low": 0.25, "med": 0.50, "high": 0.65}
LIT_VOICE_USER = {"low": 0.75, "med": 0.60, "high": 0.50}
LIT_EPDS = {"low": 0.75, "med": 0.85, "high": 0.90}
EPDS_ITEM_BIAS = np.array([0.0, 0.0, 0.2, 0.1, 0.0, 0.15, 0.0, 0.0, -0.1, 0.0])
EPDS_ANX_IDX = [2, 3, 4]       # items 3,4,5 (0-based)


@dataclass(frozen=True)
class ObsConfig:
    """Observation-process knobs (1.0 / 0.0 = the training generator)."""
    noise_scale: float = 1.0       # multiplies every observation noise SD
    extra_drop: float = 0.0        # additional probability of dropping each check-in / EPDS / wear day
    effect_scale: float = 1.0      # multiplies severity->signal effect sizes (generator shift)
    mask_boost: float = 0.0        # extra probability that a negative text is masked as "fine"
    tag: int = 0                   # observation-stream variant (different draw, same latent)


def _sigmoid(x):
    return 1.0 / (1.0 + np.exp(-x))


def _smoothstep(x):
    x = np.clip(x, 0.0, 1.0)
    return x * x * (3 - 2 * x)


def sample_profile(rng: np.random.Generator) -> dict:
    lang = LANGS[rng.choice(4, p=LANG_P)]
    if lang == "en":
        variant = "en"
    elif lang == "hi":
        variant = "hi_deva" if rng.random() < 0.5 else "hi_rom"
    elif lang == "kn":
        variant = "kn_script" if rng.random() < 0.6 else "kn_rom"
    else:
        variant = "hinglish"
    return {
        "language": lang,
        "variant": variant,
        "age_band": AGE_BANDS[rng.choice(5, p=AGE_P)],
        "rural": bool(rng.random() < 0.55),
        "literacy": LITERACY[rng.choice(3, p=LIT_P)],
    }


def class_probs(profile: dict) -> np.ndarray:
    shift = 0.0
    shift += {"<20": 0.40, "35+": 0.15}.get(profile["age_band"], 0.0)
    shift += {"low": 0.30, "med": 0.10}.get(profile["literacy"], 0.0)
    shift += 0.10 if profile["rural"] else 0.0
    p = CLASS_P.copy()
    p[2:] *= np.exp(shift)
    return p / p.sum()


def sample_latent(rng: np.random.Generator, cls: str, D: int, **ov) -> dict:
    """Latent depressive severity s and anxiety a for days 1..D. `ov` overrides parameters."""
    t = np.arange(1, D + 1, dtype=float)
    prm: dict = {"cls": cls}
    prm["base"] = ov.get("base", rng.uniform(0.05, 0.22) if cls in ("stable", "baby_blues_resolving")
                         else rng.uniform(0.08, 0.26))
    blues_amp = {"stable": rng.uniform(0.0, 0.15), "baby_blues_resolving": rng.uniform(0.20, 0.35)}.get(
        cls, rng.uniform(0.0, 0.18))
    prm["blues_amp"] = ov.get("blues_amp", blues_amp)
    onset, ramp, peak, anx_boost = 999.0, 1.0, 0.0, 0.0
    if cls == "gradual_decline":
        onset, ramp, peak = rng.uniform(15, 42), rng.uniform(21, 35), rng.uniform(0.20, 0.85)
    elif cls == "acute":
        onset, ramp, peak = rng.uniform(10, 60), rng.uniform(3, 8), rng.uniform(0.65, 0.95)
    elif cls == "anxious_predominant":
        onset, ramp, peak = rng.uniform(10, 40), rng.uniform(20, 35), rng.uniform(0.05, 0.40)
        anx_boost = rng.uniform(0.35, 0.60)
    prm["onset"] = ov.get("onset", onset)
    prm["ramp"] = ov.get("ramp", ramp)
    prm["peak"] = ov.get("peak", peak)
    prm["anx_boost"] = ov.get("anx_boost", anx_boost)
    prm["anx_trait"] = ov.get("anx_trait", rng.uniform(0.0, 0.20))
    noise_sd = ov.get("latent_noise", 0.04)

    def ar1(sd):
        e = np.zeros(D)
        z = rng.normal(0, sd, D)
        for i in range(1, D):
            e[i] = 0.85 * e[i - 1] + z[i]
        return e

    blues = prm["blues_amp"] * np.exp(-0.5 * ((t - 7.0) / 4.0) ** 2)
    rampv = _smoothstep((t - prm["onset"]) / prm["ramp"])
    s = np.clip(prm["base"] + blues + prm["peak"] * rampv + ar1(noise_sd), 0.0, 1.2)
    anx_on = _smoothstep(t / 7.0) * prm["anx_boost"]
    a = np.clip(0.55 * s + prm["anx_trait"] + anx_on + ar1(noise_sd), 0.0, 1.2)
    return {"s": s, "a": a, "params": prm}


def episode_onset(s: np.ndarray) -> int | None:
    """First day (1-based) >= EPISODE_MIN_DAY whose trailing 7-day mean severity >= threshold."""
    n = np.minimum(np.arange(1, len(s) + 1), 7)
    m = np.cumsum(s)
    m7 = (m - np.concatenate([np.zeros(7), m[:-7]])) / n
    for i in range(EPISODE_MIN_DAY - 1, len(s)):
        if m7[i] >= EPISODE_THRESHOLD:
            return i + 1
    return None


def simulate_observations(rng: np.random.Generator, profile: dict, s: np.ndarray, a: np.ndarray,
                          cfg: ObsConfig = ObsConfig(), person: dict | None = None,
                          force: dict | None = None) -> dict:
    """Generate one mother's daily observations. `force` can pin voice_user / has_wear / checkin rate."""
    D = len(s)
    t = np.arange(1, D + 1, dtype=float)
    lit = profile["literacy"]
    ns, eff, drop = cfg.noise_scale, cfg.effect_scale, cfg.extra_drop
    force = force or {}
    if person is None:
        person = {
            "eng": rng.uniform(0.75, 1.05),
            "pb": rng.normal(0, 0.45, 3),
            "mask": min(0.9, rng.beta(2, 6) + (0.10 if profile["rural"] else 0.0)),
            "voice_user": bool(rng.random() < LIT_VOICE_USER[lit]),
            "has_wear": bool(rng.random() < (0.25 if profile["rural"] else 0.50)),
            "pros": {
                "pm": rng.normal(215, 22), "ps": max(12.0, rng.normal(32, 7)), "pr": max(4.0, rng.normal(10, 2.2)),
                "vr": rng.normal(0.55, 0.06), "pa": float(np.clip(rng.normal(0.22, 0.06), 0.05, 0.5)),
                "sr": max(1.5, rng.normal(3.6, 0.5)), "em": rng.normal(-28, 4), "es": max(3.0, rng.normal(9, 1.8)),
                "jt": rng.normal(0.012, 0.003), "sh": rng.normal(0.06, 0.015), "ce": rng.normal(1500, 200),
                "fl": rng.normal(0.15, 0.04), "mfcc": rng.normal(0, 1, 13).tolist(),
            },
            "wear": {"sh": rng.normal(6.6, 0.6), "ef": rng.normal(0.86, 0.04), "rh": rng.normal(70, 7),
                     "hv": max(15.0, rng.normal(45, 12)), "st": max(1500.0, rng.normal(5000, 1800))},
            "resp_bias": rng.normal(-0.05, 0.35),
        }
    for k in ("voice_user", "has_wear", "eng", "mask"):
        if k in force:
            person[k] = force[k]
    early = np.clip(1 - (t - 1) / 28.0, 0, 1)

    # --- engagement (MNAR) ---
    p_chk = LIT_CHECKIN[lit] * person["eng"] * (1 - 0.40 * s) * (1 - 0.002 * t) * (1 - drop)
    if "checkin_p" in force:
        p_chk = np.full(D, force["checkin_p"]) * (1 - 0.2 * s)
    checkin = rng.random(D) < np.clip(p_chk, 0.02, 0.99)

    # --- micro-ratings ---
    sd = LIT_NOISE[lit] * ns
    pb = person["pb"]

    def rating(mu):
        v = np.clip(np.round(mu + rng.normal(0, sd, D)), 1, 5)
        miss = (~checkin) | (rng.random(D) < 0.04)
        return np.where(miss, np.nan, v)

    mood = rating(4.1 + pb[0] - 2.8 * eff * s)
    sleep = rating(3.7 + pb[1] - 2.0 * eff * s - 0.7 * early)
    energy = rating(3.9 + pb[2] - 2.2 * eff * s - 0.4 * early)

    # --- text ---
    has_text = checkin & (rng.random(D) < LIT_TEXT[lit])
    text = np.full(D, None, dtype=object)
    theme_log = np.full(D, None, dtype=object)
    mask_p = min(0.95, person["mask"] + cfg.mask_boost)
    for i in np.flatnonzero(has_text):
        si, ai = s[i], a[i]
        if rng.random() < _sigmoid(-2.4 + 5.5 * eff * si):
            if rng.random() < mask_p:
                text[i] = T.masked(profile["variant"], rng)
                theme_log[i] = "masked"
                continue
            w = np.array([1.0, 1.0, 1.0, 1.0, 0.8, 0.4 + 1.5 * ai])
            k = 2 if rng.random() < 0.3 + 0.4 * si else 1
            th = list(rng.choice(T.NEG_THEMES, size=k, replace=False, p=w / w.sum()))
        else:
            th = ["positive"] if rng.random() < 0.5 * (1 - min(si, 1)) else ["neutral"]
        text[i] = T.compose(profile["variant"], th, rng)
        theme_log[i] = "+".join(th)

    # --- voice prosody ---
    P = np.full((D, len(PROSODY_FIELDS)), np.nan)
    if person["voice_user"]:
        vd = checkin & (rng.random(D) < 0.45)
        pr = person["pros"]
        n = D
        P[:, 0] = rng.uniform(15, 60, n)
        P[:, 1] = pr["pm"] - 8 * s + rng.normal(0, 6 * ns, n)
        P[:, 2] = np.maximum(5, pr["ps"] * (1 - 0.30 * eff * s) * np.exp(rng.normal(0, 0.12 * ns, n)))
        P[:, 3] = np.maximum(1, pr["pr"] - 3.5 * eff * s + rng.normal(0, 1.0 * ns, n))
        P[:, 4] = np.clip(pr["vr"] - 0.08 * s + rng.normal(0, 0.04 * ns, n), 0.05, 0.95)
        P[:, 5] = np.clip(pr["pa"] + 0.14 * eff * s + rng.normal(0, 0.04 * ns, n), 0.02, 0.9)
        P[:, 6] = np.maximum(0.5, pr["sr"] * (1 - 0.18 * eff * s) + rng.normal(0, 0.25 * ns, n))
        P[:, 7] = pr["em"] - 2 * s + rng.normal(0, 1.5 * ns, n)
        P[:, 8] = np.maximum(1, pr["es"] * (1 - 0.28 * eff * s) + rng.normal(0, 0.7 * ns, n))
        P[:, 9] = np.maximum(0.001, pr["jt"] + rng.normal(0, 0.002, n))
        P[:, 10] = np.maximum(0.005, pr["sh"] + rng.normal(0, 0.01, n))
        P[:, 11] = pr["ce"] - 100 * s + rng.normal(0, 80, n)
        P[:, 12] = np.clip(pr["fl"] + rng.normal(0, 0.02, n), 0.01, 0.9)
        P[~vd] = np.nan

    # --- wearable ---
    W = np.full((D, len(WEARABLE_FIELDS)), np.nan)
    if person["has_wear"]:
        wd = rng.random(D) < 0.85 * (1 - 0.3 * s) * (1 - drop)
        wp = person["wear"]
        n = D
        W[:, 0] = np.clip(wp["sh"] - 0.9 * early - 1.3 * eff * s + rng.normal(0, 0.7 * ns, n), 1, 11)
        W[:, 1] = np.clip(wp["ef"] - 0.08 * eff * s + rng.normal(0, 0.04 * ns, n), 0.4, 0.99)
        W[:, 2] = wp["rh"] + 6 * eff * s + rng.normal(0, 2.5 * ns, n)
        W[:, 3] = np.maximum(8, wp["hv"] * (1 - 0.25 * eff * s) + rng.normal(0, 5 * ns, n))
        W[:, 4] = np.maximum(200, wp["st"] * (1 - 0.35 * eff * s) * (0.6 + 0.4 * (1 - early))
                             + rng.normal(0, 900 * ns, n))
        W[~wd] = np.nan
        W[rng.random(W.shape) < 0.05] = np.nan

    # --- weekly EPDS (reference period: past 7 days) ---
    E = np.full((D, 10), np.nan)
    for day in range(EPDS_DAYS_EVERY, D + 1, EPDS_DAYS_EVERY):
        i = day - 1
        p_done = LIT_EPDS[lit] * (1 - 0.3 * s[i]) * (1 - drop)
        if "epds_p" in force:
            p_done = force["epds_p"]
        if rng.random() > p_done:
            continue
        xs = s[max(0, i - 6): i + 1].mean()
        xa = a[max(0, i - 6): i + 1].mean()
        x = np.full(10, xs)
        x[EPDS_ANX_IDX] = xa
        L = 2.6 * eff * x - 0.10 + EPDS_ITEM_BIAS + person["resp_bias"] + rng.normal(0, 0.45 * ns, 10)
        items = np.clip(np.floor(L + 0.5), 0, 3)
        p10 = float(np.clip(0.5 * (xs - 0.7), 0.0, 0.2))
        items[9] = 0 if rng.random() >= p10 else rng.choice([1, 2, 3], p=[0.6, 0.3, 0.1])
        E[i] = items

    return {"checkin": checkin, "mood": mood, "sleep": sleep, "energy": energy, "text": text,
            "theme": theme_log, "prosody": P, "wearable": W, "epds": E, "person": person}


def simulate_cohort(n: int, seed: int, D: int = 84, cfg: ObsConfig = ObsConfig(),
                    indices: np.ndarray | None = None) -> dict:
    """Simulate `n` mothers (or the given mother indices) - deterministic for a given seed."""
    idx = np.arange(n) if indices is None else np.asarray(indices)
    N = len(idx)
    out = {
        "mood": np.full((N, D), np.nan), "sleep": np.full((N, D), np.nan), "energy": np.full((N, D), np.nan),
        "checkin": np.zeros((N, D), bool), "text": np.full((N, D), None, dtype=object),
        "theme": np.full((N, D), None, dtype=object),
        "prosody": np.full((N, D, len(PROSODY_FIELDS)), np.nan),
        "wearable": np.full((N, D, len(WEARABLE_FIELDS)), np.nan),
        "epds": np.full((N, D, 10), np.nan), "s": np.zeros((N, D)), "a": np.zeros((N, D)),
    }
    rows = []
    for j, i in enumerate(idx):
        rl = np.random.default_rng([seed, int(i), 0])
        ro = np.random.default_rng([seed, int(i), 1, cfg.tag, int(cfg.noise_scale * 100),
                                    int(cfg.extra_drop * 100), int(cfg.effect_scale * 100),
                                    int(cfg.mask_boost * 100)])
        prof = sample_profile(rl)
        cls = CLASSES[rl.choice(5, p=class_probs(prof))]
        lat = sample_latent(rl, cls, D)
        obs = simulate_observations(ro, prof, lat["s"], lat["a"], cfg)
        for k in ("mood", "sleep", "energy", "checkin", "text", "theme", "prosody", "wearable", "epds"):
            out[k][j] = obs[k]
        out["s"][j], out["a"][j] = lat["s"], lat["a"]
        onset = episode_onset(lat["s"])
        tot = np.nansum(obs["epds"], axis=1)
        done = ~np.isnan(obs["epds"][:, 0])
        hit = np.flatnonzero(done & (tot >= 13))
        rows.append({
            "mother_idx": int(i), "pseudo_id": f"syn-{int(i):05d}", "cls": cls, **prof,
            "voice_user": obs["person"]["voice_user"], "has_wear": obs["person"]["has_wear"],
            "mask_trait": obs["person"]["mask"], "onset_day": onset if onset is not None else -1,
            "label_ep84": onset is not None, "epds13_day": int(hit[0] + 1) if len(hit) else -1,
            "checkin_rate": float(obs["checkin"].mean()),
            **{f"lat_{k}": v for k, v in lat["params"].items() if k != "cls"},
        })
    out["meta"] = pd.DataFrame(rows)
    out["config"] = asdict(cfg)
    out["seed"] = seed
    out["D"] = D
    return out
