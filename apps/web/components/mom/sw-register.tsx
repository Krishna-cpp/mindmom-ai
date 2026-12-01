"use client";
/**
 * Registers /sw.js (app shell + offline /crisis) and wires background sync:
 * the worker posts {type:"mm-flush"} and we drain the IndexedDB outbox here,
 * because the outbox code (idb + session cookie) lives in the page.
 *
 * Production builds register automatically. In `next dev` set NEXT_PUBLIC_SW_DEV=1
 * (dev chunks change on every edit, so caching them by default would be confusing).
 */
import * as React from "react";
import { flush, onQueueChange } from "@/lib/offline/queue";

export function ServiceWorkerRegister() {
  React.useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const enabled = process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_SW_DEV === "1";
    if (!enabled) return;

    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === "mm-flush") void flush();
    };
    navigator.serviceWorker.addEventListener("message", onMessage);

    let reg: ServiceWorkerRegistration | null = null;
    navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then((r) => {
        reg = r;
      })
      .catch(() => {
        /* offline support is a progressive enhancement */
      });

    // Whenever something is queued, ask for a background sync (Chromium) so it sends even if the tab closes.
    const off = onQueueChange((n) => {
      if (!n || !reg) return;
      const sync = (reg as ServiceWorkerRegistration & { sync?: { register(tag: string): Promise<void> } }).sync;
      sync?.register("mm-outbox").catch(() => undefined);
    });

    return () => {
      navigator.serviceWorker.removeEventListener("message", onMessage);
      off();
    };
  }, []);
  return null;
}
