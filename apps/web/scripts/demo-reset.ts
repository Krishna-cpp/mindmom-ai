/**
 * `make demo` / `pnpm --filter web demo:reset`: wipe demo data, seed the 60-mother cohort and put
 * the three personas (Ananya, Meera, Lakshmi) at day 1 — through the real safety + escalation pipeline.
 * Real (non-demo) mothers are untouched.
 */
import { loadPersonas, replayTo, resetDemo, seedCohort, RESET_MEERA_HISTORY_DAY } from "../lib/demo/replay";
import { prisma } from "../lib/db";

async function main() {
  const removed = await resetDemo();
  const cohort = await seedCohort();
  for (const p of loadPersonas()) await replayTo(p.id, p.id === "meera" ? RESET_MEERA_HISTORY_DAY : 0);
  const alerts = await prisma.alert.groupBy({ by: ["kind"], _count: true });
  console.log(`[demo] removed ${removed} mothers (all, incl. test leftovers) · seeded cohort ${cohort} · Meera through day ${RESET_MEERA_HISTORY_DAY}; other personas at day 0`);
  console.log(`[demo] alerts: ${alerts.map((a) => `${a.kind}=${a._count}`).join(" ")}`);
  await prisma.$disconnect();
}
main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
