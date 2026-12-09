/**
 * Regenerates public/images/orb-still-{480,1200}.{avif,webp}: a still frame of the REAL WebGL ribbon orb (idle, ?hq=1)
 * used as the fallback under the live canvas, so the page looks the same before WebGL loads.
 *   BASE_URL=http://localhost:3000 npx tsx e2e/orb-still.ts      (production server running, demo seeded)
 * The orb is rendered over pure black at 1200×1200 (800 CSS px × DPR 1.5, the scene's DPR cap), then black is turned
 * into transparency: alpha = brightest channel, colour = rgb / alpha. That exactly inverts the additive glow, so the
 * still composites over any dark background like the live canvas does.
 */
import { chromium } from "@playwright/test";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// sharp ships with Next.js (not a direct dependency), so resolve it through next's own node_modules.
interface SharpPipeline {
  removeAlpha(): SharpPipeline;
  raw(): SharpPipeline;
  toBuffer(opts: { resolveWithObject: true }): Promise<{ data: Buffer; info: { width: number; height: number } }>;
  clone(): SharpPipeline;
  resize(opts: { width: number }): SharpPipeline;
  avif(opts: { quality: number; effort: number }): SharpPipeline;
  webp(opts: { quality: number; alphaQuality: number }): SharpPipeline;
  toFile(file: string): Promise<unknown>;
}
type Sharp = (input: Buffer, opts?: { raw: { width: number; height: number; channels: number } }) => SharpPipeline;
const sharp = require(require.resolve("sharp", { paths: [path.dirname(require.resolve("next/package.json"))] })) as Sharp;

const B = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = path.resolve(__dirname, "../public/images");

(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const ctx = await b.newContext({ viewport: { width: 800, height: 800 }, deviceScaleFactor: 1.5 });
  const p = await ctx.newPage();
  const demo = await (await fetch(`${B}/api/demo`)).json();
  const meera = demo.personas.find((x: { id: string }) => x.id === "meera").motherId;
  await p.request.post(`${B}/api/auth/demo`, { data: { role: "mother", motherId: meera } });
  await p.addInitScript((id) => localStorage.setItem("mm_mother_id", id), meera);
  await p.goto(`${B}/mom/companion?hq=1`, { waitUntil: "load" });
  await p.waitForTimeout(3000);
  for (let i = 0; i < 20 && !(await p.locator("canvas").count()); i++) {
    await p.keyboard.press("Shift");
    await p.waitForTimeout(1500);
  }
  // only the canvas, full 800×800, on black
  await p.addStyleTag({
    content: `html,body{background:#000!important} body *{visibility:hidden!important}
      canvas{visibility:visible!important;position:fixed!important;left:0!important;top:0!important;width:800px!important;height:800px!important;opacity:1!important;z-index:2147483647!important}`,
  });
  await p.waitForTimeout(9000);
  const png = await p.screenshot({ clip: { x: 0, y: 0, width: 800, height: 800 }, timeout: 120_000 });
  await b.close();

  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const out = Buffer.alloc(info.width * info.height * 4);
  for (let i = 0, j = 0; i < data.length; i += 3, j += 4) {
    const r = data[i]!, g = data[i + 1]!, bl = data[i + 2]!;
    const a = Math.max(r, g, bl);
    out[j + 3] = a;
    if (a) {
      out[j] = Math.round((r * 255) / a);
      out[j + 1] = Math.round((g * 255) / a);
      out[j + 2] = Math.round((bl * 255) / a);
    }
  }
  const img = sharp(out, { raw: { width: info.width, height: info.height, channels: 4 } });
  for (const w of [1200, 480]) {
    const s = img.clone().resize({ width: w });
    await s.clone().avif({ quality: 42, effort: 6 }).toFile(`${OUT}/orb-still-${w}.avif`);
    await s.clone().webp({ quality: 44, alphaQuality: 55 }).toFile(`${OUT}/orb-still-${w}.webp`);
  }
  console.log(`orb still ${info.width}×${info.height} written`);
})();
