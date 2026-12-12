/**
 * `make demo` / `pnpm --filter web demo:reset`: wipe demo data, seed the 60-mother cohort and replay
 * the personas (Ananya, Meera, Lakshmi) through the real safety + escalation pipeline.
 * Real (non-demo) mothers are untouched.
 */
import { loadPersonas, replayTo, resetDemo, seedCohort, seedDemoFamilyForMeera, RESET_MEERA_HISTORY_DAY } from "../lib/demo/replay";
import { prisma } from "../lib/db";

async function main() {
  const removed = await resetDemo();
  const cohort = await seedCohort();
  let meeraId = "";
  for (const p of loadPersonas()) {
    const seeded = await replayTo(p.id, p.id === "meera" ? RESET_MEERA_HISTORY_DAY : 0);
    if (p.id === "meera") meeraId = seeded.motherId;
  }
  const family = await seedDemoFamilyForMeera(meeraId);
  const alerts = await prisma.alert.groupBy({ by: ["kind"], _count: true });
  console.log(`[demo] removed ${removed} mothers (all, incl. test leftovers) · seeded cohort ${cohort} · Meera through day ${RESET_MEERA_HISTORY_DAY} (today); other personas at day 0`);
  console.log(`[demo] Meera's active trusted-contact consent links family account ${family.familyUserId} with one support request`);
  console.log(`[demo] alerts: ${alerts.map((a) => `${a.kind}=${a._count}`).join(" ")}`);
  await prisma.$disconnect();
}
main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});
