/**
 * Captures every key screen at 390×844 and 1440×900 for the redesign before/after comparison.
 * Usage: OUT=<dir> BASE_URL=http://localhost:3000 npx tsx e2e/inventory-screens.ts
 */
import { chromium, type Browser, type BrowserContext } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT ?? path.join(__dirname, "__screens__", "inventory");
mkdirSync(OUT, { recursive: true });

const SIZES = { m: { width: 390, height: 844 }, d: { width: 1440, height: 900 } } as const;

async function ctx(b: Browser, size: keyof typeof SIZES, role?: "clinician" | "mother", motherId?: string): Promise<BrowserContext> {
  const c = await b.newContext({ viewport: SIZES[size], reducedMotion: "reduce" });
  if (role) await c.request.post(`${BASE}/api/auth/demo`, { data: { role, motherId } });
  if (role === "mother" && motherId) await c.addInitScript((id) => localStorage.setItem("mm_mother_id", id), motherId);
  return c;
}

async function shot(c: BrowserContext, route: string, name: string, size: string) {
  const p = await c.newPage();
  await p.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 60_000 }).catch(() => {});
  await p.waitForTimeout(1200);
  await p.screenshot({ path: path.join(OUT, `${name}-${size}.png`) });
  await p.close();
}

(async () => {
  const b = await chromium.launch();
  const demo = await (await fetch(`${BASE}/api/demo`)).json();
  const meera = demo.personas.find((p: { id: string }) => p.id === "meera")?.motherId as string;
  for (const size of ["m", "d"] as const) {
    const anon = await ctx(b, size);
    await shot(anon, "/", "landing", size);
    await shot(anon, "/mom", "mom-onboarding", size);
    await shot(anon, "/asha", "asha", size);
    await anon.close();
    const mom = await ctx(b, size, "mother", meera);
    await shot(mom, "/mom", "mom-home", size);
    await shot(mom, "/mom/checkin", "mom-checkin", size);
    await shot(mom, "/mom/weeks", "mom-weeks", size);
    await shot(mom, "/crisis", "crisis", size);
    await mom.close();
    const doc = await ctx(b, size, "clinician");
    await shot(doc, "/clinic", "clinic-queue", size);
    await shot(doc, `/clinic/m/${meera}`, "clinic-detail", size);
    await shot(doc, "/clinic/cohort", "clinic-cohort", size);
    await shot(doc, "/demo", "demo", size);
    await doc.close();
  }
  await b.close();
  console.log("saved to", OUT);
})();
