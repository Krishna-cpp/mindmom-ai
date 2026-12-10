import localFont from "next/font/local";

// Google Fonts WOFF2 subsets are checked in with their SIL Open Font Licenses.
// A production build can bundle these faces without fetching fonts from the network.

/** Display: tall, condensed editorial serif (caps statements) + true italic for the one emotional word. */
export const fontSerif = localFont({
  src: [
    { path: "./fonts/instrument-serif.woff2", weight: "400", style: "normal" },
    { path: "./fonts/instrument-serif-italic.woff2", weight: "400", style: "italic" },
  ],
  variable: "--font-instrument",
  display: "swap",
  adjustFontFallback: "Times New Roman",
});

/** UI sans — everything else. */
export const fontUi = localFont({
  src: "./fonts/inter.woff2",
  weight: "100 900",
  variable: "--font-ui",
  display: "swap",
});

/** Indic fallbacks (per-glyph fallback after Inter in the font stack). */
export const fontDeva = localFont({
  src: "./fonts/noto-sans-devanagari.woff2",
  weight: "400 600",
  variable: "--font-deva",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const fontKnda = localFont({
  src: "./fonts/noto-sans-kannada.woff2",
  weight: "400 600",
  variable: "--font-knda",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

/** Mono: small uppercase labels and metadata (not preloaded). */
export const fontCode = localFont({
  src: "./fonts/geist-mono.woff2",
  weight: "400 500",
  variable: "--font-code",
  display: "swap",
  preload: false,
  adjustFontFallback: false,
});

export const fontVariables = [fontSerif, fontUi, fontDeva, fontKnda, fontCode].map((f) => f.variable).join(" ");
