/**
 * Escalation workflow.
 *
 * HARD (deterministic, model-independent) — EPDS item 10 > 0, crisis language, "I need help now":
 *   → hard_crisis alert (15-min SLA) to on-call clinician + live push
 *   → mother sees the crisis screen (client side, works offline)
 *   → trusted contact notified ONLY if pre-consented (simulated channel)
 * SOFT (model) — tier/drift from the ML service:
 *   urgent/elevated → counselor-referral alert; drift → drift alert; watch → FYI + more check-ins
 * Every flag requires human review; nothing here tells a mother she "has" anything.
 */
import { SLA_MINUTES, TIER_ORDER, type AlertKind, type RiskTier, type SafetyResult, type ScoreResponse } from "@mindmom/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { audit } from "../audit";
import { publish } from "../live/bus";
import { assessText } from "../safety";
import { classifyCrisis } from "../ml/client";
import { getLLM } from "../llm";
import { currentConsent } from "../consent";

export const SYSTEM_ACTOR = { actorId: "system", role: "system" } as const;

const DEDUPE_MIN: Record<AlertKind, number> = { hard_crisis: 30, elevated: 24 * 60, drift: 48 * 60, watch: 72 * 60 };

async function openAlert(motherId: string, kind: AlertKind, trigger: Record<string, unknown>, slaMinutes?: number) {
  const m = await prisma.mother.findUniqueOrThrow({ where: { id: motherId }, select: { pseudoId: true } });
  const since = new Date(Date.now() - DEDUPE_MIN[kind] * 60_000);
  const existing = await prisma.alert.findFirst({
    where: { motherId, kind, status: { in: ["open", "acknowledged"] }, createdAt: { gte: since } },
    orderBy: { createdAt: "desc" },
  });
  if (existing) {
    // Keep a single actionable alert, but never lose the new evidence.
    const prev = (existing.trigger as Record<string, unknown>) ?? {};
    const history = Array.isArray(prev.repeats) ? prev.repeats : [];
    await prisma.alert.update({
      where: { id: existing.id },
      data: { trigger: { ...prev, repeats: [...history, { at: new Date().toISOString(), ...trigger }] } as Prisma.InputJsonValue },
    });
    await audit({ ...SYSTEM_ACTOR, action: `alert.${kind}.repeat`, entity: "Alert", entityId: existing.id, motherRef: m.pseudoId, meta: { firedBy: trigger.firedBy } });
    publish({ type: "alert.updated", alertId: existing.id, status: existing.status, at: new Date().toISOString() });
    return { alert: existing, created: false };
  }
  const now = new Date();
  const alert = await prisma.alert.create({
    data: {
      motherId,
      kind,
      trigger: trigger as Prisma.InputJsonValue,
      slaDueAt: new Date(now.getTime() + (slaMinutes ?? SLA_MINUTES[kind]) * 60_000),
    },
  });
  await audit({ ...SYSTEM_ACTOR, action: `alert.${kind}.created`, entity: "Alert", entityId: alert.id, motherRef: m.pseudoId, meta: { firedBy: trigger.firedBy, source: trigger.source } });
  publish({ type: "alert.created", alertId: alert.id, motherId, kind, at: now.toISOString() });
  return { alert, created: true };
}

export interface HardTrigger {
  motherId: string;
  source: "epds" | "checkin_text" | "chat" | "voice_transcript" | "help_button" | "asha";
  safety: SafetyResult;
}

export async function escalateHard(t: HardTrigger) {
  const { alert, created } = await openAlert(t.motherId, "hard_crisis", {
    source: t.source,
    firedBy: t.safety.firedBy,
    matches: t.safety.matches, // pattern ids only — never raw text
  });
  let trustedContactNotified = false;
  if (created) {
    const consent = await currentConsent(t.motherId);
    if (consent.trustedContact) {
      const m = await prisma.mother.findUniqueOrThrow({ where: { id: t.motherId }, select: { pseudoId: true, trustedContactEnc: true } });
      if (m.trustedContactEnc) {
        // Simulated channel (SMS/WhatsApp via env-configured provider in production).
        trustedContactNotified = true;
        await audit({ ...SYSTEM_ACTOR, action: "trusted_contact.notified.simulated", entity: "Alert", entityId: alert.id, motherRef: m.pseudoId });
      }
    }
  }
  return { alertId: alert.id, created, trustedContactNotified };
}

/** Runs the 3 detectors (lexicon always; ML classifier + LLM judge best-effort) and escalates on ANY. */
export async function screenText(motherId: string | null, text: string, source: HardTrigger["source"]) {
  const llm = await getLLM();
  const safety = await assessText(text, {
    classifier: classifyCrisis,
    judge: async (s) => {
      const v = await llm.judgeCrisis(s);
      return { crisis: v.crisis, detail: { provider: llm.name, confidence: v.confidence } };
    },
    timeoutMs: 2500,
  });
  const escalation = safety.crisis && motherId ? await escalateHard({ motherId, source, safety }) : null;
  return { safety, escalation };
}

/** Soft triggers from the risk model. Returns the alert kinds raised. */
export async function applySoftTriggers(motherId: string, score: ScoreResponse): Promise<AlertKind[]> {
  const raised: AlertKind[] = [];
  const tier: RiskTier = score.tier;
  const trigger = {
    source: "model",
    firedBy: ["model"],
    tier,
    probability: score.probability,
    modelVersion: score.modelVersion,
    explanations: score.explanations.slice(0, 3).map((e) => e.text),
  };
  if (TIER_ORDER[tier] >= TIER_ORDER.elevated) {
    // Urgent model tier gets a tighter SLA than elevated, but is still a model flag (human review required).
    const r = await openAlert(motherId, "elevated", trigger, tier === "urgent" ? 4 * 60 : undefined);
    if (r.created) raised.push("elevated");
  } else if (tier === "watch") {
    const r = await openAlert(motherId, "watch", trigger);
    if (r.created) raised.push("watch");
  }
  if (score.drift.drifting) {
    const r = await openAlert(motherId, "drift", {
      ...trigger,
      firedBy: ["drift"],
      signals: score.drift.signals.filter((s) => s.sustainedDays > 0).map((s) => ({ signal: s.signal, z: s.z, sustainedDays: s.sustainedDays })),
    });
    if (r.created) raised.push("drift");
  }
  return raised;
}
