"""python -m eval.run -> reports/eval_report.{md,html}, reports/metrics.json, reports/*.png,
reports/false_negatives.csv, artifacts/v<ver>/manifest.json.

Everything here is evaluated on SYNTHETIC held-out mothers (split by mother).
"""
from __future__ import annotations

import hashlib
import json
import os
import time
from datetime import datetime, timezone

import joblib
import matplotlib
import numpy as np
import pandas as pd

os.environ.setdefault("LOKY_MAX_CPU_COUNT", "4")
matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from sklearn.calibration import calibration_curve  # noqa: E402
from sklearn.cluster import KMeans  # noqa: E402
from sklearn.metrics import (average_precision_score, brier_score_loss, precision_recall_curve,  # noqa: E402
                             roc_auc_score, roc_curve)

from core.settings import (ARTIFACT_DIR, COHORT_PATH, DATA_SEED, EPDS_CUTOFF, FEATURES_PATH,  # noqa: E402
                           LABEL_HORIZON_DAYS, MODEL_VERSION, N_DAYS, REPORTS_DIR, SCORING_DAYS,
                           SMOOTH_DAYS, THRESHOLDS_PATH)
from eval.report import write_report  # noqa: E402
from features.build import FEATURES, build_features, cohort_to_raw, feature_group  # noqa: E402
from models.dataset import build_scoring_rows  # noqa: E402
from models.learners import choose_thresholds, fit_isotonic, make_lgbm, smooth_causal, tiers_vec  # noqa: E402
from models.predictor import P_MAX, P_MIN  # noqa: E402
from synth.assumptions import ASSUMPTIONS, DISCLAIMER  # noqa: E402
from synth.generator import ObsConfig, simulate_cohort  # noqa: E402

C = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17"]
FI = {n: i for i, n in enumerate(FEATURES)}
plt.rcParams.update({"axes.spines.top": False, "axes.spines.right": False, "axes.grid": True,
                     "grid.color": "#e6e6e6", "axes.edgecolor": "#999999", "font.size": 10,
                     "axes.titleweight": "bold", "lines.linewidth": 2})


def binmetrics(y, p, thr) -> dict:
    y = np.asarray(y).astype(int)
    f = p >= thr
    tp, fp = int((f & (y == 1)).sum()), int((f & (y == 0)).sum())
    fn, tn = int((~f & (y == 1)).sum()), int((~f & (y == 0)).sum())
    sd = lambda a, b: round(a / b, 4) if b else None  # noqa: E731
    out = {"n": int(len(y)), "prevalence": round(float(y.mean()), 4),
           "auroc": round(float(roc_auc_score(y, p)), 4) if 0 < y.sum() < len(y) else None,
           "auprc": round(float(average_precision_score(y, p)), 4) if y.sum() else None,
           "brier": round(float(brier_score_loss(y, p)), 4), "threshold": round(float(thr), 4),
           "accuracy": sd(tp + tn, len(y)), "sensitivity": sd(tp, tp + fn), "specificity": sd(tn, tn + fp),
           "ppv": sd(tp, tp + fp), "npv": sd(tn, tn + fn), "confusion": {"tp": tp, "fp": fp, "fn": fn, "tn": tn}}
    return out


def sha256(path) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for chunk in iter(lambda: fh.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def cal_lgbm(b, X):
    return np.clip(b["iso"].predict(b["lgbm"].predict_proba(X)[:, 1]), P_MIN, P_MAX)


def cal_lr(b, X):
    return np.clip(b["iso_lr"].predict(b["lr"].predict_proba(X)[:, 1]), P_MIN, P_MAX)


def daily_smoothed(fn, X3):
    N, D, F = X3.shape
    return smooth_causal(fn(X3.reshape(-1, F).astype(float)).reshape(N, D), SMOOTH_DAYS)


def daily_tiers(b, X3):
    """Smoothed probability and tier per (mother, day), with the EPDS item-10 safety floor."""
    P = daily_smoothed(lambda Z: cal_lgbm(b, Z), X3)
    t = tiers_vec(P.ravel(), b["thresholds"]).reshape(P.shape)
    t[np.nan_to_num(X3[..., FI["epds_i10"]]) > 0] = 3
    return P, t


def at_rows(P, rows_m, rm_sub):
    pos = {m: i for i, m in enumerate(rows_m)}
    return P[[pos[r] for r in rm_sub["row"].values], rm_sub["day"].values - 1]


def main() -> None:
    t0 = time.time()
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)
    b = joblib.load(ARTIFACT_DIR / "model.joblib")
    th = b["thresholds"]
    d = joblib.load(FEATURES_PATH)
    X, rm = d["X"].astype(float), d["rm"]
    cohort = joblib.load(COHORT_PATH)
    meta = cohort["meta"]
    y = rm["y"].values
    tr, va, te = [(rm["split"] == s).values for s in ("train", "val", "test")]
    M: dict = {"modelVersion": MODEL_VERSION, "dataSeed": DATA_SEED, "synthetic": True, "smoothDays": SMOOTH_DAYS,
               "labelHorizonDays": LABEL_HORIZON_DAYS, "scoringDays": SCORING_DAYS, "thresholds": th}

    # ---------------- cohort summary ----------------
    M["cohort"] = {
        "mothers": int(len(meta)), "days": N_DAYS, "scoringRows": int(len(rm)),
        "split_mothers": {s: int((rm.drop_duplicates("row")["split"] == s).sum()) for s in ("train", "val", "test")},
        "class_mix": meta["cls"].value_counts(normalize=True).round(4).to_dict(),
        "episode_by_day84": round(float(meta["label_ep84"].mean()), 4),
        "row_positive_rate": round(float(y.mean()), 4),
        "checkin_rate": round(float(meta["checkin_rate"].mean()), 4),
        "voice_users": round(float(meta["voice_user"].mean()), 4), "wearable": round(float(meta["has_wear"].mean()), 4),
    }
    ep = meta["label_ep84"].values
    e13 = meta["epds13_day"].values > 0
    M["cohort"]["epds13_rule_vs_episode"] = {
        "sensitivity": round(float(e13[ep].mean()), 4), "specificity": round(float((~e13[~ep]).mean()), 4)}

    # ---------------- main metrics ----------------
    te_m = np.sort(rm.loc[te, "row"].unique())
    X3, aux = build_features(cohort_to_raw(cohort, b["featurizer"], te_m), return_aux=True)
    X3 = X3.astype(float)
    P3, T3 = daily_tiers(b, X3)
    p_l = at_rows(P3, te_m, rm[te])
    p_r = at_rows(daily_smoothed(lambda Z: cal_lr(b, Z), X3), te_m, rm[te])
    pre = rm.loc[te, "pre_detection"].values
    M["test"] = {
        "lightgbm": binmetrics(y[te], p_l, th["elevated"]),
        "logreg": binmetrics(y[te], p_r, b["thresholds_lr"]["elevated"]),
        "lightgbm_pre_detection_subset": binmetrics(y[te][pre], p_l[pre], th["elevated"]),
        "logreg_pre_detection_subset": binmetrics(y[te][pre], p_r[pre], b["thresholds_lr"]["elevated"]),
    }
    tv = tiers_vec(p_l, th)
    M["test"]["tier_distribution"] = {
        lab: {t: round(float((tv[y[te] == lab] == k).mean()), 4) for k, t in enumerate(["low", "watch", "elevated", "urgent"])}
        for lab in (0, 1)}
    M["test"]["tier_distribution"] = {"negatives": M["test"]["tier_distribution"][0],
                                      "positives": M["test"]["tier_distribution"][1]}
    # plots: ROC / PR / calibration / confusion
    fig, ax = plt.subplots(1, 3, figsize=(14, 4.2))
    for k, (nm, p) in enumerate([("LightGBM", p_l), ("Logistic regression", p_r)]):
        fpr, tpr, _ = roc_curve(y[te], p)
        ax[0].plot(fpr, tpr, color=C[k], label=f"{nm} (AUROC {roc_auc_score(y[te], p):.3f})")
        pr, rc, _ = precision_recall_curve(y[te], p)
        ax[1].plot(rc, pr, color=C[k], label=f"{nm} (AUPRC {average_precision_score(y[te], p):.3f})")
        fp_, mp_ = calibration_curve(y[te], p, n_bins=10, strategy="quantile")
        ax[2].plot(mp_, fp_, "o-", color=C[k], ms=5, label=nm)
    ax[0].plot([0, 1], [0, 1], color="#bbbbbb", lw=1, ls="--")
    ax[2].plot([0, 1], [0, 1], color="#bbbbbb", lw=1, ls="--")
    ax[0].set(title="ROC (test, synthetic)", xlabel="False positive rate", ylabel="True positive rate")
    ax[1].set(title="Precision-recall (test)", xlabel="Recall", ylabel="Precision")
    ax[2].set(title="Calibration (isotonic on val)", xlabel="Predicted probability", ylabel="Observed rate")
    for a in ax:
        a.legend(frameon=False, fontsize=8)
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "roc_pr_calibration.png", dpi=130)
    plt.close(fig)
    fig, ax = plt.subplots(1, 2, figsize=(8, 3.6))
    for a, (nm, key) in zip(ax, [("LightGBM", "lightgbm"), ("Logistic regression", "logreg")]):
        cm = M["test"][key]["confusion"]
        mat = np.array([[cm["tn"], cm["fp"]], [cm["fn"], cm["tp"]]])
        a.imshow(mat, cmap="Blues")
        a.grid(False)
        for i in range(2):
            for j in range(2):
                a.text(j, i, f"{mat[i, j]:,}", ha="center", va="center",
                       color="white" if mat[i, j] > mat.max() / 2 else "#191919", fontsize=12)
        a.set_xticks([0, 1], ["below elevated", "elevated+"])
        a.set_yticks([0, 1], ["no episode", "episode"])
        a.set_title(f"{nm} @ elevated threshold")
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "confusion_matrix.png", dpi=130)
    plt.close(fig)

    # ---------------- ablation ----------------
    groups = np.array([feature_group(n) for n in FEATURES])
    steps = [("EPDS only", {"epds"}), ("+ text", {"epds", "text"}), ("+ voice", {"epds", "text", "voice"}),
             ("+ drift (baseline deviation)", {"epds", "text", "voice", "drift"}),
             ("all (+ ratings, engagement, wearable)", {"epds", "text", "voice", "drift", "wearable",
                                                        "ratings_engagement"})]
    abl = []
    for nm, gs in steps:
        cols = np.flatnonzero(np.isin(groups, list(gs)))
        m = make_lgbm(DATA_SEED).fit(X[tr][:, cols], y[tr])
        pv = m.predict_proba(X[va][:, cols])[:, 1]
        iso = fit_isotonic(pv, y[va])
        t_ = choose_thresholds(iso.predict(pv), y[va])
        pt = iso.predict(m.predict_proba(X[te][:, cols])[:, 1])
        r = binmetrics(y[te], pt, t_["elevated"])
        rp = binmetrics(y[te][pre], pt[pre], t_["elevated"])
        abl.append({"model": nm, "n_features": int(len(cols)), "auroc": r["auroc"], "auprc": r["auprc"],
                    "sensitivity": r["sensitivity"], "specificity": r["specificity"], "ppv": r["ppv"],
                    "brier": r["brier"], "pre_detection_auroc": rp["auroc"]})
    M["ablation"] = abl
    fig, ax = plt.subplots(figsize=(8, 3.6))
    xs = np.arange(len(abl))
    ax.bar(xs - 0.2, [a["auroc"] for a in abl], 0.38, color=C[0], label="AUROC (all test rows)")
    ax.bar(xs + 0.2, [a["pre_detection_auroc"] for a in abl], 0.38, color=C[1], label="AUROC (not yet EPDS>=13)")
    ax.set_xticks(xs, [a["model"].replace(" (", "\n(") for a in abl], fontsize=8)
    ax.set_ylim(0.5, 1.0)
    ax.set_title("Ablation: cumulative modality groups (LightGBM)")
    ax.legend(frameon=False, fontsize=8)
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "ablation.png", dpi=130)
    plt.close(fig)

    # ---------------- daily scoring of test mothers ----------------
    tm = meta.iloc[te_m].reset_index(drop=True)
    drift_flag = X3[:, :, FI["drift_n_signals"]] >= 1

    # ---------------- lead time ----------------
    def first_day(mask_row, start=0):
        idx = np.flatnonzero(mask_row[start:])
        return int(idx[0] + start + 1) if len(idx) else None

    rows = []
    for i, r in tm.iterrows():
        if not r["label_ep84"]:
            continue
        el = T3[i] >= 2
        el2 = el & np.concatenate([[False], el[:-1]])
        ramp_start = int(max(1, np.floor(r["lat_onset"]))) if r["lat_onset"] < 900 else 1
        rows.append({"cls": r["cls"], "epds13_day": r["epds13_day"] if r["epds13_day"] > 0 else None,
                     "onset_day": r["onset_day"], "ramp_start": ramp_start,
                     "flag_any": first_day(el, 7), "flag_after_ramp": first_day(el, ramp_start - 1),
                     "flag_2consec": first_day(el2, ramp_start - 1),
                     "drift_flag": first_day(drift_flag[i], ramp_start - 1),
                     "pre_ramp_flag": bool(el[7:ramp_start - 1].any()) if ramp_start > 8 else False})
    L = pd.DataFrame(rows)

    def lead_stats(df, col):
        sub = df[df["epds13_day"].notna()]
        lead = (sub["epds13_day"] - sub[col]).dropna()
        never = sub[col].isna().sum()
        return {"n_mothers_with_epds13": int(len(sub)), "n_flagged": int(len(lead)), "never_flagged": int(never),
                "median_days": float(np.median(lead)) if len(lead) else None,
                "iqr_days": [float(np.percentile(lead, 25)), float(np.percentile(lead, 75))] if len(lead) else None,
                "pct_flagged_earlier": round(float((lead > 0).mean()), 4) if len(lead) else None,
                "pct_flagged_7plus_days_earlier": round(float((lead >= 7).mean()), 4) if len(lead) else None}

    gd = L[L["cls"] == "gradual_decline"]
    M["lead_time"] = {
        "definition": "lead = (first day weekly EPDS total >= 13) - (first day model tier >= elevated, counted from "
                      "the start of her latent decline); positive = our system earlier. Mothers whose EPDS never "
                      "reached 13 within 84 days are excluded from lead stats and counted separately.",
        "gradual_decline": {"model_elevated": lead_stats(gd, "flag_after_ramp"),
                            "model_elevated_2_consecutive_days": lead_stats(gd, "flag_2consec"),
                            "drift_detector_only": lead_stats(gd, "drift_flag"),
                            "pct_flagged_before_decline_began": round(float(gd["pre_ramp_flag"].mean()), 4),
                            "episodes_never_reaching_epds13": int(gd["epds13_day"].isna().sum()),
                            "of_those_flagged_by_model": int((gd["epds13_day"].isna() & gd["flag_after_ramp"].notna()).sum())},
        "all_episodes": {"model_elevated": lead_stats(L, "flag_after_ramp")},
    }
    neg = ~tm["label_ep84"].values
    ever = (T3[:, 13:] >= 2).any(1)
    M["false_alarms"] = {
        "non_episode_mothers_ever_elevated_days14_84": round(float(ever[neg].mean()), 4),
        "non_episode_mother_days_elevated": round(float((T3[neg, 13:] >= 2).mean()), 4),
        "non_episode_mothers_ever_drift_flag": round(float(drift_flag[neg, 13:].any(1).mean()), 4),
        "by_class_ever_elevated": {c: round(float(ever[(tm["cls"] == c).values & neg].mean()), 4)
                                   for c in tm.loc[neg, "cls"].unique()},
    }
    lg = gd.dropna(subset=["epds13_day", "flag_after_ramp"])
    fig, ax = plt.subplots(figsize=(7, 3.6))
    ax.hist(lg["epds13_day"] - lg["flag_after_ramp"], bins=np.arange(-30, 50, 3), color=C[0], edgecolor="white")
    ax.axvline(0, color="#666666", lw=1, ls="--")
    ax.set(title="Gradual decline: days our flag precedes EPDS >= 13 (test)", xlabel="lead (days, >0 = earlier)",
           ylabel="mothers")
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "lead_time.png", dpi=130)
    plt.close(fig)

    # ---------------- false negatives ----------------
    te_rows = rm[te].reset_index(drop=True)
    Xt = X[te]
    fn = (y[te] == 1) & (p_l < th["elevated"])
    theme = cohort["theme"]
    recs = []
    for k in np.flatnonzero(fn):
        r = te_rows.iloc[k]
        day, mrow = int(r["day"]), int(r["row"])
        th14 = [t for t in theme[mrow, max(0, day - 14):day] if t is not None]
        x = Xt[k]
        rec = {"pseudo_id": r["pseudo_id"], "day": day, "cls": r["cls"], "language": r["language"],
               "literacy": r["literacy"], "age_band": r["age_band"], "rural": bool(r["rural"]),
               "onset_day": int(r["onset_day"]), "days_until_onset": int(r["onset_day"] - day),
               "prob": round(float(p_l[k]), 4), "checkin_rate14": float(np.nan_to_num(x[FI["eng_rate14"]])),
               "texts14": len(th14), "masked_texts14": sum(t == "masked" for t in th14),
               "voice14": float(np.nan_to_num(x[FI["eng_voice_n14"]])),
               "has_wearable": bool(not np.isnan(x[FI["wear_sleephours_7"]])),
               "epds_days_since": float(x[FI["epds_days_since"]]) if not np.isnan(x[FI["epds_days_since"]]) else 99.0,
               "epds_total": float(x[FI["epds_total"]]) if not np.isnan(x[FI["epds_total"]]) else None}
        if rec["days_until_onset"] > 0:
            g = "pre-onset: episode had not started yet at scoring time"
        elif rec["checkin_rate14"] < 0.3:
            g = "sparse engagement (<30% check-ins in last 14 days)"
        elif rec["epds_days_since"] > 13:
            g = "no recent weekly questionnaire (>13 days)"
        elif rec["masked_texts14"] >= 1 and rec["masked_texts14"] >= rec["texts14"] / 2:
            g = "masked / minimised text ('fine', 'all ok')"
        elif rec["texts14"] == 0 and rec["voice14"] == 0:
            g = "ratings + EPDS only (no text or voice)"
        else:
            g = "borderline: signals present but weak"
        rec["rule_group"] = g
        recs.append(rec)
    FN = pd.DataFrame(recs)
    FN.to_csv(REPORTS_DIR / "false_negatives.csv", index=False)
    clusters = []
    if len(FN) >= 8:
        desc = FN[["days_until_onset", "checkin_rate14", "texts14", "masked_texts14", "voice14", "epds_days_since"]].copy()
        desc["has_wearable"] = FN["has_wearable"].astype(float)
        Z = (desc - desc.mean()) / desc.std().replace(0, 1)
        km = KMeans(n_clusters=4, n_init=10, random_state=DATA_SEED).fit(Z.values)
        FN["cluster"] = km.labels_
        for c in range(4):
            s = FN[FN["cluster"] == c]
            clusters.append({"cluster": c, "n": int(len(s)),
                             "median_days_until_onset": float(s["days_until_onset"].median()),
                             "median_checkin_rate14": round(float(s["checkin_rate14"].median()), 3),
                             "mean_texts14": round(float(s["texts14"].mean()), 2),
                             "mean_masked14": round(float(s["masked_texts14"].mean()), 2),
                             "pct_no_voice": round(float((s["voice14"] == 0).mean()), 3),
                             "pct_no_wearable": round(float((~s["has_wearable"]).mean()), 3),
                             "top_class": s["cls"].value_counts().index[0],
                             "pct_low_literacy": round(float((s["literacy"] == "low").mean()), 3)})
        FN.to_csv(REPORTS_DIR / "false_negatives.csv", index=False)
    M["false_negatives"] = {
        "n_fn_rows": int(len(FN)), "n_positive_rows": int((y[te] == 1).sum()),
        "n_fn_mothers": int(FN["pseudo_id"].nunique()) if len(FN) else 0,
        "rule_groups": FN["rule_group"].value_counts().to_dict() if len(FN) else {},
        "by_class": FN["cls"].value_counts().to_dict() if len(FN) else {},
        "kmeans_clusters": clusters,
        "pct_no_voice": round(float((FN["voice14"] == 0).mean()), 4) if len(FN) else None,
        "pct_no_wearable": round(float((~FN["has_wearable"]).mean()), 4) if len(FN) else None,
        "pct_low_literacy": round(float((FN["literacy"] == "low").mean()), 4) if len(FN) else None,
    }

    # ---------------- fairness ----------------
    fair = {}
    yt = y[te]
    fl = p_l >= th["elevated"]
    o_sens, o_spec = fl[yt == 1].mean(), (~fl[yt == 0]).mean()
    for attr in ("language", "age_band", "rural", "literacy"):
        rows_ = []
        for v, idx in te_rows.groupby(attr).indices.items():
            yy, ff = yt[idx], fl[idx]
            se = float(ff[yy == 1].mean()) if (yy == 1).any() else None
            sp = float((~ff[yy == 0]).mean()) if (yy == 0).any() else None
            rows_.append({"group": str(v), "n_rows": int(len(idx)), "n_pos": int((yy == 1).sum()),
                          "sensitivity": round(se, 4) if se is not None else None,
                          "specificity": round(sp, 4) if sp is not None else None,
                          "sens_gap_vs_overall_pts": round((se - o_sens) * 100, 1) if se is not None else None,
                          "spec_gap_vs_overall_pts": round((sp - o_spec) * 100, 1) if sp is not None else None})
        sens_ = [r["sensitivity"] for r in rows_ if r["sensitivity"] is not None]
        spec_ = [r["specificity"] for r in rows_ if r["specificity"] is not None]
        fair[attr] = {"groups": rows_, "max_sens_gap_pts": round((max(sens_) - min(sens_)) * 100, 1),
                      "max_spec_gap_pts": round((max(spec_) - min(spec_)) * 100, 1)}
        fair[attr]["flag_gap_gt_5pts"] = bool(fair[attr]["max_sens_gap_pts"] > 5 or fair[attr]["max_spec_gap_pts"] > 5)
    M["fairness"] = {"overall_sensitivity": round(float(o_sens), 4), "overall_specificity": round(float(o_spec), 4),
                     "by_attribute": fair}
    fig, ax = plt.subplots(1, 4, figsize=(15, 3.6), sharey=True)
    for a, attr in zip(ax, fair):
        gs_ = fair[attr]["groups"]
        xs = np.arange(len(gs_))
        a.bar(xs - 0.2, [g["sensitivity"] for g in gs_], 0.38, color=C[0], label="sensitivity")
        a.bar(xs + 0.2, [g["specificity"] for g in gs_], 0.38, color=C[1], label="specificity")
        a.set_xticks(xs, [g["group"] for g in gs_], fontsize=8)
        a.set_title(attr)
        a.set_ylim(0, 1)
    ax[0].legend(frameon=False, fontsize=8)
    fig.suptitle("Fairness at the elevated threshold (test, synthetic)", fontweight="bold")
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "fairness.png", dpi=130)
    plt.close(fig)

    # ---------------- robustness ----------------
    te_idx = meta.iloc[te_m]["mother_idx"].values
    sweeps = [("baseline (training generator)", ObsConfig()),
              ("noise x1.5", ObsConfig(noise_scale=1.5)), ("noise x2.0", ObsConfig(noise_scale=2.0)),
              ("+30% missingness", ObsConfig(extra_drop=0.3)), ("+60% missingness", ObsConfig(extra_drop=0.6)),
              ("effects x0.7 (generator shift)", ObsConfig(effect_scale=0.7)),
              ("+30% masked text", ObsConfig(mask_boost=0.3)),
              ("combined: noise x1.5, +30% missing, effects x0.8, +20% masked",
               ObsConfig(noise_scale=1.5, extra_drop=0.3, effect_scale=0.8, mask_boost=0.2))]
    rob = []
    for nm, cfg in sweeps:
        coh = simulate_cohort(len(meta), DATA_SEED, N_DAYS, cfg, indices=te_idx)
        Xr, rr = build_scoring_rows(coh, b["featurizer"])
        Xr3 = build_features(cohort_to_raw(coh, b["featurizer"])).astype(float)
        allm = np.arange(len(te_idx))
        pr_ = at_rows(daily_smoothed(lambda Z: cal_lgbm(b, Z), Xr3), allm, rr)
        rr_ = at_rows(daily_smoothed(lambda Z: cal_lr(b, Z), Xr3), allm, rr)
        m1 = binmetrics(rr["y"].values, pr_, th["elevated"])
        m2 = binmetrics(rr["y"].values, rr_, b["thresholds_lr"]["elevated"])
        epds_only = np.nan_to_num(Xr[:, FI["epds_total"]])
        m3 = binmetrics(rr["y"].values, epds_only / 30.0, EPDS_CUTOFF / 30.0)
        rob.append({"condition": nm, "lgbm_auroc": m1["auroc"], "lgbm_sens": m1["sensitivity"],
                    "lgbm_spec": m1["specificity"], "lr_auroc": m2["auroc"], "lr_sens": m2["sensitivity"],
                    "epds13_rule_sens": m3["sensitivity"], "epds13_rule_spec": m3["specificity"]})
    M["robustness"] = rob
    fig, ax = plt.subplots(figsize=(9, 3.8))
    xs = np.arange(len(rob))
    ax.plot(xs, [r["lgbm_auroc"] for r in rob], "o-", color=C[0], label="LightGBM AUROC")
    ax.plot(xs, [r["lr_auroc"] for r in rob], "s-", color=C[1], label="LogReg AUROC")
    ax.plot(xs, [r["lgbm_sens"] for r in rob], "^--", color=C[2], label="LightGBM sensitivity @ fixed threshold")
    ax.set_xticks(xs, [r["condition"].split(":")[0].replace(" (", "\n(") for r in rob], fontsize=7, rotation=0)
    ax.set_ylim(0.5, 1.0)
    ax.set_title("Robustness: test mothers re-observed under perturbed generators")
    ax.legend(frameon=False, fontsize=8)
    fig.tight_layout()
    fig.savefig(REPORTS_DIR / "robustness.png", dpi=130)
    plt.close(fig)

    # ---------------- safety + feature importance ----------------
    try:
        M["safety_classifier"] = joblib.load(ARTIFACT_DIR / "safety.joblib")["metrics"]
    except FileNotFoundError:
        M["safety_classifier"] = None
    imp = pd.Series(b["lgbm"].booster_.feature_importance("gain"), index=FEATURES)
    M["top_features_gain"] = (imp / imp.sum()).sort_values(ascending=False).head(15).round(4).to_dict()

    # ---------------- write ----------------
    M["created_at"] = datetime.now(timezone.utc).isoformat(timespec="seconds")
    M["runtime_sec"] = round(time.time() - t0, 1)
    (REPORTS_DIR / "metrics.json").write_text(json.dumps(M, indent=2, default=str))
    write_report(M, ASSUMPTIONS, DISCLAIMER, REPORTS_DIR)
    files = {p.name: sha256(p) for p in sorted(ARTIFACT_DIR.glob("*.joblib"))}
    files["thresholds.json"] = sha256(THRESHOLDS_PATH)
    manifest = {"modelVersion": MODEL_VERSION, "created_at": M["created_at"], "data_seed": DATA_SEED,
                "synthetic": True, "files_sha256": files,
                "metrics": {"lightgbm_test": {k: M["test"]["lightgbm"][k] for k in
                                              ("auroc", "auprc", "sensitivity", "specificity", "ppv", "npv", "brier")},
                            "logreg_test": {k: M["test"]["logreg"][k] for k in
                                            ("auroc", "auprc", "sensitivity", "specificity", "ppv", "npv", "brier")}},
                "thresholds": th, "label_horizon_days": LABEL_HORIZON_DAYS,
                "text_embedding": "tfidf-char(2-4)+TruncatedSVD(8) fallback (no sentence-transformers)"}
    (ARTIFACT_DIR / "manifest.json").write_text(json.dumps(manifest, indent=2))
    print(f"[eval] done in {time.time()-t0:.1f}s -> {REPORTS_DIR}")


if __name__ == "__main__":
    main()
