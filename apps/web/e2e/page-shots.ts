/**
 * 1440x900 screenshots of the main pages for visual before/after review (WebGL live via software GL).
 *   OUT=<dir> PREFIX=before [ONLY=landing,mom] npx tsx e2e/page-shots.ts
 */
import { chromium } from "@playwright/test";

const B = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = process.env.OUT ?? ".";
const PREFIX = process.env.PREFIX ?? "shot";

type Shot = { name: string; path: string; role?: "mother" | "clinician" | "family"; scene?: boolean; scrollTo?: string };
const SHOTS: Shot[] = [
  { name: "landing", path: "/?hq=1", scene: true },
  { name: "landing-why", path: "/", scrollTo: "#why" },
  { name: "landing-companion", path: "/", scrollTo: "section:nth-of-type(4)" },
  { name: "landing-privacy", path: "/", scrollTo: "#privacy" },
  { name: "landing-roles", path: "/?hq=1", scrollTo: "[data-theme='clinic']" },
  { name: "signin", path: "/signin" },
  { name: "mom", path: "/mom", role: "mother" },
  { name: "companion", path: "/mom/companion?hq=1", role: "mother", scene: true },
  { name: "family", path: "/family", role: "family" },
  { name: "clinic", path: "/clinic", role: "clinician" },
];

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const demo = await (await fetch(`${B}/api/demo`)).json();
  const meera = demo.personas.find((p: { id: string }) => p.id === "meera").motherId;
  const only = process.env.ONLY?.split(",");
  for (const s of SHOTS.filter((x) => !only || only.includes(x.name))) {
    const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
    const p = await ctx.newPage();
    if (s.role) {
      await p.request.post(`${B}/api/auth/demo`, { data: { role: s.role, motherId: s.role === "mother" ? meera : undefined } });
      await p.addInitScript((id) => localStorage.setItem("mm_mother_id", id), meera);
    }
    await p.goto(B + s.path, { waitUntil: "load", timeout: 90_000 });
    await p.waitForTimeout(3000);
    if (s.scene) {
      for (let i = 0; i < 20 && !(await p.locator("canvas").count()); i++) {
        await p.keyboard.press("Shift");
        await p.waitForTimeout(1500);
      }
      await p.waitForTimeout(6000);
    }
    if (s.scrollTo) {
      await p.evaluate((sel) => document.querySelector(sel)?.scrollIntoView({ block: "start" }), s.scrollTo);
      await p.waitForTimeout(2500);
    }
    await p.screenshot({ path: `${OUT}/${PREFIX}-${s.name}.png`, timeout: 120_000 });
    console.log("shot", s.name);
    await ctx.close();
  }
  await b.close();
})();
