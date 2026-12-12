import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const baseURL = process.env.BASE_URL ?? "http://localhost:3000";
const out = path.resolve(process.env.OUT ?? "../../docs/visual-compare/final");
const sizes = [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
] as const;
type Role = "mother" | "clinician" | "asha" | "family" | "admin";

async function authenticate(context: BrowserContext, role: Role, motherId?: string) {
  const response = await context.request.post(`${baseURL}/api/auth/demo`, { data: { role, motherId, name: role === "asha" ? "Sunita" : undefined } });
  if (!response.ok()) throw new Error(`${role} auth failed: ${response.status()}`);
  if (role === "mother" && motherId) await context.addInitScript((id) => localStorage.setItem("mm_mother_id", id), motherId);
}

async function capture(page: Page, route: string, dir: string, file: string) {
  const response = await page.goto(`${baseURL}${route}`, { waitUntil: "domcontentloaded", timeout: 60_000 });
  if (!response || response.status() >= 400) throw new Error(`${route} returned ${response?.status() ?? "no response"}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1_200);
  if (route === "/mom/insights") {
    try { await page.getByText("7 days", { exact: true }).waitFor({ timeout: 10_000 }); }
    catch (error) { console.error("insights content at capture:", await page.locator("main").innerText()); throw error; }
  }
  await page.screenshot({ path: path.join(dir, `${file}.png`), animations: "disabled", timeout: 30_000 });
  console.log(`${file}: ${response.status()}`);
}

async function main() {
  const demoResponse = await fetch(`${baseURL}/api/demo`);
  if (!demoResponse.ok) throw new Error(`demo data unavailable: ${demoResponse.status}`);
  const { personas } = await demoResponse.json() as { personas: { id: string; motherId: string }[] };
  const motherId = personas.find(({ id }) => id === "meera")?.motherId;
  if (!motherId) throw new Error("Meera is missing; reset the demo before capture.");
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });
  try {
    for (const [size, viewport] of sizes) {
      const dir = path.join(out, size);
      await mkdir(dir, { recursive: true });
      const captureContext = async (role?: Role) => {
        const context = await browser.newContext({ viewport, reducedMotion: "reduce", deviceScaleFactor: 1 });
        if (role) await authenticate(context, role, role === "mother" ? motherId : undefined);
        return context;
      };
      const run = async (role: Role | undefined, routes: [string, string][]) => {
        if (role === "mother") {
          for (const [route, file] of routes) {
            const context = await captureContext(role);
            const page = await context.newPage();
            page.on("pageerror", (error) => console.error(`[pageerror ${size} ${role}] ${error.message}`));
            try { await capture(page, route, dir, file); }
            finally { await context.close(); }
          }
          return;
        }
        const context = await captureContext(role);
        const page = await context.newPage();
        page.on("pageerror", (error) => console.error(`[pageerror ${size} ${role ?? "public"}] ${error.message}`));
        try {
          for (const [route, file] of routes) await capture(page, route, dir, file);
        } finally { await context.close(); }
      };
      await run(undefined, [["/", "landing"], ["/signin", "signin"], ["/crisis", "crisis"], ["/evidence", "evidence"], ["/how-it-works", "how-it-works"], ["/status", "status"]]);
      await run("mother", [["/mom", "mom-home"], ...["chat", "checkin", "companion", "epds", "garden", "insights", "journal", "mood", "privacy", "support", "weeks", "wellness", "goodbye"].map((p) => [`/mom/${p}`, `mom-${p}`] as [string, string])]);
      await run("clinician", [["/clinic", "clinic-queue"], ["/clinic/login", "clinic-login"], ["/clinic/mothers", "clinic-mothers"], [`/clinic/m/${motherId}`, "clinic-meera"], ["/clinic/appointments", "clinic-appointments"], ["/clinic/cohort", "clinic-cohort"], ["/clinic/audit", "clinic-audit"], ["/demo", "demo"]]);
      await run("asha", [["/asha", "asha"]]);
      await run("family", [["/family", "family"]]);
      await run("admin", [["/admin", "admin"], ["/admin/audit", "admin-audit"]]);
    }
    // The tour intentionally replays real demo records from day 1. Capture it last so it
    // cannot rewind Meera's seeded history before the /mom/insights screenshots.
    for (const [size, viewport] of sizes) {
      const context = await browser.newContext({ viewport, reducedMotion: "reduce", deviceScaleFactor: 1 });
      try { await capture(await context.newPage(), "/demo/tour", path.join(out, size), "judge-tour"); }
      finally { await context.close(); }
    }
    const reviewDir = path.join(out, "review");
    await mkdir(reviewDir, { recursive: true });
    const review = await browser.newContext({ viewport: { width: 1568, height: 655 }, reducedMotion: "reduce" });
    try {
      const page = await review.newPage();
      await page.goto(`${baseURL}/#companion`, { waitUntil: "domcontentloaded" });
      await page.locator("#companion").scrollIntoViewIfNeeded();
      const heading = await page.locator(".team-conversation-copy h2").evaluate((element) => ({
        heading: element.getBoundingClientRect().toJSON(), card: element.parentElement!.getBoundingClientRect().toJSON(),
      }));
      if (heading.heading.left < heading.card.left || heading.heading.right > heading.card.right + 1) throw new Error("The conversation heading overflows its glass card at 1568×655.");
      await page.screenshot({ path: path.join(reviewDir, "landing-conversation-1568x655.png"), animations: "disabled" });
      await page.locator(".pop-footer").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(reviewDir, "landing-footer-1568x655.png"), animations: "disabled" });
      console.log("landing review 1568x655: heading fits; footer captured");
    } finally { await review.close(); }
  } finally { await browser.close(); }
}

main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
