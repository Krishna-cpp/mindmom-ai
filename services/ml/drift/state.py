"""DriftState (shared contract) and per-day chart series from feature-builder aux arrays."""
from __future__ import annotations

import math

import numpy as np

from features.build import SIG, SIGNALS

DISPLAY = {"mood": "mood", "sleep": "sleep", "energy": "energy", "language": "language", "voice": "voice",
           "wsleep": "wearableSleep", "whrv": "wearableHrv", "wsteps": "wearableSteps", "wrhr": "wearableRestingHr"}
BAND_SD = 1.0


def _f(v, nd=3):
    if v is None:
        return None
    v = float(v)
    return None if math.isnan(v) else round(v, nd)


def aux_at(aux: dict, t: int, i: int = 0) -> dict:
    """Scalars per drift signal for mother i at day index t."""
    out = {}
    for s in SIGNALS:
        a = aux[s.name]
        out[s.name] = {k: (float(a[k][i, t]) if k != "cp_start" else int(a[k][i, t]))
                       for k in ("z", "cusum", "cp", "sus", "level", "base_mean", "base_sd", "base_n", "cp_start",
                                 "raw")}
    return out


def is_drifting(a: dict) -> bool:
    sus = a["sus"] if not math.isnan(a["sus"]) else 0
    cp = a["cp"] if not math.isnan(a["cp"]) else 0
    cu = a["cusum"] if not math.isnan(a["cusum"]) else 0
    return sus >= 3 and (cp >= 0.5 or cu >= 4)


def drift_state(aux: dict, t: int, dates: list, i: int = 0) -> dict:
    at = aux_at(aux, t, i)
    sigs = []
    drifting = False
    for s in SIGNALS:
        a = at[s.name]
        if a["base_n"] < SIG[s.name].n_base:      # no personal baseline yet -> not reported
            continue
        d = is_drifting(a)
        drifting |= d
        cp = 0.0 if math.isnan(a["cp"]) else a["cp"]
        sigs.append({
            "signal": DISPLAY[s.name],
            "z": 0.0 if math.isnan(a["z"]) else round(a["z"], 3),
            "cusum": 0.0 if math.isnan(a["cusum"]) else round(a["cusum"], 3),
            "changePointProb": round(min(max(cp, 0.0), 1.0), 4),
            "changePointAt": (dates[a["cp_start"]].isoformat() if (cp >= 0.5 and 0 <= a["cp_start"] < len(dates))
                              else None),
            "sustainedDays": int(0 if math.isnan(a["sus"]) else a["sus"]),
        })
    return {"drifting": bool(drifting), "signals": sigs, "baselineDays": int(min(at["mood"]["base_n"], SIG["mood"].n_base))}


def drift_series(aux: dict, dates: list, i: int = 0) -> list[dict]:
    """One point per day: raw value, baseline mean, +/-1 SD band and adverse change-point prob per signal."""
    days = []
    for t, d in enumerate(dates):
        at = aux_at(aux, t, i)
        pt = {"date": d.isoformat(), "day": t + 1, "values": {}, "baselineMean": {}, "bandLow": {}, "bandHigh": {},
              "changePointProb": {}}
        for s in SIGNALS:
            a = at[s.name]
            k = DISPLAY[s.name]
            pt["values"][k] = _f(a["raw"])
            bm, sd = a["base_mean"], a["base_sd"]
            pt["baselineMean"][k] = _f(bm)
            pt["bandLow"][k] = _f(bm - BAND_SD * sd) if not (math.isnan(bm) or math.isnan(sd)) else None
            pt["bandHigh"][k] = _f(bm + BAND_SD * sd) if not (math.isnan(bm) or math.isnan(sd)) else None
            pt["changePointProb"][k] = _f(a["cp"], 4)
        cps = [v for v in pt["changePointProb"].values() if v is not None]
        pt["overallChangePointProb"] = max(cps) if cps else None
        days.append(pt)
    return days
