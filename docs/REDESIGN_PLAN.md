# Cinematic redesign: plan

**Branch:** `cinematic`, cut from `redesign` @ `a11bc04` and not from `main`. This brief builds on the restraint pass (the calm 3-item mother home, the clean queue, the detail page with signal switcher and "Details" disclosure, the demo alert toast), and that work only exists on `redesign`. `main` is untouched.

## 0. Inputs and gaps

| Input | Status | Decision |
|---|---|---|
| Emotion Agency references (3) | Found: lavender world + particle "e"; "Beauty with a reason" particle sphere; dark gallery card arc | Reconstruct the principles only. No logo, wordmark, copy, assets or layouts copied. |
| Particle-orb reference (4th image) | **Missing** from the working directory | Orb built from the brief's description (violet particle ribbons with amber highlights). Drop the image into the repo root and I'll tune against it. |
| ScrollCraft skill | **Not installed**: not found under `~/.claude/skills`, plugins or the user profile | Fallback: native **CSS scroll-driven animations** (`animation-timeline: view()`) with an IntersectionObserver class toggle for browsers without support. Zero JS dependency. If ScrollCraft is installed later, only `components/cinematic/scroll/*` needs swapping. |

## 1. Non-negotiables (enforced, not restyled away)
- `lib/safety`, `lib/escalation`, the lexicon, the red-team suite and `/crisis` are **untouched** except for CSS.
  - `/crisis` and every "help now" control are plain server or static HTML: no WebGL, no lazy loading, no animation dependency. They render above every scene (`z-index` layer reserved).
- Real endpoints are used wherever they exist (table in §4). Mocks sit only behind `lib/services/*` with the same typed interface and a visible "demo · no message sent" or "simulated" label.
- Honesty:
  - Model output is labelled "synthetic data · not clinically validated".
  - Statistics come only from `docs/SOURCES.md`.
  - EPDS text stays in `content/epds.ts`; Hindi/Kannada are labelled unvalidated.
  - "diagnosis" never appears in the UI.
- Privacy:
  - On-device prosody stays, and the "What left my phone" panel stays.
  - Roles are server-enforced. Demo role access is labelled a hackathon convenience; production roles are assigned and verified by the backend (documented in INTEGRATION.md).
- Tests: every existing unit, red-team and E2E test keeps passing. Specs may get selector or copy updates, never weaker assertions. New features get tests.

## 2. Design system
- **Palette tokens** (`packages/design-tokens/tokens.css`, AA-checked by `contrast-check.mjs`):

  | Token | Hex |
  |---|---|
  | plum | `#21152F` |
  | violet-deep | `#35214D` |
  | purple-muted | `#7964A8` |
  | lavender | `#AA96D5` |
  | lilac | `#D8C9EF` |
  | blush | `#E8BCD5` |
  | ivory | `#F8F4FA` |
  | amber accent | `#F2A65A` (orb highlights only) |

  Text on scenes always sits on a scrim.
- **Type (4 families):**
  - Instrument Serif: tall, condensed editorial serif with a true italic, for display caps plus one italic emotion word.
  - Inter: UI text.
  - Geist Mono: small uppercase labels and metadata.
  - Noto Sans (Devanagari + Kannada subsets of one family): Indic scripts.

  All use `display: swap`, are subset, and only display/UI are preloaded.
- **Glass components** (`components/cinematic/`): `GlassCard`, `GlassPanel`, `Dock` (floating desktop / bottom mobile with a "More" sheet; "Get help now" is never inside More), `MonoLabel`, `DisplayTitle` (caps plus an italic word), `Scrim`, `GalleryArc` (CSS 3D-transformed cards, no WebGL).
- **Motion:** CSS only. 150–200 ms UI transitions, scroll-driven reveals on the landing page only, slow ambient drift on mother screens, none on staff screens. Everything is disabled under `prefers-reduced-motion`. No GSAP, Lenis or framer-motion (the redesign's `motion/lite` shim stays as the only "motion" import).

## 3. One shared WebGL scene (performance-critical)
`components/cinematic/scene/Scene.tsx`, loaded with `next/dynamic({ ssr:false })`:
- **Raw WebGL2, no three.js.** It's one points shader (~6 KB gz) instead of ~160 KB of three.
- **Modes:**
  - `sculpture`: landing page, a blooming flower of points, gently morphing between sections.
  - `ambient`: mother home, slow drifting particles.
  - `orb`: companion, violet ribbons with amber highlights. States: idle, listening, thinking, speaking, muted, ended. Amplitude comes from the real recorder.
- **Budget:**
  - Quality adapts to device memory, cores and a 1-second FPS sample: about 8k particles on desktop, about 2k on mobile.
  - DPR is capped at 1.5.
  - It pauses when off-screen (IntersectionObserver) or when the tab is hidden.
- **Fallback:** a static CSS/SVG still (gradient sky, horizon silhouette, reflection, a CSS particle bloom) on no WebGL2, reduced motion, Save-Data or low-end devices. The page looks finished without WebGL.
- **Used only on** `/`, `/mom` (home) and `/mom/companion`. Staff, ASHA, family, admin, crisis and sign-in pages ship zero WebGL, enforced by a unit test that greps route trees for the scene import.

## 4. Screens

| Screen | Today | Change | Data |
|---|---|---|---|
| `/` landing | 3-section restraint page | Cinematic scroll story with 8 sections (hero, why, meet, companion preview, how it works, roles gallery arc, privacy and safety, get started, footer) | Static and cited stats; companion preview scripted, labelled "preview" |
| **`/signin`** (new) | none (demo login is per surface) | Glass sign-in/register with validation and states, password toggle, forgot-password (mock), a **Demo access** panel for each role → `/api/auth/demo` | Demo login **Real**; credential sign-in **Mock** |
| Dock nav (new, all signed-in surfaces) | per-surface headers | Role-specific dock with notifications, profile, logout and "switch demo role" | Real session (`GET /api/auth/demo`) |
| `/mom` home | 3 items | Same 3 items, glass, ambient scene behind | Real |
| `/mom/companion` (new, hero) | `/mom/chat` text only | Particle orb with states, a real mic-level waveform, mic/text switch, mute/stop/history/clear, language picker | Chat **Real** (`/api/chat`, guardrails); voice check-in **Real** (on-device prosody → `/api/checkins`); spoken replies **Simulated** (no TTS) |
| `/mom/checkin` | flow | Restyle; progress, Back/Next, completion | Real |
| `/mom/mood` (new) | none | 5 non-emoji states, note, history, week/month charts | Real: mood maps onto the existing check-in micro-rating (`mood` 1–5), note → `text` (consent-gated) |
| `/mom/epds` | flow | Intro, one item per screen, progress, confirmation, history | Real; item 10 → `/crisis` unchanged |
| `/mom/garden` (new) | none | SVG/CSS botanical scene: one bloom per check-in, mood log or exercise; never wilts | Derived from real check-ins plus local activity |
| `/mom/wellness` (new) | none | Working breathing timer (start, pause, reset, pattern), mindfulness, sleep, self-care, journaling prompts; audio players labelled simulated | Local / **Mock** audio |
| `/mom/journal` (new) | none | CRUD, search, filter, mood tag; private by default | **Mock** (encrypted local storage on the device; nothing leaves the phone) |
| `/mom/insights` (new) | `/mom/weeks` | Trends, screening history, appointments; no scores | Real trends; appointments **Real** (new endpoint) |
| `/mom/support` (new) | help pill | Family, clinician callback, ASHA, professional, urgent | Urgent **Real** (`/api/help-now`); family request **Real** (new); callback **Real** (a help-request alert); ASHA contact **Mock** |
| `/mom/privacy` | panel | Restyle; adds trusted-contact management and revoke | Real consent API; family revoke **Real** (new) |
| `/clinic` queue | clean table | Glass-dark; overview strip, sort | Real |
| `/clinic/m/[id]` | detail | Restyle; adds an **Assign ASHA follow-up** action | Real (new task endpoint) |
| `/clinic/appointments` (new) | none | Calendar and list, schedule/reschedule/cancel | **Real** (new table) |
| `/asha` | real offline tool | Restyle; adds daily tasks, assigned follow-ups (complete with note), visit scheduler and history, referral form, doctor messages | Follow-ups **Real** (new); visits/referral/messages **Mock** |
| `/family` (new) | none | Authorised support requests, acknowledge, guidance, connection status | **Real**: new `family` role, server-enforced; 403 on every clinical endpoint (tested) |
| `/admin` (new) | `/clinic/audit` | Users by role, activate/deactivate (mock), anonymised stats, audit viewer with chain verify, settings | Audit **Real**; stats **Real (aggregate)**; user management **Mock** |
| `/demo` | split screen | Restyle; adds Reset demo data and role quick links | Real |
| `/crisis` | static | Colours only. No scene, no lazy load | Real |

## 5. Small backend additions (Prisma `db push`, RBAC, audit, tests; safety layer untouched)
1. **`family` role, plus a `FamilyLink`** (motherId, familyUserId, status active/revoked, scopes). Family endpoints return only support requests and connection status. A test proves a family session gets 403 on `/api/mothers/:id`, `/api/alerts`, `/api/mothers/:id/fhir`, `/api/epds` and `/api/checkins`.
2. **`SupportRequest`** (mother → family or clinician callback): create, acknowledge, list.
3. **`FollowUpTask`** (clinician → ASHA): assign, list for the ASHA, complete with a note; status shown on the clinician detail page.
4. **`Appointment`** (clinician-scheduled): CRUD, visible to the mother as an upcoming appointment.

## 6. Connected workflows (each gets a Playwright spec)
1. Mother check-in or chat → alert → clinician sees it live → assigns an ASHA follow-up → ASHA completes it with a note → clinician sees "completed".
2. Mother → support request to family → `/family` acknowledges → the mother sees the acknowledgement.
3. ASHA offline → assisted check-in queued → back online → it syncs and appears for the clinician.

## 7. Performance budget (Lighthouse mobile, measured before and after)

| Route | Score | LCP | TBT | CLS | First-load JS |
|---|---|---|---|---|---|
| `/` | ≥ 80 | < 2.5 s | < 300 ms | < 0.05 | scene lazy, after LCP |
| `/mom` | ≥ 85 | < 2.5 s | < 300 ms | < 0.05 | ≤ 200 KB before the scene |
| clinic / ASHA / family / admin | ≥ 95 | < 2.5 s | < 300 ms | < 0.05 | ≤ 200 KB |

LCP is always text or CSS, never the canvas. The canvas mounts after first paint, during idle time. If the landing page misses its target, the particle count drops until it passes.

**Baselines:**
- **Previous cinematic-ish build:** landing 37, `/mom` 44, TBT about 12 s. That is the "do not repeat" number.
- **Restraint redesign:** shared JS 172 KB (measured). Lighthouse for it is re-measured in the first quality pass.

## 8. Order of work (each step committed; `PROGRESS.md` updated)
1. Foundation: tokens, fonts, glass components, dock, service layer skeleton, shared scene with fallbacks.
2. Landing, then sign-in / role select.
3. Mother app (companion first).
4. Clinician, then ASHA, then family (with backend), then admin, then demo room.
5. Workflows and E2E specs.
6. Quality: screenshots at 390 and 1440 (×2 iterations), lint, tsc, all tests, build, Lighthouse, deck screenshots and rebuild.
