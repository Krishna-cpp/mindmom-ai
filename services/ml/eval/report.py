"""Render metrics.json into reports/eval_report.md and a self-contained eval_report.html."""
from __future__ import annotations

import base64
import html
import re
from pathlib import Path


def _fmt(v, pct=False):
    if v is None:
        return "-"
    if isinstance(v, float):
        return f"{v*100:.1f}%" if pct else f"{v:.3f}"
    return str(v)


def _table(headers, rows):
    out = ["| " + " | ".join(headers) + " |", "|" + "---|" * len(headers)]
    out += ["| " + " | ".join(_fmt(c) for c in r) + " |" for r in rows]
    return "\n".join(out)


def build_markdown(M: dict, A: dict, disclaimer: str) -> str:
    L = []
    w = L.append
    w(f"# MindMom AI - ML evaluation report (model v{M['modelVersion']})\n")
    w(f"> **SYNTHETIC DATA - NOT CLINICALLY VALIDATED.** {disclaimer}\n")
    w(f"Generated {M['created_at']} | data seed `{M['dataSeed']}` | runtime {M['runtime_sec']} s\n")

    c = M["cohort"]
    w("## 1. Cohort and task design\n")
    w(f"- {c['mothers']:,} simulated mothers x {c['days']} days; split by mother 60/20/20 "
      f"(train {c['split_mothers']['train']}, val {c['split_mothers']['val']}, test {c['split_mothers']['test']}), "
      f"stratified on the episode label.")
    w(f"- Latent class mix: " + ", ".join(f"{k} {v*100:.1f}%" for k, v in c["class_mix"].items()) + ".")
    w(f"- Episode by week 12: {c['episode_by_day84']*100:.1f}% of mothers. Mean daily check-in rate "
      f"{c['checkin_rate']*100:.0f}%; voice users {c['voice_users']*100:.0f}%; wearables {c['wearable']*100:.0f}%.")
    w(f"- Scoring points: days {M['scoringDays'][0]}, {M['scoringDays'][1]}, ..., {M['scoringDays'][-1]} "
      f"({c['scoringRows']:,} rows). **Label** = latent episode already under way or starting within "
      f"{M['labelHorizonDays']} days (and by day 84). Row positive rate {c['row_positive_rate']*100:.1f}%.")
    w(f"- For reference, the simple rule *ever EPDS >= 13 within 12 weeks* recovers the mother-level episode "
      f"label with sensitivity {c['epds13_rule_vs_episode']['sensitivity']*100:.1f}% and specificity "
      f"{c['epds13_rule_vs_episode']['specificity']*100:.1f}% in this simulator (but it fires late - see lead time).")
    w("- Features are computed causally (day t uses data up to t only) by the same code the API uses.\n")

    w("## 2. Headline metrics (held-out test mothers)\n")
    th = M["thresholds"]
    w(f"Scores are the causal mean of the last {M['smoothDays']} daily calibrated probabilities (as served by the "
      "API). Tier thresholds (chosen on validation with the same smoothing): "
      f"watch >= {th['watch']:.3f}, **elevated >= {th['elevated']:.3f}** (sensitivity >= 0.90 on val), "
      f"urgent >= {th['urgent']:.3f} (val PPV >= 0.80). EPDS item 10 > 0 forces *urgent*.\n")
    hdr = ["model", "subset", "AUROC", "AUPRC", "accuracy", "sensitivity", "specificity", "PPV", "NPV", "Brier", "n"]
    rows = []
    for key, nm, sub in [("lightgbm", "LightGBM (late fusion)", "all rows"),
                         ("logreg", "Logistic regression", "all rows"),
                         ("lightgbm_pre_detection_subset", "LightGBM", "not yet EPDS>=13"),
                         ("logreg_pre_detection_subset", "Logistic regression", "not yet EPDS>=13")]:
        m = M["test"][key]
        rows.append([nm, sub, m["auroc"], m["auprc"], m["accuracy"], m["sensitivity"], m["specificity"], m["ppv"],
                     m["npv"], m["brier"], m["n"]])
    w(_table(hdr, rows) + "\n")
    td = M["test"]["tier_distribution"]
    w("Tier distribution on test rows: negatives " + ", ".join(f"{k} {v*100:.1f}%" for k, v in td["negatives"].items())
      + "; positives " + ", ".join(f"{k} {v*100:.1f}%" for k, v in td["positives"].items()) + ".\n")
    w("![ROC, PR, calibration](roc_pr_calibration.png)\n")
    w("![Confusion matrices](confusion_matrix.png)\n")

    w("## 3. Ablation (cumulative modality groups, LightGBM, test)\n")
    w(_table(["feature set", "#features", "AUROC", "AUPRC", "sensitivity", "specificity", "PPV", "Brier",
              "AUROC (not yet EPDS>=13)"],
             [[a["model"], a["n_features"], a["auroc"], a["auprc"], a["sensitivity"], a["specificity"], a["ppv"],
               a["brier"], a["pre_detection_auroc"]] for a in M["ablation"]]) + "\n")
    w("Ablation uses single-day (unsmoothed) probabilities. Thresholds are re-chosen per row on validation "
      "(sensitivity >= 0.90), so specificity is the comparable "
      "column. 'drift' = personal-baseline deviation features (rolling z, 14-day slope, CUSUM, BOCPD, "
      "sustained days) for mood/sleep/energy/language/voice.\n")
    w("![Ablation](ablation.png)\n")

    lt = M["lead_time"]
    w("## 4. Detection lead time vs an EPDS >= 13 rule\n")
    w(lt["definition"] + "\n")
    gd = lt["gradual_decline"]
    rows = []
    for nm, k in [("model tier >= elevated", "model_elevated"),
                  ("model tier >= elevated, 2 consecutive days", "model_elevated_2_consecutive_days"),
                  ("drift detector only (any signal drifting)", "drift_detector_only")]:
        s = gd[k]
        rows.append([nm, s["n_mothers_with_epds13"], s["n_flagged"], s["median_days"],
                     f"{s['iqr_days'][0]:.0f} to {s['iqr_days'][1]:.0f}" if s["iqr_days"] else "-",
                     s["pct_flagged_earlier"], s["pct_flagged_7plus_days_earlier"]])
    w("**Gradual-decline mothers (test):**\n")
    w(_table(["flag", "mothers (EPDS reached 13)", "flagged", "median lead (days)", "IQR", "% earlier",
              "% >= 7 days earlier"], rows) + "\n")
    w(f"- {gd['pct_flagged_before_decline_began']*100:.1f}% of gradual-decline mothers were already flagged "
      f"elevated before their latent decline began (these early flags are excluded from the lead numbers).")
    w(f"- {gd['episodes_never_reaching_epds13']} gradual-decline mothers had an episode but EPDS never reached 13 "
      f"within 84 days; the model flagged {gd['of_those_flagged_by_model']} of them.")
    s = lt["all_episodes"]["model_elevated"]
    w(f"- All episode classes: median lead {s['median_days']} days (IQR {s['iqr_days']}), "
      f"{(s['pct_flagged_earlier'] or 0)*100:.1f}% flagged earlier than EPDS.")
    fa = M["false_alarms"]
    w(f"- **Cost of earliness:** {fa['non_episode_mothers_ever_elevated_days14_84']*100:.1f}% of non-episode mothers "
      f"are flagged elevated at least once between days 14-84 when scored daily "
      f"({fa['non_episode_mother_days_elevated']*100:.1f}% of their mother-days); "
      f"{fa['non_episode_mothers_ever_drift_flag']*100:.1f}% ever trip the drift detector. By class: "
      + ", ".join(f"{k} {v*100:.1f}%" for k, v in fa["by_class_ever_elevated"].items()) + ".")
    w("- The lead is a property of the simulator (EPDS is weekly, references the past 7 days and crosses 13 only "
      "at higher latent severity). It must be re-measured on real longitudinal data.\n")
    w("![Lead time](lead_time.png)\n")

    fn = M["false_negatives"]
    w("## 5. False-negative analysis (test rows, LightGBM @ elevated)\n")
    w(f"{fn['n_fn_rows']} false-negative scoring rows out of {fn['n_positive_rows']} positives, from "
      f"{fn['n_fn_mothers']} mothers. Every row is listed in `false_negatives.csv`.\n")
    w(_table(["rule group (first match)", "rows"], [[k, v] for k, v in fn["rule_groups"].items()]) + "\n")
    w("By latent class: " + ", ".join(f"{k} {v}" for k, v in fn["by_class"].items()) + ". "
      f"{(fn['pct_no_voice'] or 0)*100:.0f}% had no voice check-in in the prior 14 days, "
      f"{(fn['pct_no_wearable'] or 0)*100:.0f}% no wearable, {(fn['pct_low_literacy'] or 0)*100:.0f}% low literacy.\n")
    if fn["kmeans_clusters"]:
        w("KMeans (k=4) on missingness/timing descriptors:\n")
        w(_table(["cluster", "n", "median days until onset", "median check-in rate (14d)", "mean texts (14d)",
                  "mean masked texts", "% no voice", "% no wearable", "% low literacy", "most common class"],
                 [[k["cluster"], k["n"], k["median_days_until_onset"], k["median_checkin_rate14"], k["mean_texts14"],
                   k["mean_masked14"], k["pct_no_voice"], k["pct_no_wearable"], k["pct_low_literacy"], k["top_class"]]
                  for k in fn["kmeans_clusters"]]) + "\n")
    w("**Proposed mitigations:**\n")
    w("1. *Pre-onset rows* (the largest group): no observable signal yet - mitigate with scheduled re-screening and "
      "risk-factor-aware follow-up cadence rather than a lower threshold.")
    w("2. *Sparse engagement*: treat a fall in check-in frequency itself as a reason for an ASHA home visit; offer "
      "voice/ASHA-assisted check-ins; send gentle reminders.")
    w("3. *Missing weekly EPDS*: ASHA-administered EPDS (read aloud) when two weekly questionnaires are missed.")
    w("4. *Masked / minimised text*: never treat 'fine' as reassuring; weight ratings, voice and engagement more "
      "when text is short; counsellor review of mothers with persistently minimal disclosure.")
    w("5. *No voice/wearable*: encourage the 20-second voice check-in (prosody is computed on-device).\n")

    w("## 6. Fairness (test rows, LightGBM @ elevated)\n")
    fr = M["fairness"]
    w(f"Overall sensitivity {fr['overall_sensitivity']*100:.1f}%, specificity {fr['overall_specificity']*100:.1f}%. "
      "Gaps > 5 percentage points are flagged.\n")
    for attr, d in fr["by_attribute"].items():
        flag = " **FLAG: gap > 5 pts**" if d["flag_gap_gt_5pts"] else ""
        w(f"**{attr}** - max sensitivity gap {d['max_sens_gap_pts']} pts, max specificity gap "
          f"{d['max_spec_gap_pts']} pts.{flag}\n")
        w(_table(["group", "rows", "positives", "sensitivity", "specificity", "sens gap vs overall (pts)",
                  "spec gap vs overall (pts)"],
                 [[g["group"], g["n_rows"], g["n_pos"], g["sensitivity"], g["specificity"],
                   g["sens_gap_vs_overall_pts"], g["spec_gap_vs_overall_pts"]] for g in d["groups"]]) + "\n")
    w("Gaps arise from simulator assumptions (lower-literacy mothers: noisier ratings, fewer texts, lower "
      "check-in rate; rural mothers: more masking, fewer wearables) - i.e. they show the *mechanism* by which a real "
      "deployment could become unfair, not real-world magnitudes. Mitigations: subgroup-specific threshold review, "
      "ASHA-assisted check-ins for low-literacy mothers, and auditing on real data before any use.\n")
    w("![Fairness](fairness.png)\n")

    w("## 7. Robustness ('does the model just learn the generator?')\n")
    w("Test mothers keep their latent trajectories but are re-observed under perturbed generators; thresholds are "
      "fixed at the trained values.\n")
    w(_table(["condition", "LightGBM AUROC", "LightGBM sens", "LightGBM spec", "LogReg AUROC", "LogReg sens",
              "EPDS>=13 rule sens", "EPDS>=13 rule spec"],
             [[r["condition"], r["lgbm_auroc"], r["lgbm_sens"], r["lgbm_spec"], r["lr_auroc"], r["lr_sens"],
               r["epds13_rule_sens"], r["epds13_rule_spec"]] for r in M["robustness"]]) + "\n")
    w("![Robustness](robustness.png)\n")

    if M.get("safety_classifier"):
        s = M["safety_classifier"]
        w("## 8. Safety (crisis-text) classifier\n")
        w(f"TF-IDF (char 2-5 + word 1-2) + logistic regression on a synthetic multilingual corpus of {s['n']:,} texts "
          f"({s['n_crisis']:,} crisis). Threshold {s['threshold']:.3f} chosen for recall >= 0.95 on **held-out "
          f"templates** (GroupKFold by base phrasing): recall {s['heldout_template_recall']*100:.1f}%, specificity "
          f"{s['heldout_template_specificity']*100:.1f}%, PPV {s['heldout_template_ppv']*100:.1f}% (negatives are "
          "dominated by hard negatives: depressive-but-not-crisis check-ins and idioms like 'this heat is killing me').")
        w("Recall by script: " + ", ".join(f"{k} {v*100:.1f}%" for k, v in s["recall_by_variant"].items()) + ".")
        w("It supplements - never replaces - the deterministic lexicon and EPDS item-10 hard triggers. The red-team "
          "suite in `tests/redteam/` was not used for training or tuning.\n")

    w("## 9. Top features (LightGBM gain share)\n")
    w(_table(["feature (internal name)", "gain share"], [[k, v] for k, v in M["top_features_gain"].items()]) + "\n")

    w("## 10. Generative assumptions and literature basis\n")
    w("Entries marked [verified] were checked against docs/SOURCES.md; UNVERIFIED entries must not be "
      "used in product copy. Papers support the direction of associations only; all effect sizes are design "
      "assumptions.\n")
    w(_table(["assumption", "value in simulator", "basis"], [[k, v["value"], v["basis"]] for k, v in A.items()]) + "\n")

    w("## 11. Limitations\n")
    w("- Synthetic data only; the model can only be as right as the simulator. Real postpartum data (with consent and "
      "ethics approval) is required before any clinical claim.")
    w("- Lexicons and templates were written by the same team; partial overlap is deliberate but real text will be "
      "far more varied (robustness section shows sensitivity to masking and effect-size shift).")
    w("- Text embedding uses a TF-IDF character n-gram + SVD fallback instead of multilingual sentence embeddings.")
    w("- Confidence bands are bootstrap-ensemble + data-sufficiency heuristics, not calibrated predictive intervals.")
    w("- Not a diagnostic tool. Output is a prompt for human follow-up by an ASHA / counsellor / clinician.\n")
    return "\n".join(L)


def _md_to_html(md: str, img_dir: Path) -> str:
    out, in_table, in_list = [], False, False
    lines = md.split("\n")

    def inline(s):
        s = html.escape(s)
        s = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", s)
        s = re.sub(r"\*(.+?)\*", r"<em>\1</em>", s)
        s = re.sub(r"`(.+?)`", r"<code>\1</code>", s)
        return s

    for ln in lines:
        if ln.startswith("|"):
            cells = [c.strip() for c in ln.strip("|").split("|")]
            if all(set(c) <= set("-") for c in cells):
                continue
            if not in_table:
                out.append("<div class='tw'><table><thead><tr>" + "".join(f"<th>{inline(c)}</th>" for c in cells)
                           + "</tr></thead><tbody>")
                in_table = True
            else:
                out.append("<tr>" + "".join(f"<td>{inline(c)}</td>" for c in cells) + "</tr>")
            continue
        if in_table:
            out.append("</tbody></table></div>")
            in_table = False
        m = re.match(r"!\[(.*?)\]\((.*?)\)", ln)
        if m:
            p = img_dir / m.group(2)
            if p.exists():
                b64 = base64.b64encode(p.read_bytes()).decode()
                out.append(f"<figure><img alt='{html.escape(m.group(1))}' src='data:image/png;base64,{b64}'/></figure>")
            continue
        if re.match(r"^(\d+\.|-) ", ln):
            if not in_list:
                out.append("<ul>")
                in_list = True
            out.append("<li>" + inline(re.sub(r"^(\d+\.|-) ", "", ln)) + "</li>")
            continue
        if in_list:
            out.append("</ul>")
            in_list = False
        if ln.startswith("# "):
            out.append(f"<h1>{inline(ln[2:])}</h1>")
        elif ln.startswith("## "):
            out.append(f"<h2>{inline(ln[3:])}</h2>")
        elif ln.startswith("> "):
            out.append(f"<blockquote>{inline(ln[2:])}</blockquote>")
        elif ln.strip():
            out.append(f"<p>{inline(ln)}</p>")
    if in_table:
        out.append("</tbody></table></div>")
    if in_list:
        out.append("</ul>")
    css = """
:root{--bg:#fff;--fg:#191919;--muted:#666;--line:#e6e6e6;--accent:#257de0;--warn:#fff4dc}
@media (prefers-color-scheme: dark){:root{--bg:#191919;--fg:#efefef;--muted:#9c9c9c;--line:#383838;--warn:#3a2f12}}
body{background:var(--bg);color:var(--fg);font:15px/1.55 system-ui,-apple-system,Segoe UI,sans-serif;
max-width:1100px;margin:0 auto;padding:24px 16px}
h1{font-size:26px}h2{font-size:20px;margin-top:36px;border-bottom:1px solid var(--line);padding-bottom:4px}
blockquote{background:var(--warn);margin:0;padding:12px 16px;border-radius:6px}
.tw{overflow-x:auto}table{border-collapse:collapse;font-size:13px;margin:8px 0}
th,td{border-bottom:1px solid var(--line);padding:5px 8px;text-align:left;vertical-align:top}
th{color:var(--muted);font-weight:600}img{max-width:100%;background:#fff;border-radius:6px}
code{font-size:12px}"""
    return (f"<!doctype html><html lang='en'><head><meta charset='utf-8'><meta name='viewport' "
            f"content='width=device-width,initial-scale=1'><title>MindMom ML Evaluation</title><style>{css}</style>"
            f"</head><body>{''.join(out)}</body></html>")


def write_report(M: dict, A: dict, disclaimer: str, out_dir: Path) -> None:
    md = build_markdown(M, A, disclaimer)
    (out_dir / "eval_report.md").write_text(md, encoding="utf-8")
    (out_dir / "eval_report.html").write_text(_md_to_html(md, out_dir), encoding="utf-8")
