"use client";

import { useTranslations } from "next-intl";
import * as React from "react";
import { Area, ComposedChart, Line, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { SegmentedControl } from "../ui/segmented-control";
import { cn } from "../ui/cn";
import { fmtDate } from "./format";
import { TimelineTable, type Row, type Sig, type TimelineModel } from "./timeline";

/* ---------------------------------------------------------------------------
   One trend chart, one signal at a time. The switcher keeps every modality
   (risk, mood, sleep, voice, text) one click away without seven stacked lanes.
   Line = neutral ink, band = her personal baseline, dots = change points (accent).
   --------------------------------------------------------------------------- */

export type Signal = "risk" | "mood" | "sleep" | "voice" | "text";
type VoiceSub = "pitch" | "pause";

const INK = "var(--mm-ink)";
const ACCENT = "var(--mm-accent)";
const SUBTLE = "var(--mm-ink-subtle)";

const fmt: Record<Exclude<Sig, "energy">, (v: number) => string> = {
  risk: (v) => `${Math.round(v * 100)}%`,
  mood: (v) => v.toFixed(v % 1 ? 1 : 0),
  sleep: (v) => v.toFixed(v % 1 ? 1 : 0),
  pitch: (v) => `${v.toFixed(0)} Hz`,
  pause: (v) => `${Math.round(v * 100)}%`,
  text: (v) => v.toFixed(2),
};
const DOMAIN: Record<Exclude<Sig, "energy">, [number | string, number | string]> = {
  risk: [0, 1],
  mood: [0.6, 5.4],
  sleep: [0.6, 5.4],
  pitch: ["dataMin - 4", "dataMax + 4"],
  pause: ["dataMin - 0.03", "dataMax + 0.03"],
  text: ["dataMin - 0.1", "dataMax + 0.1"],
};

export function TrendChart({ model, height = 220, initialSignal = "risk" }: { model: TimelineModel; height?: number; initialSignal?: Signal }) {
  const t = useTranslations("clinic.trend");
  const [signal, setSignal] = React.useState<Signal>(initialSignal);
  const [voice, setVoice] = React.useState<VoiceSub>("pitch");
  const [asTable, setAsTable] = React.useState(false);
  const [hoverT, setHoverT] = React.useState<number | null>(null);

  const sig: Exclude<Sig, "energy"> = signal === "voice" ? voice : signal;
  const has = (k: keyof Row) => model.rows.some((r) => r[k] != null);
  const present = has(sig);
  const bandKey = `${sig}Band` as keyof Row;
  const b = model.baseline[sig];
  const hoverRow = hoverT != null ? model.rows.find((r) => r.t === hoverT) ?? null : null;
  const lastRow = [...model.rows].reverse().find((r) => r[sig] != null) ?? null;
  const shown = hoverRow ?? lastRow;
  const value = shown?.[sig] as number | null | undefined;
  const bandNote =
    sig === "risk"
      ? t("bandRisk")
      : sig === "text"
        ? model.textSource === "model"
          ? t("bandModel")
          : t("bandClient")
        : (sig === "mood" || sig === "sleep") && model.bandSource === "model"
          ? t("bandModel")
          : t("bandClient");

  const onMove = (s: unknown) => {
    const st = s as { activeLabel?: number | string } | null;
    const v = st?.activeLabel != null ? Number(st.activeLabel) : null;
    setHoverT(v != null && Number.isFinite(v) ? v : null);
  };

  return (
    <section aria-label={t("title")} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl<Signal>
          size="sm"
          value={signal}
          onValueChange={setSignal}
          aria-label={t("switcher")}
          options={(["risk", "mood", "sleep", "voice", "text"] as const).map((s) => ({ value: s, label: t(`signals.${s}`) }))}
        />
        <button
          type="button"
          aria-pressed={asTable}
          onClick={() => setAsTable((v) => !v)}
          className="text-[12px] text-ink-subtle underline-offset-2 hover:text-ink hover:underline"
        >
          {asTable ? t("viewChart") : t("viewTable")}
        </button>
      </div>

      {asTable ? (
        <TimelineTable model={model} />
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px] text-ink-muted">
            <span className="font-mono text-[13px] font-medium text-ink tabular">{value == null ? "—" : fmt[sig](value)}</span>
            <span>{t(`units.${sig}`)}</span>
            <span className="text-ink-subtle">
              {shown ? fmtDate(new Date(shown.t), { weekday: "short", day: "numeric", month: "short" }) : ""}
              {b ? ` · ${t("baseline", { lo: fmt[sig](b.lo), hi: fmt[sig](b.hi) })}` : ""}
            </span>
            {signal === "voice" && (
              <span className="ml-auto flex gap-3" role="radiogroup" aria-label={t("voiceAria")}>
                {(["pitch", "pause"] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    role="radio"
                    aria-checked={voice === v}
                    onClick={() => setVoice(v)}
                    className={cn("text-[12px] transition-colors duration-150", voice === v ? "text-ink" : "text-ink-subtle hover:text-ink-muted")}
                  >
                    {t(`voice.${v}`)}
                  </button>
                ))}
              </span>
            )}
          </div>

          {present ? (
            <div style={{ height }} role="img" aria-label={t("aria", { signal: t(`signals.${signal}`) })}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={model.rows}
                  margin={{ top: 8, right: 8, bottom: 0, left: 0 }}
                  onMouseMove={onMove}
                  onMouseLeave={() => setHoverT(null)}
                >
                  <XAxis
                    dataKey="t"
                    type="number"
                    domain={[model.start, model.end]}
                    ticks={model.ticks}
                    tickFormatter={(v: number) => fmtDate(new Date(v))}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: SUBTLE, fontSize: 12 }}
                    height={22}
                    allowDataOverflow
                  />
                  <YAxis hide domain={DOMAIN[sig]} allowDataOverflow />
                  <Area
                    dataKey={bandKey}
                    stroke="none"
                    fill={INK}
                    fillOpacity={0.07}
                    isAnimationActive={false}
                    connectNulls
                    activeDot={false}
                    type="monotone"
                  />
                  <Line
                    dataKey={sig}
                    type="monotone"
                    stroke={INK}
                    strokeWidth={1.5}
                    connectNulls
                    dot={false}
                    activeDot={{ r: 3, stroke: "var(--mm-bg)", strokeWidth: 2, fill: INK }}
                    isAnimationActive={false}
                  />
                  {model.changePoints[sig].map((m) => (
                    <ReferenceDot key={`${sig}-${m.t}`} x={m.t} y={m.y} r={3.5} fill={ACCENT} stroke="var(--mm-bg)" strokeWidth={1.5} ifOverflow="extendDomain" />
                  ))}
                  <Tooltip content={() => null} cursor={{ stroke: SUBTLE, strokeWidth: 1, strokeDasharray: "2 3" }} isAnimationActive={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="grid place-items-center text-[12px] text-ink-subtle" style={{ height }}>
              {t(`empty.${signal}`)}
            </p>
          )}

          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-ink-subtle">
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="h-2 w-3.5 rounded-[2px] bg-ink/15" />
              {bandNote}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden className="size-2 rounded-full bg-accent" />
              {sig === "risk" ? t("driftOnset") : t("changePoint")}
            </span>
          </p>
        </div>
      )}
    </section>
  );
}
