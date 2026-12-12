# PROGRESS: cinematic redesign (branch `cinematic`)

Plan: `docs/REDESIGN_PLAN.md`. Update this file at the end of every step, so the next session can resume from it.

## Done
- [x] Step 0: read the docs and routes, studied the 3 references, and created the `cinematic` branch from `redesign` @ `a11bc04` (reason in the plan, §header). Wrote the plan.
  - Baseline on `a11bc04`: tsc clean, lint 0 errors, build OK (shared JS 172 kB), vitest 155/155, E2E 4/4.

- [x] Step 1, Foundation:
  - Cinematic lavender tokens: contrast check passes.
  - Fonts: Instrument Serif (+ italic), Inter, Geist Mono, Noto Indic.
  - `components/cinematic/`: glass primitives, LavenderWorld/BloomStill/OrbStill stills, the shared raw-WebGL2 `Scene` (lazy, idle-mounted, adaptive, pause off-screen, DPR ≤ 1.5), the dock with help always outside More, and the reveal CSS/observer.
  - `lib/services/*`: 13 typed modules.
  - Removed three / @react-three / gsap / lenis / framer-motion.
  - New guard test: webgl-budget (13/13).

- [x] Step 2, Landing + sign-in:
  - Cinematic scroll story in 8 sections over one continuous world: CSS scroll-timeline sky (dusk → night → dawn), a fixed particle bloom that opens with scroll, and a CSS 3D gallery arc.
  - Copy in en/hi/kn.
  - `/signin`: glass card (mock credentials with validation and states), forgot-password (mock), Demo access for 5 roles (real).
  - Added the `family` role (shared contract, Prisma, RBAC with no permissions).
  - Found and fixed: a WebGL shader precision mismatch, a tailwind-merge leading drop, a stacking-context bug and the gallery transform.
  - First-load JS: `/` 164 kB, `/signin` 164 kB. vitest 168/168.

- [x] Step 3a, Mother home and companion
  - Mother dock with direct help, the three-item home over the dawn scene, and the Saathi companion.
  - Live microphone levels and on-device voice features, chat with EN/HI/KN replies and crisis routing, and a redirect from `/mom/chat`.
  - First-load JS: `/mom` 178 kB, `/mom/companion` 187 kB. Vitest 168/168 and mother E2E 1/1. Both 390×844 screenshots are in `apps/web/e2e/__screens__/`.

- [x] Step 3b, Check-in, mood, weekly reflection, and insights
  - Six mobile dock items with Insights in More and a footer in the home page flow.
  - Static dawn backdrops, check-in progress and confirmation, mood capture with a local crisis check, and mood, sleep, and energy trends.
  - Screening dates use the latest reflection date available in the mother view. The appointments card is ready for care team data in step 4.
  - First-load JS in kB: home 179, check-in 190, mood 185, EPDS 196, insights 179. Vitest 168/168 and mother E2E 1/1.

- [x] Step 3c, Garden, wellness, journal, support, and privacy
  - Mobile pages reserve space below the dock and safe area. The More sheet includes all mother destinations, with urgent help directly on the dock.
  - The static garden reflects distinct check-in days and completed breathing sessions. The journal stays on-device. Support requests and audio are labelled simulations, and urgent help uses the real crisis route.
  - Privacy settings preserve real consent, the upload details panel, and real data deletion. Accessibility preferences are stored on-device.
  - First-load JS in kB: garden 179, wellness 179, journal 184, support 176, privacy 189. Vitest 174/174 and mother E2E 1/1.

- [x] Step 4 + 5, care coordination and workflows (Claude):
  - Backend: FamilyLink (mother-granted, revocable, immediate), SupportRequest (crisis-screened), FollowUpTask (clinician → her ASHA), Appointment. All in `lib/care.ts`, audit-logged, unit-tested (`lib/__tests__/care.test.ts`).
  - Family role holds zero RBAC permissions and gets 403 on alerts, mothers, drift, follow-ups, appointments and audit (unit + E2E).
  - UI: mother support requests and trusted contacts are now real; Insights shows real appointments; clinician Care plan (assign ASHA, schedule) and `/clinic/appointments` (week calendar + list); ASHA Tasks; `/family`; `/admin`; demo room "Enter a role" link.
  - `e2e/workflows.spec.ts`: workflows 1–3 pass, plus mom/asha/clinic/demo specs (7/7). vitest 183/183, lint 0 errors.

## Pending (in order)
6. Overnight quality pass. The clinic reset shows 2 crisis, 6 elevated and 10 watch alerts (`docs/visual-compare/v3/clinic-reset-queue.png`). The companion orb uses nine finer ribbons and regenerated stills. Feature status, integration, 38 API method contracts and the refreshed README are written. The Round 1 deck has four new captures and six checked slide renders. The first Render release (`a98affa`) passed the live reset and smoke checks.
7. Backlog. Lint, type checking, the production build, 189 Vitest tests, and seven Playwright tests passed. Keyboard and contrast fixes, Hindi and Kannada key coverage, the walkthrough, the judge Q&A, permission tests, and the dock fix are complete. See `MORNING_REPORT.md` for deployment verification and commit details.

## Team UI branch

The team design port, judge tour, evidence pages, and backup assets are on `team-ui`. See the [port map](docs/TEAM_UI_PORT.md) for the route and service decisions, the [visual comparison](docs/visual-compare/team-ui/README.md) for the captures, and the [morning report](MORNING_REPORT.md) for the verified results and remaining gaps.
