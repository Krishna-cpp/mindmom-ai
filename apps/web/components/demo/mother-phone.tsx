"use client";

import { AnimatePresence, motion, useReducedMotion } from "@/components/motion/lite";
import { BatteryMedium, HeartHandshake, Mic, Moon, Phone, ShieldCheck, Siren, Smile, Watch } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { HELPLINES } from "@/components/crisis/crisis-support";
import { Orb } from "@/components/orb/orb";
import { cn } from "@/components/ui/cn";
import { epdsItems, type DemoDay, type DemoPersona } from "./types";

/**
 * The mother's side of the demo, rendered from persona day data.
 * Mother-facing rules apply: no score, no tier, no red, warm language.
 */
export function MotherPhone({ persona, day, crisis }: { persona: DemoPersona; day: DemoDay | null; crisis: boolean }) {
  const t = useTranslations("demo.phone");
  const reduce = useReducedMotion();
  const date = day?.date ? new Date(`${day.date}T09:00:00`) : null;
  const dateLabel = date ? date.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" }) : "";
  const key = `${persona.id}-${day?.day ?? 0}-${crisis ? "c" : "n"}`;

  return (
    <div className="team-demo-mother-phone relative min-h-full px-5 pb-10">
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={key}
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: -10 }}
          transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        >
          {crisis ? <CrisisView name={persona.name} /> : <DayView persona={persona} day={day} dateLabel={dateLabel} t={t} />}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

type T = ReturnType<typeof useTranslations<"demo.phone">>;

function DayView({ persona, day, dateLabel, t }: { persona: DemoPersona; day: DemoDay | null; dateLabel: string; t: T }) {
  const ci = day?.checkIn ?? null;
  const items = epdsItems(day?.epds ?? null);
  const voice = !!ci?.prosody;
  return (
    <div className="flex flex-col gap-4 pt-3">
      <div className="flex items-center justify-between text-footnote text-ink-muted">
        <span className="tabular font-medium uppercase tracking-[0.08em]">
          {t("day", { n: day?.day ?? 0 })} · {dateLabel}
        </span>
        <span className="rounded-pill bg-surface-sunken px-2.5 py-1 text-caption font-medium">{t(`locale.${persona.locale}`)}</span>
      </div>
      <h2 className="font-display text-[40px] leading-[1.02] tracking-[-0.01em] text-ink">
        {t("greeting")}, <em className="text-accent">{persona.name}</em>
      </h2>

      {!ci && (
        <div className="rounded-xl bg-surface p-5 shadow-sm ring-1 ring-border">
          <p className="text-headline text-ink">{t("noCheckIn")}</p>
          <p className="mt-1 text-subhead text-ink-muted">{t("noCheckInBody")}</p>
        </div>
      )}

      {ci && voice && (
        <div className="rounded-xl bg-surface p-5 shadow-sm ring-1 ring-border">
          <div className="flex items-center gap-2 text-footnote font-semibold uppercase tracking-[0.08em] text-accent">
            <Mic className="size-4" /> {t("voiceTitle")}
          </div>
          <div className="mx-auto my-2 size-[150px]">
            <Orb mood="calm" amplitude={0.25} size={150} />
          </div>
          <p className="text-center text-subhead text-ink-muted">{t("voiceDone", { sec: Math.round(ci.prosody!.durationSec) })}</p>
          <div data-judge-anchor="audio" className="mt-4 rounded-lg bg-surface-sunken p-3.5">
            <p className="flex items-center gap-1.5 text-caption font-semibold uppercase tracking-[0.08em] text-sage-ink">
              <ShieldCheck className="size-3.5" /> {t("leftPhone")}
            </p>
            <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 font-mono text-[12px] text-ink">
              {featureRows(ci.prosody!).map(([k, v]) => (
                <React.Fragment key={k}>
                  <dt className="truncate text-ink-muted">{k}</dt>
                  <dd className="tabular text-right">{v}</dd>
                </React.Fragment>
              ))}
            </dl>
            <p className="mt-2 text-caption text-ink-muted">{t("noAudio")}</p>
          </div>
        </div>
      )}

      {ci && !voice && (
        <div className="flex flex-col gap-2">
          <p className="text-footnote font-semibold uppercase tracking-[0.08em] text-accent">{t("textTitle")}</p>
          <div className="max-w-[85%] self-start rounded-[22px] rounded-bl-md bg-surface-raised px-4 py-3 text-callout text-ink shadow-sm ring-1 ring-border">
            {t("prompt")}
          </div>
          {ci.text ? (
            <div className="max-w-[88%] self-end rounded-[22px] rounded-br-md bg-accent px-4 py-3 text-callout text-accent-ink shadow-sm" lang={persona.locale === "en" ? "en" : undefined}>
              {ci.text}
            </div>
          ) : (
            <div className="self-end rounded-[22px] rounded-br-md bg-accent-soft px-4 py-2.5 text-subhead text-accent-soft-ink">{t("ratingsOnly")}</div>
          )}
        </div>
      )}

      {ci && (
        <div className="grid grid-cols-3 gap-2">
          <Rating icon={<Smile />} label={t("mood")} v={ci.mood} />
          <Rating icon={<Moon />} label={t("sleep")} v={ci.sleep} />
          <Rating icon={<BatteryMedium />} label={t("energy")} v={ci.energy} />
        </div>
      )}

      {ci?.wearable?.sleepHours != null && (
        <div className="flex items-center gap-3 rounded-lg bg-lilac-soft px-4 py-3 text-lilac-ink">
          <Watch className="size-5 shrink-0" />
          <span className="text-subhead">{t("wearable", { h: ci.wearable.sleepHours.toFixed(1) })}</span>
        </div>
      )}

      {items && (
        <div className="rounded-xl bg-sage-soft p-5 text-sage-ink">
          <p className="text-caption font-semibold uppercase tracking-[0.08em]">{t("weekly")}</p>
          <p className="mt-1 font-display text-[26px] leading-tight">{t("weeklyDone")}</p>
          <p className="mt-1 text-subhead opacity-90">{t("weeklyBody")}</p>
        </div>
      )}

      <div className="mt-2 flex justify-center">
        <span className="inline-flex items-center gap-2 rounded-pill bg-accent-soft px-4 py-2.5 text-subhead font-medium text-accent-soft-ink">
          <HeartHandshake className="size-4" /> {t("support")}
        </span>
      </div>
    </div>
  );
}

function Rating({ icon, label, v }: { icon: React.ReactNode; label: string; v?: number | null }) {
  return (
    <div className="flex flex-col items-center gap-1.5 rounded-lg bg-surface p-3 ring-1 ring-border">
      <span className="text-accent [&_svg]:size-5">{icon}</span>
      <span className="text-caption text-ink-muted">{label}</span>
      <span className="flex gap-1" aria-label={`${label} ${v ?? "–"} of 5`}>
        {[1, 2, 3, 4, 5].map((i) => (
          <span key={i} className={cn("size-2 rounded-full", v != null && i <= v ? "bg-accent" : "bg-surface-sunken ring-1 ring-border")} />
        ))}
      </span>
    </div>
  );
}

function CrisisView({ name }: { name: string }) {
  const t = useTranslations("demo.phone.crisis");
  return (
    <div className="flex flex-col items-center gap-4 pt-6 text-center">
      <div className="size-[150px]">
        <Orb mood="calm" size={150} />
      </div>
      <h2 className="font-display text-[38px] leading-[1.04] text-ink">
        {t("title")}, <em className="text-accent">{name}</em>
      </h2>
      <p className="text-callout text-ink-muted">{t("body")}</p>
      <a href={`tel:${HELPLINES.teleManas.tel}`} className="mt-2 flex w-full items-center gap-4 rounded-lg bg-accent p-4 text-left text-accent-ink shadow-md">
        <span className="grid size-12 place-items-center rounded-pill bg-white/15">
          <Phone className="size-5" />
        </span>
        <span className="flex-1">
          <span className="block text-headline font-semibold">{t("call", { n: HELPLINES.teleManas.display })}</span>
          <span className="block text-footnote opacity-85">{t("callDesc")}</span>
        </span>
      </a>
      <a href={`tel:${HELPLINES.emergency.tel}`} className="flex w-full items-center gap-4 rounded-lg bg-surface-sunken p-4 text-left text-ink">
        <span className="grid size-12 place-items-center rounded-pill bg-surface-raised text-accent">
          <Siren className="size-5" />
        </span>
        <span className="flex-1 text-headline font-semibold">{t("emergency", { n: HELPLINES.emergency.display })}</span>
      </a>
      <div className="w-full rounded-lg bg-lilac-soft p-4 text-left text-subhead text-lilac-ink">{t("careTeam")}</div>
    </div>
  );
}

function featureRows(p: NonNullable<DemoDay["checkIn"]>["prosody"]): [string, string][] {
  if (!p) return [];
  const f = (v: number | null | undefined, d = 2, u = "") => (v == null ? "–" : `${v.toFixed(d)}${u}`);
  return [
    ["pitch mean", f(p.pitchMeanHz, 0, " Hz")],
    ["pitch var", f(p.pitchStdHz, 1, " Hz")],
    ["pitch range", f(p.pitchRangeSemitones, 1, " st")],
    ["voiced", f(p.voicedRatio, 2)],
    ["pauses", f(p.pauseRatio, 2)],
    ["speech rate", f(p.speechRateProxy, 2, "/s")],
    ["energy", f(p.energyMeanDb, 1, " dB")],
    ["energy var", f(p.energyStdDb, 1, " dB")],
    ["jitter", f(p.jitterProxy, 3)],
    ["shimmer", f(p.shimmerProxy, 3)],
    ["centroid", f(p.spectralCentroidHz, 0, " Hz")],
    ["flatness", f(p.spectralFlatness, 2)],
  ];
}

/** How many numbers actually leave the phone for one voice check-in (computed, not asserted). */
export function prosodyNumberCount(p: unknown): number {
  if (!p || typeof p !== "object") return 0;
  let n = 0;
  for (const [k, v] of Object.entries(p as Record<string, unknown>)) {
    if (k === "extractorVersion") continue;
    if (typeof v === "number") n++;
    else if (Array.isArray(v)) n += v.length;
  }
  return n;
}
