# Demo script

## Before you go on stage (T−10 min)
1. `pnpm --filter web localdb` (leave it running). Then start ML with `cd services/ml && .venv/Scripts/python -m uvicorn api.main:app --port 8000`, and the web app with `pnpm dev`.
2. Open `http://localhost:3000/demo` on the projector (1440×900, browser zoom 100%) and press **Reset**. That seeds 60 cohort mothers plus the three personas at day 1.
3. On a second tab, open `/clinic` (signed in as clinician). Then open `/mom` on a phone, or in a 390×844 device-mode window.
4. Re-verify that Tele-MANAS 14416 and 112 are still correct (`config/helplines.json` → `lastVerified`).
5. **Fallbacks:**
   - If the ML service fails, the demo still runs: persona scores are precomputed by the same model, and the safety layer doesn't need ML.
   - If Wi-Fi fails, everything runs locally.

---

## 3-minute live demo

| Time | Screen | Say (plain words) | Do |
|---|---|---|---|
| **0:00–0:20** | Landing `/` | "About **1 in 5 mothers in India** experience postpartum depression (Upadhyay 2017). Most are never picked up, because symptoms grow *between* visits. MindMom listens between the visits, privately, and it never diagnoses." | Scroll the hero orb into the "between the visits" drift band. |
| **0:20–0:50** | `/mom` on the phone | "This is Meera's app. Each day is a 60-second check-in: she can talk or type. When she talks, the orb breathes with her voice. **Her voice never leaves the phone.** We compute 26 numbers on the device (13 voice measurements plus 13 MFCC averages), and only those are uploaded." | Do a voice check-in, stop, then open **Privacy → What left my phone** and show the vector. |
| **0:50–1:00** | `/mom` home | "She never sees a risk score. No red, no labels. She sees gentle trends and a 'talk to someone now' button that is always there." | Point at "Your weeks" and the help pill. |
| **1:00–1:50** | `/demo`: Meera, judge mode ON | "Now 8 weeks of Meera in 40 seconds. The left side is her phone; the right is the clinic. We compare Meera **to herself**, not to a population cutoff." | Press **Play**. At **day 27** pause: "Her sleep, mood and voice have drifted from *her own* baseline. A change-point detector fires, and the model flags her **Elevated**. Her weekly questionnaire is still under the usual 13 cut-off." Play to **day 42**: "Here the questionnaire finally crosses 13. **We flagged her 15 days earlier.**" |
| **1:50–2:15** | Right pane: clinician detail | "The counselor sees why: plain language, not a black box. 'Her voice has sounded flatter than her usual…'. She also sees the confidence band, her consented words, and the EPDS items. One click refers her to a counselor or Tele-MANAS. Every action is audit-logged, and the record exports as FHIR R4." | Click **Refer to counselor** and show the toast; open **FHIR** and show the bundle. |
| **2:15–2:45** | `/demo`: Lakshmi, day 28 | "Lakshmi answers 'sometimes' to the self-harm question, and writes that everyone would be better off without her. This **bypasses the AI entirely**. It's a deterministic rule that works offline. She sees 'You're not alone' and one-tap Tele-MANAS. The on-call clinician gets an **urgent alert with a 15-minute SLA**, live." | Scrub to day 28; the left phone shows the crisis screen and the right queue shows the urgent alert. |
| **2:45–3:00** | `/asha` | "For rural India, an ASHA worker runs the check-in on a shared phone: per-mother PIN, read aloud in Hindi or Kannada, works offline and syncs later. Honest note: all model numbers come from synthetic data. Our pilot plan validates this with a district hospital." | Show the "3 check-ins waiting to sync" chip. |

**If a judge asks "Is the AUROC real?"** No. It's 0.969 on a synthetic test set, and we say so everywhere. What matters is the *relative* evidence:
- Drift raises specificity from 0.851 to 0.900 at the same sensitivity.
- We stay ahead of EPDS-only under noise and effect shift.
- We publish the costs: 46% of non-episode mothers trip at least one flag over 12 weeks, which is why every flag goes to human review.

---

## 90-second video storyboard

| # | Duration | Shot | Voice-over / caption |
|---|---|---|---|
| 1 | 0–8 s | Slow push-in on the breathing orb, cream background | "Between doctor visits, new mothers are mostly alone with how they feel." |
| 2 | 8–16 s | Stat card with its source line | "About 1 in 5 mothers in India experience postpartum depression." (Upadhyay et al. 2017) |
| 3 | 16–28 s | Phone close-up: voice check-in, orb reacting to speech | "MindMom is a 60-second daily check-in. Talk or type, in English, Hindi or Kannada." |
| 4 | 28–36 s | "What left my phone" panel, numbers ticking in | "Her voice never leaves her phone. Only numbers do." |
| 5 | 36–52 s | Demo room: slider playing Meera, the drift ribbon separating, a change-point glow, the "15 days earlier" bracket animating | "MindMom compares her to herself, and noticed Meera's decline 15 days before her questionnaire did." |
| 6 | 52–62 s | Clinician console: "Why flagged" panel, Refer button | "Clinicians see why, in plain language, and stay in control." |
| 7 | 62–74 s | Lakshmi's crisis screen, then the urgent alert landing in the queue | "Thoughts of self-harm skip the AI entirely. Help is one tap away, and a clinician is alerted in seconds." |
| 8 | 74–84 s | ASHA worker's hands on a shared phone, offline sync chip | "Built for shared phones, low literacy and patchy networks." |
| 9 | 84–90 s | Logo plus disclaimer card | "MindMom. Screening and support, never a diagnosis. Prototype on synthetic data. Tele-MANAS 14416." |
