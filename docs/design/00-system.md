# MindMom design system v0.1

The gallery at **`/design`** shows every component in both themes. This spec is short on purpose. The code is the source of truth:

- Tokens: `packages/design-tokens/tokens.css`
- Tailwind mapping: `apps/web/app/globals.css`
- Components: `apps/web/components/**`

It builds on the research in `docs/DESIGN_NOTES.md` (cited takeaways and contrast tables).

## 1. Direction

| Surface | Feel | Theme |
|---|---|---|
| Mother PWA, ASHA mode, landing | Warm editorial wellness magazine × iOS. Bone, plum, terracotta. Soft grain. | `data-theme="mother"` (default on `<body>`) |
| Clinician console, demo control room | Linear-grade: near-black, dense, keyboard-first, smaller radii, no grain | `data-theme="clinic"` |

Wrap routes in `<ThemeScope theme="mother" | "clinic">` from `@/components/theme`. It sets the attribute and tells portaled overlays (Sheet, Dialog, CommandPalette) which theme to render in.

**Language rules.** Say "check-in", "support", "care team", "mother". Never say "patient", "depressed" or "diagnosis" on mother or ASHA screens. The mother side never uses red, and it shows no risk numbers or risk charts. Use honey for "worth a look" and clay (`destructive-soft`) for destructive actions.

## 2. Colour tokens (semantic)

Every colour is a CSS variable `--mm-*`, and each theme redefines it. Tailwind utilities are generated from them through `@theme inline`, so `bg-surface` re-themes automatically.

| Token → utility | Mother | Clinic | Use |
|---|---|---|---|
| `bg` | `#F6F1EA` bone | `#0B0B0F` | page |
| `surface` | `#FBF8F3` | `#15151B` | cards, panels |
| `surface-raised` | `#FFFFFF` | `#1E1E26` | sheets, popovers |
| `surface-sunken` | `#EFE7DC` | `#08080B` | wells, inputs, segmented track |
| `ink` | `#2A1B2E` plum | `#EDEAF0` | primary text |
| `ink-muted` | `#5C4A5E` | `#A8A3B0` | secondary text (AA everywhere) |
| `ink-subtle` | `#8B7A84` | `#8C8795` | placeholders and icons only (3:1) |
| `border` / `border-strong` | `#E6DCCF` / `#8F7F88` | `#2A2A33` / `#6B6775` | hairlines / UI boundaries (3:1) |
| `accent` / `accent-ink` | `#A3472A` / `#FFF8F2` | `#F0A07E` / `#1C0F0A` | primary CTA, links, focus |
| `accent-soft` / `accent-soft-ink` | peach `#F6DCCB` / `#7A3218` | 12% tint / `#F2B59B` | soft buttons, chips |
| `sage-*`, `lilac-*`, `honey-*` | soft + ink pairs | tints + light inks | category and state tints |
| `focus` | `#6D4596` | `#C8B3E0` | focus ring (2px, offset 3) |
| `destructive-soft(-ink)` | clay | rose tint | "Delete my data" |
| `tier-low / watch / elevated / urgent` (+ `-soft`) | **do not use** | `#7FC8A0 / #F5B84A / #F59A62 / #FF7A70` | clinic risk tiers. Always show colour + dot + word. |
| `orb-1..4`, `orb-glow` | peach, terracotta, lilac, sage | deeper variants | read at runtime by `<Orb/>` |

**Contrast check.** `pnpm contrast` runs `packages/design-tokens/contrast-check.mjs`. It parses `tokens.css`, composites translucent tokens over `bg`, and asserts WCAG AA for 53 declared pairs: 4.5:1 for text and 3:1 for UI. It exits 1 on any failure. Add a pair there whenever you introduce a new text/background combination.

## 3. Type

| Family | Variable | Use |
|---|---|---|
| Instrument Serif (400, italic) | `font-display` | Headlines, large titles, big numbers. Display sizes only (README: "designed for large sizes"). |
| Inter Tight | `font-sans` (default) | All UI and body text |
| Noto Sans Devanagari / Kannada | in both stacks | Per-glyph fallback for हिन्दी / ಕನ್ನಡ |
| Geist Mono | `font-mono` | Clinic data, IDs, `<Kbd>` |

**Scale** (utilities `text-*`, iOS naming):

| Utility | Size / leading |
|---|---|
| `display-2xl` | clamp(52px → 168px) / 0.92 |
| `display-xl` | clamp(44px → 112px) / 0.96 |
| `display-lg` | clamp(36px → 76px) / 1.0 |
| `large-title` | 34 |
| `title-1` | 28 |
| `title-2` | 22 |
| `title-3` | 20 |
| `headline` | 17 semibold |
| `body` | 17/1.55 |
| `callout` | 16 |
| `subhead` | 15 |
| `footnote` | 13 |
| `caption` | 12 (floor; use only for meta) |

**Indic text.** When `lang` is `hi` or `kn`:

- Letter-spacing is forced to 0, so the shirorekha is not broken.
- Headings get line-height ≥ 1.28 and body ≥ 1.75, so matras are not clipped.

Always set `lang` on mixed-script fragments.

**Italics.** Use `<em>` inside display copy. Emphasis is italic serif in accent colour, for example "how are you, *really?*"

## 4. Spacing, radii, layout

- **Spacing:** the Tailwind 4px scale. Mother screens are generous: 16–20px gutters, 24–40px between groups, 112–160px between landing sections.
- **Tap targets:** at least 44px (`--mm-tap`). Small buttons and chips extend their hit area with a pseudo-element.
- **Radii:**

  | Token | Mother | Clinic (auto-tightened) |
  |---|---|---|
  | `rounded-xs` | 8 | 4 |
  | `rounded-sm` | 12 | 6 |
  | `rounded-md` | 16 | 8 |
  | `rounded-lg` | 22 | 10 |
  | `rounded-xl` | 28 | 12 |
  | `rounded-2xl` | 36 | 16 |
  | `rounded-pill` | pill | pill |

  Pill buttons become `rounded-md` under clinic.
- **Layout:**
  - `container-mm` gives a 1320px max width with a fluid gutter.
  - Mother app: single column, max 560px.
  - Console: sidebar 240, list 400, detail flex, 32px rows.
- **Elevation:** `shadow-sm|md|lg`. Plum-tinted on light; an inset top highlight on dark.

## 5. Motion

| Token | Value | Use |
|---|---|---|
| `--mm-dur-instant` | 90ms | press |
| `--mm-dur-fast` | 160ms | hover, colour |
| `--mm-dur-base` | 260ms | small enter/exit |
| `--mm-dur-slow` | 480ms | sheets, page sections |
| `--mm-dur-slower` | 820ms | curtains, landing reveals |
| `--mm-dur-breath` | 10s | one orb breath (~4s in / 6s out) |
| `--mm-ease-out` | `cubic-bezier(.16,1,.3,1)` | entrances |
| `--mm-ease-in-out` | `cubic-bezier(.65,0,.35,1)` | curtains |
| `--mm-ease-spring` | `cubic-bezier(.34,1.56,.64,1)` | press, toggles |
| `--mm-ease-breath` | `cubic-bezier(.37,0,.63,1)` | orb, waveform |

The JS mirror is `components/motion/tokens.ts` (`dur`, `ease`, `spring.press|snappy|sheet|gentle`, `PRESS_SCALE = .97`).

**Rules** (HIG, see DESIGN_NOTES #2):

- Motion must earn its place.
- No animation on frequent list taps beyond the press scale.
- Everything respects `prefers-reduced-motion`:
  - CSS durations collapse to 1ms.
  - Framer components use `useReducedMotion`.
  - GSAP, Lenis and the custom cursor are disabled.
  - The Orb becomes a still CSS gradient.
- Lenis and GSAP ScrollTrigger are used on the **landing only**.

## 6. Component inventory (all under `apps/web/components`)

| Component | File | Key props |
|---|---|---|
| `Button` | `ui/button.tsx` | `variant`: primary, secondary, soft, ghost, outline, inverse, destructive-soft<br>`size`: sm, md, lg, xl, icon, icon-lg<br>`shape`: pill, rounded<br>`block`, `loading`, `leadingIcon`, `trailingIcon`, `asChild` (wrap a `<Link>`) |
| `Card` (+ Header, Eyebrow, Title, Description, Content, Footer) | `ui/card.tsx` | `variant`: surface, raised, sunken, outline, glass, accent, sage, lilac<br>`padding`: none, sm, md, lg<br>`interactive` |
| `Chip`, `TierChip` | `ui/chip.tsx` | `tone` (incl. `tier-*`, clinic only), `size`, `dot`, `icon`, `onClick` + `selected` (toggle chip); `TierChip {tier, label}` |
| `SegmentedControl` | `ui/segmented-control.tsx` | `value`, `onValueChange`, `options[{value,label,icon?,ariaLabel?}]`, `size`, `block`. Radiogroup with arrow keys. |
| `Switch` | `ui/switch.tsx` | Radix Switch props. iOS 51×31 with a thumb stretch on press. |
| `ToggleRow` | `ui/toggle-row.tsx` | `title`, `description`, `icon`, `checked`, `onCheckedChange`, `details{what,why,who,howLong}`, `locked`, `defaultExpanded`. Granular consent. |
| `Input`, `Textarea`, `Field` | `ui/input.tsx` | `Field {label, hint, error, htmlFor}`. Errors use honey, never red. |
| `Tabs` | `ui/tabs.tsx` | Radix Tabs with underline style (clinic panes) |
| `Dialog` | `ui/dialog.tsx` | `open`, `onOpenChange`, `trigger?`, `title`, `description`, `footer`, `size`, `hideClose` |
| `CommandPalette`, `useCommandPalette()` | `ui/command-palette.tsx` | `open`, `onOpenChange`, `groups[{heading, items[{id,label,hint,icon,shortcut,keywords,onSelect}]}]`, `placeholder`, `footer`. The hook binds ⌘K / Ctrl+K. |
| `Kbd` | `ui/kbd.tsx` | children |
| `Skeleton`, `SkeletonText`, `SkeletonCircle`, `SkeletonListRow`, `SkeletonCard`, `SkeletonChart`, `LoadingAnnouncer` | `ui/skeleton.tsx` | Shaped loaders. Pair with `LoadingAnnouncer` for screen readers. |
| `EmptyState` | `ui/empty-state.tsx` | `visual`, `title`, `description`, `action` |
| `Toaster`, `toast` | `ui/toaster.tsx` | Mounted in the root layout. `toast.success("Saved")`. |
| `cn` | `ui/cn.ts` | clsx + tailwind-merge (aware of the type tokens) |
| `Sheet`, `BottomSheet` | `ios/sheet.tsx` | `open`, `onOpenChange`, `trigger?`, `side`: bottom (drag down to dismiss) or right; `title`, `description`, `hideTitle`, `footer`, `dismissible` |
| `LargeTitleHeader` | `ios/large-title.tsx` | `title`, `subtitle`, `leading`, `trailing`, `scrollContainer?` (ref). Collapses to a frosted bar. |
| `TabBar` | `ios/tab-bar.tsx` | `items[{href,label,icon,activeIcon?,badge?}]`, `activeHref?`, `position`: fixed or absolute. Give content `pb-28`. |
| `GroupedList`, `ListRow` | `ios/list.tsx` | `ListRow {icon, iconTone, title, subtitle, value, href \| onClick, trailing, chevron}` |
| `PhoneFrame` | `ios/phone-frame.tsx` | `theme`, `label`, `time`, `scale`, `viewportRef`, `statusBarTone`. 393×852 viewport. |
| `Orb` | `orb/orb.tsx` | `amplitude` (0..1), `getAmplitude?: () => number` (per-frame, for live mic), `mood`: calm, listening, success, loading; `size`, `forceFallback`, `label` |
| `OrbFallback` | `orb/orb-fallback.tsx` | `size`, `mood`, `amplitude`, `still`. Server-safe CSS orb. |
| `ThemeScope`, `useTheme` | `theme.tsx` | `theme`, `as`, `className` |
| `CrisisSheet`, `CrisisButton`, `HELPLINES` | `crisis/crisis-support.tsx` | `onRequestCareTeam?: () => Promise<void>`. Numbers come from `/config/helplines.json`. Tele-MANAS 14416, then 1800-89-14416, then 112. |
| `LocaleSwitcher` | `i18n/locale-switcher.tsx` | `variant`: short or full. Sets the `NEXT_LOCALE` cookie through a server action and refreshes. |
| `Logo`, `LogoMark` | `brand/logo.tsx` | |
| `NoiseOverlay` | `motion/noise-overlay.tsx` | `position`: fixed or absolute; `opacity`. Mother only (0 on clinic). |
| `PageCurtainProvider`, `useCurtain`, `CurtainLink` | `motion/page-curtain.tsx` | Plum wipe between routes. Cross-fades under reduced motion. |
| `Reveal`, `Press` | `motion/reveal.tsx` | Fade-up on view; spring press wrapper for custom tappables |
| `Cursor`, `SmoothScroll` | `motion/*` | **Landing only** |

## 7. States

Every interactive component covers these states:

| State | Treatment |
|---|---|
| default | as designed |
| hover | colour or ring shift; lift on interactive cards |
| pressed | scale .97, spring |
| focus-visible | 2px `focus` ring, 3px offset |
| disabled | 45% opacity, no pointer |
| loading | `Button loading` spinner plus `aria-busy`; skeletons for content |

**Data screens** cover:

- **Loading:** shaped skeletons plus `LoadingAnnouncer`.
- **Empty:** `EmptyState`. Use a calm orb on mother screens and an icon on clinic.
- **Error:** calm copy from `common.states.error` with a retry button. Mother side: honey, never red.
- **Offline:** `common.states.offline`.

## 8. i18n

- **Library:** `next-intl` without locale prefixes. The locale comes from the `NEXT_LOCALE` cookie (en, hi, kn; default en), read in `i18n/request.ts`.
- **Fallback:** `hi` and `kn` are deep-merged over `en`, so missing keys fall back to English.
- **Namespaces:** common, landing, mom, consent, checkin, epds, crisis, chat, dashboard, privacy, clinic, asha, demo, notFound.
- **Translation status:** hi and kn cover common, crisis, mom onboarding/home, consent and check-in. These are **unvalidated prototype translations** (see `_note`).
- **Usage:**
  - Client: `useTranslations("checkin")`
  - Server: `getTranslations(...)`

## 9. Landing statistics

The only allowed figures are those in `docs/SOURCES.md` §1.4, kept in `components/landing/stats.ts`. Each one carries its exact source phrasing and a footnoted link. Never add a number that is not in SOURCES.md.
