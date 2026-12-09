import { Geist_Mono, Instrument_Serif, Inter, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";

/** Display: tall, condensed editorial serif (caps statements) + true italic for the one emotional word. */
export const fontSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

/** UI sans — everything else. */
export const fontUi = Inter({
  subsets: ["latin"],
  variable: "--font-ui",
  display: "swap",
});

/** Indic fallbacks (per-glyph fallback after Inter Tight in the font stack). */
export const fontDeva = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "500", "600"],
  variable: "--font-deva",
  display: "swap",
  preload: false,
});

export const fontKnda = Noto_Sans_Kannada({
  subsets: ["kannada"],
  weight: ["400", "500", "600"],
  variable: "--font-knda",
  display: "swap",
  preload: false,
});

/** Mono: small uppercase labels and metadata (not preloaded). */
export const fontCode = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-code",
  display: "swap",
  preload: false,
});

export const fontVariables = [fontSerif, fontUi, fontDeva, fontKnda, fontCode].map((f) => f.variable).join(" ");
