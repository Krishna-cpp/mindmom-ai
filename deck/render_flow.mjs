import { chromium } from "@playwright/test";
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1760, height: 820 }, deviceScaleFactor: 2 });
await p.goto("file:///C:/Users/karan/codeRed/deck/flow.html"); await p.locator("svg").screenshot({ path: "C:/Users/karan/codeRed/deck/flow.png", omitBackground: true }); await b.close();
