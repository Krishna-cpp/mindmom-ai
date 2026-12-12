import localFont from "next/font/local";

// Google Fonts WOFF2 subsets are checked in with their SIL Open Font Licenses.
// A production build can bundle these faces without fetching fonts from the network.

/** Indic script fallbacks after the bundled Manrope Latin face. */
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

export const fontVariables = [fontDeva, fontKnda].map((f) => f.variable).join(" ");
