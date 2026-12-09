"""python -m personas.demo_exports -> apps/web/data/demo/{cohort,fairness,metrics}.json

cohort.json : 60 synthetic TEST-SET mothers (never seen in training), each observed up to a random
              postpartum day in [14, 84] such that "today" = 2026-12-01; scored by the real model.
fairness.json / metrics.json : copied from services/ml/reports/metrics.json (run `make eval` first).
"""
from __future__ import annotations

import json
from datetime import date, timedelta

import joblib
import numpy as np

from core.settings import COHORT_PATH, DATA_SEED, FEATURES_PATH, PERSONAS_PATH, REPORTS_DIR
from features.build import cohort_to_raw
from models.dataset import labels_for
from models.predictor import Predictor

TODAY = date(2026, 12, 1)
OUT = PERSONAS_PATH.parent
N_DEMO = 60
QUEUE_TARGET = {"low": N_DEMO - 18, "watch": 10, "elevated": 6, "hard_crisis": 2}
NAMES = {
    "kn": ["Kavya", "Shruthi", "Divya", "Sahana", "Bhavya", "Anitha", "Chaitra", "Pavithra", "Rekha", "Spoorthi",
           "Nayana", "Ramya", "Deepa", "Harini", "Ashwini", "Megha", "Vidya", "Sowmya"],
    "hi": ["Priya", "Neha", "Sunita", "Anjali", "Kiran", "Seema", "Ritu", "Sapna", "Pooja", "Geeta", "Mamta",
           "Sarita", "Rani", "Komal", "Preeti", "Jyoti", "Shabnam", "Rukhsar"],
    "hinglish": ["Aditi", "Simran", "Nisha", "Ishita", "Riya", "Tanya", "Sneha", "Ayesha", "Payal", "Muskan",
                 "Khushi", "Sana"],
    "en": ["Shalini", "Nandini", "Zoya", "Tanvi", "Grace", "Mary", "Fatima", "Roshni", "Farah", "Meghna",
           "Anita", "Sheela", "Esther", "Lavanya"],
}
REGIONS = {
    "kn": {True: ["Mandya, Karnataka", "Tumakuru, Karnataka", "Hassan, Karnataka", "Belagavi, Karnataka",
                  "Chikkaballapur, Karnataka"],
           False: ["Bengaluru, Karnataka", "Mysuru, Karnataka", "Hubballi, Karnataka"]},
    "hi": {True: ["Sehore, Madhya Pradesh", "Barabanki, Uttar Pradesh", "Sikar, Rajasthan", "Gaya, Bihar"],
           False: ["Indore, Madhya Pradesh", "Lucknow, Uttar Pradesh", "Jaipur, Rajasthan", "Patna, Bihar"]},
    "en": {True: ["Ramanagara, Karnataka", "Kolar, Karnataka"],
           False: ["Bengaluru, Karnataka", "Mumbai, Maharashtra", "Hyderabad, Telangana", "Pune, Maharashtra"]},
}
LOCALE = {"en": "en", "hi": "hi", "hinglish": "hi", "kn": "kn"}


def _r(v):
    return None if v is None or (isinstance(v, float) and np.isnan(v)) else int(v)


def export_cohort(pred: Predictor) -> dict:
    cohort = joblib.load(COHORT_PATH)
    meta = cohort["meta"]
    rm = joblib.load(FEATURES_PATH)["rm"]
    test_rows = np.sort(rm.loc[rm["split"] == "test", "row"].unique())
    rng = np.random.default_rng(DATA_SEED + 77)
    candidates = rng.permutation(test_rows)
    used: dict[str, set] = {}
    mothers = []
    tiers = {"low": 0, "watch": 0, "elevated": 0, "urgent": 0}
    queue_counts = dict.fromkeys(QUEUE_TARGET, 0)
    for r in candidates:
        j = len(mothers)
        m = meta.iloc[r]
        k = int(rng.integers(14, 85))                     # postpartum day "today"
        delivery = TODAY - timedelta(days=k)
        dates = [delivery + timedelta(days=d) for d in range(1, k + 1)]
        raw = cohort_to_raw(cohort, pred.featurizer, np.array([r]))
        raw = {kk: v[:, :k] for kk, v in raw.items()}
        score = pred.score_days(raw, dates, f"c{j+1:03d}")[0]
        tier = score["tier"]
        if score["drift"]["drifting"] or tier == "urgent" or np.any(raw["epds"][0, :, 9] > 0):
            continue
        # Script two new item-10 submissions after scoring. The saved model
        # output still describes the preceding history, independent of safety.
        kind = "hard_crisis" if tier == "low" and queue_counts["hard_crisis"] < QUEUE_TARGET["hard_crisis"] else tier
        if queue_counts[kind] == QUEUE_TARGET[kind]:
            continue
        queue_counts[kind] += 1
        tiers[score["tier"]] += 1
        lang = m["language"]
        pool = [n for n in NAMES[lang] if n not in used.setdefault(lang, set())] or NAMES[lang]
        name = pool[int(rng.integers(len(pool)))]
        used[lang].add(name)
        rk = "en" if lang == "en" else ("kn" if lang == "kn" else "hi")
        region = REGIONS[rk][bool(m["rural"])][int(rng.integers(len(REGIONS[rk][bool(m["rural"])])))]
        days = []
        for d in range(max(1, k - 41), k + 1):
            i = d - 1
            if not cohort["checkin"][r, i]:
                continue                                      # realistic gaps: missed days are omitted
            days.append({"day": d, "date": dates[i].isoformat(), "mood": _r(cohort["mood"][r, i]),
                         "sleep": _r(cohort["sleep"][r, i]), "energy": _r(cohort["energy"][r, i])})
        epds = []
        for d in range(7, k + 1, 7):
            it = cohort["epds"][r, d - 1]
            if not np.isnan(it[0]):
                epds.append({"date": dates[d - 1].isoformat(), "items": [int(x) for x in it], "total": int(it.sum())})
        if kind == "hard_crisis":
            items = [0, 1, 1, 1, 0, 1, 1, 0, 1, queue_counts[kind]]
            epds.append({"date": (TODAY + timedelta(days=1)).isoformat(), "items": items, "total": sum(items)})
        onset = int(m["onset_day"])
        mothers.append({
            "id": f"c{j+1:03d}", "name": name, "ageBand": m["age_band"], "locale": LOCALE[lang],
            "language": lang, "region": region, "setting": "rural" if m["rural"] else "urban",
            "literacy": m["literacy"], "deliveryDate": delivery.isoformat(), "postpartumDay": k,
            "days": days, "epds": epds, "score": score,
            "label": bool(labels_for(np.array([onset]), np.array([k]))[0]),
            "episodeBy12Weeks": bool(m["label_ep84"]),
            "latentClass": m["cls"],
        })
        if len(mothers) == N_DEMO:
            break
    if queue_counts != QUEUE_TARGET:
        raise RuntimeError(f"Incomplete demo queue: {queue_counts}")
    out = {"generatedAt": TODAY.isoformat(), "modelVersion": pred.version, "synthetic": True,
           "disclaimer": "Synthetic held-out test-set mothers from the MindMom simulator, scored by a model trained on "
                         "synthetic data. 'label' = latent episode under way or starting within 7 days of today "
                         "(ground truth known only because the data are simulated). Not real patients.",
           "tierCounts": tiers, "mothers": mothers}
    (OUT / "cohort.json").write_text(json.dumps(out, indent=1, ensure_ascii=False), encoding="utf-8")
    return tiers


def export_metrics() -> None:
    M = json.loads((REPORTS_DIR / "metrics.json").read_text())
    fair = M["fairness"]
    rename = {"language": "language", "age_band": "ageBand", "rural": "setting", "literacy": "literacy"}
    by = {}
    for attr, d in fair["by_attribute"].items():
        groups = []
        for g in d["groups"]:
            gname = g["group"]
            if attr == "rural":
                gname = "rural" if gname == "True" else "urban"
            groups.append({"group": gname, "n": g["n_rows"], "positives": g["n_pos"], "sensitivity": g["sensitivity"],
                           "specificity": g["specificity"], "sensGapPts": g["sens_gap_vs_overall_pts"],
                           "specGapPts": g["spec_gap_vs_overall_pts"]})
        by[rename[attr]] = {"groups": groups, "maxSensGapPts": d["max_sens_gap_pts"],
                            "maxSpecGapPts": d["max_spec_gap_pts"], "flagged": d["flag_gap_gt_5pts"]}
    (OUT / "fairness.json").write_text(json.dumps({
        "modelVersion": M["modelVersion"], "synthetic": True, "generatedAt": M["created_at"],
        "unit": "test-set scoring rows (mother x scoring day), LightGBM at the 'elevated' threshold",
        "note": "Region is reported as setting (rural/urban); the simulator has no finer geography. "
                "Gap flag = max-min difference > 5 percentage points.",
        "overall": {"sensitivity": fair["overall_sensitivity"], "specificity": fair["overall_specificity"]},
        "byAttribute": by}, indent=1), encoding="utf-8")
    keep = ["modelVersion", "created_at", "dataSeed", "synthetic", "labelHorizonDays", "smoothDays", "thresholds",
            "cohort", "test", "ablation", "lead_time", "false_alarms", "robustness", "safety_classifier"]
    demo = {k: M.get(k) for k in keep}
    demo["disclaimer"] = ("All metrics are on SYNTHETIC held-out mothers from the MindMom simulator. They measure how "
                          "well the model recovers the simulator's latent structure, not real-world accuracy. "
                          "Not clinically validated.")
    (OUT / "metrics.json").write_text(json.dumps(demo, indent=1), encoding="utf-8")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    tiers = export_cohort(Predictor())
    print(f"[demo] cohort.json tiers {tiers}")
    export_metrics()
    print(f"[demo] wrote cohort.json, fairness.json, metrics.json -> {OUT}")


if __name__ == "__main__":
    main()
