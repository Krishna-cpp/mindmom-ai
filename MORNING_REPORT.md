# Morning report · team-ui

The branch started from main at `4e3c6c1`. The team checkout is the read-only design reference. The mapping is in [TEAM_UI_PORT.md](docs/TEAM_UI_PORT.md).

## Commits

- `e96b7d0` maps the team routes and mock actions to real owners and adds temporary route aliases.
- `e7acd59` integrates the lake, ScrollCraft, adaptive particle budgets, the six-state companion with real microphone level, and the home atmosphere. The port uses React Three Fiber and Three.js directly. The reference scenes use no Drei helpers.
- `59d2e9d` applies the plum glass and serif treatment, keeps clinical urgency colors, localizes the new sign-in and conversation copy, and fixes the visual issues found in two passes.
- `cbde573` records the visual comparisons and the issues found.
- `2c3c2de` adds the judge tour, a synthetic Meera-to-Sunita assignment and an end-to-end test. Reasons, the assigned task, the ASHA completion and Lakshmi's urgent alert come from the normal application pipeline.

- `8aee2cb` publishes report-derived evidence, the architecture and deterministic safety diagrams, and the feature status page. An end-to-end check compares rendered values with the report files.
- `21a71b4` wraps the demo controls on mobile and centers focused mother pages beside the desktop dock.
- `952666d` records the backup tour. The final cut is **114.68 s**, H.264 at **1440 x 900**. I reviewed frames at 8, 55, 90 and 108 seconds. The second recording fixes the singular check-in caption.
- `d42aeef` rebuilds the Round 1 deck from the existing script and five fresh captures. The first Meera capture raced the live refresh and showed the preceding score. The final capture waits for the replay's actual score before taking the screenshot. All six slides were rendered to PNG and checked for overflow. The official template's SHA-256 stayed unchanged.
- `53d175b` updates the three-minute live script, the 15-question judge Q&A, feature status and README screenshots.
- `2c1ba7c` verifies keyboard navigation, reduced-motion stills and mobile controls and checks the additional color pairs.
- `6a5a662` pauses hidden scenes and handles changes to reduced motion without reloading.
- `253d85f` refreshes the visual inventory after walking the role routes and checking the mobile layouts.
- `8b4345a` uses a lower drawing resolution and a smaller scene on software WebGL. Unit tests check particle caps with and without mirrored particles.
- `d858158` adds a browser test for mute and resume, the numeric voice upload, completion and an actual API chat reply.
- `cad1e7f` removes the duplicate clinician frame request on `/demo` and adds direct links to the judge references from the landing footer.
- `c80d254` refreshes the 36 desktop captures on the laptop GPU.
- `003a613` completes the team-style cleanup, fixes the centered landing hero, and refreshes the video, comparison images, deck captures and rendered slides.

## Verification

- Base Vitest run passed **189 of 189**. The route-alias checkpoint also passed **189 of 189**.
- The first Playwright attempt started its own dev server while the local stack was starting. The stack fell back to port 3001. I stopped that second server. Editing Next configuration during the first run restarted the Playwright server and interrupted tests. The rerun used an explicitly started server on port 3000 and one worker. It passed **7 of 7**. Teardown erased 4 of 10 tracked IDs after the first run and resets.
- `GET /mother/screening` returned **307** to `/mom/epds`.

- The scene checkpoint production build passed with one unused-import warning, subsequently removed. The initial standalone type check found an obsolete team-only orb import and a widened JSX type after adding R3F. Both were fixed before the production build.
- The scene checkpoint passed **189 of 189** Vitest tests and **7 of 7** Playwright tests on the production build with one worker. Teardown erased 4 of 6 IDs; the following demo reset removed 63 mothers, seeded the 60-mother cohort and all three personas at day 1, and produced 2 crisis, 6 elevated and 10 watch alerts.
- The first capture run took four screenshots before the capture script timed out on a hidden empty conversation log. The selector now waits for the visible conversation heading. The initial captures exposed a clipped desktop Dock, oversized hero copy and a mother palette that did not match the team reference.

- The visual checkpoint production build passed with **189 of 189** Vitest tests and **7 of 7** Playwright tests. Its inventory captured **27 desktop views at 1440 x 900** and the 390 x 844 landing. Initial screenshots caught a blank WebGL first frame and loading skeletons. Capture waits were corrected and the affected views recaptured.
- The judge tour checkpoint production build passed with one effect dependency lint warning. The tour added a Playwright test, bringing the result to **8 of 8** on one worker. Vitest passed **189 of 189**. Meera's model alert is on day 27, 15 days before her EPDS first reaches 13 on day 42. Her dedicated drift detector trips later, on day 32. The tour labels the earlier baseline changes as model features.

- The evidence and mobile layout checkpoints both passed **189 of 189** Vitest tests and **9 of 9** Playwright tests on one worker. The build that pauses hidden scenes and updates live reduced motion passed **189 of 189** Vitest tests and **10 of 10** Playwright tests on one worker.
- The sign-in contrast pass found an inherited inverse text color from the prior light theme. Its token now matches the dark sign-in surface. `pnpm contrast` passed on the original and updated token pairs.
- At 390 x 844, the cached crisis route opened from the companion dock with networking disabled, and its call links were visible. Landing and sign-in had zero horizontal overflow in English, Hindi and Kannada. Initial demo captures exposed clipped controls and then an overflowing speed control. The added mobile regression test checks the entire document width and tour control.
- The renderer update passed **192 of 192** Vitest tests and **11 of 11** Playwright tests on one worker. In the 2.4-second scripted desktop scroll, the laptop GTX 1650 drew a 1440 x 900 canvas with a 16.7 ms median and 95th-percentile frame interval. On SwiftShader the 95th percentile decreased from 183.4 ms to 50 ms after the change, with a 936 x 585 canvas. Software rendering still produced slower frames.
- The clinician frame check recorded one document request on initial load and one on explicit reload. That checkpoint passed **192 of 192** Vitest tests and **12 of 12** Playwright tests on one worker.
- The report test verifies the displayed headlines and ablation values against the evaluation, the clean v2 lexicon recall against the red-team report, and the feature status row count against its Markdown source.

## Scope and data

Existing real flows use Postgres, the existing API routes and the current safety and authorization code. The synthetic demo identities and replay still use the existing model artifacts and demo pipeline. Credentials and recovery, the default companion provider and spoken replies, and wellness audio remain demo features. The team’s browser demo store is a reference only.

## Deliverables and remaining gaps

- The role smoke check opened 21 routes across mother, clinician, ASHA, family and admin. The latest 390 x 844 browser checks reported zero horizontal overflow for landing and sign-in in all three locales, mother home, companion, ASHA and the demo. The mobile captures are in [mobile](docs/visual-compare/team-ui/mobile/).
- Visual references and captures are in [team-ui](docs/visual-compare/team-ui/). The deck inputs are in [deck/screens](deck/screens/), and the rendered slides are [slide-1.png](deck/slide-1.png) through [slide-6.png](deck/slide-6.png).
- [Backup video](deliverables/MindMom_demo.mp4) and [Round 1 deck](MindMom_CodeRed26_Round1.pptx).
- pnpm still reported the existing Vitest and Vite peer-version warnings during installation. The new build completed with lint and type checking.
- The role tools use light lilac surfaces to retain the existing severity colors and legibility. The landing, mother and sign-in surfaces use the team's plum direction. The team typography uses Cormorant Garamond, Manrope and IBM Plex Mono; Hindi and Kannada retain their script-specific fallback fonts. The landing camera follows ScrollCraft flow sections. The tour captions are in English. The ported sign-in and conversation copy is available in English, Hindi and Kannada, with working translations unvalidated.
- The team reference provides five comparison images. The visual capture suite covers the principal role views and additional route states. The browser checks cover route smoke tests and the exercised workflows. The remaining gaps are physical phone checks, every empty and error state, and native-speaker review.
- The team-only ASHA planner, referral and messaging previews, and admin account-management previews have no corresponding screens in the real app. The role surfaces keep the real enrollment, outbox, follow-up, appointments, family requests and audit workflows.

## Review first

1. Open the landing at [localhost:3000](http://localhost:3000), scroll from the lake into the conversation and check motion on the laptop's actual browser.
2. Run [the tour](http://localhost:3000/demo/tour) once. Check the 15-day Meera story, the recorded ASHA completion, and Lakshmi's separate safety path.
3. Review [the evidence](http://localhost:3000/evidence) and [the deck](MindMom_CodeRed26_Round1.pptx), especially the synthetic-data disclosure, limits and holdout wording.

## Final checkpoint

- `f64ff5d` serializes demo replay and reset writes within the app process and adds coverage for concurrent same-day replay. The earlier production build included this code; Vitest passed **192/192** across 12 files and Playwright passed **13/13** with one worker. `pnpm contrast` passed. `git diff --check` passed for the committed change.
- The deck, video, visual comparison captures, demo script and judge Q&A are present at the paths above. The rendered slide images are in `deck/`.
- After the session pause, free RAM first measured **1.96 GB**, so I waited before restarting services. At 6.39 GB free I restarted embedded Postgres, reset the demo (removed 63 mothers, reseeded the 60-mother cohort and Ananya/Meera/Lakshmi at day 1; alerts 6 elevated, 2 hard crisis, 10 watch), and started the existing production build on :3000. HTTP smoke checks returned **200** for `/`, `/demo`, `/demo/tour`, `/evidence`, `/how-it-works`, `/status` and `/crisis`; there was one listener on :3000 and Postgres on :54329. I did not start the optional local ML service at that checkpoint because memory was limited.
- Main remains at `4e3c6c1`; no push or merge was performed. Pre-existing untracked owner files were left untouched.
- On resume, Postgres and the existing production build were restarted. A second demo reset removed 63 mothers and restored the 60-mother cohort plus the three personas at day 1. HTTP smoke results: **200** for `/`, `/signin`, `/mom`, `/mom/companion`, `/clinic`, `/asha`, `/demo`, `/demo/tour`, `/evidence`, `/how-it-works`, `/status` and `/crisis`; **307** for `/family` and `/admin`, both unauthenticated. The server remained on :3000 at that checkpoint. Free RAM after the smoke check was **2.25 GB**; the optional ML service had not yet been started.

## Final design pass · 2026-12-12

- Replaced the remaining landing v5 colors and font treatment with the team's purple lake and glass language. The Cormorant Garamond headline now fits the centered 1120px column; the final 1440×900 capture is in [landing-arrival.png](docs/visual-compare/team-ui/app/landing-arrival.png). The team capture set is in [visual-compare/team-ui](docs/visual-compare/team-ui/), including 390×844 landing captures.
- Updated the contrast checker for the actual lake palette and CSS RGB/hex-alpha values without changing AA thresholds. `pnpm contrast` passed all checked role and landing pairs.
- Final verification: `pnpm --filter web test -- --reporter=dot` passed **192/192** across 12 files; `pnpm --filter web exec playwright test --workers=1` passed **13/13**. After those suites, the last changes were limited to landing width/headline flex sizing. The final production build then passed lint, type checking and generation of **49/49** pages; the final landing capture confirmed the fix. The full E2E suite was not rerun after that CSS-only adjustment.
- Re-recorded [MindMom_demo.mp4](deliverables/MindMom_demo.mp4) at **1440×900**, H.264, **115.88 s**. Reviewed frames at 8, 55 and 105 seconds; captions and the last safety step are visible.
- Recaptured the five deck inputs in [deck/screens](deck/screens/), rebuilt [MindMom_CodeRed26_Round1.pptx](MindMom_CodeRed26_Round1.pptx), and rendered all six slides to [deck/slide-1.png](deck/slide-1.png) through [deck/slide-6.png](deck/slide-6.png) plus [PDF](deck/MindMom_CodeRed26_Round1.final.pdf). Reviewed slides 1–4; the content fits without clipping. The untouched official template SHA-256 is `F4EEE6890025D525CF8E9C7285E45F83FE965A48926956650469E319182F4F88`.
- Final reset: removed **63** prior mothers; seeded the **60**-mother synthetic cohort and Ananya, Meera and Lakshmi at day 1; alerts were **6 elevated, 2 hard crisis, 10 watch**. `/`, `/signin`, `/mom`, `/clinic` and `/demo` returned **200**. There is one production listener on :3000, Postgres on :54329 and the local ML health endpoint on :8000. Free RAM after the final route and ML health checks was **2.16 GB**. A single clinician screenshot helper timed out on an absent third chart during a broad capture; the dedicated final capture successfully recorded all five required deck views.
- The application flows use the real Postgres-backed API, model scoring, deterministic safety and role workflows. The judge personas and replay data are synthetic; the evidence and model outputs retain their synthetic-data disclosure. Credentials/recovery and companion provider replies remain demo features; Hindi/Kannada wording remains unvalidated. At startup, the web log emitted intermittent ML fetch warnings; the ML service health check and subsequent `/score`, `/drift` and `/safety/classify` requests returned 200 in its access log.
- No changes were made to the protected crisis, escalation or red-team paths. Main remains at `4e3c6c1`; no merge or push to main was made. The only remaining verification after the CSS-only final adjustment is a fresh full E2E run when the laptop has more memory headroom.

### Review first

1. Scroll the [landing](http://localhost:3000/) on the laptop GPU and check the full lake story and motion.
2. Run the [judge tour](http://localhost:3000/demo/tour), especially Meera's 15-day flag and Lakshmi's separate safety route.
3. Review [evidence](http://localhost:3000/evidence), the [final deck](MindMom_CodeRed26_Round1.pptx), and the unvalidated Hindi/Kannada copy.

## Final resume checkpoint - 2026-12-12

- `8dc1e1d` completes the dark purple glass treatment on `/demo`, staff pages, evidence, architecture and status; keeps the approved landing/sign-in/mother look; updates the mother phone in the demo; corrects Meera's reset history and insights chart; fixes the 1568px conversation heading, footer language switcher, mother Dock position and duplicated sign-in title; and removes unused v5 color/surface tokens. The safety/crisis/escalation/red-team paths were not edited.
- The demo reset removed 63 prior mothers, seeded the 60-person synthetic cohort, and restored Ananya, Meera and Lakshmi. Meera now has 7 days of check-in history. `/`, `/signin`, `/mom`, `/clinic`, `/demo` each returned HTTP 200. One listener is on port 3000; Postgres is on 54329 and local ML health on 8000 returned 200. Free RAM measured 6.61 GB. The production server remains running on 3000.
- Final verification after the last source change: Vitest **194/194 across 13 files**; Playwright **13/13 with `--workers=1`**; `pnpm contrast` passed every checked WCAG AA pair; `pnpm --filter web typecheck` passed; `pnpm --filter web build` passed. `git diff --check` passed before commit. Playwright teardown completed and the demo was reset afterward.
- Captured and visually reviewed all route screenshots at 1440x900 in [desktop](docs/visual-compare/final/desktop/) and 390x844 in [mobile](docs/visual-compare/final/mobile/). Contact sheets are `desktop-contact-1.jpg`, `desktop-contact-2.jpg`, `mobile-contact-1.jpg` and `mobile-contact-2.jpg` in that folder. The 1568x655 conversation and footer checks are in [review](docs/visual-compare/final/review/); the conversation heading fits. The light crisis view is intentionally retained for the instant safety path.
- Re-recorded [MindMom_demo.mp4](deliverables/MindMom_demo.mp4): H.264, 1440x900, **114.72 seconds**. Reviewed frames at 8, 55 and 105 seconds; captions, Meera's clinician explanation and Lakshmi's help path are visible.
- Rebuilt [MindMom_CodeRed26_Round1.pptx](MindMom_CodeRed26_Round1.pptx) from the existing deck script and refreshed five screenshots in [deck/screens](deck/screens/). PowerPoint exported all six slides to PNG in [deck/rendered](deck/rendered/); the six-slide contact sheet was reviewed for clipping. PowerPoint rejected the request to set its application window hidden, but still completed the slide export. The official template was not modified.
- Product flows continue to use real Postgres-backed APIs, model scoring, deterministic crisis handling, consent and role workflows. Judge personas and replay are synthetic; model outputs disclose that data is synthetic and not clinically validated. Credentials/recovery, companion-provider replies and unsupported team-only previews remain demo/mock. Hindi and Kannada translations remain unvalidated. No new issue blocked completion.
- No merge or push was made. Main remains unchanged. The owner-provided untracked files were left untouched.

### Review first

1. Walk the live [demo](http://localhost:3000/demo), especially Meera's 15-day early flag and Lakshmi's independent safety path.
2. Review the full route captures in `docs/visual-compare/final/`, including the staff/mobile layouts and preserved crisis screen.
3. Check the rebuilt deck and the unvalidated Hindi/Kannada copy before presenting.

## Final polish and production release - 2026-12-12

- `6a37e2f` fixes crisis tier chips to render white text on solid deep red (the staff contrast check is **8.82:1**), adds the crisis chip to the clinician detail banner, updates the browser selector without weakening its assertion, and tests the queue/detail/demo badge plus the ASHA role context. ASHA intentionally shows no model tier badge.
- The reset now derives Meera's last persona day from the dataset and replays through that day. At reset time day 56 is dated today. The demo opens and resets at that same day so its startup replay does not rewind the database. Her current trusted-contact consent is checked before the real family-link service is used; reset seeds the shared demo-family account and one encrypted family-directed support request. The Playwright polish check confirms the ASHA card has a recent check-in and `/family` displays Meera's request.
- Final team-ui verification: Vitest **195/195 across 13 files**; Playwright **15/15 with one worker**; production build passed; typecheck passed; contrast check passed all pairs. The first browser run caught the old urgent-color selector and that the detail pane lacked a crisis chip; both were fixed, then targeted checks and the full suite passed.
- Final local reset removed **63** mothers, seeded the **60**-mother cohort, replayed Meera through day 56 (today), and seeded the active family link/request. Reset alert counts: **7 elevated, 1 drift, 2 hard crisis, 11 watch**. The production build was on local port 3000 for final e2e, and was stopped before the main build.
- This section records the `team-ui` commit. Main merge, main verification, push and Render deployment checks are recorded below after completion.

## Render deployment and live reset - 2026-12-12

- Pushed merged `main` commit `32f4e45` to `origin/main`. GitHub's Render deployment record for `main - mindmom-web` reports **success** for SHA `32f4e45d932429800001b278a9bf6b0492416596` at `2026-12-12T15:09:32Z`. Main CI also reports success. The report-only follow-up commit is recorded separately below.
- Reset the deployed demo through `POST https://mindmom-web.onrender.com/api/demo` with `{ "action": "reset" }`. The response was `ok: true`, removed **64** prior mothers, seeded **60** cohort mothers and three personas. Meera's persona total is 56 days, and the reset replay ended on **2026-12-12**. Her `/api/asha/mothers` `lastCheckInAt` is `2026-12-12T09:00:00.000Z`.
- Logged into the deployed demo family role and checked `/api/family`: one connected mother (**Meera**) and one open support request, "Could you help me with the baby for an hour today?". The reset checked current trusted-contact consent before creating the link and request.
- Live route checks returned **200** for `/`, `/signin`, `/mom`, `/clinic`, `/demo` and `/evidence`. `https://mindmom-ml.onrender.com/health` returned **200** with `{"status":"ok","modelVersion":"0.1.0","synthetic":true,"safetyModel":"tfidf-lr-crisis-v0.1.0"}`.
- After merge on main, Vitest passed **195/195**, Playwright passed **15/15** with one worker, the production build passed, and `pnpm contrast` passed all WCAG AA checks. The web build and E2E server were stopped after verification; no local app server is left running.
- Deployment probe note: the first Render cold-start requests timed out, then the web endpoint returned 200 and the deployment record showed success. The first curl reset POST had malformed argument quoting and returned 400; the JSON request via PowerShell succeeded. No production reset was performed on that failed request.
