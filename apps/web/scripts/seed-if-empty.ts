/**
 * Production start hook: seed the demo (cohort + Ananya/Meera/Lakshmi) only when the database is empty.
 * Uses real environment variables (no .env file), so it works on Render.
 */
import { prisma } from "../lib/db";
import { loadPersonas, replayTo, seedCohort } from "../lib/demo/replay";

async function main() {
  const n = await prisma.mother.count();
  if (n > 0) {
    console.log(`[seed] ${n} mothers present — skipping demo seed`);
  } else {
    const cohort = await seedCohort();
    for (const p of loadPersonas()) await replayTo(p.id, 1);
    console.log(`[seed] seeded cohort ${cohort} + personas`);
  }
  await prisma.$disconnect();
}
main().catch(async (e) => {
  console.error("[seed] failed (app will still start):", e);
  await prisma.$disconnect();
});
