"use client";

import * as React from "react";
import type { LiveEvent } from "@mindmom/shared";

export type LiveStatus = "connecting" | "live" | "reconnecting" | "offline";

interface LiveCtx {
  status: LiveStatus;
  lastEventAt: number | null;
  subscribe: (fn: (e: LiveEvent) => void) => () => void;
}

const Ctx = React.createContext<LiveCtx>({ status: "offline", lastEventAt: null, subscribe: () => () => {} });

/**
 * One EventSource for the whole console (GET /api/live). EventSource reconnects on its
 * own; we surface the state in the top bar. After repeated failures we back off and
 * re-open manually so a server restart doesn't leave the console silently stale.
 */
export function LiveProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [status, setStatus] = React.useState<LiveStatus>(enabled ? "connecting" : "offline");
  const [lastEventAt, setLast] = React.useState<number | null>(null);
  const subs = React.useRef(new Set<(e: LiveEvent) => void>());

  React.useEffect(() => {
    if (!enabled) {
      setStatus("offline");
      return;
    }
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | null = null;
    let failures = 0;
    let closed = false;

    const open = () => {
      if (closed) return;
      es = new EventSource("/api/live");
      setStatus(failures ? "reconnecting" : "connecting");
      es.addEventListener("hello", () => {
        failures = 0;
        setStatus("live");
      });
      es.onopen = () => {
        failures = 0;
        setStatus("live");
      };
      es.onmessage = (m) => {
        try {
          const e = JSON.parse(m.data) as LiveEvent;
          setLast(Date.now());
          subs.current.forEach((fn) => fn(e));
        } catch {
          /* ignore malformed */
        }
      };
      es.onerror = () => {
        failures += 1;
        if (es?.readyState === EventSource.CLOSED || failures > 3) {
          es?.close();
          setStatus(failures > 6 ? "offline" : "reconnecting");
          retry = setTimeout(open, Math.min(30_000, 1000 * 2 ** Math.min(failures, 5)));
        } else {
          setStatus("reconnecting");
        }
      };
    };
    open();
    const onOnline = () => {
      es?.close();
      failures = 0;
      open();
    };
    window.addEventListener("online", onOnline);
    return () => {
      closed = true;
      if (retry) clearTimeout(retry);
      es?.close();
      window.removeEventListener("online", onOnline);
    };
  }, [enabled]);

  const subscribe = React.useCallback((fn: (e: LiveEvent) => void) => {
    subs.current.add(fn);
    return () => {
      subs.current.delete(fn);
    };
  }, []);

  const value = React.useMemo(() => ({ status, lastEventAt, subscribe }), [status, lastEventAt, subscribe]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useLive() {
  return React.useContext(Ctx);
}

/** Subscribe to live events; handler may change every render. */
export function useLiveEvent(handler: (e: LiveEvent) => void) {
  const { subscribe } = useLive();
  const ref = React.useRef(handler);
  ref.current = handler;
  React.useEffect(() => subscribe((e) => ref.current(e)), [subscribe]);
}

/** Ticking clock for SLA timers (default every 30 s). */
export function useNow(intervalMs = 30_000) {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}
