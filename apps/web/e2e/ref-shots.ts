/**
 * Captures the three screens that are matched against the visual references (landing hero, roles gallery,
 * companion orb) at 1440x900 with WebGL live (software GL).
 *   OUT=<dir> PREFIX=before npx tsx e2e/ref-shots.ts
 */
import { chromium } from "@playwright/test";

const B = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT ?? ".";
const PREFIX = process.env.PREFIX ?? "shot";

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const vp = { width: 1440, height: 900 };

  // landing hero + roles gallery
  const lp = await b.newPage({ viewport: vp });
  await lp.goto(B + "/?hq=1", { waitUntil: "load", timeout: 90_000 });
  await lp.waitForTimeout(3000); // hydrate first
  await lp.mouse.move(700, 400);
  await lp.mouse.down(); // first interaction → the particle scene mounts
  await lp.mouse.up();
  await lp.waitForTimeout(4000);
  await lp.screenshot({ path: `${OUT}/${PREFIX}-hero.png`, timeout: 120_000 });
  await lp.evaluate(() => document.querySelector("[data-theme='clinic']")?.scrollIntoView({ block: "start" }));
  await lp.waitForTimeout(2500);
  await lp.evaluate(() => window.scrollBy(0, 120));
  await lp.waitForTimeout(1500);
  await lp.screenshot({ path: `${OUT}/${PREFIX}-gallery.png`, timeout: 120_000 });
  await lp.close();

  // companion orb (demo mother Meera)
  const ctx = await b.newContext({ viewport: vp });
  const cp = await ctx.newPage();
  const demo = await (await fetch(`${B}/api/demo`)).json();
  const meera = demo.personas.find((p: { id: string }) => p.id === "meera").motherId;
  await cp.request.post(`${B}/api/auth/demo`, { data: { role: "mother", motherId: meera } });
  await cp.addInitScript((id) => localStorage.setItem("mm_mother_id", id), meera); // same as the /signin demo panel
  await cp.goto(B + "/mom/companion?hq=1", { waitUntil: "load", timeout: 90_000 });
  await cp.waitForTimeout(3000); // let React hydrate so the first-interaction listener exists
  // first interaction without clicking anything (the desktop dock sits top-left); repeat until hydrated
  for (let i = 0; i < 20 && !(await cp.locator("canvas").count()); i++) {
    await cp.keyboard.press("Shift");
    await cp.waitForTimeout(1500);
  }
  await cp.waitForTimeout(8000); // software GL: let the full-quality orb settle
  await cp.screenshot({ path: `${OUT}/${PREFIX}-orb.png`, timeout: 120_000 });
  await ctx.close();
  await b.close();
})();
