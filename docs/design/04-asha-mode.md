# 04 · ASHA mode (`/asha`)

Mobile-first (390×844), mother theme, large targets, low literacy, one shared phone. Code: `apps/web/components/asha/*`. It is a single-page state machine, so it keeps working offline once loaded.

- **Sign-in:** `POST /api/auth/demo {role:"asha", name}`. The mothers list is cached on the device, so a visit can start offline.
- **My mothers:** large avatar cards showing weeks postpartum and the last check-in. A neutral "Visit soon" appears only when an open alert exists. The page shows no scores and no tiers. An online/offline badge and the outbox bar ("N check-ins waiting to sync" plus Sync now) come from `lib/offline/queue`.
- **Enrol (assisted):** chips for name, language, age, delivery date, setting and reading level. The mother chooses a 4-digit PIN and types it twice. Each consent scope is read aloud (`speechSynthesis`, hi-IN, kn-IN or en-IN, with text fallback) and answered with a big Yes or No. Then `POST /api/mothers`; an ASHA session links `ashaId`.
- **Unlock:** a big PIN pad calls `POST /api/asha/verify-pin`, which is ASHA-only, assignment-checked, rate-limited (5 tries, then a 5-minute lock) and audited. On success the device stores a salted SHA-256 verifier, never the PIN, so the same mother can unlock offline on this phone.
- **Check-in:** mood, sleep and energy, five icon steps each, read aloud, plus optional ASHA notes. `assessTextSync` runs on the device first. Then `sendOrQueue("/api/checkins", {mode:"asha", source:"asha"})`. When online, the server's `crisis` flag is honoured too.
- **Weekly EPDS:** in the mother's language (`content/epds.ts`), read aloud, with big options. `assessEpds` runs on the device, then the answers are sent or queued.
- **Crisis guidance for the ASHA:** "Stay with her. Call Tele-MANAS together", with numbers from `/api/helplines`, cached, and falling back to `config/helplines.json`.
- **Needs urgent help:** one tap, `sendOrQueue("/api/help-now")`. The tel: links show immediately.
- Strings live in `messages/{en,hi,kn}.json` under `asha`. The hi and kn strings are unvalidated prototype translations.
