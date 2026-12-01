/**
 * Motion tokens for JS (framer-motion / GSAP). Mirror of --mm-dur-* / --mm-ease-* in tokens.css.
 * Rule of thumb: UI feedback = `spring.press`, entrances = `ease.out` + `dur.slow`,
 * sheets = `spring.sheet`, page curtains = `ease.inOut` + `dur.slower`.
 */
export const dur = { instant: 0.09, fast: 0.16, base: 0.26, slow: 0.48, slower: 0.82, breath: 5.6 } as const;

export const ease = {
  out: [0.16, 1, 0.3, 1],
  inOut: [0.65, 0, 0.35, 1],
  spring: [0.34, 1.56, 0.64, 1],
  breath: [0.37, 0, 0.63, 1],
} as const satisfies Record<string, readonly [number, number, number, number]>;

/** GSAP equivalents */
export const gsapEase = { out: "expo.out", inOut: "power3.inOut", breath: "sine.inOut" } as const;

export const spring = {
  /** haptic-like tap feedback */
  press: { type: "spring", stiffness: 520, damping: 30, mass: 0.6 },
  /** segmented control / tab indicators */
  snappy: { type: "spring", stiffness: 420, damping: 36 },
  /** bottom sheets, dialogs */
  sheet: { type: "spring", stiffness: 340, damping: 34, mass: 0.9 },
  /** large soft movements (orb scale, cards) */
  gentle: { type: "spring", stiffness: 120, damping: 20 },
} as const;

/** Scale applied on press across the system. */
export const PRESS_SCALE = 0.97;
