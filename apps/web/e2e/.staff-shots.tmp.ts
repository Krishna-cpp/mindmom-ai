import { chromium } from "@playwright/test";
import path from "node:path";
const BASE = "http://localhost:3000";
const OUT = process.env.OUT!;
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  await c.request.post(`${BASE}/api/auth/demo`, { data: { role: "clinician" } });
  const demo = await (await c.request.get(`${BASE}/api/demo`)).json();
  const meera = demo.personas.find((p: { id: string }) => p.id === "meera")?.motherId as string;
  const shot = async (route: string, name: string, fn?: (p: import("@playwright/test").Page) => Promise<void>) => {
    const p = await c.newPage();
    await p.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 120_000 }).catch(() => {});
    await p.waitForTimeout(2000);
    if (fn) await fn(p);
    await p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: false });
    await p.close();
  };
  await shot("/clinic", "clinic-queue-d");
  await shot(`/clinic/m/${meera}`, "clinic-detail-d");
  await shot(`/clinic/m/${meera}`, "clinic-detail-d2", async (p) => {
    await p.locator("[data-testid=details] summary").click();
    await p.locator("[data-testid=mother-detail] .overflow-y-auto").first().evaluate((el) => el.scrollTo(0, 900));
    await p.waitForTimeout(500);
  });
  await shot("/clinic/cohort", "clinic-cohort-d");
  await shot("/demo", "demo-d", async (p) => { await p.waitForTimeout(3000); });
  await b.close();
})();
