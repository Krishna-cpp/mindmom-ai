/** Capture the team-style landing sections on the laptop GPU. OUT=<team-ui-dir> npx tsx e2e/landing-shots.ts */
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT ?? path.join(__dirname, "__screens__", "landing");
const DESKTOP = path.join(OUT, "app");
const MOBILE = path.join(OUT, "mobile");
mkdirSync(DESKTOP, { recursive: true });
mkdirSync(MOBILE, { recursive: true });

(async () => {
  const b = await chromium.launch();
  try {
    for (const [directory, vp, mobile] of [[DESKTOP, { width: 1440, height: 900 }, false], [MOBILE, { width: 390, height: 844 }, true]] as const) {
      const p = await b.newPage({ viewport: vp, deviceScaleFactor: 1 });
      await p.goto(BASE + "/", { waitUntil: "load", timeout: 90_000 });
      await p.evaluate(() => document.fonts.ready);
      await p.waitForTimeout(2600);
      const scenes = [
        ["landing-arrival", null], ["landing-why", "#why"], ["landing-companion", "#companion"],
        ["landing-how", "#how"], ["landing-product", "#product"], ["landing-privacy", "#privacy"],
        ["landing-roles", "#roles"], ["landing-tour-cta", "#start"],
      ] as const;
      for (const [name, selector] of scenes) {
        if (mobile && !["landing-arrival", "landing-companion"].includes(name)) continue;
        if (selector) await p.locator(selector).scrollIntoViewIfNeeded();
        await p.waitForTimeout(700);
        await p.screenshot({ path: path.join(directory, mobile ? `${name}-390.png` : `${name}.png`) });
      }
      await p.close();
    }
  } finally {
    await b.close();
  }
  console.log("ok", OUT);
})();
