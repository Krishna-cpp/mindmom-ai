import type { AlertKind, RiskTier } from "@mindmom/shared";
import type { QueueAlert, ScoreLite, Trigger } from "./api";

/** Loose translator signature so helpers work with any next-intl namespace function. */
export type T = (key: string, values?: Record<string, string | number>) => string;

export const KIND_ORDER: AlertKind[] = ["hard_crisis", "elevated", "drift", "watch"];

/** Tone tokens per alert kind. hard_crisis is the deterministic safety pathway, always above model tiers. */
export const KIND_TONE: Record<AlertKind, { text: string; bg: string; ring: string; dot: string }> = {
  hard_crisis: { text: "text-tier-urgent", bg: "bg-tier-urgent-soft", ring: "ring-tier-urgent/40", dot: "bg-tier-urgent" },
  elevated: { text: "text-tier-elevated", bg: "bg-tier-elevated-soft", ring: "ring-tier-elevated/30", dot: "bg-tier-elevated" },
  drift: { text: "text-lilac-ink", bg: "bg-lilac-soft", ring: "ring-lilac/30", dot: "bg-lilac" },
  watch: { text: "text-tier-watch", bg: "bg-tier-watch-soft", ring: "ring-tier-watch/30", dot: "bg-tier-watch" },
};

export const TIER_TONE: Record<RiskTier, string> = {
  low: "text-tier-low",
  watch: "text-tier-watch",
  elevated: "text-tier-elevated",
  urgent: "text-tier-urgent",
};
export const TIER_FILL: Record<RiskTier, string> = {
  low: "var(--mm-tier-low)",
  watch: "var(--mm-tier-watch)",
  elevated: "var(--mm-tier-elevated)",
  urgent: "var(--mm-tier-urgent)",
};

export const LOCALE_LABEL: Record<string, string> = { en: "English", hi: "हिन्दी", kn: "ಕನ್ನಡ", hinglish: "Hinglish" };
export const LOCALE_SHORT: Record<string, string> = { en: "EN", hi: "HI", kn: "KN" };

const SIGNAL_LABEL: Record<string, string> = {
  mood: "mood",
  sleep: "sleep",
  energy: "energy",
  language: "language",
  voice: "voice",
  epds: "questionnaire",
  anxiety: "anxiety items",
  wearable: "wearable",
  wearableSleep: "wearable sleep",
  wearableHrv: "heart-rate variability",
  wearableSteps: "steps",
  wearableRestingHr: "resting heart rate",
  drift: "pattern change",
  engagement: "engagement",
};
export const signalLabel = (s: string) => SIGNAL_LABEL[s] ?? s.replace(/([A-Z])/g, " $1").toLowerCase();

export const pct = (p: number, digits = 0) => `${(p * 100).toFixed(digits)}%`;
export const pctNum = (p: number) => Math.round(p * 100);

/** "12m", "3h", "2d" */
export function shortDur(ms: number): string {
  const m = Math.max(0, Math.round(Math.abs(ms) / 60_000));
  if (m < 1) return "<1m";
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 48) return m % 60 && h < 10 ? `${h}h ${m % 60}m` : `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export function ago(at: string | Date, now = Date.now()): string {
  return shortDur(now - new Date(at).getTime());
}

export function fmtDate(at: string | Date, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" }) {
  return new Date(at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", ...opts });
}
export function fmtDateTime(at: string | Date) {
  return new Date(at).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/** Human-readable crisis pattern id, e.g. "en.better_off:hopeless_finality" → "hopeless finality". */
export function patternLabel(id: string): string {
  if (id.startsWith("epds.item10")) return `EPDS item 10 = ${id.split("=")[1] ?? "?"}`;
  const tail = id.split(":").pop() ?? id;
  return tail.replace(/[_.]/g, " ");
}

const SOURCE_KEY: Record<string, string> = {
  chat: "chat",
  checkin_text: "checkin",
  voice_transcript: "voice",
  asha: "asha",
  epds: "epds",
  help_button: "help",
  text: "checkin",
};

/** One-line trigger summary for the queue, e.g. "EPDS item 10", "Crisis language (chat)". */
export function triggerSummary(a: Pick<QueueAlert, "kind" | "trigger"> & { latestScore?: ScoreLite | null }, t: T): string {
  const tr: Trigger = a.trigger ?? {};
  const fired = tr.firedBy ?? [];
  if (a.kind === "hard_crisis") {
    const item10 = (tr.matches ?? []).find((m) => m.startsWith("epds.item10"));
    if (fired.includes("epds_item10") || tr.source === "epds") {
      return item10 ? t("trigger.item10Value", { value: item10.split("=")[1] ?? "" }) : t("trigger.item10");
    }
    if (fired.includes("help_button") || tr.source === "help_button") return t("trigger.helpButton");
    if (tr.source === "asha") return t("trigger.asha");
    const src = SOURCE_KEY[tr.source ?? ""] ?? "checkin";
    return t("trigger.crisisLanguage", { source: t(`trigger.source.${src}`) });
  }
  if (a.kind === "drift") {
    const sig = driftSignals(tr);
    return sig.length ? t("trigger.drift", { signals: sig.slice(0, 3).map(signalLabel).join(", ") }) : t("trigger.driftGeneric");
  }
  const tier = tr.tier ?? a.latestScore?.tier;
  const p = tr.probability ?? a.latestScore?.probability;
  const ci = a.latestScore && Math.abs((a.latestScore.probability ?? 0) - (p ?? -1)) < 1e-6 ? a.latestScore : null;
  if (tier && p != null) {
    return ci && pctNum(ci.ciHigh) - pctNum(ci.ciLow) >= 1
      ? t("trigger.modelCi", { tier: t(`tiers.${tier}`), p: pctNum(p), lo: pctNum(ci.ciLow), hi: pctNum(ci.ciHigh) })
      : t("trigger.model", { tier: t(`tiers.${tier}`), p: pctNum(p) });
  }
  return t(`kinds.${a.kind}`);
}

/** Drift signal names from a trigger (top level, or the most recent repeat). */
export function driftSignals(tr: Trigger): string[] {
  const pick = (s?: Trigger["signals"]) => (s ?? []).filter((x) => (x.sustainedDays ?? 1) > 0).map((x) => x.signal);
  const top = pick(tr.signals);
  if (top.length) return [...new Set(top)];
  const last = [...(tr.repeats ?? [])].reverse().find((r) => r.signals?.length);
  return [...new Set(pick(last?.signals))];
}

/** Detector chips: which independent detectors fired. */
export function detectorLabels(tr: Trigger | null, t: T): string[] {
  return (tr?.firedBy ?? []).map((d) => t(`detectors.${d}`));
}

export function isActive(status: string) {
  return status === "open" || status === "acknowledged" || status === "escalated";
}
