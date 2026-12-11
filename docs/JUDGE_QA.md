# MindMom judge Q&A

1. **What does MindMom do?** It helps care teams review changes between postpartum visits. Mothers can speak or type a check-in and see their own trends. Staff see flags and reasons for follow-up. [Feature status](FEATURE_STATUS.md)

2. **Why add this when EPDS already exists?** The model uses changes against a mother's own baseline between scheduled questionnaires. In Meera's synthetic replay, the model flags her on day 27 and her EPDS first reaches 13 on day 42. The dedicated drift rule crosses on day 32. [Persona replay data](../apps/web/data/demo/personas.json)

3. **Did you train on real mothers?** The training and evaluation cohorts are synthetic. The generator and held-out protocol are in the repo. The model is not clinically validated. [Model card](MODEL_CARD.md)

4. **How did the model perform?** LightGBM with calibration reached AUROC 0.969, sensitivity 0.914 and specificity 0.921 on the synthetic test set. The logistic baseline reached AUROC 0.967. These results describe the simulator. The ablation and subgroup tables at `/evidence` come from the committed report. [Evaluation report](../services/ml/reports/eval_report.md)

5. **How many false alarms should we expect?** Real-world rates are unknown. In the synthetic daily scoring simulation, 46% of non-episode mothers were flagged Elevated at least once. A pilot needs to measure review workload and false alerts. [Bias and safety review](BIAS_SAFETY_REVIEW.md)

6. **What happens if someone needs urgent help?** A nonzero EPDS item 10, a detected crisis phrase or a help request enters the safety pathway independently of the risk model. The cached crisis page can show helplines offline. Alert delivery to the care team requires connectivity. [Integration](INTEGRATION.md) · [Safety implementation](../apps/web/lib/safety/index.ts)

7. **Did the crisis detectors miss anything?** The lexicon detected 16 of 17 crisis cases in frozen holdout v2. The lexicon and classifier together detected all 17 in that small set. Third-person v3 was inspected before the fix and still had a miss. These are red-team results and cannot establish real-world recall. [Red-team results](../tests/redteam/RESULTS.md)

8. **What does the AI companion actually do?** The deployed demo uses scripted replies. The optional provider sits behind input screening, reply guards and a fallback. Voice levels and on-device prosody work, while spoken replies are simulated. [Feature status](FEATURE_STATUS.md) · [Chat handler](../apps/web/app/api/chat/route.ts)

9. **Does the voice recording leave the phone?** The browser extracts prosody locally. The check-in API accepts numeric features and gates storage by consent. Uploaded information appears in the privacy view. [Privacy and ethics](PRIVACY_ETHICS.md) · [Check-in contract](API_CONTRACTS.md)

10. **Who can see a mother's information?** A mother can access her own data. Staff access is role-scoped and ASHA access is assignment-scoped. Family sees only support requests covered by an active link that the mother can revoke. Demo identities use selectable sessions. [API contracts](API_CONTRACTS.md) · [Care permissions](../apps/web/lib/care.ts)

11. **What about deletion and audit?** Erasure removes the mother's database record and its wrapped data key. The append-only audit chain retains a pseudonymous tombstone. The project documents the controls it has built and the work a production deployment needs. [Privacy and ethics](PRIVACY_ETHICS.md)

12. **Can you distribute EPDS in this app?** The repo records the Royal College of Psychiatrists copyright and treats written permission as a prerequisite for real use. The Hindi and Kannada wording here is an unvalidated working translation. [EPDS sources](SOURCES.md)

13. **How does it work for ASHA workers with spotty connectivity?** Assigned mothers can complete assisted check-ins using a shared phone and a per-mother PIN. The outbox queues submissions and syncs when the network returns. In the tour, the real API assigns a task to Meera's ASHA. The completion goes through the normal role check and audit. The visit is simulated. [Integration](INTEGRATION.md) · [ASHA workflow test](../apps/web/e2e/workflows.spec.ts)

14. **What would the pilot prove?** The draft proposes a supervised Karnataka study with a blinded structured interview and a comparison against EPDS alone. It would measure screening performance, safety response, feasibility and workload. A clinical partner and ethics approval are still pending. [Pilot plan](PILOT_PLAN.md)

15. **How much would it cost to run?** The public prototype uses a low-cost hosting setup. A pilot budget needs local quotes for staffing, training, connectivity, secure hosting and reference interviews. The cost section lists illustrative assumptions, with no measured unit cost yet. [Pilot cost assumptions](PILOT_PLAN.md#8-cost-per-mother-rough-illustrative-estimate-not-a-budget)
