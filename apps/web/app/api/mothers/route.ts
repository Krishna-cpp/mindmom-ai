/** Onboard a mother (self-registration from the PWA, or by an ASHA worker). */
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { Locale, ConsentScopes } from "@mindmom/shared";
import { prisma } from "@/lib/db";
import { json, error, zodError, getSession } from "@/lib/http";
import { newWrappedDataKey, sealForMother, hashPin } from "@/lib/crypto";
import { audit } from "@/lib/audit";
import { recordConsent } from "@/lib/consent";
import { SESSION_COOKIE, signSession } from "@/lib/rbac";

const Body = z.object({
  displayName: z.string().min(1).max(80),
  locale: Locale,
  ageBand: z.enum(["<20", "20-24", "25-29", "30-34", "35+"]),
  region: z.enum(["rural", "urban"]),
  literacyProxy: z.enum(["low", "medium", "high"]),
  deliveryDate: z.string(),
  trustedContact: z.string().max(120).optional(),
  pin: z.string().regex(/^\d{4}$/).optional(), // ASHA shared-device PIN
  discreetMode: z.boolean().optional(),
  consent: ConsentScopes,
  /** "self" = mother onboarding in /mom; "asha" = assisted enrolment (requires an ASHA session). */
  enrolledBy: z.enum(["self", "asha"]).default("self"),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const b = parsed.data;
  const existing = await getSession();
  // Self-enrolment never depends on whatever staff/demo session this browser happens to hold
  // (e.g. after visiting /demo or /clinic): it creates the mother and switches the cookie to her.
  const viaAsha = b.enrolledBy === "asha";
  if (viaAsha && existing?.role !== "asha") return error(403, "asha_session_required");
  const session = viaAsha ? existing : null;

  const wrapped = newWrappedDataKey();
  const pseudoId = `mm_${randomBytes(6).toString("hex")}`;
  const mother = await prisma.mother.create({
    data: {
      pseudoId,
      displayNameEnc: "pending",
      locale: b.locale,
      ageBand: b.ageBand,
      region: b.region,
      literacyProxy: b.literacyProxy,
      deliveryDate: new Date(b.deliveryDate),
      dataKeyWrapped: wrapped,
      discreetMode: b.discreetMode ?? false,
      ashaId: viaAsha ? session!.uid : null,
      pinHash: b.pin ? hashPin(b.pin) : null,
    },
  });
  await prisma.mother.update({
    where: { id: mother.id },
    data: {
      displayNameEnc: sealForMother(wrapped, mother.id, b.displayName),
      trustedContactEnc: b.trustedContact && b.consent.trustedContact ? sealForMother(wrapped, mother.id, b.trustedContact) : null,
    },
  });
  const actor = session ?? { uid: `mother:${mother.id}`, role: "mother" as const };
  await audit({ actorId: actor.uid, role: actor.role, action: "mother.enrolled", entity: "Mother", entityId: mother.id, motherRef: pseudoId, meta: { viaAsha } });
  await recordConsent(mother.id, b.consent, actor.uid, actor.role);

  if (!viaAsha) {
    const token = signSession({ uid: `mother:${mother.id}`, role: "mother", motherId: mother.id });
    (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, sameSite: "lax", path: "/" });
  }
  return json({ motherId: mother.id, pseudoId }, 201);
}

