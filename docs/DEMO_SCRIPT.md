# MindMom demo walkthrough

## Set up before presenting

- Open the hosted site or run `pnpm start:all` locally after installing workspace dependencies. Use a 1440×900 projector viewport with browser zoom at 100%.
- Open `/demo` and reset the synthetic data once. Open `/signin` in separate browser profiles for Mother, Clinician and ASHA so their session cookies stay independent. The Mother shortcut opens Meera.
- Start at the landing hero with the companion and clinic tabs ready. Grant microphone access only for the voice demonstration. Keep the recording available locally and use the precomputed replay if microphone or live scoring is unavailable.
- Use the local stack if venue Wi-Fi drops. The mother app's cached crisis screen and call links can open offline after it has loaded once. Server alerts need a connection.

## Three-minute live walkthrough

| Time | Screen and action | Say |
| --- | --- | --- |
| 0:00–0:20 | Show the lavender lake hero at `/`. Use **Get started** to point out demo sign-in and the role choices. | “MindMom gives mothers a private way to check in between appointments. About one in five mothers in India experience postpartum depression, according to the cited systematic review.” |
| 0:20–0:45 | Open Meera's `/mom` home and choose **Companion**. Show the orb and the voice and text controls. If the microphone is ready, start a short voice check-in and stop it. | “Meera can speak or type. The voice recording stays on her phone. With consent, the browser sends numeric features, and she can see what was sent in Privacy.” |
| 0:45–1:05 | Point to **Get help** in the dock and **Insights**. Switch to `/demo` with Meera selected. | “Meera sees her check-ins and gentle trends. The clinic sees screening flags. Urgent help is directly available from her dock.” |
| 1:05–1:35 | Scrub Meera to day 27, let the alert settle, then point out the day 42 EPDS milestone. | “On day 27, Meera's signals have shifted from her usual pattern and the model flags her Elevated. Her questionnaire first reaches 13 on day 42. This synthetic replay shows a 15-day lead for Meera.” |
| 1:35–2:00 | Open Meera's clinician detail and scroll to **Why this was flagged**. Point out a signal, the review controls and the care plan. | “The clinician can see which signals moved, review the alert, and assign a follow-up when an ASHA is linked. These scores are from synthetic data and have no clinical validation.” |
| 2:00–2:35 | Return to `/demo`. Select Lakshmi and scrub to day 28. Show the immediate help card, then the urgent row in the clinician queue. | “An EPDS item 10 response above zero goes directly through the safety rule. Help opens immediately and the connected clinician queue raises an urgent alert with a 15-minute review SLA.” |
| 2:35–3:00 | Show `/asha` with an assigned demo mother. Point out assisted check-in and the sync indicator. | “ASHA workers can help on shared phones with PIN checks and an offline outbox. The next step is a supervised pilot to measure reliability and review workload.” |

Use the [cited source](SOURCES.md) for the India prevalence figure and the [committed persona replay](../apps/web/data/demo/personas.json) for Meera's timing.

## 90-second backup video

| Time | Shot | Voice-over or caption |
| --- | --- | --- |
| 0–9 s | Lake hero and MindMom wordmark | “A private check-in between appointments.” |
| 9–21 s | Meera's home, then Saathi with the full orb and voice levels | “Speak or type in English, Hindi or Kannada.” |
| 21–29 s | Privacy and **What left my phone** | “Voice features are extracted on the device. The recording stays on the phone.” |
| 29–47 s | Demo split screen at Meera day 27, then the day 42 threshold marker | “In this synthetic replay, Meera is flagged 15 days before her EPDS reaches 13.” |
| 47–59 s | Clinician queue and **Why this was flagged** panel | “The care team sees the reasons and decides how to follow up.” |
| 59–72 s | Lakshmi at day 28, immediate help and urgent queue row | “The hard safety rule opens help immediately. The connected queue raises an urgent alert.” |
| 72–84 s | ASHA assisted flow, offline outbox and sync | “Check-ins can queue on a shared phone and sync when connectivity returns.” |
| 84–90 s | Landing still and display the prototype disclosure | “MindMom · screening and support. Synthetic data · not clinically validated.” |

Leave the help control visible in the mother shots. Use an uninterrupted cut to the crisis screen so the offline help path is shown as it behaves.
