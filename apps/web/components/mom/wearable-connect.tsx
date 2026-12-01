"use client";

import { FileUp, Watch, X } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { parseWearableCsv, SAMPLE_WEARABLE_CSV, type WearableDay } from "@/lib/wearable/parse";
import { Button } from "@/components/ui/button";
import { KEYS, read, write, type PendingWearable } from "./store";

/**
 * "Connect a wearable (demo)": parse a CSV export ON THIS DEVICE, show the computed daily summary,
 * and hold the latest day to attach to the next check-in (only if wearable consent is on).
 */
export function WearableConnect({ consented, onEnableConsent }: { consented: boolean; onEnableConsent: () => void }) {
  const t = useTranslations("privacy.wearable");
  const [days, setDays] = React.useState<WearableDay[] | null>(null);
  const [pending, setPending] = React.useState<PendingWearable | null>(null);
  const [err, setErr] = React.useState<string | null>(null);
  const fileRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => setPending(read<PendingWearable | null>(KEYS.wearable, null)), []);

  function ingest(csv: string) {
    try {
      const parsed = parseWearableCsv(csv);
      if (!parsed.length) throw new Error("empty");
      setDays(parsed);
      setErr(null);
      const latest = parsed.at(-1)!;
      const { date, ...features } = latest;
      const p: PendingWearable = { date, features, importedAt: new Date().toISOString() };
      write(KEYS.wearable, p);
      setPending(p);
    } catch {
      setErr(t("error"));
    }
  }

  const latest = pending?.features;
  const rows: [string, string][] = latest
    ? [
        [t("sleepHours"), latest.sleepHours != null ? t("hours", { h: latest.sleepHours.toFixed(1) }) : "—"],
        [t("sleepEfficiency"), latest.sleepEfficiency != null ? `${Math.round(latest.sleepEfficiency * 100)}%` : "—"],
        [t("restingHr"), latest.restingHr != null ? t("bpm", { n: latest.restingHr }) : "—"],
        [t("hrv"), latest.hrvRmssd != null ? t("ms", { n: latest.hrvRmssd }) : "—"],
        [t("steps"), latest.steps != null ? latest.steps.toLocaleString() : "—"],
      ]
    : [];

  return (
    <section className="mx-4 rounded-xl bg-surface-raised p-5 ring-1 ring-border/60" data-testid="wearable">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-md bg-lilac-soft text-lilac-ink">
          <Watch className="size-5" />
        </span>
        <div className="flex-1">
          <h3 className="text-headline font-semibold text-ink">{t("title")}</h3>
          <p className="mt-0.5 text-subhead text-ink-muted">{t("body")}</p>
        </div>
      </div>

      {!consented && (
        <div className="mt-4 rounded-md bg-surface-sunken p-4">
          <p className="text-footnote text-ink-muted">{t("needsConsent")}</p>
          <Button size="sm" variant="soft" className="mt-3" onClick={onEnableConsent}>
            {t("enable")}
          </Button>
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="secondary" onClick={() => ingest(SAMPLE_WEARABLE_CSV)} data-testid="wearable-sample">
          {t("loadSample")}
        </Button>
        <Button size="sm" variant="ghost" leadingIcon={<FileUp />} onClick={() => fileRef.current?.click()}>
          {t("chooseFile")}
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          tabIndex={-1}
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) ingest(await f.text());
            e.target.value = "";
          }}
        />
      </div>
      {err && <p className="mt-3 rounded-md bg-honey-soft px-3 py-2 text-footnote text-honey-ink">{err}</p>}

      {pending && (
        <div className="mt-5">
          <div className="flex items-center justify-between">
            <p className="text-footnote font-semibold uppercase tracking-[0.08em] text-ink-muted">{t("computed", { date: pending.date })}</p>
            <button
              type="button"
              aria-label={t("clear")}
              onClick={() => {
                write(KEYS.wearable, null);
                setPending(null);
                setDays(null);
              }}
              className="grid size-9 place-items-center rounded-pill text-ink-muted hover:bg-ink/5"
            >
              <X className="size-4" />
            </button>
          </div>
          <dl className="mt-2 grid grid-cols-2 gap-2">
            {rows.map(([k, v]) => (
              <div key={k} className="rounded-md bg-surface-sunken px-3 py-2.5">
                <dt className="text-caption text-ink-muted">{k}</dt>
                <dd className="tabular text-callout font-medium text-ink">{v}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-footnote text-ink-muted">
            {consented ? t("willAttach") : t("heldLocally")}
            {days && ` ${t("parsedDays", { count: days.length })}`}
          </p>
        </div>
      )}
    </section>
  );
}
