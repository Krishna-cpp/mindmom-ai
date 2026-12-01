import { Geist_Mono, Instrument_Serif, Inter_Tight, Noto_Sans_Devanagari, Noto_Sans_Kannada } from "next/font/google";

/** Display serif — headlines, large numbers, the "voice" of MindMom. */
export const fontSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

/** UI sans — everything else. */
export const fontUi = Inter_Tight({
  subsets: ["latin", "latin-ext"],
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

/** Mono — clinic data, Kbd, IDs. */
export const fontCode = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-code",
  display: "swap",
});

export const fontVariables = [fontSerif, fontUi, fontDeva, fontKnda, fontCode].map((f) => f.variable).join(" ");
