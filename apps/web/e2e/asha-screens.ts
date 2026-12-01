/**
 * ASHA mode screenshots at 390×844.  BASE_URL=http://localhost:3000 npx tsx e2e/asha-screens.ts
 * Saves e2e/__screens__/asha-home.png, asha-pin.png, asha-checkin.png, asha-crisis.png
 */
import { chromium } from "@playwright/test";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "__screens__");

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.request.post(`${BASE}/api/auth/demo`, { data: { role: "asha", name: "Sunita" } });
  await page.goto(`${BASE}/asha`, { timeout: 180_000 });
  const card = page.getByTestId("asha-mother").first();
  await card.waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({ path: join(OUT, "asha-home.png") });
  await card.click();
  await page.getByTestId("pin-2").click();
  await page.screenshot({ path: join(OUT, "asha-pin.png") });
  for (const d of "468") await page.getByTestId(`pin-${d}`).click();
  await page.getByTestId("asha-start-checkin").click();
  for (const k of ["mood-2", "sleep-1", "energy-2"]) await page.getByTestId(`rate-${k}`).click();
  await page.fill("#asha-notes", "She told me: I want to die. Everyone would be better off without me.");
  await page.screenshot({ path: join(OUT, "asha-checkin.png"), fullPage: true });
  await page.getByTestId("asha-submit-checkin").click();
  await page.getByTestId("asha-crisis").waitFor();
  await page.screenshot({ path: join(OUT, "asha-crisis.png") });
  await browser.close();
}
main().catch((e) => (console.error(e), process.exit(1)));
