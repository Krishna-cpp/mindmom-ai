/**
 * Re-score a mother after new data. Decrypts text transiently (never persisted
 * in the ML service), calls the model, stores the RiskScore and applies soft
 * triggers. Failure here never blocks the check-in or the safety layer.
 */
import type { Prisma } from "@prisma/client";
import { prisma } from "../db";
import { openForMother } from "../crypto";
import { scoreMother, type ScoreRequest } from "../ml/client";
import { applySoftTriggers } from "../escalation";
import { publish } from "../live/bus";
import { currentConsent } from "../consent";

export async function buildScoreRequest(motherId: string, asOf = new Date()): Promise<ScoreRequest> {
  const m = await prisma.mother.findUniqueOrThrow({ where: { id: motherId } });
  const consent = await currentConsent(motherId);
  const since = new Date(asOf.getTime() - 84 * 86_400_000);
  const [checkIns, epds] = await Promise.all([
    prisma.checkIn.findMany({ where: { motherId, at: { gte: since, lte: asOf } }, orderBy: { at: "asc" } }),
    prisma.epdsResponse.findMany({ where: { motherId, at: { gte: since, lte: asOf } }, orderBy: { at: "asc" } }),
  ]);
  return {
    pseudoId: m.pseudoId,
    asOf: asOf.toISOString(),
    checkIns: checkIns.map((c) => ({
      at: c.at.toISOString(),
      mood: c.mood,
      sleep: c.sleep,
      energy: c.energy,
      text: consent.textJournal && c.textEnc ? safeOpen(m.dataKeyWrapped, motherId, c.textEnc) : null,
      prosody: consent.voiceFeatures ? (c.prosody ?? undefined) : undefined,
      wearable: consent.wearable ? (c.wearable ?? undefined) : undefined,
    })),
    epds: consent.questionnaire ? epds.map((e) => ({ at: e.at.toISOString(), items: e.items })) : [],
  };
}

function safeOpen(wrapped: string, motherId: string, token: string): string | null {
  try {
    return openForMother(wrapped, motherId, token);
  } catch {
    return null;
  }
}

export async function rescore(motherId: string, asOf = new Date()) {
  const req = await buildScoreRequest(motherId, asOf);
  const score = await scoreMother(req);
  if (!score) return null;
  const row = await prisma.riskScore.create({
    data: {
      motherId,
      at: asOf,
      probability: score.probability,
      ciLow: score.ciLow,
      ciHigh: score.ciHigh,
      tier: score.tier,
      modelVersion: score.modelVersion,
      explanations: score.explanations as unknown as Prisma.InputJsonValue,
      drift: score.drift as unknown as Prisma.InputJsonValue,
    },
  });
  const raised = await applySoftTriggers(motherId, score);
  publish({ type: "score.updated", motherId, tier: score.tier, probability: score.probability, at: asOf.toISOString() });
  return { score, scoreId: row.id, raised };
}
