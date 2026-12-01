import { CONSENT_VERSION, ConsentScopes } from "@mindmom/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "./db";
import { audit } from "./audit";

export const NO_CONSENT: ConsentScopes = {
  questionnaire: false,
  textJournal: false,
  voiceFeatures: false,
  transcripts: false,
  wearable: false,
  shareSnippets: false,
  research: false,
  trustedContact: false,
};

/** Current effective consent = latest non-revoked record. Missing → nothing consented. */
export async function currentConsent(motherId: string): Promise<ConsentScopes & { version: string | null }> {
  const rec = await prisma.consentRecord.findFirst({
    where: { motherId, revokedAt: null },
    orderBy: { grantedAt: "desc" },
  });
  if (!rec) return { ...NO_CONSENT, version: null };
  const parsed = ConsentScopes.safeParse(rec.scopes);
  return { ...(parsed.success ? parsed.data : NO_CONSENT), version: rec.version };
}

/** Consent changes are append-only: the previous record is marked revoked, a new version is written. */
export async function recordConsent(motherId: string, scopes: ConsentScopes, actorId: string, role: string) {
  return prisma.$transaction(async (tx) => {
    await tx.consentRecord.updateMany({ where: { motherId, revokedAt: null }, data: { revokedAt: new Date() } });
    const rec = await tx.consentRecord.create({
      data: { motherId, version: CONSENT_VERSION, scopes: scopes as unknown as Prisma.InputJsonValue },
    });
    const m = await tx.mother.findUniqueOrThrow({ where: { id: motherId }, select: { pseudoId: true } });
    await audit({ actorId, role, action: "consent.recorded", entity: "ConsentRecord", entityId: rec.id, motherRef: m.pseudoId, meta: { scopes } }, tx);
    return rec;
  });
}
