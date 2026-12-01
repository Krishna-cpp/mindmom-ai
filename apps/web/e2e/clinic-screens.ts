/**
 * Visual QA screenshots for the clinician console (/clinic) at 1440×900.
 *
 *   BASE_URL=http://localhost:3000 npx tsx e2e/clinic-screens.ts
 *
 * Signs in as a demo clinician, then captures the queue, the queue with the side
 * panel, the full mother page (top + scrolled), cohort, audit, mothers, the ⌘K
 * palette and the login screen into e2e/__screens__/clinic-*.png.
 * Seed data first (POST /api/demo {action:"reset"} then replay a persona).
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "__screens__");
const REDUCED = process.env.REDUCED === "1";

async function shot(page: Page, name: string) {
  await page.waitForTimeout(900);
  await page.screenshot({ path: join(OUT, `clinic-${name}.png`) });
  console.log("saved", name);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const ctx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 1,
    colorScheme: "dark",
    reducedMotion: REDUCED ? "reduce" : "no-preference",
  });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("[pageerror]", e.message));
  page.on("console", (m) => m.type() === "error" && console.error("[console]", m.text()));

  await page.goto(`${BASE}/clinic/login`, { waitUntil: "networkidle", timeout: 120_000 });
  await shot(page, "login");

  const login = await page.request.post(`${BASE}/api/auth/demo`, { data: { role: "clinician", name: "Dr. Kavya Rao" } });
  if (!login.ok()) throw new Error(`login failed ${login.status()}`);

  const demo = (await (await page.request.get(`${BASE}/api/demo`)).json()) as { personas: Array<{ id: string; motherId: string | null }> };
  const target =
    process.env.MOTHER_ID ??
    demo.personas.find((p) => p.id === (process.env.PERSONA ?? "meera"))?.motherId ??
    demo.personas.find((p) => p.motherId)?.motherId;

  await page.goto(`${BASE}/clinic`, { waitUntil: "networkidle", timeout: 120_000 });
  await page.waitForSelector("[data-row]", { timeout: 60_000 }).catch(() => {});
  await shot(page, "queue");

  // keyboard: move down twice to show selection
  await page.keyboard.press("j");
  await page.keyboard.press("j");
  await shot(page, "queue-selected");

  if (target) {
    await page.goto(`${BASE}/clinic?m=${target}`, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForSelector("[data-testid=mother-detail] .recharts-surface", { timeout: 60_000 }).catch(() => {});
    await shot(page, "queue-panel");

    await page.goto(`${BASE}/clinic/m/${target}`, { waitUntil: "networkidle", timeout: 120_000 });
    await page.waitForSelector(".recharts-surface", { timeout: 60_000 }).catch(() => {});
    await page.waitForTimeout(1200);
    await shot(page, "mother");
    // hover the timeline to show the shared cursor read-out
    const chart = page.locator(".recharts-surface").nth(2);
    const box = await chart.boundingBox();
    if (box) await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2);
    await shot(page, "mother-hover");
    await page.locator("[data-testid=mother-detail] .overflow-y-auto").first().evaluate((el) => el.scrollTo(0, 900));
    await shot(page, "mother-scrolled");
    await page.locator("[data-testid=mother-detail] .overflow-y-auto").first().evaluate((el) => el.scrollTo(0, 99999));
    await shot(page, "mother-bottom");

    const fhir = page.getByRole("button", { name: /FHIR export/i });
    if (await fhir.count()) {
      await fhir.first().click();
      await page.waitForSelector("pre", { timeout: 30_000 }).catch(() => {});
      await shot(page, "fhir");
      await page.keyboard.press("Escape");
    }
  }

  await page.goto(`${BASE}/clinic/cohort`, { waitUntil: "networkidle", timeout: 120_000 });
  await shot(page, "cohort");
  await page.locator("main .overflow-y-auto").first().evaluate((el) => el.scrollTo(0, 99999));
  await shot(page, "cohort-bottom");

  await page.goto(`${BASE}/clinic/audit`, { waitUntil: "networkidle", timeout: 120_000 });
  await shot(page, "audit");

  await page.goto(`${BASE}/clinic/mothers`, { waitUntil: "networkidle", timeout: 120_000 });
  await shot(page, "mothers");

  await page.keyboard.press("Control+k");
  await page.keyboard.type("me");
  await shot(page, "palette");

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
