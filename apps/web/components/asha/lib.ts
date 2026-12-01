"use client";
/**
 * ASHA-mode client helpers: connectivity, outbox count, speech, on-device caches.
 *
 * Shared-device privacy: the mothers list is cached so a visit can start with no network,
 * and a PIN verified online once is remembered as a salted SHA-256 verifier (never the PIN)
 * so the same mother can unlock her record offline on THIS phone. A 4-digit PIN is a
 * privacy screen between mothers sharing one phone, not strong authentication.
 */
import * as React from "react";
import { flush, onQueueChange } from "@/lib/offline/queue";

export interface AshaMother {
  id: string;
  name: string;
  locale: "en" | "hi" | "kn";
  weeksPostpartum: number;
  lastCheckInAt: string | null;
  lastEpdsAt?: string | null;
  hasPin: boolean;
  needsVisit: boolean;
}

const LS = {
  mothers: "mm.asha.mothers",
  session: "mm.asha.session",
  pins: "mm.asha.pinv",
  salt: "mm.asha.salt",
  helplines: "mm.asha.helplines",
};

function lsGet<T>(k: string): T | null {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : null;
  } catch {
    return null;
  }
}
function lsSet(k: string, v: unknown) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* storage blocked: caching is a convenience only */
  }
}
function lsDel(k: string) {
  try {
    localStorage.removeItem(k);
  } catch {
    /* ignore */
  }
}

export const cache = {
  mothers: () => lsGet<AshaMother[]>(LS.mothers),
  setMothers: (m: AshaMother[]) => lsSet(LS.mothers, m),
  session: () => lsGet<{ name: string }>(LS.session),
  setSession: (s: { name: string }) => lsSet(LS.session, s),
  helplines: <T,>() => lsGet<T>(LS.helplines),
  setHelplines: (h: unknown) => lsSet(LS.helplines, h),
  clear: () => {
    lsDel(LS.mothers);
    lsDel(LS.session);
    lsDel(LS.pins);
  },
};

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}
function deviceSalt(): string {
  let s = lsGet<string>(LS.salt);
  if (!s) {
    s = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    lsSet(LS.salt, s);
  }
  return s;
}
export async function rememberPin(motherId: string, pin: string) {
  const all = lsGet<Record<string, string>>(LS.pins) ?? {};
  all[motherId] = await sha256(`${deviceSalt()}:${motherId}:${pin}`);
  lsSet(LS.pins, all);
}
/** null = this device has never verified this mother's PIN online. */
export async function checkPinOffline(motherId: string, pin: string): Promise<boolean | null> {
  const all = lsGet<Record<string, string>>(LS.pins) ?? {};
  if (!all[motherId]) return null;
  return all[motherId] === (await sha256(`${deviceSalt()}:${motherId}:${pin}`));
}

export function useOnline() {
  const [online, setOnline] = React.useState(true);
  React.useEffect(() => {
    const set = () => setOnline(navigator.onLine);
    set();
    window.addEventListener("online", set);
    window.addEventListener("offline", set);
    return () => {
      window.removeEventListener("online", set);
      window.removeEventListener("offline", set);
    };
  }, []);
  return online;
}

export function useQueue() {
  const [n, setN] = React.useState(0);
  React.useEffect(() => onQueueChange(setN), []);
  const sync = React.useCallback(async () => flush(), []);
  return { pending: n, sync };
}

const VOICE_LANG = { en: "en-IN", hi: "hi-IN", kn: "kn-IN" } as const;

/** speechSynthesis in the mother's language. Returns false if no matching voice exists (caller shows text). */
export function useSpeech() {
  const [voices, setVoices] = React.useState<SpeechSynthesisVoice[]>([]);
  const [speaking, setSpeaking] = React.useState(false);
  React.useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener?.("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener?.("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);
  const hasVoice = React.useCallback(
    (locale: keyof typeof VOICE_LANG) => {
      const tag = VOICE_LANG[locale];
      return voices.some((v) => v.lang === tag || v.lang.replace("_", "-").startsWith(tag.slice(0, 2)));
    },
    [voices],
  );
  const speak = React.useCallback(
    (text: string, locale: keyof typeof VOICE_LANG) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
      const tag = VOICE_LANG[locale];
      const voice = voices.find((v) => v.lang === tag) ?? voices.find((v) => v.lang.replace("_", "-").startsWith(tag.slice(0, 2)));
      if (!voice && locale !== "en") return false;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = voice?.lang ?? tag;
      if (voice) u.voice = voice;
      u.rate = 0.92;
      u.onstart = () => setSpeaking(true);
      u.onend = u.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(u);
      return true;
    },
    [voices],
  );
  const stop = React.useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);
  return { speak, stop, speaking, hasVoice };
}

/** Warm, readable avatar colours (mother theme tints; never red). */
export const AVATAR_TONES = [
  "bg-accent-soft text-accent-soft-ink",
  "bg-sage-soft text-sage-ink",
  "bg-lilac-soft text-lilac-ink",
  "bg-honey-soft text-honey-ink",
] as const;
export function toneFor(id: string) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return AVATAR_TONES[h % AVATAR_TONES.length]!;
}

export function relTime(iso: string | null, locale: string): string | null {
  if (!iso) return null;
  const diff = (new Date(iso).getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  const abs = Math.abs(diff);
  if (abs < 3600) return rtf.format(Math.round(diff / 60), "minute");
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), "hour");
  return rtf.format(Math.round(diff / 86400), "day");
}
