/** Locales supported by MindMom. No URL prefix: the active locale lives in the `NEXT_LOCALE` cookie. */
export const locales = ["en", "hi", "kn"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export const localeLabels: Record<Locale, { native: string; english: string; short: string }> = {
  en: { native: "English", english: "English", short: "EN" },
  hi: { native: "हिन्दी", english: "Hindi", short: "हि" },
  kn: { native: "ಕನ್ನಡ", english: "Kannada", short: "ಕ" },
};

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}
