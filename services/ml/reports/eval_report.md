# MindMom AI - ML evaluation report (model v0.1.0)

> **SYNTHETIC DATA - NOT CLINICALLY VALIDATED.** All training and evaluation data are SYNTHETIC, produced by a seeded generative simulator written for this hackathon prototype. Nothing here is clinically validated, nothing is derived from real postpartum patients, and reported metrics describe how well the model recovers the simulator's own latent structure - not real-world screening accuracy.

Generated 2026-12-01T08:52:17+00:00 | data seed `20261201` | runtime 163.3 s

## 1. Cohort and task design

- 5,000 simulated mothers x 84 days; split by mother 60/20/20 (train 3000, val 1000, test 1000), stratified on the episode label.
- Latent class mix: stable 52.5%, baby_blues_resolving 18.4%, gradual_decline 14.8%, anxious_predominant 8.6%, acute 5.7%.
- Episode by week 12: 23.1% of mothers. Mean daily check-in rate 57%; voice users 61%; wearables 36%.
- Scoring points: days 14, 21, ..., 84 (55,000 rows). **Label** = latent episode already under way or starting within 7 days (and by day 84). Row positive rate 14.3%.
- For reference, the simple rule *ever EPDS >= 13 within 12 weeks* recovers the mother-level episode label with sensitivity 80.5% and specificity 92.8% in this simulator (but it fires late - see lead time).
- Features are computed causally (day t uses data up to t only) by the same code the API uses.

## 2. Headline metrics (held-out test mothers)

Scores are the causal mean of the last 3 daily calibrated probabilities (as served by the API). Tier thresholds (chosen on validation with the same smoothing): watch >= 0.019, **elevated >= 0.105** (sensitivity >= 0.90 on val), urgent >= 0.196 (val PPV >= 0.80). EPDS item 10 > 0 forces *urgent*.

| model | subset | AUROC | AUPRC | accuracy | sensitivity | specificity | PPV | NPV | Brier | n |
|---|---|---|---|---|---|---|---|---|---|---|
| LightGBM (late fusion) | all rows | 0.969 | 0.919 | 0.920 | 0.914 | 0.921 | 0.653 | 0.985 | 0.032 | 11000 |
| Logistic regression | all rows | 0.967 | 0.912 | 0.897 | 0.917 | 0.894 | 0.585 | 0.985 | 0.033 | 11000 |
| LightGBM | not yet EPDS>=13 | 0.942 | 0.762 | 0.927 | 0.807 | 0.935 | 0.447 | 0.987 | 0.026 | 9553 |
| Logistic regression | not yet EPDS>=13 | 0.939 | 0.749 | 0.905 | 0.824 | 0.911 | 0.376 | 0.988 | 0.027 | 9553 |

Tier distribution on test rows: negatives low 59.5%, watch 32.6%, elevated 3.8%, urgent 4.1%; positives low 2.3%, watch 6.4%, elevated 3.4%, urgent 88.0%.

![ROC, PR, calibration](roc_pr_calibration.png)

![Confusion matrices](confusion_matrix.png)

## 3. Ablation (cumulative modality groups, LightGBM, test)

| feature set | #features | AUROC | AUPRC | sensitivity | specificity | PPV | Brier | AUROC (not yet EPDS>=13) |
|---|---|---|---|---|---|---|---|---|
| EPDS only | 18 | 0.938 | 0.812 | 0.899 | 0.805 | 0.429 | 0.051 | 0.876 |
| + text | 34 | 0.944 | 0.836 | 0.896 | 0.840 | 0.477 | 0.047 | 0.885 |
| + voice | 41 | 0.946 | 0.846 | 0.891 | 0.851 | 0.493 | 0.045 | 0.892 |
| + drift (baseline deviation) | 68 | 0.964 | 0.904 | 0.922 | 0.900 | 0.601 | 0.034 | 0.933 |
| all (+ ratings, engagement, wearable) | 103 | 0.971 | 0.916 | 0.922 | 0.925 | 0.666 | 0.030 | 0.946 |

Ablation uses single-day (unsmoothed) probabilities. Thresholds are re-chosen per row on validation (sensitivity >= 0.90), so specificity is the comparable column. 'drift' = personal-baseline deviation features (rolling z, 14-day slope, CUSUM, BOCPD, sustained days) for mood/sleep/energy/language/voice.

![Ablation](ablation.png)

## 4. Detection lead time vs an EPDS >= 13 rule

lead = (first day weekly EPDS total >= 13) - (first day model tier >= elevated, counted from the start of her latent decline); positive = our system earlier. Mothers whose EPDS never reached 13 within 84 days are excluded from lead stats and counted separately.

**Gradual-decline mothers (test):**

| flag | mothers (EPDS reached 13) | flagged | median lead (days) | IQR | % earlier | % >= 7 days earlier |
|---|---|---|---|---|---|---|
| model tier >= elevated | 96 | 96 | 17.000 | 11 to 28 | 0.958 | 0.865 |
| model tier >= elevated, 2 consecutive days | 96 | 96 | 15.500 | 10 to 26 | 0.948 | 0.854 |
| drift detector only (any signal drifting) | 96 | 96 | 9.000 | 2 to 18 | 0.781 | 0.656 |

- 18.2% of gradual-decline mothers were already flagged elevated before their latent decline began (these early flags are excluded from the lead numbers).
- 36 gradual-decline mothers had an episode but EPDS never reached 13 within 84 days; the model flagged 36 of them.
- All episode classes: median lead 12.0 days (IQR [5.0, 20.25]), 89.7% flagged earlier than EPDS.
- **Cost of earliness:** 46.0% of non-episode mothers are flagged elevated at least once between days 14-84 when scored daily (8.1% of their mother-days); 42.6% ever trip the drift detector. By class: stable 48.5%, baby_blues_resolving 28.0%, anxious_predominant 76.1%, gradual_decline 100.0%.
- The lead is a property of the simulator (EPDS is weekly, references the past 7 days and crosses 13 only at higher latent severity). It must be re-measured on real longitudinal data.

![Lead time](lead_time.png)

## 5. False-negative analysis (test rows, LightGBM @ elevated)

133 false-negative scoring rows out of 1542 positives, from 108 mothers. Every row is listed in `false_negatives.csv`.

| rule group (first match) | rows |
|---|---|
| pre-onset: episode had not started yet at scoring time | 103 |
| borderline: signals present but weak | 23 |
| masked / minimised text ('fine', 'all ok') | 3 |
| sparse engagement (<30% check-ins in last 14 days) | 2 |
| ratings + EPDS only (no text or voice) | 1 |
| no recent weekly questionnaire (>13 days) | 1 |

By latent class: acute 51, gradual_decline 51, anxious_predominant 20, baby_blues_resolving 11. 34% had no voice check-in in the prior 14 days, 68% no wearable, 29% low literacy.

KMeans (k=4) on missingness/timing descriptors:

| cluster | n | median days until onset | median check-in rate (14d) | mean texts (14d) | mean masked texts | % no voice | % no wearable | % low literacy | most common class |
|---|---|---|---|---|---|---|---|---|---|
| 0 | 39 | 4.000 | 0.571 | 3.280 | 0.100 | 0.308 | 0.000 | 0.410 | acute |
| 1 | 37 | 4.000 | 0.714 | 6.570 | 0.780 | 0.243 | 0.892 | 0.000 | acute |
| 2 | 56 | 5.000 | 0.500 | 2.960 | 0.210 | 0.429 | 1.000 | 0.393 | gradual_decline |
| 3 | 1 | 4.000 | 0.571 | 2.000 | 0.000 | 0.000 | 1.000 | 1.000 | acute |

**Proposed mitigations:**

1. *Pre-onset rows* (the largest group): no observable signal yet - mitigate with scheduled re-screening and risk-factor-aware follow-up cadence rather than a lower threshold.
2. *Sparse engagement*: treat a fall in check-in frequency itself as a reason for an ASHA home visit; offer voice/ASHA-assisted check-ins; send gentle reminders.
3. *Missing weekly EPDS*: ASHA-administered EPDS (read aloud) when two weekly questionnaires are missed.
4. *Masked / minimised text*: never treat 'fine' as reassuring; weight ratings, voice and engagement more when text is short; counsellor review of mothers with persistently minimal disclosure.
5. *No voice/wearable*: encourage the 20-second voice check-in (prosody is computed on-device).

## 6. Fairness (test rows, LightGBM @ elevated)

Overall sensitivity 91.4%, specificity 92.1%. Gaps > 5 percentage points are flagged.

**language** - max sensitivity gap 4.8 pts, max specificity gap 2.6 pts.

| group | rows | positives | sensitivity | specificity | sens gap vs overall (pts) | spec gap vs overall (pts) |
|---|---|---|---|---|---|---|
| en | 2717 | 414 | 0.911 | 0.905 | -0.300 | -1.500 |
| hi | 3113 | 384 | 0.885 | 0.931 | -2.800 | 1.000 |
| hinglish | 2475 | 311 | 0.926 | 0.918 | 1.200 | -0.200 |
| kn | 2695 | 433 | 0.933 | 0.926 | 1.900 | 0.500 |

**age_band** - max sensitivity gap 5.8 pts, max specificity gap 2.6 pts. **FLAG: gap > 5 pts**

| group | rows | positives | sensitivity | specificity | sens gap vs overall (pts) | spec gap vs overall (pts) |
|---|---|---|---|---|---|---|
| 20-24 | 3520 | 413 | 0.881 | 0.924 | -3.200 | 0.300 |
| 25-29 | 3421 | 520 | 0.925 | 0.929 | 1.100 | 0.800 |
| 30-34 | 2145 | 310 | 0.923 | 0.903 | 0.900 | -1.800 |
| 35+ | 880 | 117 | 0.914 | 0.928 | 0.100 | 0.700 |
| <20 | 1034 | 182 | 0.940 | 0.914 | 2.600 | -0.600 |

**rural** - max sensitivity gap 1.0 pts, max specificity gap 0.3 pts.

| group | rows | positives | sensitivity | specificity | sens gap vs overall (pts) | spec gap vs overall (pts) |
|---|---|---|---|---|---|---|
| False | 4884 | 697 | 0.908 | 0.923 | -0.600 | 0.200 |
| True | 6116 | 845 | 0.918 | 0.919 | 0.500 | -0.200 |

**literacy** - max sensitivity gap 2.4 pts, max specificity gap 5.9 pts. **FLAG: gap > 5 pts**

| group | rows | positives | sensitivity | specificity | sens gap vs overall (pts) | spec gap vs overall (pts) |
|---|---|---|---|---|---|---|
| high | 3322 | 487 | 0.901 | 0.931 | -1.200 | 1.000 |
| low | 3619 | 524 | 0.926 | 0.885 | 1.200 | -3.600 |
| med | 4059 | 531 | 0.913 | 0.944 | -0.000 | 2.300 |

Gaps arise from simulator assumptions (lower-literacy mothers: noisier ratings, fewer texts, lower check-in rate; rural mothers: more masking, fewer wearables) - i.e. they show the *mechanism* by which a real deployment could become unfair, not real-world magnitudes. Mitigations: subgroup-specific threshold review, ASHA-assisted check-ins for low-literacy mothers, and auditing on real data before any use.

![Fairness](fairness.png)

## 7. Robustness ('does the model just learn the generator?')

Test mothers keep their latent trajectories but are re-observed under perturbed generators; thresholds are fixed at the trained values.

| condition | LightGBM AUROC | LightGBM sens | LightGBM spec | LogReg AUROC | LogReg sens | EPDS>=13 rule sens | EPDS>=13 rule spec |
|---|---|---|---|---|---|---|---|
| baseline (training generator) | 0.969 | 0.914 | 0.921 | 0.967 | 0.917 | 0.556 | 0.980 |
| noise x1.5 | 0.958 | 0.918 | 0.871 | 0.958 | 0.921 | 0.554 | 0.979 |
| noise x2.0 | 0.947 | 0.919 | 0.805 | 0.934 | 0.905 | 0.595 | 0.962 |
| +30% missingness | 0.956 | 0.912 | 0.886 | 0.960 | 0.926 | 0.511 | 0.984 |
| +60% missingness | 0.920 | 0.823 | 0.880 | 0.928 | 0.912 | 0.407 | 0.983 |
| effects x0.7 (generator shift) | 0.950 | 0.811 | 0.956 | 0.948 | 0.819 | 0.256 | 0.997 |
| +30% masked text | 0.969 | 0.912 | 0.927 | 0.968 | 0.916 | 0.596 | 0.982 |
| combined: noise x1.5, +30% missing, effects x0.8, +20% masked | 0.932 | 0.857 | 0.853 | 0.934 | 0.881 | 0.344 | 0.990 |

![Robustness](robustness.png)

## 8. Safety (crisis-text) classifier

TF-IDF (char 2-5 + word 1-2) + logistic regression on a synthetic multilingual corpus of 13,392 texts (3,492 crisis). Threshold 0.374 chosen for recall >= 0.95 on **held-out templates** (GroupKFold by base phrasing): recall 95.0%, specificity 88.8%, PPV 75.0% (negatives are dominated by hard negatives: depressive-but-not-crisis check-ins and idioms like 'this heat is killing me').
Recall by script: en 98.3%, hi_deva 93.2%, hi_rom 94.0%, kn_rom 94.0%, kn_script 91.4%.
It supplements - never replaces - the deterministic lexicon and EPDS item-10 hard triggers. The red-team suite in `tests/redteam/` was not used for training or tuning.

## 9. Top features (LightGBM gain share)

| feature (internal name) | gain share |
|---|---|
| drift_max_cp | 0.379 |
| drift_mood_cp | 0.111 |
| epds_total | 0.051 |
| rat_mood_7 | 0.030 |
| drift_n_signals | 0.027 |
| drift_energy_cp | 0.023 |
| rat_energy_7 | 0.021 |
| drift_voice_z | 0.015 |
| rat_mood_3 | 0.013 |
| epds_i2 | 0.013 |
| epds_i1 | 0.011 |
| epds_i7 | 0.010 |
| rat_sleep_7 | 0.010 |
| eng_n_total | 0.010 |
| drift_voice_cp | 0.010 |

## 10. Generative assumptions and literature basis

Entries marked [verified] were checked against docs/SOURCES.md; UNVERIFIED entries must not be used in product copy. Papers support the direction of associations only; all effect sizes are design assumptions.

| assumption | value in simulator | basis |
|---|---|---|
| prevalence | Latent class mix: stable 56%, baby-blues-resolving 20%, gradual decline 12%, acute 5%, anxious-predominant 7%, shifted toward non-stable classes by risk factors. Resulting episode-by-week-12 prevalence is ~17-22%. | Pooled PPD prevalence in India 22% (95% CI 19-25), 38 studies (Upadhyay et al., 2017, Bull World Health Organ 95:706-717C); 19.8% postnatal common mental disorders in LMICs (Fisher et al., 2012, Bull World Health Organ 90:139G-149G); global 17.22% (Wang et al., 2021, Transl Psychiatry 11:543). [verified: docs/SOURCES.md s1.1-1.2] |
| baby_blues | Transient low mood peaking days 3-10, resolving by ~day 14-16; never labelled as an episode. | Commonly cited as affecting a majority of mothers and resolving within ~2 weeks (e.g. O'Hara & Wisner, 2014) - UNVERIFIED, not in docs/SOURCES.md. Upadhyay 2017 reports lower pooled prevalence (19%) when excluding studies measuring within 2 weeks, consistent with transient early symptoms [verified]. |
| onset_timing | Gradual decline: onset day 15-42, slide over 21-35 days. Acute: onset day 10-60, ramp over 3-8 days. | Design assumption. (Wisner et al., 2013, JAMA Psychiatry, on postpartum onset timing - UNVERIFIED, not in docs/SOURCES.md.) |
| risk_factors | Age <20, low literacy, rural residence and age 35+ raise the odds of non-stable classes (multiplicative odds 1.1-1.5). | Socioeconomic disadvantage, lack of partner support and hostile in-laws are LMIC determinants (Fisher et al., 2012) [verified]. Upadhyay 2017 found only small, non-significant differences by age, region and setting in India [verified] - so the age/rural shifts here are design assumptions that may overstate subgroup differences. |
| episode_label | Clinically significant episode = trailing 7-day mean of latent depressive severity >= 0.5 (0-1 scale). Onset = first such day. Anxiety alone does not define an episode. | Design assumption; latent threshold set so expected EPDS at sustained severity ~0.6-0.7 is near the original >=13 cut-off (Cox, Holden & Sagovsky, 1987, Br J Psychiatry 150:782-786) [verified]. Levis et al., BMJ 2020;371:m4022: >=13 gives sens/spec 0.66/0.95 and >=11 maximises combined accuracy [verified] - i.e. >=13 is a deliberately late comparator. |
| epds_model | Weekly EPDS (10 items, 0-3). Items 3,4,5 driven by latent anxiety (EPDS-3A); others by depressive severity; per-mother response bias; ordinal noise. Expected total ~3-5 when well, crosses 13 only at severity ~0.65-0.7, so the weekly questionnaire lags the latent onset. Item 10 (self-harm) endorsed rarely, only at high severity. | EPDS structure and 'past 7 days' reference period (Cox et al., 1987; LOINC 71344-6..71353-7) [verified: docs/SOURCES.md s2-3]. Anxiety subscale items 3-5 (EPDS-3A; Matthey, 2008) - UNVERIFIED. Stigma-related under-reporting: design assumption, not quantified. Item-10 endorsement rate: design assumption (~4% of simulated mothers ever endorse it). |
| micro_ratings | Daily mood/sleep/energy 1-5 = person baseline + severity effect (-2.8/-2.0/-2.2 points per unit severity) + noise; sleep/energy also depressed for everyone in weeks 1-4 (newborn care). | Shorter total night sleep is the actigraphy measure most strongly linked with PPD (Sobol et al., 2024, J Sleep Res 33:e14116) [verified: docs/SOURCES.md s7]. Direction only; effect sizes are design assumptions. |
| rating_noise_by_literacy | Rating noise SD 0.60 (high literacy), 0.75 (medium), 0.95 (low). | Design assumption: lower literacy/numeracy makes Likert-type self-report noisier. |
| missingness_mnar | Daily check-in probability = literacy base (0.88/0.78/0.62) x person engagement x (1 - 0.40 x severity) x slow decay. EPDS completion also falls with severity. Missing-not-at-random: declining mothers skip more. | Design assumption (app-dropout literature, e.g. Torous et al., 2020 - UNVERIFIED, not in docs/SOURCES.md). |
| text | Text attached to 25-65% of check-ins depending on literacy. Probability that a text carries a negative theme = sigmoid(-2.4 + 5.5 x severity) x (1 - masking tendency). Masking ('fine', 'all ok') is a per-mother trait (Beta(2,6), +0.10 rural). Languages: en 25%, hi 30% (half Devanagari, half romanised), kn 25% (60% script), Hinglish 20%. 12% of Latin-script texts get typos. | Depressed individuals use more first-person and negative-emotion words (Rude, Gortner & Pennebaker, 2004, Cogn Emot 18:1121-1133) [verified; English US students - limited transfer to Hindi/Kannada]. Language mix and masking rate are design assumptions. |
| prosody | Per-mother baselines with between-person SD comparable to the within-person depressive effect: pitch SD x(1-0.30 s), pitch range -3.5 st x s, pause ratio +0.14 x s, speech rate x(1-0.18 s), energy SD x(1-0.28 s). ~60% of mothers (75% low literacy) use voice. | F0, energy, speaking rate and pauses as candidate depression markers (Cummins et al., 2015, Speech Commun 71:10-49) [verified: docs/SOURCES.md s7]. Direction only; effect sizes and between-speaker spread are design assumptions. |
| wearable | ~40% of mothers (50% urban, 25% rural) have a wearable; worn 85% of days x (1-0.3 s). Sleep hours -1.3 h x s, efficiency -0.08 x s, resting HR +6 bpm x s, HRV x(1-0.25 s), steps x(1-0.35 s). | Night sleep (Sobol et al., 2024) [verified]. Reduced HRV in depression (Kemp et al., 2010) - UNVERIFIED. Magnitudes are design assumptions. |
| early_signal | Daily signals respond continuously to latent severity while EPDS is weekly and crosses 13 only at higher severity, so for gradual decline daily signals drift days-to-weeks before EPDS >= 13. This lead is a PROPERTY OF THE SIMULATOR, not an empirical finding. | Design assumption motivated by the rationale for continuous monitoring; must be validated prospectively on real data. |

## 11. Limitations

- Synthetic data only; the model can only be as right as the simulator. Real postpartum data (with consent and ethics approval) is required before any clinical claim.
- Lexicons and templates were written by the same team; partial overlap is deliberate but real text will be far more varied (robustness section shows sensitivity to masking and effect-size shift).
- Text embedding uses a TF-IDF character n-gram + SVD fallback instead of multilingual sentence embeddings.
- Confidence bands are bootstrap-ensemble + data-sufficiency heuristics, not calibrated predictive intervals.
- Not a diagnostic tool. Output is a prompt for human follow-up by an ASHA / counsellor / clinician.
