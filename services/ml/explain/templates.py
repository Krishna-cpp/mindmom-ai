"""Plain-language explanation templates.

Rules: never expose raw feature names, never use diagnostic language, always describe the change
relative to *her own* usual pattern where possible, and use actual values.
"""
from __future__ import annotations

import math

import numpy as np

from features.text import CATEGORIES

THEME_PHRASE = {
    "hopeless": "feeling hopeless",
    "guilt": "guilt or self-blame",
    "anhedonia": "losing interest in things",
    "withdrawal": "wanting to keep away from people",
    "sleep": "trouble sleeping",
    "anxiety": "worry",
}
SIGNAL_LABEL = {"mood": "Her mood", "sleep": "Sleep", "energy": "Energy"}
DRIFT_NAME = {"mood": "mood ratings", "sleep": "sleep ratings", "energy": "energy ratings",
              "language": "written check-ins", "voice": "voice check-ins", "wsleep": "wearable sleep",
              "whrv": "heart-rate variability", "wsteps": "daily steps", "wrhr": "resting heart rate"}


def _ok(v) -> bool:
    return v is not None and not (isinstance(v, float) and math.isnan(v)) and not np.isnan(v)


def _date_str(d) -> str:
    return d.strftime("%d %b").lstrip("0") if d is not None else "recently"


def render(signal: str, raises: bool, f: dict, aux_t: dict, dates: list) -> str | None:
    """f: feature-name -> value at the scored day; aux_t: per drift signal dict of scalars.
    Returns None when no honest sentence fits (the caller then skips this signal)."""
    if signal == "epds":
        tot, delta, i10 = f.get("epds_total"), f.get("epds_delta"), f.get("epds_i10")
        if not _ok(tot):
            return ("No weekly questionnaire has been completed yet, so there is less to go on"
                    if raises else "No weekly questionnaire has been completed yet")
        if raises:
            if _ok(i10) and i10 > 0:
                return "Her answer to the self-harm question on the weekly questionnaire needs follow-up today"
            if tot < 10:
                if _ok(delta) and delta >= 2:
                    return (f"Her weekly questionnaire score went up {int(delta)} points from the week before "
                            f"(now {int(tot)} out of 30)")
                return None
            s = f"Her latest weekly questionnaire score is {int(tot)} out of 30"
            if _ok(delta) and delta >= 2:
                s += f", up {int(delta)} points from the week before"
            return s
        if tot < 10:
            return f"Her latest weekly questionnaire score ({int(tot)} out of 30) is in the reassuring range"
        return f"Her weekly questionnaire score ({int(tot)} out of 30) has not risen further"

    if signal == "anxiety":
        anx, d = f.get("epds_anx"), f.get("epds_anx_delta")
        if not _ok(anx):
            return "Anxiety-related questionnaire answers are not available yet"
        if raises:
            if _ok(d) and d > 0:
                return f"Anxiety-related answers on the weekly questionnaire are rising ({int(anx)} of 9)"
            return f"Anxiety-related answers on the weekly questionnaire are elevated ({int(anx)} of 9)"
        return f"Anxiety-related answers on the weekly questionnaire are low ({int(anx)} of 9)"

    if signal in ("mood", "sleep", "energy"):
        a = aux_t.get(signal, {})
        base, lvl, sus = a.get("base_mean"), a.get("level"), a.get("sus")
        label = SIGNAL_LABEL[signal]
        if raises:
            if _ok(base) and _ok(lvl) and base > 0 and lvl < base:
                pct = (base - lvl) / base * 100
                days = int(sus) if _ok(sus) and sus >= 3 else 7
                if pct >= 5:
                    return f"{label} is {pct:.0f}% below her own baseline over the last {days} days"
                return f"{label} ratings are slightly below her usual this week (average {lvl:.1f} of 5)"
            if _ok(lvl):
                if lvl < 3:
                    return f"{label} ratings have been low this week (average {lvl:.1f} of 5)"
                return f"{label} ratings averaged {lvl:.1f} of 5 this week"
            return f"{label} ratings have been missing recently"
        if _ok(base) and _ok(lvl):
            if lvl < base * 0.95:
                return None
            return f"{label} is close to or above her usual level"
        if _ok(lvl) and lvl >= 3.5:
            return f"{label} ratings have been good this week (average {lvl:.1f} of 5)"
        return None

    if signal == "language":
        if raises:
            themes = sorted(((f.get(f"txt_{c}_14"), c) for c in CATEGORIES if _ok(f.get(f"txt_{c}_14"))),
                            reverse=True)
            themes = [THEME_PHRASE[c] for v, c in themes if v >= 0.1][:2]
            if themes:
                return "Her written check-ins over the last two weeks more often mention " + " and ".join(themes)
            return "Her written check-ins have sounded less positive than her usual"
        if any(_ok(f.get(f"txt_{c}_14")) and f[f"txt_{c}_14"] >= 0.1 for c in CATEGORIES):
            return None
        if not _ok(f.get("txt_neg_14")):
            return None
        return "Her written check-ins have mostly been neutral or positive"

    if signal == "voice":
        n = f.get("eng_voice_n14")
        if raises:
            if _ok(n) and n >= 1:
                k = int(n)
                return f"Her voice has sounded flatter than her usual in the last {k} voice check-in{'s' if k != 1 else ''}"
            return "Her recent voice check-ins sound flatter than her usual"
        if not _ok(f.get("eng_voice_n14")) or f["eng_voice_n14"] < 1:
            return None
        return "Her voice check-ins sound similar to her usual"

    if signal == "wearable":
        if raises:
            best, txt = 0.0, None
            for sig, noun in (("wsleep", "less sleep"), ("wsteps", "fewer steps")):
                a = aux_t.get(sig, {})
                base, lvl = a.get("base_mean"), a.get("level")
                if _ok(base) and _ok(lvl) and base > 0 and lvl < base:
                    pct = (base - lvl) / base * 100
                    if pct > best:
                        best, txt = pct, f"Wearable data shows {pct:.0f}% {noun} than her usual over the last week"
            return txt if txt and best >= 5 else "Wearable data suggests less rest or activity than her usual"
        if not _ok(f.get("wear_sleephours_7")) and not _ok(f.get("wear_steps_7")):
            return None
        return "Wearable sleep and activity are close to her usual"

    if signal == "drift":
        if raises:
            moving = [(s, a) for s, a in aux_t.items()
                      if _ok(a.get("sus")) and a["sus"] >= 3 and
                      ((_ok(a.get("cp")) and a["cp"] >= 0.5) or (_ok(a.get("cusum")) and a["cusum"] >= 4))]
            if moving:
                names = [DRIFT_NAME[s] for s, _ in moving][:3]
                starts = [a["cp_start"] for _, a in moving if a.get("cp_start", -1) >= 0]
                when = _date_str(dates[min(starts)]) if starts and dates else "recently"
                if len(names) == 1:
                    return f"Her {names[0]} shifted away from her usual pattern around {when}"
                return (f"Several daily signals ({', '.join(names)}) have shifted away from her usual "
                        f"pattern since around {when}")
            return "Her daily check-ins are starting to move away from her usual pattern"
        if not any(_ok(a.get("base_n")) and a["base_n"] >= 5 for a in aux_t.values()):
            return "There are not yet enough check-ins to compare with her usual pattern"
        return "No sustained change from her usual pattern has been detected"

    if signal == "engagement":
        n_tot, rate, ratio = f.get("eng_n_total"), f.get("eng_rate14"), f.get("eng_ratio")
        if raises:
            if not _ok(n_tot) or n_tot < 7:
                return "There are only a few check-ins so far, so this estimate is less certain"
            k = int(round(rate * min(14, n_tot))) if _ok(rate) else 0
            if _ok(ratio) and ratio < 0.8:
                return f"She has checked in on {k} of the last 14 days, less often than she used to"
            return f"She has checked in on {k} of the last 14 days"
        if not _ok(n_tot) or n_tot < 7:
            return "She has started checking in"
        return "She has been checking in regularly"
    return "A change in her recent check-ins contributed to this estimate"
