/**
 * Demo control room API (disabled unless DEMO_MODE !== "false").
 * POST { action: "reset" }                         → wipe demo mothers, seed cohort
 * POST { action: "replay", persona, day }          → bring persona to day N through the real pipeline
 * GET                                              → personas + cohort availability + model metrics
 */
import { z } from "zod";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { json, error, zodError } from "@/lib/http";
import { loadCohort, loadPersonas, replayTo, resetDemo, seedCohort, seedDemoFamilyForMeera, RESET_MEERA_HISTORY_DAY } from "@/lib/demo/replay";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";
const enabled = () => process.env.DEMO_MODE !== "false";

const Body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("reset") }),
  z.object({ action: z.literal("replay"), persona: z.string(), day: z.number().int().min(0).max(120) }),
]);
// The demo personas are shared by all tabs on this Node process. Replaying can
// rewind the same records that another request is inserting, so queue writes
// in arrival order. A rejection must not block the next replay or reset.
let lastDemoWrite = Promise.resolve();

function readMaybe(file: string) {
  const p = path.resolve(process.cwd(), "data/demo", file);
  return existsSync(p) ? JSON.parse(readFileSync(p, "utf8")) : null;
}

export async function GET() {
  if (!enabled()) return error(404, "not_found");
  const personas = loadPersonas();
  const motherIds = await prisma.mother.findMany({ where: { persona: { startsWith: "persona:" } }, select: { id: true, persona: true } });
  return json({
    personas: personas.map((p) => ({
      id: p.id,
      name: p.name,
      locale: p.locale,
      totalDays: p.days.length,
      motherId: motherIds.find((m) => m.persona === `persona:${p.id}`)?.id ?? null,
      // full timeline for the left-hand phone view and judge annotations
      days: p.days,
    })),
    cohortSize: loadCohort().length,
    metrics: readMaybe("metrics.json"),
    fairness: readMaybe("fairness.json"),
  });
}

export async function POST(req: Request) {
  if (!enabled()) return error(404, "not_found");
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return zodError(parsed.error);
  const result = lastDemoWrite.then(() => runDemoWrite(parsed.data));
  lastDemoWrite = result.then(() => undefined, () => undefined);
  return result;
}

async function runDemoWrite(input: z.infer<typeof Body>) {
  if (input.action === "reset") {
    const removed = await resetDemo();
    const cohort = await seedCohort();
    const personas = loadPersonas();
    const seeded = [];
    for (const p of personas) seeded.push(await replayTo(p.id, p.id === "meera" ? RESET_MEERA_HISTORY_DAY : 0));
    const meera = personas.findIndex((p) => p.id === "meera");
    if (meera >= 0) await seedDemoFamilyForMeera(seeded[meera]!.motherId);
    return json({ ok: true, removed, cohort, personas: seeded.map((s) => s.motherId) });
  }
  try {
    return json(await replayTo(input.persona, input.day));
  } catch (e) {
    return error(400, String(e));
  }
}
