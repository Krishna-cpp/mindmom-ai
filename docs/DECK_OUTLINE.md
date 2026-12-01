# Pitch deck outline (11 slides)

All model numbers come from synthetic data (`services/ml/reports/eval_report.md`), and every slide carrying them says so. Population statistics are from `docs/SOURCES.md`.

1. **Title: MindMom AI.** "Listening between the visits." The orb, the team, Unisys PS-10. Footer: "Screening and support. Never a diagnosis."

2. **The problem**
   - About **1 in 5 mothers in India** experience postpartum depression: 22%, 95% CI 19–25 (Upadhyay et al. 2017).
   - **84.5%** of people in India living with a mental health condition received no treatment (NMHS 2015–16).
   - Symptoms emerge *between* visits; a questionnaire at a clinic visit is a snapshot.

3. **Insight: compare her to herself.** A drift-band visual. Population cutoffs miss slow declines that are obvious against her own baseline.

4. **The product** (four surfaces, one screenshot each)
   - mother PWA
   - clinician console
   - ASHA mode
   - the crisis flow

5. **How it works.** The architecture diagram (from `ARCHITECTURE.md` §2), showing three privacy boundaries:
   - raw audio never leaves the phone
   - the ML service sees pseudonyms only
   - FHIR export carries no PII

6. **Evidence: more than a questionnaire classifier.** Ablation table (synthetic test set; specificity at sensitivity ≈ 0.90):

   | Feature set | AUROC | Specificity |
   |---|---|---|
   | EPDS only | 0.938 | 0.805 |
   | + text | 0.944 | 0.840 |
   | + voice | 0.946 | 0.851 |
   | **+ drift** | **0.964** | **0.900** |
   | all | 0.971 | 0.925 |

   Headline (LightGBM, calibrated): AUROC 0.969, sensitivity 0.914, specificity 0.921, Brier 0.032.

7. **Earlier, honestly**
   - Median **17 days** earlier than an EPDS ≥ 13 rule for gradual decline (IQR 11–28, n = 96).
   - Meera: flagged day 27 vs EPDS day 42.
   - **The cost**, on the same slide: 46% of non-episode mothers trip at least one flag over 12 weeks, so Watch means "check in more", and every flag gets human review.
   - The lead is a simulator property; the pilot measures it for real.

8. **Safety by design**
   - Three OR-ed crisis detectors, independent of the risk model.
   - Frozen-holdout recall 100% (17/17) with lexicon + classifier; lexicon alone 94.1%. We show the earlier 52.2% round too.
   - EPDS item 10 is a hard trigger that works offline.
   - 15-minute urgent SLA; one-tap Tele-MANAS 14416 and 112.
   - The LLM never handles a crisis.

9. **Ethics, privacy and fairness**
   - Layered consent with 8 scopes, versioned and revocable; FHIR Consent.
   - The mother never sees a score.
   - Envelope encryption with crypto-shredding delete.
   - Hash-chained audit log enforced by the database.
   - Mapped to DPDP 2023 / Rules 2025, GDPR and HIPAA (prototype alignment, not certification).
   - The fairness monitor flags 2 gaps in the open: age-band sensitivity 5.8 pts, literacy specificity 5.9 pts.
   - EPDS copyright (RCPsych) and our unvalidated translations are flagged.

10. **Impact and feasibility**
    - ASHA mode for more than 1 million ASHA workers (WHO India): shared phones, offline use, read-aloud.
    - FHIR R4 with verified LOINC codes; an HL7 v2 ADT auto-enrolment path; ABDM/ABHA compatibility.
    - Cost per mother about ₹580 operating (assumptions labelled, `PILOT_PLAN.md`).

11. **Pilot and ask**
    - 3-month pilot: 1 district hospital, 3–5 PHCs, about 40 ASHAs, 400 mothers enrolled.
    - Blinded SCID-5-CV reference standard; ICMR 2017 ethics; CTRI registration.
    - Success metrics: sensitivity with CI, lead time, time-to-review, alert burden.
    - Ask: a clinical partner and validated Hindi/Kannada EPDS licensing.

**Appendix slides:** false-negative analysis, robustness sweep, red-team method, FHIR bundle sample, consent screens.
