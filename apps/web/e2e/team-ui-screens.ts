import { chromium, type BrowserContext } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { milestones, type DemoPersona } from "../components/demo/types";

const baseURL = process.env.BASE_URL ?? "http://localhost:3000";
const deck = process.argv.includes("--deck");
const output = path.resolve(process.env.OUT ?? (deck ? "../../deck/screens" : "../../docs/visual-compare/team-ui/app"));
const previewOnly = deck || process.argv.includes("--preview");
type Role = "mother" | "clinician" | "asha" | "family" | "admin";

async function signIn(context: BrowserContext, role: Role, motherId?: string) {
  const response = await context.request.post("/api/auth/demo", {
    data: { role, motherId, name: role === "asha" ? "Sunita" : undefined },
  });
  if (!response.ok()) throw new Error(`Could not start the ${role} session (${response.status()})`);
}

async function run() {
  await mkdir(output, { recursive: true });
  const gpuArgs = process.platform === "win32" && process.env.CAPTURE_HARDWARE === "1"
    ? ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"]
    : ["--enable-unsafe-swiftshader"];
  const browser = await chromium.launch({ args: gpuArgs });

  try {
    const context = await browser.newContext({ baseURL, viewport: { width: 1440, height: 900 } });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && /WebGLProgram|shader error/i.test(message.text())) errors.push(message.text());
    });
    const demo = await context.request.get("/api/demo");
    if (!demo.ok()) throw new Error(`Demo data unavailable (${demo.status()})`);
    const { personas } = await demo.json() as { personas: DemoPersona[] };
    const meera = personas.find((persona) => persona.id === "meera");
    const motherId = meera?.motherId;
    if (!motherId || !meera) throw new Error("Reset the synthetic demo cohort before capturing it.");

    const open = async (route: string) => {
      const response = await page.goto(route, { waitUntil: "domcontentloaded" });
      if (!response?.ok()) throw new Error(`${route} returned ${response?.status()}`);
      await page.evaluate(() => document.fonts.ready);
    };

    const save = async (name: string) => {
      if (errors.length) throw new Error(errors.join("\n"));
      await page.screenshot({ animations: "disabled", path: path.join(output, `${name}.png`), timeout: 30_000 });
      console.log(name);
    };

    const shot = async (route: string, name: string, selector?: string) => {
      await open(route);
      if (selector) await page.locator(selector).first().waitFor();
      if (route.startsWith("/clinic/") || route === "/clinic" || route === "/admin/audit") {
        await page.locator(".skeleton-shimmer").first().waitFor({ state: "hidden" });
      }
      await save(name);
    };

    await open("/");
    await page.locator("html.sc-ready").waitFor();
    await page.locator(".landing-root canvas").waitFor();
    await page.waitForTimeout(650);
    await save(deck ? "landing" : "landing-arrival");
    if (!deck) {
      await page.locator("#companion").evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
      await page.waitForTimeout(900);
      await page.getByRole("button", { name: "Show example reply" }).click();
      await save("landing-companion");
      await shot("/signin", "signin", '[data-testid="demo-mother"]');
    }
    if (!previewOnly) {
      await shot("/mom", "mother-onboarding", "h1");
      await shot("/clinic/login", "clinic-login", '[data-testid="login-submit"]');
      const missing = await page.goto("/visual-check-missing");
      if (missing?.status() !== 404) throw new Error("Expected the custom 404 page");
      await save("404");
      await open("/demo");
      await page.getByTestId("demo-day").waitFor();
      await page.frameLocator("iframe").locator('[data-testid="mother-detail"]').waitFor();
      await page.frameLocator("iframe").locator(".skeleton-shimmer").first().waitFor({ state: "hidden" });
      await save("demo");
      await shot("/crisis", "crisis");
      await shot("/evidence", "evidence", "h1");
      await shot("/how-it-works", "how-it-works", "h1");
      await shot("/status", "status", "h1");
    }

    await signIn(context, "mother", motherId);
    if (!deck) {
      await open("/mom");
      await page.locator(".mm-mother-dock").waitFor();
      await page.waitForTimeout(500);
      await save("mother-home");
    }
    await open("/mom/companion");
    await page.locator("#companion-history").waitFor();
    await page.locator("main canvas").waitFor();
    await page.waitForTimeout(650);
    await save(deck ? "companion" : "mother-companion-orb");
    if (deck) {
      const flagDay = milestones(meera).firstElevated;
      const flagScore = meera.days.find((entry) => entry.day === flagDay)?.score;
      if (flagDay == null || !flagScore) throw new Error("The demo persona has no elevated flag");
      await open("/demo");
      await page.getByTestId("demo-day").waitFor();
      const replay = page.waitForResponse((response) =>
        response.url().endsWith("/api/demo") &&
        response.request().method() === "POST" &&
        response.request().postDataJSON()?.day === flagDay,
      );
      await page.getByRole("slider").fill(String(flagDay));
      if (!(await replay).ok()) throw new Error("Meera's early replay failed");
      await page.getByRole("switch", { name: "Judge mode" }).click();
      const clinic = page.frameLocator("iframe");
      const probability = `${Math.round(flagScore.probability * 100)}%`;
      await clinic.getByTestId("risk-card").getByText(probability, { exact: true }).waitFor();
      await clinic.getByTestId("why-flagged").waitFor();
      await save("meera-day27");
      await open(`/clinic/m/${motherId}`);
      const reasons = page.getByTestId("why-flagged");
      await reasons.waitFor();
      await reasons.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await save("why-flagged");
      await shot("/evidence", "evidence", 'table[aria-label], h1');
      return;
    }
    if (!previewOnly) {
      for (const route of ["checkin", "mood", "epds", "weeks", "insights", "garden", "wellness", "journal", "support", "privacy"]) {
        await shot(`/mom/${route}`, `mother-${route}`, ".mm-mother-dock");
      }
      await shot("/mom/goodbye", "mother-goodbye", '[data-testid="goodbye"]');

      await signIn(context, "clinician");
      for (const [route, name] of [
        ["/clinic", "queue"],
        ["/clinic/mothers", "mothers"],
        [`/clinic/m/${motherId}`, "mother"],
        ["/clinic/appointments", "appointments"],
        ["/clinic/cohort", "cohort"],
        ["/clinic/audit", "audit"],
      ]) await shot(route!, `clinic-${name}`, "aside[aria-label]");
      await signIn(context, "asha");
      await shot("/asha", "asha", '[data-testid="asha-mother"]');
      await page.getByTestId("asha-mother").filter({ hasText: "Meera" }).click();
      await page.getByTestId("asha-start-checkin").waitFor();
      await save("asha-mother");
      await page.getByTestId("asha-start-checkin").click();
      await page.getByTestId("asha-submit-checkin").waitFor();
      await save("asha-checkin");
      await signIn(context, "family");
      await shot("/family", "family", '[data-testid="family-requests"]');
      await signIn(context, "admin");
      await shot("/admin", "admin");
      await shot("/admin/audit", "admin-audit", "aside[aria-label]");
    }

    const mobile = await browser.newContext({
      baseURL,
      viewport: { width: 390, height: 844 },
      hasTouch: true,
    });
    const mobilePage = await mobile.newPage();
    await mobilePage.goto("/");
    await mobilePage.locator("html.sc-ready").waitFor();
    await mobilePage.locator(".landing-root canvas").waitFor();
    const overflow = await mobilePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (overflow > 1) throw new Error(`Mobile landing overflows by ${overflow}px`);
    await mobilePage.screenshot({ path: path.join(output, "landing-mobile.png") });
  } finally {
    await browser.close();
  }
}

run().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
