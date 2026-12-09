# PROGRESS: cinematic redesign (branch `cinematic`)

Plan: `docs/REDESIGN_PLAN.md`. Update this file at the end of every step, so the next session can resume from it.

## Done
- [x] Step 0: read the docs and routes, studied the 3 references, and created the `cinematic` branch from `redesign` @ `a11bc04` (reason in the plan, §header). Wrote the plan.
  - Baseline on `a11bc04`: tsc clean, lint 0 errors, build OK (shared JS 172 kB), vitest 155/155, E2E 4/4.

## Pending (in order)
1. Foundation: tokens, fonts, glass components, dock, `lib/services/*` skeleton, shared WebGL scene and fallbacks
2. Landing page, then sign-in / role select
3. Mother app (companion first)
4. Clinician, ASHA, family (+ backend), admin, demo room
5. Workflows 1–3 with E2E specs
6. Quality pass: screenshots ×2, lint, tsc, all tests, build, Lighthouse, deck rebuild

## Decisions
- ScrollCraft skill is not installed, so we use native CSS scroll-driven animations with an IntersectionObserver fallback.
- The 4th reference (orb) is missing, so the orb is built from the written description.
- The shared scene is raw WebGL2 points, not three.js (bundle budget).
- Fonts: Instrument Serif, Inter, Geist Mono and Noto Sans (Deva + Knda): 4 families.

## Exact next step
Foundation: create `packages/design-tokens/tokens.css` cinematic palette, then `components/cinematic/*`.
