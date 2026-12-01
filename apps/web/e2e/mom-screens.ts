/**
 * Visual QA for the mother app (/mom) at 390×844 (iPhone 14).
 *
 *   BASE_URL=http://localhost:3000 npx tsx e2e/mom-screens.ts
 *
 * Walks the real flow — onboarding (creates a mother through the UI), voice check-in (Chromium's
 * fake microphone), text check-in, weekly EPDS, Saathi chat, Your weeks, Privacy, Hindi/Kannada,
 * a demo persona with real history, then "Delete my data". Saves e2e/__screens__/mom-*.png.
 */
import { chromium, type BrowserContext, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { join } from "node:path";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const OUT = join(__dirname, "__screens__");
const ONLY = process.env.ONLY?.split(",");

async function shot(page: Page, name: string, fullPage = false) {
  if (ONLY && !ONLY.some((o) => name.includes(o))) return;
  await page.waitForTimeout(900); // let springs and the orb settle
  await page.screenshot({ path: join(OUT, `mom-${name}.png`), fullPage });
  console.log("  ✓", name);
}

async function newContext(browser: Awaited<ReturnType<typeof chromium.launch>>, locale = "en"): Promise<BrowserContext> {
  const ctx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
    permissions: ["microphone"],
    timezoneId: "Asia/Kolkata",
  });
  await ctx.addCookies([{ name: "NEXT_LOCALE", value: locale, url: BASE }]);
  return ctx;
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({
    args: ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist", "--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"],
  });

  // ---------- Onboarding ----------
  const ctx = await newContext(browser);
  const page = await ctx.newPage();
  page.setDefaultTimeout(120_000);
  await page.goto(`${BASE}/mom`, { waitUntil: "networkidle" });
  await page.getByTestId("lang-en").waitFor();
  await shot(page, "01-language");
  await page.getByTestId("lang-continue").click();
  await shot(page, "02-welcome");
  await page.getByTestId("ob-begin").click();
  await shot(page, "03-about");
  await page.getByTestId("ob-about-next").click();
  await page.locator("#ob-name").fill("Asha");
  const baby = new Date(Date.now() - 38 * 86_400_000).toISOString().slice(0, 10);
  await page.locator("#ob-baby").fill(baby);
  await shot(page, "04-profile");
  await page.getByTestId("ob-profile-next").click();
  await page.getByRole("radio", { name: "25–29" }).click();
  await page.getByRole("radio", { name: /Short messages/ }).click();
  await shot(page, "05-you");
  await page.getByTestId("ob-you-next").click();
  await page.getByTestId("consent-voiceFeatures").getByRole("button", { name: /What/ }).click();
  await shot(page, "06-consent");
  await shot(page, "06-consent-full", true);
  await page.getByTestId("ob-create").click();
  await page.getByTestId("ob-first-checkin").waitFor();
  await shot(page, "07-ready");
  await page.getByRole("button", { name: "Go to Today" }).click();
  await page.getByTestId("home-checkin").waitFor();
  await shot(page, "08-home");
  await shot(page, "08-home-full", true);

  // ---------- Voice check-in (fake mic) ----------
  await page.getByTestId("home-checkin").click();
  await page.getByTestId("voice-start").waitFor();
  await shot(page, "09-checkin-voice");
  await page.getByTestId("voice-start").click();
  await page.getByTestId("voice-stop").waitFor();
  await page.waitForTimeout(4000);
  await shot(page, "10-checkin-recording");
  await page.getByTestId("voice-stop").click();
  await page.getByTestId("kept-continue").waitFor();
  await shot(page, "11-checkin-kept");
  await page.getByTestId("kept-continue").click();
  await page.getByTestId("rate-mood").getByRole("radio").nth(2).click();
  await page.getByTestId("rate-sleep").getByRole("radio").nth(1).click();
  await page.getByTestId("rate-energy").getByRole("radio").nth(2).click();
  await shot(page, "12-checkin-rate");
  await page.getByTestId("checkin-submit").click();
  await page.getByTestId("checkin-done").waitFor();
  await shot(page, "13-checkin-done");

  // ---------- Text check-in ----------
  await page.goto(`${BASE}/mom/checkin`);
  await page.getByRole("radio", { name: /Write/ }).click();
  await page.getByTestId("journal").fill("Baby fed three times last night. I'm tired but my mother came over and cooked.");
  await shot(page, "14-checkin-text");

  // ---------- EPDS ----------
  await page.goto(`${BASE}/mom/epds`);
  await page.getByTestId("epds-start").waitFor();
  await shot(page, "15-epds-intro");
  await page.getByTestId("epds-start").click();
  for (let i = 0; i < 10; i++) {
    await page.getByTestId("epds-question").waitFor();
    if (i === 0) await shot(page, "16-epds-q1");
    const opts = page.getByRole("radiogroup").getByRole("radio");
    if (i === 9) {
      await shot(page, "17-epds-q10");
      await page.getByRole("radio", { name: "Never", exact: true }).click();
    } else await opts.nth(i % 2).click();
    await page.waitForTimeout(500);
  }
  await page.getByTestId("epds-submit").waitFor();
  await shot(page, "18-epds-review");
  await page.getByTestId("epds-submit").click();
  await page.getByTestId("epds-done").waitFor();
  await shot(page, "19-epds-done");

  // ---------- Chat ----------
  await page.goto(`${BASE}/mom/chat`);
  await page.getByTestId("chat-input").waitFor();
  await shot(page, "20-chat");
  await page.getByTestId("chat-input").fill("The baby cried most of the evening and I feel so tired");
  await page.keyboard.press("Enter");
  await page.waitForTimeout(400);
  await shot(page, "21-chat-typing");
  await page.locator("[role=log] >> text=/./").last().waitFor();
  await page.waitForTimeout(3500);
  await shot(page, "22-chat-reply");

  // ---------- Weeks (new mother) ----------
  await page.goto(`${BASE}/mom/weeks`);
  await page.waitForLoadState("networkidle");
  await shot(page, "23-weeks-new", true);

  // ---------- Privacy ----------
  await page.goto(`${BASE}/mom/privacy`);
  await page.getByTestId("left-panel").waitFor();
  await shot(page, "24-privacy");
  await page.getByTestId("raw-toggle").click();
  await shot(page, "25-privacy-full", true);
  await page.getByTestId("wearable-sample").click();
  await page.getByTestId("wearable").scrollIntoViewIfNeeded();
  await shot(page, "26-privacy-wearable");
  await page.getByTestId("delete-open").click();
  await page.getByTestId("delete-confirm").waitFor();
  await shot(page, "27-privacy-delete-sheet");
  await page.getByTestId("delete-confirm").click();
  await page.getByTestId("goodbye").waitFor();
  await shot(page, "28-goodbye");
  await ctx.close();

  // ---------- Demo persona with real history ----------
  const pctx = await newContext(browser);
  const p = await pctx.newPage();
  p.setDefaultTimeout(180_000);
  const demo = await (await p.request.get(`${BASE}/api/demo`)).json();
  let persona = demo.personas?.find((x: { id: string }) => x.id === "ananya");
  if (persona && !persona.motherId) {
    await p.request.post(`${BASE}/api/demo`, { data: { action: "reset" } });
    persona = (await (await p.request.get(`${BASE}/api/demo`)).json()).personas.find((x: { id: string }) => x.id === "ananya");
  }
  if (persona?.motherId) {
    await p.request.post(`${BASE}/api/demo`, { data: { action: "replay", persona: "ananya", day: persona.totalDays - 1 } });
    await p.request.post(`${BASE}/api/auth/demo`, { data: { role: "mother", motherId: persona.motherId } });
    await p.goto(`${BASE}/mom`);
    await p.evaluate((id) => localStorage.setItem("mm_mother_id", id), persona.motherId);
    await p.goto(`${BASE}/mom`, { waitUntil: "networkidle" });
    await p.getByTestId("home-checkin").waitFor();
    await shot(p, "29-persona-home");
    await p.goto(`${BASE}/mom/weeks`, { waitUntil: "networkidle" });
    await p.getByTestId("chart-mood").waitFor();
    await p.waitForTimeout(1500);
    await shot(p, "30-persona-weeks");
    await shot(p, "30-persona-weeks-full", true);

    // ---------- Hindi / Kannada ----------
    for (const loc of ["hi", "kn"] as const) {
      await pctx.addCookies([{ name: "NEXT_LOCALE", value: loc, url: BASE }]);
      await p.goto(`${BASE}/mom`, { waitUntil: "networkidle" });
      await p.getByTestId("home-checkin").waitFor();
      await shot(p, `31-${loc}-home`);
      await p.goto(`${BASE}/mom/epds`);
      await p.getByTestId("epds-start").click();
      await p.getByTestId("epds-question").waitFor();
      await shot(p, `32-${loc}-epds`);
      await p.goto(`${BASE}/mom/checkin`);
      await p.getByTestId("voice-start").waitFor();
      await shot(p, `33-${loc}-checkin`);
    }
    await pctx.addCookies([{ name: "NEXT_LOCALE", value: "en", url: BASE }]);
  } else console.log("  (demo personas unavailable — skipped persona screens)");

  await p.goto(`${BASE}/crisis`); // no ?from=button: do not raise a real alert for the persona
  await shot(p, "34-crisis");
  await pctx.close();
  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
