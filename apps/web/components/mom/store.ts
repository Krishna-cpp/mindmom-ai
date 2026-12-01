"use client";
/**
 * Small on-device store for the mother app. Everything here lives in this browser only.
 * Every access is wrapped: private mode / blocked storage must never break the app.
 */
import type { ConsentScopes, ProsodyFeatures, WearableFeatures } from "@mindmom/shared";

export const KEYS = {
  motherId: "mm_mother_id",
  cache: "mm_mother_cache",
  lastUpload: "mm_last_upload",
  wearable: "mm_wearable_pending",
  discreet: "mm_discreet",
  literacy: "mm_literacy",
  lastEpds: "mm_last_epds_local",
  lastCheckin: "mm_last_checkin_local",
} as const;

export function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function write(key: string, value: unknown) {
  try {
    if (value === null || value === undefined) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable — fine */
  }
}

/** mm_mother_id is stored as a raw string (the crisis page reads it directly). */
export function getMotherId(): string | null {
  try {
    return window.localStorage.getItem(KEYS.motherId);
  } catch {
    return null;
  }
}
export function setMotherId(id: string | null) {
  try {
    if (id) window.localStorage.setItem(KEYS.motherId, id);
    else window.localStorage.removeItem(KEYS.motherId);
  } catch {
    /* ignore */
  }
}

export interface MotherDay {
  at: string;
  mood: number | null;
  sleep: number | null;
  energy: number | null;
  mode: string;
}

export interface MotherView {
  id: string;
  pseudoId?: string;
  name: string | null;
  locale: "en" | "hi" | "kn";
  deliveryDate: string;
  consent: ConsentScopes & { version: string | null };
  days: MotherDay[];
  lastEpdsAt: string | null;
}

/** Exactly what the last check-in sent (or will send, if queued). */
export interface LastUpload {
  at: string;
  mode: "text" | "voice";
  queued: boolean;
  prosody: ProsodyFeatures | null;
  wearable: WearableFeatures | null;
  textSent: boolean;
  textStored: boolean | null;
  ratings: { mood?: number; sleep?: number; energy?: number };
}

export interface PendingWearable {
  date: string;
  features: WearableFeatures;
  importedAt: string;
}

/** Wipe everything MindMom keeps on this device (localStorage + the IndexedDB outbox + caches). */
export async function wipeDevice() {
  try {
    for (const k of Object.values(KEYS)) window.localStorage.removeItem(k);
    window.localStorage.removeItem("mm_help_queue");
    window.sessionStorage.clear();
  } catch {
    /* ignore */
  }
  try {
    await new Promise<void>((resolve) => {
      const req = indexedDB.deleteDatabase("mindmom");
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    });
  } catch {
    /* ignore */
  }
  try {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.filter((n) => n.startsWith("mindmom")).map((n) => caches.delete(n)));
    }
  } catch {
    /* ignore */
  }
}

export const DEFAULT_CONSENT: ConsentScopes = {
  questionnaire: true,
  textJournal: true,
  voiceFeatures: true,
  transcripts: false,
  wearable: false,
  shareSnippets: false,
  research: false,
  trustedContact: false,
};

export function weeksSince(iso: string): number {
  const ms = Date.now() - new Date(iso).getTime();
  return Math.max(0, Math.floor(ms / (7 * 86_400_000)));
}

export function isSameLocalDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
