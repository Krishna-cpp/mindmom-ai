/**
 * Weekly EPDS submission (Cox, Holden & Sagovsky 1987). Item 10 > 0 is a HARD
 * trigger evaluated before anything else and independent of the ML service.
 */
import { EpdsInput } from "@mindmom/shared";
import { prisma } from "@/lib/db";
import { json, error, zodError, getSession } from "@/lib/http";
import { authorizeMother } from "@/lib/access";
import { assessEpds } from "@/lib/safety";
import { escalateHard } from "@/lib/escalation";
import { audit } from "@/lib/audit";
import { currentConsent } from "@/lib/consent";
import { rescore } from "@/lib/services/scoring";

const VALIDATED_LOCALES = new Set(["en"]); // hi/kn: unvalidated prototype translations (see docs/SOURCES.md)

export async function POST(req: Request) {
  const parsed = EpdsInput.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const b = parsed.data;
  const s = await getSession();
  if (!(await authorizeMother(s, b.motherId, "epds", { roles: ["mother", "asha"] }))) return error(403, "forbidden");

  // 1) Safety first — deterministic, before any storage or model call.
  const safety = assessEpds(b.items);
  const escalation = safety.crisis ? await escalateHard({ motherId: b.motherId, source: s!.role === "asha" ? "asha" : "epds", safety }) : null;

  const consent = await currentConsent(b.motherId);
  const total = b.items.reduce((a, x) => a + x, 0);
  const anxietySub = (b.items[2] ?? 0) + (b.items[3] ?? 0) + (b.items[4] ?? 0);
  let epdsId: string | null = null;
  if (consent.questionnaire) {
    const row = await prisma.epdsResponse.create({
      data: {
        motherId: b.motherId,
        at: new Date(b.at),
        items: b.items,
        total,
        anxietySub,
        item10: b.items[9] ?? 0,
        locale: b.locale,
        translationValidated: VALIDATED_LOCALES.has(b.locale),
      },
    });
    epdsId = row.id;
    const m = await prisma.mother.findUniqueOrThrow({ where: { id: b.motherId }, select: { pseudoId: true } });
    await audit({ actorId: s!.uid, role: s!.role, action: "epds.submitted", entity: "EpdsResponse", entityId: row.id, motherRef: m.pseudoId });
  }

  // 2) Model scoring is best-effort and async-safe.
  const scored = consent.questionnaire ? await rescore(b.motherId).catch(() => null) : null;

  // The mother never receives a numeric score or tier.
  return json({ ok: true, epdsId, crisis: safety.crisis, alertId: escalation?.alertId ?? null, scored: !!scored }, 201);
}
