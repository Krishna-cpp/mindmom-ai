import { chromium } from "@playwright/test";
const B = "http://localhost:3000";
(async () => {
  const b = await chromium.launch();
  const d = await (await fetch(`${B}/api/demo`)).json();
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
  const p = await ctx.newPage();
  await p.request.post(`${B}/api/auth/demo`, { data: { role: "clinician", name: "Dr Demo" } });
  for (const per of d.personas) {
    await p.goto(`${B}/clinic/m/${per.motherId}`, { waitUntil: "load", timeout: 90_000 });
    await p.getByTestId("care-plan").waitFor({ timeout: 30_000 }).catch(() => {});
    const err = await p.getByText("Couldn't load this view").count();
    const plan = await p.getByTestId("care-plan").count();
    console.log(per.id, "errorBlocks=", err, "carePlan=", plan);
    if (per.id === "meera") await p.screenshot({ path: `${process.env.OUT}/meera-clinic.png` });
  }
  // demo room: each persona's detail iframe + "open" link
  await p.goto(`${B}/demo`, { waitUntil: "load", timeout: 90_000 });
  await p.waitForTimeout(2000);
  for (const name of ["Ananya", "Meera", "Lakshmi"]) {
    await p.getByRole("radio", { name }).or(p.getByRole("tab", { name })).or(p.getByText(name, { exact: true })).first().click();
    await p.waitForTimeout(1500);
    const detailTab = p.getByRole("tab", { name: /detail|mother/i }).first();
    if (await detailTab.count()) await detailTab.click();
    await p.waitForTimeout(2500);
    const src = await p.locator("iframe").first().getAttribute("src");
    const href = await p.locator('a[target="_blank"]').first().getAttribute("href");
    const frame = p.frameLocator("iframe").first();
    const frameErr = await frame.getByText("Couldn't load this view").count();
    const r = await p.request.get(B + href!);
    console.log(name, "iframe=", src, "frameErr=", frameErr, "open=", href, r.status());
  }
  await b.close();
})();
