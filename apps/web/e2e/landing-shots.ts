/** Landing screenshots at a few scroll positions (desktop + mobile). OUT=<dir> npx tsx e2e/landing-shots.ts */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT ?? path.join(__dirname, "__screens__", "landing");
mkdirSync(OUT, { recursive: true });

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  for (const [tag, vp] of [["d", { width: 1440, height: 900 }], ["m", { width: 390, height: 844 }]] as const) {
    const p = await b.newPage({ viewport: vp });
    await p.goto(BASE + "/", { waitUntil: "load", timeout: 90_000 });
    await p.waitForTimeout(3500);
    for (const [name, sel] of [["hero", null], ["why", "#why"], ["roles", "[data-theme=clinic]"], ["privacy", "#privacy"]] as const) {
      if (sel) await p.locator(sel).first().evaluate((el) => el.scrollIntoView({ block: "start" }));
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(OUT, `${name}-${tag}.png`) });
    }
    await p.close();
  }
  await b.close();
  console.log("ok", OUT);
})();
