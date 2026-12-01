import { cookies } from "next/headers";
import type { AbstractIntlMessages } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { defaultLocale, isLocale, LOCALE_COOKIE } from "./config";

/**
 * next-intl request config (no locale routing). Locale comes from the
 * `NEXT_LOCALE` cookie (en | hi | kn), defaulting to English. Missing keys in
 * hi/kn fall back to English so partially-translated screens never break.
 */
export default getRequestConfig(async () => {
  const store = await cookies();
  const raw = store.get(LOCALE_COOKIE)?.value;
  const locale = isLocale(raw) ? raw : defaultLocale;

  const en = (await import("../messages/en.json")).default as Messages;
  const messages =
    locale === "en" ? en : deepMerge(en, (await import(`../messages/${locale}.json`)).default as Messages);

  return {
    locale,
    messages: messages as AbstractIntlMessages,
    timeZone: "Asia/Kolkata",
    onError(error) {
      if (process.env.NODE_ENV !== "production") console.warn("[i18n]", error.message);
    },
    getMessageFallback({ namespace, key }) {
      return [namespace, key].filter(Boolean).join(".");
    },
  };
});

type Messages = { [key: string]: unknown };

function isPlainObject(v: unknown): v is Messages {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function deepMerge(base: Messages, override: Messages): Messages {
  const out: Messages = { ...base };
  for (const [k, v] of Object.entries(override)) {
    if (k.startsWith("_")) continue;
    const b = out[k];
    out[k] = isPlainObject(v) && isPlainObject(b) ? deepMerge(b, v) : v;
  }
  return out;
}
