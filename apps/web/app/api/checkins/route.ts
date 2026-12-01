/**
 * Daily check-in (text or voice features; ASHA-assisted or self). Idempotent by
 * clientId so offline-queued check-ins can be safely re-sent by the PWA sync.
 * Raw audio is never accepted — only the numeric ProsodyFeatures vector.
 */
import { CheckInInput } from "@mindmom/shared";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { json, error, zodError, getSession } from "@/lib/http";
import { authorizeMother } from "@/lib/access";
import { sealForMother } from "@/lib/crypto";
import { screenText } from "@/lib/escalation";
import { audit } from "@/lib/audit";
import { currentConsent } from "@/lib/consent";
import { rescore } from "@/lib/services/scoring";

export async function POST(req: Request) {
  const parsed = CheckInInput.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const b = parsed.data;
  const s = await getSession();
  if (!(await authorizeMother(s, b.motherId, "checkins", { roles: ["mother", "asha"] }))) return error(403, "forbidden");

  if (b.clientId) {
    const dup = await prisma.checkIn.findUnique({ where: { clientId: b.clientId }, select: { id: true } });
    if (dup) return json({ ok: true, checkInId: dup.id, duplicate: true });
  }

  // 1) Safety screen on any free text — runs even if the mother did not consent to storing it.
  const freeText = [b.text, b.transcript].filter(Boolean).join("\n");
  const screened = freeText ? await screenText(b.motherId, freeText, b.transcript ? "voice_transcript" : s!.role === "asha" ? "asha" : "checkin_text") : null;

  // 2) Store only what is consented.
  const consent = await currentConsent(b.motherId);
  const m = await prisma.mother.findUniqueOrThrow({ where: { id: b.motherId }, select: { dataKeyWrapped: true, pseudoId: true } });
  const row = await prisma.checkIn.create({
    data: {
      motherId: b.motherId,
      at: new Date(b.at),
      mode: b.mode,
      mood: b.mood,
      sleep: b.sleep,
      energy: b.energy,
      textEnc: b.text && consent.textJournal ? sealForMother(m.dataKeyWrapped, b.motherId, b.text) : null,
      transcriptEnc: b.transcript && consent.transcripts ? sealForMother(m.dataKeyWrapped, b.motherId, b.transcript) : null,
      prosody: b.prosody && consent.voiceFeatures ? (b.prosody as unknown as Prisma.InputJsonValue) : undefined,
      wearable: b.wearable && consent.wearable ? (b.wearable as unknown as Prisma.InputJsonValue) : undefined,
      source: b.source,
      clientId: b.clientId,
    },
  });
  if (b.text && consent.textJournal && consent.shareSnippets) {
    await prisma.evidenceSnippet.create({
      data: { checkInId: row.id, textEnc: sealForMother(m.dataKeyWrapped, b.motherId, b.text.slice(0, 280)), consentVersion: consent.version ?? "unknown" },
    });
  }
  await audit({ actorId: s!.uid, role: s!.role, action: "checkin.created", entity: "CheckIn", entityId: row.id, motherRef: m.pseudoId, meta: { mode: b.mode, source: b.source } });

  const scored = await rescore(b.motherId).catch(() => null);
  return json(
    {
      ok: true,
      checkInId: row.id,
      crisis: screened?.safety.crisis ?? false,
      alertId: screened?.escalation?.alertId ?? null,
      // What actually left the device (for the "What left my phone" panel)
      received: { prosody: b.prosody ?? null, wearable: b.wearable ?? null, textStored: !!row.textEnc },
      scored: !!scored,
    },
    201,
  );
}
