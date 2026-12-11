import { chromium, type BrowserContext } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

const baseURL = process.env.BASE_URL ?? "http://localhost:3000";
const output = path.resolve(process.env.OUT ?? "../../docs/visual-compare/team-ui/app");
const previewOnly = process.argv.includes("--preview");
type Role = "mother" | "clinician" | "asha" | "family" | "admin";

async function signIn(context: BrowserContext, role: Role, motherId?: string) {
  const response = await context.request.post("/api/auth/demo", { data: { role, motherId } });
  if (!response.ok()) throw new Error(`Could not start the ${role} session (${response.status()})`);
}

async function run() {
  await mkdir(output, { recursive: true });
  const browser = await chromium.launch({ args: ["--enable-unsafe-swiftshader"] });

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
    const { personas } = await demo.json() as { personas: Array<{ id: string; motherId: string | null }> };
    const motherId = personas.find((persona) => persona.id === "meera")?.motherId;
    if (!motherId) throw new Error("Reset the synthetic demo cohort before capturing it.");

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
    await save("landing-arrival");
    await page.locator("#companion").evaluate((element) => element.scrollIntoView({ behavior: "instant" }));
    await page.waitForTimeout(900);
    await page.getByRole("button", { name: "Show example reply" }).click();
    await save("landing-companion");
    await shot("/signin", "signin", '[data-testid="demo-mother"]');
    if (!previewOnly) {
      await open("/demo");
      await page.getByTestId("demo-day").waitFor();
      await page.frameLocator("iframe").locator('[data-testid="mother-detail"]').waitFor();
      await page.frameLocator("iframe").locator(".skeleton-shimmer").first().waitFor({ state: "hidden" });
      await save("demo");
      await shot("/crisis", "crisis");
    }

    await signIn(context, "mother", motherId);
    await open("/mom");
    await page.locator(".mm-mother-dock").waitFor();
    await page.locator(".team-mother-surface canvas").waitFor();
    await save("mother-home");
    await open("/mom/companion");
    await page.locator("#companion-history").waitFor();
    await page.locator("main canvas").waitFor();
    await page.waitForTimeout(650);
    await save("mother-companion-orb");
    if (!previewOnly) {
      for (const route of ["checkin", "mood", "epds", "weeks", "insights", "garden", "wellness", "journal", "support", "privacy"]) {
        await shot(`/mom/${route}`, `mother-${route}`, ".mm-mother-dock");
      }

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
      await shot("/asha", "asha", '[data-testid="asha-online"]');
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
