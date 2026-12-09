/**
 * E2E cleanup: every spec records the mothers it creates (`trackMother`), and the Playwright global teardown erases
 * them through the real "delete my data" endpoint as admin, so no test mothers are left in the clinician queue,
 * even when a test fails halfway.
 */
import { appendFileSync, existsSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { request } from "@playwright/test";

const FILE = path.join(__dirname, ".created-mothers.txt");
const BASE = process.env.BASE_URL ?? "http://localhost:3000";

export function trackMother(id: string | null | undefined) {
  if (id) appendFileSync(FILE, id + "\n");
}

export default async function globalTeardown() {
  if (!existsSync(FILE)) return;
  const ids = [...new Set(readFileSync(FILE, "utf8").split("\n").filter(Boolean))];
  const api = await request.newContext({ baseURL: BASE });
  await api.post("/api/auth/demo", { data: { role: "admin" } });
  let erased = 0;
  for (const id of ids) if ((await api.delete(`/api/mothers/${id}`)).ok()) erased++;
  await api.dispose();
  rmSync(FILE, { force: true });
  console.log(`[e2e] erased ${erased}/${ids.length} test mothers`);
}
