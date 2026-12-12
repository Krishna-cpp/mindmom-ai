/**
 * Route consistency sweep: screenshot every route at 1440×900 (plus 390×844 for mother and ASHA screens).
 *   BASE_URL=http://localhost:3001 OUT=../../docs/visual-compare/archive/after [ONLY=mom,asha] npx tsx e2e/sweep-shots.ts
 * Groups: public, mom, clinic, asha, family, admin, demo. Reduced motion, so captures are settled and repeatable.
 */
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import path from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3001";
const OUT = process.env.OUT ?? path.join(__dirname, "__screens__", "sweep");
mkdirSync(OUT, { recursive: true });
const ONLY = process.env.ONLY?.split(",");
const D = { width: 1440, height: 900 };
const M = { width: 390, height: 844 };
type Role = "mother" | "clinician" | "asha" | "family" | "admin";

async function ctx(b: Browser, vp: typeof D, role?: Role, motherId?: string): Promise<BrowserContext> {
  const c = await b.newContext({ viewport: vp, reducedMotion: "reduce" });
  if (role) await c.request.post(`${BASE}/api/auth/demo`, { data: { role, motherId: role === "mother" ? motherId : undefined, name: role === "asha" ? "Sunita" : undefined } });
  if (role === "mother" && motherId) await c.addInitScript((id) => localStorage.setItem("mm_mother_id", id), motherId);
  return c;
}
async function open(c: BrowserContext, route: string): Promise<Page> {
  const p = await c.newPage();
  await p.goto(`${BASE}${route}`, { waitUntil: "networkidle", timeout: 120_000 }).catch(() => {});
  await p.waitForTimeout(1200);
  return p;
}
const snap = (p: Page, name: string, full = false) => p.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full });
const run = (g: string) => !ONLY || ONLY.includes(g);

(async () => {
  const b = await chromium.launch();
  const demo = await (await fetch(`${BASE}/api/demo`)).json();
  const meera: string = demo.personas.find((p: { id: string }) => p.id === "meera").motherId;

  if (run("public")) {
    const c = await ctx(b, D);
    for (const [r, n] of [["/", "landing"], ["/signin", "signin"], ["/crisis", "crisis"], ["/no-such-page", "404"], ["/clinic/login", "clinic-login"]] as const) await snap(await open(c, r), n);
    await c.close();
    const cm = await ctx(b, M);
    for (const [r, n] of [["/", "landing"], ["/crisis", "crisis"]] as const) await snap(await open(cm, r), `${n}-390`);
    await cm.close();
  }

  if (run("mom")) {
    const routes = ["/mom", "/mom/companion", "/mom/checkin", "/mom/epds", "/mom/mood", "/mom/insights", "/mom/garden", "/mom/wellness", "/mom/journal", "/mom/support", "/mom/privacy"];
    for (const [vp, sfx] of [[D, ""], [M, "-390"]] as const) {
      const c = await ctx(b, vp, "mother", meera);
      for (const r of routes) await snap(await open(c, r), `mom-${r.split("/")[2] ?? "home"}${sfx}`);
      await c.close();
      const fresh = await ctx(b, vp); // no mother yet → onboarding
      await snap(await open(fresh, "/mom"), `mom-onboarding${sfx}`);
      await fresh.close();
    }
  }

  if (run("clinic")) {
    const c = await ctx(b, D, "clinician");
    for (const [r, n] of [["/clinic", "clinic-queue"], ["/clinic/mothers", "clinic-mothers"], ["/clinic/appointments", "clinic-appointments"], ["/clinic/cohort", "clinic-cohort"], ["/clinic/audit", "clinic-audit"]] as const) await snap(await open(c, r), n);
    const p = await open(c, `/clinic/m/${meera}`);
    await snap(p, "clinic-mother");
    const det = p.getByTestId("details");
    if (await det.count()) {
      await det.locator("summary").click();
      await p.waitForTimeout(800);
      await det.scrollIntoViewIfNeeded();
      await snap(p, "clinic-mother-details");
    }
    await c.close();
  }

  if (run("asha")) {
    // one assigned mother with PIN 2468, enrolled through the real API with the ASHA cookie (as e2e/asha.spec.ts does)
    {
      const c = await ctx(b, D, "asha");
      const list = await c.request.get(`${BASE}/api/asha/mothers`).then((r) => (r.ok() ? r.json() : null)).catch(() => null);
      if (!list || !(Array.isArray(list) ? list.length : list.mothers?.length)) {
        const consent = { questionnaire: true, textJournal: true, voiceFeatures: true, transcripts: false, wearable: false, shareSnippets: true, research: false, trustedContact: false };
        const r = await c.request.post(`${BASE}/api/mothers`, {
          data: { displayName: "Kavya", locale: "hi", ageBand: "25-29", region: "rural", literacyProxy: "low", deliveryDate: new Date(Date.now() - 14 * 864e5).toISOString().slice(0, 10), pin: "2468", consent, enrolledBy: "asha" },
        });
        console.log("asha enrol", r.status());
      }
      await c.close();
    }
    for (const [vp, sfx] of [[D, ""], [M, "-390"]] as const) {
      const c = await ctx(b, vp, "asha");
      const p = await open(c, "/asha");
      await p.getByTestId("asha-mother").first().waitFor({ timeout: 60_000 }).catch(() => {});
      await snap(p, `asha-home${sfx}`);
      await p.getByTestId("asha-tasks").first().click().catch(() => {});
      await p.waitForTimeout(800);
      await snap(p, `asha-tasks${sfx}`);
      await p.goto(`${BASE}/asha`, { waitUntil: "networkidle" }).catch(() => {});
      await p.getByText(/enrol/i).first().click().catch(() => {});
      await p.waitForTimeout(600);
      await snap(p, `asha-enrol${sfx}`);
      await p.goto(`${BASE}/asha`, { waitUntil: "networkidle" }).catch(() => {});
      await p.getByTestId("asha-mother").first().click().catch(() => {});
      await p.waitForTimeout(400);
      await p.getByTestId("pin-2").click().catch(() => {});
      await snap(p, `asha-pin${sfx}`);
      for (const d of "468") await p.getByTestId(`pin-${d}`).click().catch(() => {});
      await p.waitForTimeout(800);
      await snap(p, `asha-mother${sfx}`);
      await p.getByTestId("asha-start-checkin").click().catch(() => {});
      await p.waitForTimeout(600);
      await snap(p, `asha-checkin${sfx}`, true);
      await c.close();
    }
  }

  if (run("family")) {
    const c = await ctx(b, D, "family");
    await snap(await open(c, "/family"), "family");
    await c.close();
  }
  if (run("admin")) {
    const c = await ctx(b, D, "admin");
    await snap(await open(c, "/admin"), "admin");
    await c.close();
  }

  if (run("demo")) {
    const c = await ctx(b, D);
    const p = await open(c, "/demo");
    await p.getByTestId("demo-day").waitFor({ timeout: 120_000 });
    const gotoDay = async (d: number) => {
      await p.getByRole("slider").first().fill(String(d)).catch(() => {});
      await p.waitForFunction((x) => document.querySelector('[data-testid="demo-day"]')?.textContent?.includes(String(x)), d, { timeout: 60_000 }).catch(() => {});
      await p.waitForTimeout(1500);
    };
    for (const persona of ["Ananya", "Meera", "Lakshmi"]) {
      await p.getByRole("radio", { name: new RegExp(persona) }).click();
      await p.waitForTimeout(800);
      for (const [d, judge] of [[1, false], [1, true], [42, false], [42, true]] as const) {
        const sw = p.getByRole("switch").first();
        if ((await sw.getAttribute("aria-checked")) !== String(judge)) await sw.click();
        await gotoDay(d);
        await snap(p, `demo-${persona.toLowerCase()}-d${d}${judge ? "-judge" : ""}`);
      }
    }
    await c.close();
  }

  await b.close();
  console.log("done →", OUT);
})();
