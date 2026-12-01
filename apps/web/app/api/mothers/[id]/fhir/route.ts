/**
 * GET  — generate the FHIR R4 transaction Bundle for this mother (shown in the console).
 * POST — send it to HAPI FHIR and read it back (round-trip), if FHIR_ENABLED=true.
 */
import { prisma } from "@/lib/db";
import { json, error, getSession } from "@/lib/http";
import { can } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { currentConsent } from "@/lib/consent";
import { buildBundle } from "@/lib/fhir/resources";
import { fhirEnabled, postBundle, readBack } from "@/lib/fhir/client";

async function bundleFor(id: string) {
  const m = await prisma.mother.findUnique({ where: { id } });
  if (!m) return null;
  const [epds, checkIns, score, alerts, consent] = await Promise.all([
    prisma.epdsResponse.findMany({ where: { motherId: id }, orderBy: { at: "asc" } }),
    prisma.checkIn.findMany({ where: { motherId: id }, orderBy: { at: "asc" }, take: 120 }),
    prisma.riskScore.findFirst({ where: { motherId: id }, orderBy: { at: "desc" } }),
    prisma.alert.findMany({ where: { motherId: id }, include: { actions: true } }),
    currentConsent(id),
  ]);
  return {
    m,
    bundle: buildBundle({
      pseudoId: m.pseudoId,
      ageBand: m.ageBand,
      region: m.region,
      locale: m.locale,
      epds,
      checkIns,
      score: score ? { ...score, explanations: (score.explanations as Array<{ text: string }>) ?? [] } : null,
      alerts,
      consent,
    }),
  };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!can(s, "fhir:export")) return error(403, "forbidden");
  const r = await bundleFor(id);
  if (!r) return error(404, "not_found");
  return json({ bundle: r.bundle, fhirEnabled: fhirEnabled(), baseUrl: process.env.FHIR_BASE_URL });
}

export async function POST(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const s = await getSession();
  if (!can(s, "fhir:export")) return error(403, "forbidden");
  if (!fhirEnabled()) return error(409, "fhir_disabled", "Set FHIR_ENABLED=true to post to HAPI FHIR");
  const r = await bundleFor(id);
  if (!r) return error(404, "not_found");
  try {
    const response = await postBundle(r.bundle);
    const back = await readBack(r.m.pseudoId);
    await audit({ actorId: s!.uid, role: s!.role, action: "fhir.exported", entity: "Mother", entityId: id, motherRef: r.m.pseudoId, meta: { resources: back.resources.length } });
    return json({ ok: true, transaction: response, readBack: back });
  } catch (e) {
    return error(502, "fhir_error", String(e));
  }
}
