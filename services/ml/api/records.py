"""Convert API records (check-ins + EPDS) into the raw day-tensor used by the feature builder.

Day bucketing: each record's calendar date *in its own timestamp offset* (send IST offsets, e.g.
"2026-12-01T21:30:00+05:30", if you want Indian calendar days; "Z" timestamps bucket by UTC date).
Day 0 = the earliest record date (capped to the last MAX_DAYS days before asOf). Records after
asOf are ignored. Several check-ins on one day are averaged. Raw text is converted to features
transiently and is never stored or logged.
"""
from __future__ import annotations

from datetime import date, timedelta

import numpy as np

from features.build import empty_raw
from features.text import TextFeaturizer
from synth.generator import PROSODY_FIELDS, WEARABLE_FIELDS

MAX_DAYS = 180


def _d(dt) -> date:
    return dt.date()


def records_to_raw(req, featurizer: TextFeaturizer) -> tuple[dict, list[date]]:
    as_of = _d(req.asOf)
    cis = [c for c in req.checkIns if _d(c.at) <= as_of]
    eps = [e for e in req.epds if _d(e.at) <= as_of]
    all_dates = [_d(c.at) for c in cis] + [_d(e.at) for e in eps]
    start = min(all_dates) if all_dates else as_of
    start = max(start, as_of - timedelta(days=MAX_DAYS - 1))
    D = (as_of - start).days + 1
    dates = [start + timedelta(days=i) for i in range(D)]
    raw = empty_raw(1, D)
    acc: dict[tuple[str, int], list] = {}

    def add(key, i, v):
        acc.setdefault((key, i), []).append(v)

    texts, text_idx = [], []
    for c in cis:
        i = (_d(c.at) - start).days
        if i < 0:
            continue
        raw["checkin"][0, i] = True
        for k in ("mood", "sleep", "energy"):
            v = getattr(c, k)
            if v is not None:
                add(k, i, float(v))
        if c.text:
            texts.append(c.text)
            text_idx.append(i)
        elif c.textFeatures is not None:
            add("textf", i, TextFeaturizer.from_client_features(c.textFeatures.model_dump()))
        if c.prosody is not None:
            pd_ = c.prosody.model_dump()
            add("prosody", i, np.array([np.nan if pd_.get(f) is None else float(pd_[f]) for f in PROSODY_FIELDS]))
        if c.wearable is not None:
            wd = c.wearable.model_dump()
            add("wearable", i, np.array([np.nan if wd.get(f) is None else float(wd[f]) for f in WEARABLE_FIELDS]))
    if texts:
        feats = featurizer.transform(texts)      # transient; raw text discarded after this call
        for i, row in zip(text_idx, feats):
            add("textf", i, row)
        del texts
    for (k, i), vs in acc.items():
        if k in ("mood", "sleep", "energy"):
            raw[k][0, i] = float(np.mean(vs))
        else:
            with np.errstate(all="ignore"):
                import warnings
                with warnings.catch_warnings():
                    warnings.simplefilter("ignore")
                    raw[k][0, i] = np.nanmean(np.stack(vs), axis=0)
    for e in sorted(eps, key=lambda e: e.at):
        i = (_d(e.at) - start).days
        if i >= 0:
            raw["epds"][0, i] = np.array(e.items, dtype=float)
    return raw, dates
