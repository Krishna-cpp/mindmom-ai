# Model card: MindMom risk-screening model v0.1.0

> **Synthetic data, not clinically validated.** Every number here comes from `services/ml/reports/eval_report.md`, produced by `make eval` with data seed `20261201`. The model was trained and evaluated only on a seeded simulator built for this prototype. The numbers describe how well the model recovers the simulator's own structure, **not real-world screening accuracy.** MindMom never diagnoses. A flag is a prompt for a human (an ASHA, counselor or clinician) to follow up.

## 1. Intended use
- **What:** continuous, between-visit screening support for postpartum mothers. A calibrated probability and a tier (Low, Watch, Elevated, Urgent) help a care team prioritise review.
- **Who sees it:** clinicians and counselors only. **Mothers never see a score or a tier** (see `PRIVACY_ETHICS.md`).
- **Out of scope:** diagnosis, treatment decisions, use without human review, and use on real patients before prospective validation (see `PILOT_PLAN.md`).
- **Safety is separate from the model.** EPDS item 10 > 0, crisis language and the help button go straight to the crisis pathway, which is deterministic and tested. The model also forces the *Urgent* tier when item 10 > 0, as a second safeguard.

## 2. Data
- **Synthetic cohort:** 5,000 mothers × 84 days, split by mother 60/20/20 (3,000 / 1,000 / 1,000) and stratified on the label.
- **Latent trajectory classes:**

  | Class | Share |
  |---|---|
  | stable | 52.5% |
  | baby blues that resolve | 18.4% |
  | gradual decline | 14.8% |
  | anxious-predominant | 8.6% |
  | acute | 5.7% |

  23.1% of mothers have an episode by week 12.
- **Modalities:**
  - weekly EPDS (10 items)
  - daily mood, sleep and energy ratings (1–5)
  - multilingual check-in text (en, hi Devanagari and romanised, Hinglish, kn script and romanised)
  - on-device prosody vectors
  - optional wearable data
- **Missingness is realistic and not random:** mothers in decline skip more days. The mean daily check-in rate is 57%; 61% of mothers use voice and 36% have wearables.
- **Subgroups:** language, age band, rural or urban, and literacy.
- **Every generative assumption, with its literature basis,** is in eval report §10. Entries marked [verified] map to `docs/SOURCES.md`; UNVERIFIED entries are design assumptions and are never used in product copy.
- **Public proxy datasets:** none used. The licences we checked (RAVDESS, CREMA-D) are acted English emotion corpora, which is the wrong domain. No text-depression corpus had a clear licence (see `SOURCES.md`).

## 3. Task and label
- **When scored:** on days 14, 21, …, 84 (55,000 rows).
- **Label:** a latent episode is already under way, or starts within 7 days. 14.3% of rows are positive. We compared 0/7/14/28-day horizons, and 28 days made about 96% of healthy mothers trip a flag.
- **No look-ahead:** features are causal (day *t* uses only data up to *t*) and are computed by the same code the API serves.

## 4. Model
- **Per-modality features feed into a late-fusion LightGBM.** A logistic-regression baseline is reported alongside it.
- **Feature groups (103 in total):** EPDS total, items and anxiety subscale (items 3–5); rating windows; text lexicon, sentiment and a TF-IDF character n-gram SVD embedding; prosody aggregates; wearable aggregates; engagement; and **personal-baseline drift**. Drift covers rolling z-score, 14-day slope, CUSUM, BOCPD change-point probability (Adams & MacKay 2007) and sustained days, for mood, sleep, energy, language and voice.
- **Calibration:** isotonic on validation. The served score is the mean of the last 3 daily calibrated probabilities.
- **Tiers:** chosen on validation.

  | Tier | Threshold | Why |
  |---|---|---|
  | Watch | ≥ 0.019 | |
  | **Elevated** | **≥ 0.105** | the operating point, set for **sensitivity ≥ 0.90**; a missed case is the costly error |
  | Urgent | ≥ 0.196 | validation PPV ≥ 0.80 |

- **Confidence band:** bootstrap ensemble plus a data-sufficiency widening. A heuristic, not a calibrated predictive interval.
- **Explanations:** per-prediction SHAP values are grouped by signal and turned into plain-language templates, e.g. "Her voice has sounded flatter than her usual in the last 8 voice check-ins". Raw feature names and the word "diagnosis" never reach the UI; a test enforces both.

## 5. Results (1,000 held-out test mothers, 11,000 rows)

| Model | Subset | AUROC | AUPRC | Acc | Sens | Spec | PPV | NPV | Brier |
|---|---|---|---|---|---|---|---|---|---|
| **LightGBM** | all rows | **0.969** | 0.919 | 0.920 | **0.914** | **0.921** | 0.653 | 0.985 | 0.032 |
| Logistic regression | all rows | 0.967 | 0.912 | 0.897 | 0.917 | 0.894 | 0.585 | 0.985 | 0.033 |
| LightGBM | rows before EPDS reaches 13 | 0.942 | 0.762 | 0.927 | 0.807 | 0.935 | 0.447 | 0.987 | 0.026 |

The calibration curve and confusion matrices are in `services/ml/reports/` (`roc_pr_calibration.png`, `confusion_matrix.png`).

### Ablation: why this is more than a questionnaire classifier
Thresholds are re-chosen per row for sensitivity ≥ 0.90, so specificity is the column to compare.

| Feature set | AUROC | Specificity | AUROC before EPDS ≥ 13 |
|---|---|---|---|
| EPDS only | 0.938 | 0.805 | 0.876 |
| + text | 0.944 | 0.840 | 0.885 |
| + voice | 0.946 | 0.851 | 0.892 |
| **+ drift (her own baseline)** | **0.964** | **0.900** | **0.933** |
| all (+ ratings, engagement, wearable) | 0.971 | 0.925 | 0.946 |

Personal-baseline drift is the largest single gain. At the same sensitivity it halves false alarms compared with EPDS alone (specificity 0.805 → 0.900).

### Detection lead time vs an "EPDS ≥ 13" rule
- **Gradual-decline mothers whose EPDS reached 13 (n = 96):** the model flags Elevated a median **17 days earlier** (IQR 11–28). 95.8% are flagged earlier, and 86.5% at least 7 days earlier.
- **Drift detector alone:** median 9 days earlier.
- **Mothers EPDS ≥ 13 never caught:** 36 gradual-decline mothers whose EPDS never reached 13 had an episode. The model flagged all 36.
- **All episode classes:** median lead 12 days, 89.7% flagged earlier.
- **The cost of being early, which we report openly:**
  - Scored daily, 46.0% of non-episode mothers are flagged Elevated at least once between days 14 and 84. That is 8.1% of their days.
  - 42.6% trip the drift detector at least once.
  - 18.2% of gradual-decline mothers were flagged before their decline began.
  - This is why every flag goes to **human review**, and why Watch means "more frequent check-ins", not a referral.
- **The lead time is a property of the simulator:** EPDS is weekly, covers the past 7 days and reaches 13 only at higher severity. It has to be re-measured prospectively.

## 6. Missed cases (test set, at the Elevated threshold)
133 of 1,542 positive rows were missed, from 108 mothers:

| Cause | Rows |
|---|---|
| **pre-onset** (nothing observable yet) | 103 |
| borderline, weak signals | 23 |
| masked or minimised text ("fine", "all ok") | 3 |
| sparse engagement | 2 |
| ratings and EPDS only | 1 |
| no recent EPDS | 1 |

- 34% of misses had no voice check-in in the prior 14 days, 68% had no wearable, and 29% were low literacy.
- **Mitigations** (eval report §5):
  - scheduled re-screening
  - treat a drop in engagement as a reason for an ASHA visit
  - ASHA-administered EPDS after two missed weeks
  - never treat "fine" as reassuring
  - encourage the 20-second voice check-in
- Every missed row is in `services/ml/reports/false_negatives.csv`.

## 7. Fairness (test set, at the Elevated threshold; gaps over 5 points are flagged)

| Attribute | Max sensitivity gap | Max specificity gap | Flag |
|---|---|---|---|
| Language (en / hi / Hinglish / kn) | 4.8 pts (hi 0.885 vs kn 0.933) | 2.6 | — |
| Age band | **5.8 pts** (20–24 at 0.881 vs <20 at 0.940) | 2.6 | **flagged** |
| Rural / urban | 1.0 | 0.3 | — |
| Literacy | 2.4 | **5.9 pts** (low 0.885 vs medium 0.944) | **flagged** |

The gaps come from simulator assumptions: low-literacy mothers have noisier ratings, fewer texts and fewer check-ins. So they show the **mechanism** by which a real deployment could become unfair, not real-world sizes. Mitigations are subgroup threshold review, ASHA-assisted check-ins for low-literacy mothers, and a live fairness monitor in the clinician console's Cohort view.

## 8. Robustness: does the model just learn the generator?
Test mothers keep their latent trajectories but are re-observed under perturbed generators, with thresholds frozen.

| Condition | LightGBM AUROC | Sens | Spec | EPDS ≥ 13 rule sens |
|---|---|---|---|---|
| baseline | 0.969 | 0.914 | 0.921 | 0.556 |
| noise ×2 | 0.947 | 0.919 | 0.805 | 0.595 |
| +60% missing data | 0.920 | 0.823 | 0.880 | 0.407 |
| signal effects ×0.7 | 0.950 | 0.811 | 0.956 | 0.256 |
| combined shift | 0.932 | 0.857 | 0.853 | 0.344 |

Performance degrades gracefully, and the model stays well ahead of the EPDS-only rule under every shift. The biggest risk is weaker real-world effects, which cost about 10 points of sensitivity.

## 9. Crisis-text classifier (safety detector #2 of 3)
- **Model:** TF-IDF (character 2–5 grams and word 1–2 grams) plus logistic regression, on 13,392 synthetic multilingual texts.
- **Threshold:** 0.374, chosen for recall ≥ 0.95 on **held-out templates**.

  | Metric | Value |
  |---|---|
  | Recall | 95.0% |
  | Specificity | 88.8% |
  | PPV | 75.0% |

- **Recall by script:**

  | Script | Recall |
  |---|---|
  | English | 98.3% |
  | Hindi (Devanagari) | 93.2% |
  | Hindi (romanised) | 94.0% |
  | Kannada (romanised) | 94.0% |
  | Kannada (script) | 91.4% |

- **Fix during build:** demo replay found false positives on short benign replies ("All good." scored 0.65). We added such replies as hard negatives and retrained. Specificity rose from 0.858 to 0.888, recall stayed 0.950, and Kannada-script recall fell from 93.5% to 91.4%.
- **Red-team, system level (word list OR classifier), on the frozen holdout v2 that was never used for training or tuning: 17/17 crisis recall, 5/5 specificity.** The word list alone: 16/17. Third-person holdout v3, word list only: 18/19, up from 7/19 before the fix; v3 was inspected before the fix, so this is optimistic. See `tests/redteam/RESULTS.md`.

## 10. On-device prosody extractor
- **Runs in the browser:** 40 ms frames; autocorrelation pitch with an octave guard; frame-level jitter and shimmer proxies; pause ratio; syllable-like onsets per voiced second; Meyda spectral centroid, flatness and 13 MFCCs.
- **Unit-tested:** pitch within 3% on 120 and 220 Hz harmonic tones. The pause ratio and pitch variability respond in the expected direction.
- **These are approximations of eGeMAPS-style features, not a validated clinical instrument.** The simulator's prosody vectors are synthetic (`extractorVersion: synthetic-0.1.0`), so moving to real recordings needs parity checks on real speech.

## 11. Limitations
- Synthetic only. The model can only be as right as the simulator.
- The same team wrote the lexicons, text templates and red-team cases. Real language will be far more varied.
- Text embeddings use a TF-IDF and SVD fallback instead of multilingual sentence embeddings.
- The Hindi and Kannada EPDS wording is unvalidated (see `SOURCES.md`). The EPDS itself needs RCPsych permission for deployment.
- Confidence bands are heuristic.
- No real-world fairness data exists yet.

## 12. Reproduce
```
cd services/ml && make setup && make all     # synth → train → safety → eval → personas (~3 min)
# Windows without GNU make: mingw32-make all, or see services/ml/README.md for python -m equivalents
```
The artifacts are `services/ml/artifacts/v0.1.0/` (manifest with hashes, seed and metrics), `services/ml/config/thresholds.json` and `services/ml/reports/`.
