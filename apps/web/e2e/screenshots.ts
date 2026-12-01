/**
 * Visual QA screenshots for the landing page and the /design gallery.
 *
 *   BASE_URL=http://localhost:3000 npx tsx e2e/screenshots.ts [route ...]
 *
 * Saves full-page PNGs to e2e/__screens__/<name>-<viewport>.png at 390×844 (iPhone 14) and 1440×900.
 * Scrolls through the page first so scroll-triggered reveals settle before capture.
 */
import { chromium, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "__screens__");
const VIEWPORTS = [
  { name: "mobile", width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
  { name: "desktop", width: 1440, height: 900, deviceScaleFactor: 1, isMobile: false, hasTouch: false },
];
const ROUTES = process.argv.slice(2).length ? process.argv.slice(2) : ["/", "/design"];
const LOCALE = process.env.LOCALE; // en | hi | kn
const REDUCED = process.env.REDUCED === "1";

async function settle(page: Page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 500) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(110);
  }
  await page.waitForTimeout(900);
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(1200);
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"] });
  for (const vp of VIEWPORTS) {
    const ctx = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: vp.deviceScaleFactor,
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
      reducedMotion: REDUCED ? "reduce" : "no-preference",
    });
    if (LOCALE) await ctx.addCookies([{ name: "NEXT_LOCALE", value: LOCALE, url: BASE }]);
    const page = await ctx.newPage();
    page.on("pageerror", (e) => console.error(`[pageerror ${vp.name}]`, e.message));
    page.on("console", (m) => m.type() === "error" && console.error(`[console ${vp.name}]`, m.text()));
    for (const route of ROUTES) {
      const slug = route === "/" ? "home" : route.replace(/^\//, "").replace(/\//g, "_");
      const suffix = [LOCALE, REDUCED ? "reduced" : ""].filter(Boolean).join("-");
      await page.goto(BASE + route, { waitUntil: "networkidle", timeout: 120_000 });
      await page.waitForTimeout(2200);
      // first viewport (hero) before scrolling
      await page.screenshot({ path: join(OUT, `${slug}-${vp.name}${suffix ? `-${suffix}` : ""}-fold.png`) });
      if (process.env.SECTIONS === "1") {
        // viewport shots of each landing section, scrolled into place so scrubbed animations are mid-state
        const ids = await page.$$eval("main section[id]", (els) => els.map((e) => e.id));
        for (const id of ids) {
          await page.evaluate((i) => {
            const el = document.getElementById(i)!;
            window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40);
          }, id);
          await page.waitForTimeout(1600);
          await page.screenshot({ path: join(OUT, `${slug}-${vp.name}-s-${id}.png`) });
        }
      }
      await settle(page);
      const file = join(OUT, `${slug}-${vp.name}${suffix ? `-${suffix}` : ""}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log("saved", file);
    }
    await ctx.close();
  }
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
