"use client";
/**
 * Offline-first outbox (IndexedDB via idb). Used by the mother PWA and ASHA mode.
 * Every queued request carries a clientId so the server can de-duplicate replays.
 * Safety note: the crisis lexicon also runs on-device (assessTextSync) BEFORE queuing,
 * so a mother who is offline still sees the crisis screen immediately.
 */
import { openDB, type IDBPDatabase } from "idb";

export interface OutboxItem {
  id: string;
  url: string;
  body: unknown;
  createdAt: string;
  attempts: number;
  label: string; // human-readable, e.g. "Check-in · Meera"
}

let dbp: Promise<IDBPDatabase> | null = null;
const db = () => (dbp ??= openDB("mindmom", 1, { upgrade: (d) => void d.createObjectStore("outbox", { keyPath: "id" }) }));

export function newClientId(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export async function enqueue(url: string, body: Record<string, unknown>, label: string): Promise<OutboxItem> {
  const id = (body.clientId as string) ?? newClientId();
  const item: OutboxItem = { id, url, body: { ...body, clientId: id }, createdAt: new Date().toISOString(), attempts: 0, label };
  await (await db()).put("outbox", item);
  notify();
  return item;
}

export async function pending(): Promise<OutboxItem[]> {
  return (await db()).getAll("outbox");
}

/** Try to send everything; returns how many were delivered. Safe to call often. */
export async function flush(): Promise<number> {
  if (typeof navigator !== "undefined" && !navigator.onLine) return 0;
  const d = await db();
  let sent = 0;
  for (const item of await d.getAll("outbox")) {
    try {
      const res = await fetch(item.url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(item.body) });
      if (res.ok || (res.status >= 400 && res.status < 500 && res.status !== 429)) {
        await d.delete("outbox", item.id); // delivered, or permanently rejected (don't loop forever)
        sent++;
      } else {
        await d.put("outbox", { ...item, attempts: item.attempts + 1 });
      }
    } catch {
      await d.put("outbox", { ...item, attempts: item.attempts + 1 });
      break; // network gone again
    }
  }
  notify();
  return sent;
}

/** POST now if online; otherwise (or on network failure) queue for later. */
export async function sendOrQueue(url: string, body: Record<string, unknown>, label: string): Promise<{ queued: boolean; response?: unknown }> {
  const withId = { ...body, clientId: (body.clientId as string) ?? newClientId() };
  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(withId) });
      if (res.ok) return { queued: false, response: await res.json() };
      if (res.status < 500) return { queued: false, response: await res.json().catch(() => null) };
    } catch {
      /* fall through to queue */
    }
  }
  await enqueue(url, withId, label);
  return { queued: true };
}

type Listener = (n: number) => void;
const listeners = new Set<Listener>();
async function notify() {
  const n = (await pending()).length;
  listeners.forEach((l) => l(n));
}
export function onQueueChange(l: Listener): () => void {
  listeners.add(l);
  void notify();
  return () => listeners.delete(l);
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => void flush());
}
