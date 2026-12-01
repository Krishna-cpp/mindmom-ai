// Renders deck/flow.html to deck/flow.png. Run from apps/web (needs @playwright/test): node ../../deck/render_flow.mjs
import { chromium } from "@playwright/test";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
const here = path.dirname(fileURLToPath(import.meta.url));
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1760, height: 820 }, deviceScaleFactor: 2 });
await p.goto(pathToFileURL(path.join(here, "flow.html")).href);
await p.locator("svg").screenshot({ path: path.join(here, "flow.png"), omitBackground: true });
await b.close();
