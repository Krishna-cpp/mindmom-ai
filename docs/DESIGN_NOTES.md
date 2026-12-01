# MindMom AI — Design Notes

Status: draft v0.1 · Research accessed 2026-12-01 · Owner: research lead
Direction: **warm editorial wellness-magazine × world-class iOS** for the mother PWA, ASHA mode and landing page; **near-black, dense, Linear-like console** for clinicians and the demo control room.

> Method note. Every observation below cites a page that was actually opened on 2026-12-01. Mobbin category pages are partially gated ("Log in or join for free to continue browsing"), so Mobbin was used only to confirm which health apps are catalogued, not for screen-level claims. Godly (`godly.website`) now 301-redirects to `recent.design`; nothing there was tagged health/wellness on the day of access, so it informs only general craft (motion studies, variable-type studies). Where a value below is *our* proposal rather than a sourced fact, it says so.

---

## 1. Ten actionable takeaways

| # | Observation (what we saw) | Source | How MindMom applies it |
|---|---|---|---|
| 1 | **Warm off-white + one deep ink is the current "premium wellness" look.** HEVA Health (Awwwards Site of the Day + Developer Award, 26 Jul 2024) ships a two-colour palette, `#fdfdf1` cream and `#39442b` deep olive. Roveia Health (Honorable Mention, 11 Oct 2026) is described as "a calm, clinical-white site with orbital service navigation and scroll-led storytelling". | https://www.awwwards.com/sites/heva-health · https://www.awwwards.com/sites/roveia-health · list: https://www.awwwards.com/websites/health/ | Confirms the bone `#F6F1EA` + plum `#2A1B2E` pairing. Keep to **one ink plus one accent per screen**. Terracotta is for the primary call to action only. Sage and lilac are used only as tints for state and category. The landing hero gets an "orbital" layout: the breathing orb in the centre, with 3–4 proof points orbiting at a slow speed. |
| 2 | **Motion has to earn its place, be brief, and be optional.** HIG: "Add motion purposefully… Don't add motion for the sake of adding motion"; "Make motion optional"; "Aim for brevity and precision in feedback animations"; "generally avoid adding motion to UI interactions that occur frequently"; "Let people cancel motion." | https://developer.apple.com/design/human-interface-guidelines/motion | **Motion tokens (our proposal):** `--dur-xs 120ms` (press), `--dur-s 200ms` (exit / fade), `--dur-m 320ms` (enter), `--dur-l 480ms` (sheet / page), `--dur-orb 10s` (one breath cycle, 4s in / 6s out). **Easing:** enter `cubic-bezier(0.22,1,0.36,1)`, exit `cubic-bezier(0.4,0,1,1)`, the orb uses `cubic-bezier(0.45,0,0.55,1)` (sine-like). No motion on list taps or check-in chips. Every animation sits behind `@media (prefers-reduced-motion: reduce)`, which turns the orb into a static gradient and a 2-frame opacity pulse ([MDN](https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion)). The orb is never the only carrier of meaning. It is **not** a medical or "therapeutic breathing" claim. |
| 3 | **Sheets: medium detent for progressive disclosure, a grabber always, one sheet at a time, Cancel paired with Done.** HIG: "The system defines two detents: large … and medium is about half"; "In an iPhone app, consider supporting the medium detent to allow progressive disclosure"; "Include a grabber in a resizable sheet"; "Display only one sheet at a time"; "If you provide a Done button, always pair it with a Cancel button." | https://developer.apple.com/design/human-interface-guidelines/sheets | **The "Get help now" sheet** opens at the medium detent and shows Tele-MANAS 14416, 112 and the trusted contact without scrolling. The large detent adds coping steps. The daily check-in, voice note and consent detail screens are sheets with a grabber. Never stack sheets. If help is triggered from inside the check-in sheet, the check-in closes first and its draft is saved. |
| 4 | **Type: respect user text size; 17 pt default, 11 pt floor; loose leading for long text.** HIG table: iOS default 17 pt, minimum 11 pt. "When you display text in wide columns or long passages, more space between lines (loose leading) can make it easier"; "If you need to display three or more lines of text, avoid tight leading." | https://developer.apple.com/design/human-interface-guidelines/typography | **Mother PWA scale (our proposal, rem-based so it follows browser zoom):** Display (Instrument Serif) 40/44 · Large title (Fraunces, opsz auto) 32/38 · Title 24/30 · Headline 19/26 (Geist 600) · Body 17/26 (Geist 400) · Callout 15/22 · Caption 13/18 · Floor 12 px, used only for timestamps. Indic text: Noto Sans Devanagari / Kannada at **+1 step (18/28 body)** with line-height ≥1.6, because those scripts carry vowel signs above and below the base line. Clinician console: Inter Tight / Geist 13/20 body, 12/16 table cells, tabular numerals. |
| 5 | **Serif choice: Instrument Serif for display only; Fraunces where a serif must work at smaller sizes.** The Instrument Serif README says it "is designed for large sizes". Fraunces has variable `opsz` (9–144 pt), `SOFT` (0–100) and `WONK` axes. | https://github.com/Instrument/instrument-serif · https://github.com/undercasetype/Fraunces | Instrument Serif for landing headlines and the mother app's display line ("Good morning, Asha"). Fraunces at `SOFT 50–100` with `WONK 0` for in-app large titles and pull quotes (softer, warmer, readable). Never set body in either. Both are OFL-1.1 (see SOURCES §8). |
| 6 | **Dark UI: base vs elevated surfaces, 4.5:1 minimum and 7:1 for small text.** HIG Dark Mode: "two sets of background colors — called base and elevated"; "make sure the contrast ratio … is no lower than 4.5:1. For custom foreground and background colors, strive for a contrast ratio of 7:1, especially in small text." | https://developer.apple.com/design/human-interface-guidelines/dark-mode | The clinician console uses three surface steps (`#0B0B0F` base → `#15151B` surface → `#1E1E26` elevated). All 12–13 px table text uses `text` / `text-2`, which are ≥6.7:1 on every surface (see §2). |
| 7 | **Linear-style console: a few theme inputs, a perceptually uniform colour space, little chrome, a display face for headings.** Linear moved its theme generator to LCH and cut inputs to "three: base color, accent color, and contrast" (from "98 specific variables for each theme"). It reduced brand "chrome", and "started using Inter Display to add more expression to our headings". It aimed to "increase the hierarchy and density of navigation elements". | https://linear.app/now/how-we-redesigned-the-linear-ui | Generate console tokens from **base `#0B0B0F` + accent `#F0A07E` + contrast level** in OKLCH (CSS `oklch()`), plus a built-in high-contrast variant. Accent appears only on the selected row, focus rings and primary buttons. Headings use Inter Tight / Geist 600 and the rest stays neutral. Density: 32 px rows, a 240 px sidebar, keyboard-first (`J/K` to move, `E` to escalate, `⌘K`). |
| 8 | **Ask for permissions just in time, with a plain purpose string.** HIG Privacy: "Request permission only when your app clearly needs access"; "Ideally, wait to request permission until people actually use an app feature that requires access." Health data and microphone are listed as things that need permission. | https://developer.apple.com/design/human-interface-guidelines/privacy | **Layered consent:** onboarding asks only for the questionnaire and journal. The microphone and voice-features toggle is first offered the first time she taps "Voice note", with a pre-prompt card ("We turn your voice into 12 numbers on your phone. The recording never leaves your phone.") before the browser prompt. Wearable, clinician-snippet sharing and research use are each offered in context, never bundled. This mirrors DPDP s.6(1), consent that is "specific" and "limited to such personal data as is necessary" (see PRIVACY_ETHICS). |
| 9 | **Onboarding: fast, optional, teach by doing.** HIG Onboarding: "design a flow that's fast, fun, and optional"; "Teach through interactivity"; "consider providing a collection of context-specific tips instead of a single onboarding flow". | https://developer.apple.com/design/human-interface-guidelines/onboarding | Onboarding has **3 screens max**: language (हिन्दी / ಕನ್ನಡ / English), a discreet app name/icon plus PIN, and the first gentle check-in done *as* the tutorial. Everything else (voice, sharing, trusted contact) comes as dismissible inline tips the first time it is relevant. |
| 10 | **Charts: meaningful fixed ranges and full accessibility; a palette that feels emotional, not alarming.** HIG Charts: "Consider using a fixed range when specific minimum and maximum values are meaningful"; "Make every chart in your app accessible" (labels, Audio Graphs). The Headspace rebrand kept its lead colour but added a supporting palette to "better represent the range of human emotions", with contrast "adjusted for accessibility". Its Figma story credits variables for light/dark mode upkeep. | https://developer.apple.com/design/human-interface-guidelines/charts · https://itsnicethat.com/articles/italic-studio-headspace-graphic-design-project-250424 · https://www.figma.com/blog/building-a-design-system-that-breathes-with-headspace/ | **Mother side:** no risk charts and no numbers (see PRIVACY_ETHICS §7). She sees a soft 14-day "weather strip" of her own self-reported mood (sage → lilac tints, never red) and sleep hours. **Clinician side:** fixed-range EPDS sparkline (0–30, with reference lines at 10 and 13), BOCPD change-point markers as vertical hairlines, and SHAP contributions as a horizontal diverging bar (terracotta = raises concern, sage = lowers it), each with a text alternative. Colour is never the only encoding: add an icon and label. Build all tokens as CSS variables or Figma variables for both themes from day one. |

Also noted, without a design claim: How We Feel was a 2022 App Store Award Cultural Impact winner (search result only; the Apple story page returned HTTP 429, so it is not cited as a source). Bevel Health (Awwwards HM, 11 May 2026) is tagged "Data Visualization, App Style", which matches our plan to put wearable data in one clear next step.

---

## 2. Proposed tokens

All contrast ratios were computed with the WCAG 2.x relative-luminance formula (script run 2026-12-01). Thresholds: **text 4.5:1** (normal) / 3:1 (≥24 px or ≥18.66 px bold), **non-text UI 3:1** ([WCAG 2.2 SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html), [SC 1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html)).

### 2.1 Mother app — light (default)

| Token | Hex | Use | Contrast on `bg` #F6F1EA | on `surface` #FFFCF7 | Verdict |
|---|---|---|---|---|---|
| `bg` | `#F6F1EA` | page (bone) | — | — | — |
| `surface` | `#FFFCF7` | cards, sheets | — | — | — |
| `sunken` | `#EDE5DA` | inputs, wells | — | — | — |
| `ink` | `#2A1B2E` | primary text, primary button fill | **14.44** | 15.85 | text ✅ AAA |
| `ink-2` | `#5C4A5E` | secondary text | **7.20** | 7.90 | text ✅ AAA |
| `ink-3` | `#736374` | tertiary / meta text | **4.96** | 5.45 | text ✅ AA (4.47 on `sunken`: don't use there) |
| `terracotta-600` | `#A3472A` | accent **text** & links, CTA fill with `surface` text (5.88) | **5.35** | 5.88 | text ✅ AA |
| `terracotta-500` | `#C2683F` | icons, focus ring, chart marks | 3.50 | 3.84 | **non-text only** ✅ (fails text) |
| `terracotta-400` | `#D9825B` | orb gradient, illustration | 2.56 | 2.81 | **decoration only** |
| `peach-300` | `#F2B59B` | orb glow, tints | 1.58 | 1.73 | **decoration only** |
| `sage-700` | `#4A6648` | "steady" label text | **5.69** | 6.25 | text ✅ AA |
| `sage-500` | `#6F8C6C` | icons, chart marks | 3.31 | 3.64 | non-text only ✅ |
| `sage-300` | `#9DB59A` | tints, chips bg | 1.97 | 2.16 | decoration only |
| `lilac-700` | `#6A5390` | "reflective" label text | **5.75** | 6.31 | text ✅ AA |
| `lilac-500` | `#8E78B4` | icons, chart marks | 3.40 | 3.73 | non-text only ✅ |
| `lilac-300` | `#C9B8DE` | tints, orb edge | 1.64 | 1.80 | decoration only |
| `help-700` | `#A3262A` | "Get help" text and icon only | **6.52** | 7.15 | text ✅ AA |
| `on-ink` | `#FFFCF7` | text on plum button | 15.85 on `ink` | — | ✅ |

### 2.2 Mother app — dark (system `prefers-color-scheme: dark`)

| Token | Hex | Use | on `bg` #1A1219 | on `surface` #251A24 |
|---|---|---|---|---|
| `bg` | `#1A1219` | page (plum-black, keeps warmth) | — | — |
| `surface` | `#251A24` | cards, sheets | — | — |
| `ink` | `#F3ECE6` | primary text | 15.69 | 14.34 |
| `ink-2` | `#BDB0BA` | secondary text | 8.81 | 8.05 |
| `terracotta-300` | `#F0A07E` | accent text / CTA fill (with `#1A1219` text) | 8.77 | 8.02 |
| `peach-300` | `#F2B59B` | orb glow, text OK | 10.36 | 9.47 |
| `sage-300` | `#A7C9A4` | label text OK | 10.08 | 9.21 |
| `lilac-300` | `#C6B5E8` | label text OK | 9.77 | 8.93 |

### 2.3 Clinician console / control room — dark (default, Linear-like)

| Token | Hex | Use | on `base` #0B0B0F | on `surface` #15151B | on `elevated` #1E1E26 |
|---|---|---|---|---|---|
| `base` | `#0B0B0F` | app background | — | — | — |
| `surface` | `#15151B` | panels, table | — | — | — |
| `elevated` | `#1E1E26` | popovers, drawers | — | — | — |
| `border` | `#2A2A33` | hairlines (decorative separators only) | 1.38 | 1.28 | 1.16 |
| `text` | `#EDEAF0` | primary | 16.49 | 15.26 | 13.89 |
| `text-2` | `#A8A3B0` | secondary | 7.98 | 7.39 | 6.72 |
| `text-3` | `#8C8795` | meta, timestamps | 5.63 | 5.21 | 4.74 |
| `accent` | `#F0A07E` | selection, focus, primary btn | 9.39 | 8.69 | 7.91 |
| `risk-high` | `#FF7A70` | "Urgent review" badge text and icon | 7.74 | 7.16 | 6.52 |
| `risk-med` | `#F5B84A` | "Review soon" | 11.07 | 10.25 | 9.33 |
| `risk-low` | `#7FC8A0` | "Routine" | 9.98 | 9.24 | 8.41 |
| `sage` / `lilac` | `#A7C9A4` / `#C6B5E8` | chart series | ≥8.8 | ≥8.0 | ≥8.8 |

Rules: risk tiers always pair **colour + icon + word** (never colour alone). Red (`risk-high`) appears **only** in the clinician console, never in the mother app.

### 2.4 Texture and shape
- **Grain** (our proposal): an SVG `feTurbulence` noise overlay (`baseFrequency 0.8`, `numOctaves 2`) at 3–4% opacity, `mix-blend-mode: multiply` on light and `soft-light` on dark. Mother app and landing only; **none** in the clinician console (density and legibility win there). Disable it when `prefers-reduced-transparency` is set, where supported.
- **Radii:** mother 20 px cards / 28 px sheets / pill buttons; console 6 px.
- **Orb:** 3 layered radial gradients (`peach-300` core → `terracotta-400` mid → `lilac-300` rim), blurred 24 px, with scale 0.94↔1.0 over `--dur-orb`. The ASHA mode orb is static (shared phones, low-end devices, battery).

### 2.5 Layout
- Mother PWA: single column, 16 px gutters (20 px at ≥390 px wide), max content width 560 px. Large-title header that collapses to an inline title on scroll (iOS pattern). Bottom tab bar with 3 tabs: Today / Journal / Support. The persistent **"Get help"** pill sits above the tab bar.
- Landing: 12-column editorial grid, 1200 px max. Serif display headlines up to `clamp(48px, 8vw, 112px)`. Animated stats use **only** the landing-safe stats in SOURCES §1.4.
- Console: 3-pane (sidebar 240 / queue list 400 / detail flex), 32 px rows, sticky table header.
