import { chromium } from "@playwright/test";
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  await p.goto("http://localhost:3000/demo", { waitUntil: "networkidle", timeout: 120000 });
  await p.waitForTimeout(2000);
  const r = await p.evaluate(() => {
    const s = document.querySelector('section[aria-label] svg');
    const rects = [...(s?.querySelectorAll("rect") ?? [])].map((x) => [x.getAttribute("width"), getComputedStyle(x).fill]);
    const inp = document.querySelector('input[type=range]') as HTMLElement;
    return { rects, inp: inp && [getComputedStyle(inp).backgroundColor, inp.getBoundingClientRect().toJSON()] };
  });
  console.log(JSON.stringify(r));
  await b.close();
})();
