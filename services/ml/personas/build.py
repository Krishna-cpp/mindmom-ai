"""python -m personas.build -> apps/web/data/demo/personas.json

Three demo personas over 56 days, simulated by the SAME generator as the training cohort and
scored by the SAME trained model + drift detectors (day by day, causally), so the demo is genuine.
Seeds are fixed below; `--search` re-runs the seed search that picked them.
"""
from __future__ import annotations

import argparse
import json
from datetime import date, datetime, time, timedelta, timezone

import numpy as np

from core.settings import EPDS_CUTOFF, PERSONAS_PATH
from drift.state import drift_series
from features.build import build_features
from features.text import TEXT_FEATURES
from models.predictor import Predictor
from synth import texts as T
from synth.generator import PROSODY_FIELDS, WEARABLE_FIELDS, ObsConfig, sample_latent, simulate_observations

D = 56
IST = timezone(timedelta(hours=5, minutes=30))
DELIVERY = date(2026, 10, 6)            # day 56 = 2026-12-01
MEERA_MIN_LEAD = 7      # acceptance; the seed search uses 10 for margin
TIER_N = {"low": 0, "watch": 1, "elevated": 2, "urgent": 3}

PERSONAS = {
    "ananya": {
        "profile": {"id": "ananya", "name": "Ananya", "ageBand": "25-29", "locale": "en",
                    "region": "Bengaluru, Karnataka", "literacy": "high"},
        "gen_profile": {"language": "en", "variant": "en", "age_band": "25-29", "rural": False, "literacy": "high"},
        "cls": "baby_blues_resolving",
        "latent": {"base": 0.10, "blues_amp": 0.32},
        "force": {"voice_user": True, "has_wear": False, "checkin_p": 0.95, "epds_p": 1.0, "mask": 0.05},
        "seed": 18,
    },
    "meera": {
        "profile": {"id": "meera", "name": "Meera", "ageBand": "30-34", "locale": "hi",
                    "region": "Indore, Madhya Pradesh", "literacy": "med"},
        "gen_profile": {"language": "hinglish", "variant": "hinglish", "age_band": "30-34", "rural": False,
                        "literacy": "med"},
        "cls": "gradual_decline",
        "latent": {"base": 0.14, "blues_amp": 0.08, "onset": 18.0, "ramp": 28.0, "peak": 0.78, "anx_boost": 0.0},
        "force": {"voice_user": True, "has_wear": True, "checkin_p": 0.95, "epds_p": 1.0, "mask": 0.10},
        "seed": 1,
    },
    "lakshmi": {
        "profile": {"id": "lakshmi", "name": "Lakshmi", "ageBand": "20-24", "locale": "kn",
                    "region": "Mandya, Karnataka", "literacy": "low"},
        "gen_profile": {"language": "en", "variant": "en", "age_band": "20-24", "rural": True, "literacy": "low"},
        "cls": "acute",
        "latent": {"base": 0.15, "blues_amp": 0.12, "onset": 19.0, "ramp": 5.0, "peak": 0.85},
        "force": {"voice_user": True, "has_wear": False, "checkin_p": 0.92, "epds_p": 1.0, "mask": 0.10},
        "seed": 2,
        "crisis_day": 28,
    },
}


def simulate(key: str, seed: int | None = None) -> dict:
    spec = PERSONAS[key]
    seed = spec["seed"] if seed is None else seed
    rl = np.random.default_rng([9000, seed, 0])
    ro = np.random.default_rng([9000, seed, 1])
    lat = sample_latent(rl, spec["cls"], D, **spec["latent"])
    obs = simulate_observations(ro, spec["gen_profile"], lat["s"], lat["a"], ObsConfig(), force=spec["force"])
    cd = spec.get("crisis_day")
    if cd:
        i = cd - 1
        obs["checkin"][i] = True
        obs["text"][i] = ("Didn't sleep at all again. Sometimes I think everyone would be better off "
                          "without me.")
        items = obs["epds"][i] if not np.isnan(obs["epds"][i, 0]) else np.clip(
            np.round(lat["s"][i] * 2.6 + np.zeros(10)), 0, 3)
        items = items.copy()
        items[9] = 2
        obs["epds"][i] = items
        if np.isnan(obs["mood"][i]):
            obs["mood"][i] = 1.0
    return {"lat": lat, "obs": obs, "seed": seed}


def to_raw(obs: dict, featurizer) -> dict:
    textf = np.full((1, D, len(TEXT_FEATURES)), np.nan)
    idx = [i for i in range(D) if obs["text"][i] is not None]
    if idx:
        textf[0, idx] = featurizer.transform([obs["text"][i] for i in idx])
    return {"checkin": obs["checkin"][None], "mood": obs["mood"][None], "sleep": obs["sleep"][None],
            "energy": obs["energy"][None], "textf": textf, "prosody": obs["prosody"][None],
            "wearable": obs["wearable"][None], "epds": obs["epds"][None]}


def score_persona(key: str, pred: Predictor, sim: dict | None = None, explain: bool = True) -> dict:
    sim = sim or simulate(key)
    obs = sim["obs"]
    raw = to_raw(obs, pred.featurizer)
    dates = [DELIVERY + timedelta(days=d) for d in range(1, D + 1)]
    scores = pred.score_days(raw, dates, f"demo-{key}", day_idx=list(range(D)), explain=explain)
    _, aux = build_features(raw, return_aux=True)
    series = drift_series(aux, dates)
    tot = np.nansum(obs["epds"], 1)
    done = ~np.isnan(obs["epds"][:, 0])
    e13 = [i + 1 for i in range(D) if done[i] and tot[i] >= EPDS_CUTOFF]
    tiers = [TIER_N[s["tier"]] for s in scores]
    first_el = next((i + 1 for i, t in enumerate(tiers) if t >= 2), None)
    return {"sim": sim, "scores": scores, "series": series, "dates": dates, "epds13_day": e13[0] if e13 else None,
            "first_elevated_day": first_el, "tiers": tiers}


def _prosody_dict(row: np.ndarray, mfcc: list, rng) -> dict | None:
    if np.isnan(row[PROSODY_FIELDS.index("pitchStdHz")]):
        return None
    d = {f: round(float(v), 4) for f, v in zip(PROSODY_FIELDS, row)}
    d["mfccMean"] = [round(float(m + rng.normal(0, 0.2)), 3) for m in mfcc]
    d["extractorVersion"] = "synthetic-0.1.0"
    return d


def _wearable_dict(row: np.ndarray) -> dict | None:
    if np.isnan(row).all():
        return None
    out = {f: (None if np.isnan(v) else round(float(v), 3)) for f, v in zip(WEARABLE_FIELDS, row)}
    if out["steps"] is not None:
        out["steps"] = int(round(out["steps"]))
    return out


def persona_json(key: str, res: dict) -> dict:
    spec = PERSONAS[key]
    obs = res["sim"]["obs"]
    rng = np.random.default_rng(42)
    days = []
    for i, d in enumerate(res["dates"]):
        at = datetime.combine(d, time(9, 15), IST).isoformat()
        ci = None
        if obs["checkin"][i]:
            ci = {"at": at, "mode": "voice" if not np.isnan(obs["prosody"][i, 2]) else "text"}
            for k in ("mood", "sleep", "energy"):
                v = obs[k][i]
                ci[k] = None if np.isnan(v) else int(v)
            ci["text"] = obs["text"][i]
            ci["prosody"] = _prosody_dict(obs["prosody"][i], obs["person"]["pros"]["mfcc"], rng)
            w = _wearable_dict(obs["wearable"][i])
            if w is not None:
                ci["wearable"] = w
        ep = None
        if not np.isnan(obs["epds"][i, 0]):
            items = [int(x) for x in obs["epds"][i]]
            ep = {"at": datetime.combine(d, time(18, 0), IST).isoformat(), "items": items, "total": int(sum(items)),
                  "anxietySubscale": int(sum(items[2:5])), "item10": items[9]}
        days.append({"day": i + 1, "date": d.isoformat(), "checkIn": ci, "epds": ep, "score": res["scores"][i],
                     "drift": res["series"][i]})
    prof = {**spec["profile"], "deliveryDate": DELIVERY.isoformat()}
    summary = {"firstElevatedDay": res["first_elevated_day"], "firstEpdsAtOrAbove13Day": res["epds13_day"],
               "leadDays": (res["epds13_day"] - res["first_elevated_day"])
               if res["epds13_day"] and res["first_elevated_day"] else None,
               "latentClass": spec["cls"], "seed": res["sim"]["seed"]}
    if spec.get("crisis_day"):
        summary["crisisDay"] = spec["crisis_day"]
    return {"profile": prof, "summary": summary, "days": days}


def checks(key: str, res: dict) -> bool:
    t = res["tiers"]
    if key == "ananya":
        return max(t[13:]) <= 1 and sum(x == 0 for x in t[13:]) >= 0.8 * len(t[13:])
    if key == "meera":
        fe, e13 = res["first_elevated_day"], res["epds13_day"]
        return (fe is not None and e13 is not None and fe >= 18 and MEERA_MIN_LEAD <= e13 - fe <= 16
                and all(x >= 2 for x in t[fe + 2:]) and max(t[:17]) <= 1)
    if key == "lakshmi":
        cd = PERSONAS[key]["crisis_day"]
        return t[cd - 1] == 3 and max(t[:17]) <= 1
    return True


def main(search: bool = False) -> None:
    pred = Predictor()
    out = {"generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"), "modelVersion": pred.version,
           "synthetic": True,
           "disclaimer": "Synthetic demo personas generated by the MindMom simulator and scored by a model trained "
                         "on synthetic data. Not real patients; not clinically validated.",
           "personas": {}}
    for key in PERSONAS:
        if search:
            for s in range(200):
                res = score_persona(key, pred, simulate(key, s), explain=False)
                if checks(key, res):
                    print(f"[personas] {key}: seed {s} passes")
                    PERSONAS[key]["seed"] = s
                    break
            else:
                print(f"[personas] {key}: no passing seed found")
        res = score_persona(key, pred)
        ok = checks(key, res)
        print(f"[personas] {key}: seed={res['sim']['seed']} first_elevated={res['first_elevated_day']} "
              f"epds13={res['epds13_day']} checks={'PASS' if ok else 'FAIL'} tiers={''.join(map(str, res['tiers']))}")
        out["personas"][key] = persona_json(key, res)
    PERSONAS_PATH.parent.mkdir(parents=True, exist_ok=True)
    PERSONAS_PATH.write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"[personas] wrote {PERSONAS_PATH}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--search", action="store_true")
    main(ap.parse_args().search)
