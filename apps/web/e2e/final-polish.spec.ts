import { expect, test, type Page } from "@playwright/test";

async function demoLogin(page: Page, role: string, motherId?: string) {
  const response = await page.evaluate(async ({ role, motherId }) => {
    const r = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ role, motherId, name: role === "asha" ? "Sunita" : undefined }),
    });
    return r.status;
  }, { role, motherId });
  expect(response).toBe(200);
}

async function expectNoDuplicateSuffix(page: Page, route: string) {
  await page.goto(route);
  await expect(page).toHaveTitle(/.+/);
  await expect(page).not.toHaveTitle(/MindMom\s*[·|]\s*MindMom/);
}

test("route titles do not duplicate the MindMom suffix", async ({ page }) => {
  await page.goto("/");
  const resetStatus = await page.evaluate(async () => {
    const response = await fetch("/api/demo", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "reset" }) });
    return response.status;
  });
  expect(resetStatus).toBe(200);
  for (const route of ["/signin", "/crisis", "/demo", "/evidence", "/how-it-works", "/status"]) {
    await expectNoDuplicateSuffix(page, route);
  }

  await demoLogin(page, "clinician");
  await expectNoDuplicateSuffix(page, "/clinic");
  await demoLogin(page, "asha");
  await expectNoDuplicateSuffix(page, "/asha");
  await expect(page.getByTestId("asha-mother").filter({ hasText: "Meera" })).toContainText(/Last check-in/i);
  await demoLogin(page, "family");
  await expectNoDuplicateSuffix(page, "/family");
  await expect(page.getByTestId("family-request")).toContainText("Meera asked for your support");
  await expect(page.getByTestId("family-request")).toContainText("Could you help me with the baby for an hour today?");
  await demoLogin(page, "admin");
  await expectNoDuplicateSuffix(page, "/admin");

  const meeraId = await page.evaluate(async () => {
    const r = await fetch("/api/demo", { cache: "no-store" });
    const body = await r.json() as { personas: Array<{ id: string; motherId: string | null }> };
    return body.personas.find((p) => p.id === "meera")?.motherId;
  });
  expect(meeraId).toBeTruthy();
  await demoLogin(page, "mother", meeraId ?? undefined);
  await expectNoDuplicateSuffix(page, "/mom");
});

test("tier badges pass AA in the clinic, demo detail and ASHA role contexts", async ({ page }) => {
  await page.goto("/signin");
  await demoLogin(page, "clinician");
  await page.goto("/clinic");
  const crisisRow = page.locator('[data-kind="hard_crisis"]').first();
  await expect(crisisRow).toBeVisible();
  const queueBadge = crisisRow.locator('[data-tier="urgent"]');
  await expect(queueBadge).toBeVisible();

  const readContrast = (el: HTMLElement) => {
    const color = getComputedStyle(el).color.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const background = getComputedStyle(el).backgroundColor.match(/[\d.]+/g)!.slice(0, 3).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const linear = [r, g, b].map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
      return 0.2126 * linear[0]! + 0.7152 * linear[1]! + 0.0722 * linear[2]!;
    };
    const [light, dark] = [lum(color), lum(background)].sort((a, b) => b - a);
    return { color: getComputedStyle(el).color, background: getComputedStyle(el).backgroundColor, ratio: (light! + 0.05) / (dark! + 0.05) };
  };

  const queueContrast = await queueBadge.evaluate(readContrast);
  expect(queueContrast.ratio).toBeGreaterThanOrEqual(4.5);
  expect(queueContrast.background).toBe("rgb(143, 29, 44)");
  expect(queueContrast.color).toBe("rgb(255, 255, 255)");

  await crisisRow.click();
  const detailBadges = page.getByTestId("crisis-banner").locator('[data-tier="urgent"]');
  await expect(detailBadges.first()).toBeVisible();
  const detailContrast = await detailBadges.first().evaluate(readContrast);
  expect(detailContrast.ratio).toBeGreaterThanOrEqual(4.5);

  await page.goto("/demo");
  await page.getByRole("radio", { name: "Lakshmi" }).click();
  const slider = page.getByRole("slider");
  await slider.evaluate((el) => {
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
    setter?.call(el, "28");
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  });
  await expect(page.getByTestId("demo-day")).toContainText("28");
  const frame = page.frameLocator('iframe[title="Clinician console"]');
  const demoCrisisBadge = frame.getByTestId("crisis-banner").locator('[data-tier="urgent"]');
  await expect(demoCrisisBadge).toBeVisible({ timeout: 15_000 });
  expect((await demoCrisisBadge.evaluate(readContrast)).ratio).toBeGreaterThanOrEqual(4.5);

  await demoLogin(page, "asha");
  await page.goto("/asha");
  await expect(page.locator('[data-tier]')).toHaveCount(0);
});
