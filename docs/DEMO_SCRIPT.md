# MindMom judge walkthrough

## Set up

Run the local stack or open the hosted synthetic deployment. In `/demo`, select **Reset demo** once to restore the cohort. Start on the landing page at 1440 × 900. Use a separate browser profile for any role you want to explore alongside the tour, which switches its own demo session to exercise the real ASHA permission check.

## Three-minute live script

| Time | Screen | Say |
| --- | --- | --- |
| 0:00–0:15 | Landing. Select **Start the 3-minute tour**. | “MindMom gives mothers a private check-in between visits. This is a synthetic clinic with real screening, safety and follow-up workflows.” |
| 0:15–0:35 | **Meera starts checking in**. | “Meera’s check-ins create records on the same backend that runs the app. She can speak or type. With voice consent, the phone sends numeric features and keeps the recording on the device.” |
| 0:35–0:55 | Select **Next**. Show **Her pattern changes** and the mood chart. | “We compare Meera’s recent signals with her own history. Personal-baseline features help the model see changes between questionnaires.” |
| 0:55–1:20 | **The model flags Meera early**. | “The model flags Meera on day 27. Her weekly EPDS first reaches 13 on day 42. That’s 15 days in this example. The score was precomputed using the real model and the replay creates a real alert.” |
| 1:20–1:45 | **The clinician sees why**. Point to one reason. | “The clinician sees the signals that contributed to the flag. This is a prompt for human review. All scores are synthetic and have no clinical validation.” |
| 1:45–2:10 | **A clinician assigns a follow-up**, then **The ASHA completes the follow-up**. | “We create a real task for Sunita. Her role can complete it because she is assigned to Meera. The task and completion note are stored and audited. There was no actual visit.” |
| 2:10–2:40 | **Lakshmi gets immediate help**. | “A nonzero item 10 response opens help through the deterministic safety rule. The connected clinic receives an urgent flag. An installed app with cached help can show it offline.” |
| 2:40–3:00 | Follow **See the evidence**, then point to **How it works** and **Feature status**. | “The figures come from the checked-in evaluation and clean holdout reports. We show the false-alert burden and subgroup gaps because a supervised pilot has to measure both.” |

Meera’s timing comes from the [committed replay](../apps/web/data/demo/personas.json). The dedicated drift detector crosses its threshold after the model’s early flag. The earlier tour chart shows changes in her own check-ins.

## Backup video

The screen captions follow the same seven steps and record the actual tour. Open [MindMom_demo.mp4](../deliverables/MindMom_demo.mp4). To capture it again on an already running synthetic stack, run `pnpm --filter web exec tsx e2e/record-demo.ts`. Reset the demo after recording and before presenting.
