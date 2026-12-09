"use client";

import { Check } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { DisplayTitle, GlassCard, GlassPanel, MonoLabel } from "@/components/cinematic/glass";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { assessTextSync } from "@/lib/safety";
import { MOOD_STATES, submitCheckIn } from "@/lib/services/checkins";
import type { MotherView } from "@/lib/services/mother";
import { DawnBackdrop } from "./dawn-backdrop";
import { KEYS, write, type LastUpload } from "./store";
import { TrendChart } from "./trend-chart";
import { series } from "./trend-data";

export function Mood({ motherId, mother, onSaved }: { motherId: string; mother: MotherView; onSaved: () => Promise<void> }) {
  const t = useTranslations("mom.mood");
  const trends = useTranslations("mom.trends");
  const format = useFormatter();
  const [selected, setSelected] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [range, setRange] = useState<"week" | "month">("week");
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<"saved" | "queued" | "error" | null>(null);
  const points = series(mother.days, "mood", range === "week" ? 7 : 30, new Date());
  const start = new Date(points[0]!.date);
  start.setHours(0, 0, 0, 0);
  const end = new Date(points.at(-1)!.date);
  end.setHours(23, 59, 59, 999);
  const days = mother.days.filter(({ at, mood }) => mood != null && new Date(at) >= start && new Date(at) <= end).reverse();
  const words = MOOD_STATES.map((state) => t(`states.${state.key}`));
  const dateLabel = (date: Date) => format.dateTime(date, { month: "short", day: "numeric" });
  const crisisHref = `/crisis?from=button&m=${encodeURIComponent(motherId)}`;

  async function save() {
    if (selected === null || saving) return;
    const text = note.trim();
    if (text && assessTextSync(text).crisis) {
      window.location.href = crisisHref;
      return;
    }
    setSaving(true);
    setNotice(null);
    try {
      const result = await submitCheckIn({ motherId, mode: "text", mood: selected, text: text || undefined });
      const response = result.response as { ok?: boolean; crisis?: boolean; received?: { textStored: boolean } } | undefined;
      if (response?.crisis) {
        window.location.href = crisisHref;
        return;
      }
      if (!result.queued && !response?.ok) throw new Error("Check-in rejected");
      const at = new Date().toISOString();
      const upload: LastUpload = {
        at, mode: "text", queued: result.queued, prosody: null, wearable: null,
        textSent: !!text, textStored: response?.received?.textStored ?? null, ratings: { mood: selected },
      };
      write(KEYS.lastUpload, upload);
      write(KEYS.lastCheckin, at);
      setNote("");
      setSelected(null);
      setNotice(result.queued ? "queued" : "saved");
      if (!result.queued) await onSaved();
    } catch {
      setNotice("error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="relative space-y-3 px-4 py-5 sm:px-0">
      <DawnBackdrop />
      <GlassPanel className="relative !p-4 sm:!p-6">
        <DisplayTitle size="lg" lead={t("title")} />
        <form className="mt-4" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <fieldset disabled={saving}>
            <legend className="text-callout text-ink-muted">{t("choose")}</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {MOOD_STATES.map(({ key, value }) => (
                <label key={key} className="relative block last:col-span-2">
                  <input type="radio" name="daily-mood" className="peer sr-only" checked={selected === value} onChange={() => { setSelected(value); setNotice(null); }} />
                  <GlassCard as="span" className="flex min-h-14 cursor-pointer items-center justify-between gap-2 !p-3 font-medium peer-checked:!bg-accent-soft peer-checked:ring-1 peer-checked:ring-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-focus">
                    {t(`states.${key}`)}
                    {selected === value && <Check aria-hidden className="size-4 text-accent" />}
                  </GlassCard>
                </label>
              ))}
            </div>
            <label htmlFor="mood-note" className="mt-4 block text-sm font-medium">{t("note")}</label>
            <Textarea id="mood-note" rows={2} value={note} maxLength={4000} onChange={(event) => setNote(event.target.value)} className="mt-1 min-h-16" />
          </fieldset>
          <Button type="submit" block className="mt-3" loading={saving} disabled={selected === null}>{t("save")}</Button>
          {notice && <p role="status" className="mt-2 text-sm text-ink-muted">{t(notice)}</p>}
        </form>
      </GlassPanel>

      <GlassCard as="section" className="relative !p-4 sm:!p-6" aria-labelledby="mood-history">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <MonoLabel as="h2" id="mood-history">{t("history")}</MonoLabel>
          <SegmentedControl value={range} onValueChange={setRange} aria-label={t("range")} options={[
            { value: "week", label: t("week") },
            { value: "month", label: t("month") },
          ]} />
        </div>
        {days.length ? (
          <>
            <div className="mt-3">
              <TrendChart key={range} points={points} color="var(--mm-accent)" words={words} title={t("history")}
                startLabel={dateLabel(start)} endLabel={dateLabel(end)} formatDay={dateLabel}
                emptyDayLabel={trends("noEntry")} keyboardHint={trends("chartKeys")} area />
            </div>
            <ul className="divide-y divide-border">
              {days.map(({ at, mood }, index) => (
                <li key={`${at}-${index}`} className="flex justify-between gap-2 py-2 text-sm">
                  <time dateTime={at} className="text-ink-muted">{dateLabel(new Date(at))}</time>
                  <span>{words[mood! - 1]}</span>
                </li>
              ))}
            </ul>
          </>
        ) : <p className="mt-4 text-sm text-ink-muted">{t("empty")}</p>}
      </GlassCard>
    </main>
  );
}
