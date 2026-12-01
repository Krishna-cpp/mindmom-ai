/**
 * Demo control room screenshots (1440×900, judge mode on).
 *   BASE_URL=http://localhost:3000 npx tsx e2e/demo-screens.ts
 * Saves e2e/__screens__/demo-meera-d1.png, demo-meera-d27.png, demo-meera-d42.png, demo-lakshmi-d28.png
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "__screens__");

async function gotoDay(page: Page, day: number) {
  const slider = page.getByRole("slider");
  await slider.focus();
  await slider.fill(String(day));
  await page.waitForFunction((d) => document.querySelector('[data-testid="demo-day"]')?.textContent?.includes(String(d)), day);
  await page.waitForTimeout(2500); // replay + SSE + animations settle
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"] });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.error("[pageerror]", e.message));
  await page.goto(`${BASE}/demo`, { waitUntil: "domcontentloaded", timeout: 180_000 });
  await page.getByTestId("demo-day").waitFor({ timeout: 120_000 });
  if (process.env.RESET === "1") {
    await page.getByTestId("demo-reset").click();
    await page.waitForTimeout(6000);
  }
  await page.keyboard.press("j");
  await page.getByRole("radio", { name: /Meera/ }).click();
  for (const d of [1, 27, 42]) {
    await gotoDay(page, d);
    await page.screenshot({ path: join(OUT, `demo-meera-d${d}.png`) });
  }
  await page.getByRole("radio", { name: /Lakshmi/ }).click();
  await page.waitForTimeout(800);
  await gotoDay(page, 28);
  await page.screenshot({ path: join(OUT, "demo-lakshmi-d28.png") });
  await browser.close();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
