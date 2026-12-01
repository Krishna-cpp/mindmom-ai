# Mother app (`/mom`) — design notes v0.1

Builds on `00-system.md` and `DESIGN_NOTES.md`. Code: `apps/web/app/mom/**`, `apps/web/components/mom/**`.

## Routes
| Route | Screen |
|---|---|
| `/mom` | No mother → onboarding (language first). Otherwise **Today**. |
| `/mom/checkin` | Daily check-in: Speak / Write → (voice) "What we kept" → 3-tap rating → success orb |
| `/mom/epds` | Weekly EPDS, one item per screen, back allowed, progress dots, citation + © footnote, "Working translation — not validated" badge for hi/kn |
| `/mom/chat` | Saathi companion chat (on-device crisis check before send) |
| `/mom/weeks` | "Your weeks": soft single-series area charts for mood / sleep / energy, kind observations, self-care cards, support |
| `/mom/privacy` | What left my phone (exact last vector + raw JSON) · consent toggles (PUT, history) · wearable demo · discreet mode · language · Delete my data |
| `/mom/goodbye` | After deletion |

Tab bar: Today · Your weeks · Saathi · Privacy. Check-in and EPDS are full-screen flows without it.

## Safety rules as built
- **"Talk to someone" pill on every screen** (header trailing slot; sticky) → `/crisis?from=button&m=<id>`. `/crisis` raises the alert itself and is precached by `public/sw.js`.
- Typed text (journal, chat) goes through `assessTextSync` **on device first**. A crisis hit routes to `/crisis` immediately, and the text is still sent so the server escalates.
- EPDS item 10 > 0 is decided on device, so it works offline: after submit we always route to `/crisis`. The server escalates too.
- No score, tier, total, red or diagnostic words anywhere on mother screens. Charts have no axis numbers and a fixed 1–5 range. Hover/tap shows the *word* she chose.

## Consent
Eight separate `ToggleRow`s (`components/mom/consent-list.tsx`). Each one expands to What / Why / Who sees it / How long, with retention taken from `PRIVACY_ETHICS.md` §4.
- **On by default** (per brief): questionnaire, journal, voice features.
- **Off by default**: transcripts, wearable, snippets, research, trusted contact. The trusted contact adds a phone field when switched on.
- **Just-in-time**: if voice features are off, tapping *Speak* shows a pre-prompt card first.
- **Changes in Privacy**: each switch PUTs immediately (append-only server history). A toast confirms the change.

## Craft decisions
- Serif display (Instrument Serif) for questions, greetings and observations; Inter Tight for UI. Indic text falls back per glyph to Noto, and `globals.css` fixes tracking and leading for it.
- **Rating scale:** five "cups" that fill as they rise, with no numbers or emoji. The chosen word appears top-right.
- **Voice:**
  - The orb uses `getAmplitude` to read the mic RMS level from a ref every frame, with no React re-render.
  - The background warms while she is recording.
  - Recording caps at 90 s.
  - "What we kept" is shown before she rates, so she knows the recording was erased.
- **Offline:**
  - Check-ins and EPDS use `sendOrQueue`.
  - The header shows a honey chip while the outbox holds anything.
  - The service worker posts `mm-flush` on background sync.
  - The last mother view is cached in localStorage, so the app still opens offline.
- **Discreet mode:** the app name becomes "Daily Journal" and so does the document title.
- **Literacy:** "I prefer listening" defaults the check-in to *Speak*; "I read easily" defaults it to *Write*.

## Known gaps
- The SW registers in production builds only (dev needs `NEXT_PUBLIC_SW_DEV=1`).
- `/crisis` copy is English-only. That file is outside this package.
- Transcripts are never produced. There is no on-device STT, so that toggle only records consent.
