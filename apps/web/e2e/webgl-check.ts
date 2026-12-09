/** Verifies the shared scene mounts a WebGL2 canvas on `/` with no console errors. npx tsx e2e/webgl-check.ts */
import { chromium } from "@playwright/test";
(async () => {
  const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs: string[] = [];
  p.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errs.push(m.text() + " @ " + (m.location().url ?? "")));
  p.on("pageerror", (e) => errs.push(String(e)));
  await p.goto((process.env.BASE_URL ?? "http://localhost:3000") + "/", { waitUntil: "load" });
  await p.waitForTimeout(5000);
  const info = await p.evaluate(() => {
    const c = document.querySelector("canvas");
    return { canvas: !!c, w: c?.width, h: c?.height, opacity: c ? getComputedStyle(c).opacity : null, webgl2: !!document.createElement("canvas").getContext("webgl2") };
  });
  console.log(JSON.stringify({ ...info, errors: errs.slice(0, 5) }));
  await p.screenshot({ path: process.env.OUT ?? "webgl.png" });
  await b.close();
})();
