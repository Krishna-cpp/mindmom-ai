"use client";

import { AnimatePresence, motion } from "@/components/motion/lite";
import { Activity, ExternalLink, Radio, RotateCw } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import type { LiveEvent } from "@mindmom/shared";
import { cn } from "@/components/ui/cn";

export interface FeedItem {
  id: number;
  at: Date;
  event: LiveEvent;
}

/** Subscribe to /api/live (staff). Reconnects with backoff; never throws into the UI. */
export function useLiveFeed(enabled: boolean, max = 60) {
  const [items, setItems] = React.useState<FeedItem[]>([]);
  const [status, setStatus] = React.useState<"connecting" | "live" | "down">("connecting");
  const seq = React.useRef(0);
  React.useEffect(() => {
    if (!enabled) return;
    let es: EventSource | null = null;
    let retry: ReturnType<typeof setTimeout> | undefined;
    let wait = 1000;
    let closed = false;
    const open = () => {
      setStatus("connecting");
      es = new EventSource("/api/live");
      es.addEventListener("hello", () => {
        wait = 1000;
        setStatus("live");
      });
      es.onmessage = (m) => {
        try {
          const event = JSON.parse(m.data) as LiveEvent;
          setItems((xs) => [{ id: ++seq.current, at: new Date(), event }, ...xs].slice(0, max));
        } catch {
          /* ignore malformed */
        }
      };
      es.onerror = () => {
        es?.close();
        if (closed) return;
        setStatus("down");
        retry = setTimeout(open, wait);
        wait = Math.min(wait * 2, 10_000);
      };
    };
    open();
    return () => {
      closed = true;
      clearTimeout(retry);
      es?.close();
    };
  }, [enabled, max]);
  return { items, status, clear: () => setItems([]) };
}

const KIND_TONE: Record<string, string> = {
  hard_crisis: "text-tier-urgent bg-tier-urgent-soft",
  elevated: "text-tier-elevated bg-tier-elevated-soft",
  drift: "text-tier-watch bg-tier-watch-soft",
  watch: "text-tier-watch bg-tier-watch-soft",
  low: "text-tier-low bg-tier-low-soft",
  urgent: "text-tier-urgent bg-tier-urgent-soft",
};

export function LiveFeed({ items, status, nameOf, focusId }: { items: FeedItem[]; status: string; nameOf: (id: string) => string | null; focusId: string | null }) {
  const t = useTranslations("demo.feed");
  // checkin/score events for cohort mothers are noise; demo.tick is internal
  const visible = items.filter((i) => i.event.type !== "demo.tick").slice(0, 40);
  return (
    <section className="flex min-h-0 flex-col rounded-lg bg-surface ring-1 ring-border" aria-label={t("title")} data-judge-anchor="feed">
      <header className="flex items-center justify-between border-b border-border px-3 py-2.5">
        <h3 className="flex items-center gap-2 text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">
          <Activity className="size-3.5" /> {t("title")}
        </h3>
        <span className={cn("flex items-center gap-1.5 font-mono text-[11px]", status === "live" ? "text-tier-low" : "text-tier-watch")}>
          <Radio className={cn("size-3", status === "live" && "animate-pulse")} /> {t(`status.${status}`)}
        </span>
      </header>
      <ol className="scrollbar-none min-h-0 flex-1 overflow-y-auto p-2" aria-live="polite">
        {visible.length === 0 && <li className="px-2 py-6 text-center text-footnote text-ink-subtle">{t("empty")}</li>}
        <AnimatePresence initial={false}>
          {visible.map((it) => {
            const e = it.event;
            const mid = "motherId" in e ? e.motherId : null;
            const who = mid ? nameOf(mid) : null;
            const focus = mid != null && mid === focusId;
            const kind = e.type === "alert.created" ? e.kind : e.type === "score.updated" ? e.tier : e.type === "alert.updated" ? e.status : null;
            return (
              <motion.li
                key={it.id}
                layout
                initial={{ opacity: 0, x: 12, backgroundColor: "rgba(240,160,126,0.18)" }}
                animate={{ opacity: 1, x: 0, backgroundColor: "rgba(240,160,126,0)" }}
                transition={{ duration: 0.6 }}
                className={cn("mb-1 rounded-md px-2 py-1.5", focus ? "ring-1 ring-border-strong" : "opacity-70")}
              >
                <div className="flex items-center gap-2">
                  <span className="tabular font-mono text-[11px] text-ink-subtle">{it.at.toLocaleTimeString("en-IN", { hour12: false })}</span>
                  <span className={cn("font-mono text-[12px]", e.type === "alert.created" ? "font-semibold text-ink" : "text-ink-muted")}>{e.type}</span>
                  {kind && <span className={cn("rounded px-1.5 font-mono text-[11px]", KIND_TONE[kind] ?? "bg-surface-sunken text-ink-muted")}>{kind}</span>}
                </div>
                <div className="truncate pl-[62px] text-[12px] text-ink-muted">
                  {who ?? t("cohort")}
                  {e.type === "score.updated" && <span className="tabular font-mono"> · p={e.probability.toFixed(2)}</span>}
                </div>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ol>
    </section>
  );
}

/** Same-origin iframe of the clinician console (shares the staff cookie). Falls back gracefully if the page 404s. */
export function ClinicFrame({ motherId, nonce }: { motherId: string | null; nonce: number }) {
  const t = useTranslations("demo.clinic");
  const [tab, setTab] = React.useState<"detail" | "queue">("detail");
  const src = tab === "detail" && motherId ? `/clinic/m/${motherId}?embed=1` : "/clinic?embed=1";
  const [ok, setOk] = React.useState<boolean | null>(null);
  const [reload, setReload] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    setOk(null);
    fetch(src, { method: "GET", headers: { accept: "text/html" } })
      .then((r) => alive && setOk(r.ok))
      .catch(() => alive && setOk(false));
    return () => {
      alive = false;
    };
  }, [src, nonce, reload]);

  return (
    <section className="flex min-h-0 flex-col overflow-hidden rounded-lg bg-surface ring-1 ring-border" aria-label={t("title")}>
      <header className="flex items-center gap-1 border-b border-border px-2 py-1.5">
        {(["detail", "queue"] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            aria-pressed={tab === k}
            className={cn(
              "rounded-md px-3 py-1.5 text-footnote font-medium transition-colors",
              tab === k ? "bg-surface-raised text-ink ring-1 ring-border" : "text-ink-muted hover:text-ink",
            )}
          >
            {t(k)}
          </button>
        ))}
        <span className="ml-2 truncate font-mono text-[11px] text-ink-subtle">{src.replace("?embed=1", "")}</span>
        <span className="flex-1" />
        <button type="button" onClick={() => setReload((n) => n + 1)} className="grid size-8 place-items-center rounded-md text-ink-muted hover:text-ink" aria-label={t("reload")}>
          <RotateCw className="size-3.5" />
        </button>
        <a href={src.replace("?embed=1", "")} target="_blank" rel="noreferrer" className="grid size-8 place-items-center rounded-md text-ink-muted hover:text-ink" aria-label={t("open")}>
          <ExternalLink className="size-3.5" />
        </a>
      </header>
      <div className="relative min-h-[440px] flex-1 overflow-hidden bg-bg">
        {ok === false ? (
          <div className="grid h-full place-items-center p-8 text-center">
            <div>
              <p className="text-headline text-ink">{t("unavailable")}</p>
              <p className="mt-1 text-subhead text-ink-muted">{t("unavailableBody")}</p>
            </div>
          </div>
        ) : (
          // Render at 125% size then scale to 80%, so the console's desktop layout fits the pane.
          <iframe
            key={`${src}-${nonce}-${reload}`}
            src={src}
            title={t("title")}
            className="absolute left-0 top-0 origin-top-left border-0"
            style={{ width: "125%", height: "125%", transform: "scale(0.8)" }}
          />
        )}
      </div>
    </section>
  );
}
