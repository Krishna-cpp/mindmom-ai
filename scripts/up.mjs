#!/usr/bin/env node
/**
 * One command: `pnpm start:all`  (not `pnpm up` — that is a pnpm built-in alias for `pnpm update`)
 *  1. creates apps/web/.env from .env.example with fresh keys (if missing)
 *  2. starts Docker-free Postgres (embedded) on :54329
 *  3. applies the Prisma schema + append-only audit trigger (idempotent)
 *  4. seeds the demo (cohort + Ananya/Meera/Lakshmi) if the DB is empty
 *  5. starts the web app on :3000 and, in parallel, sets up services/ml (venv + runtime deps once)
 *     and serves the committed model artifacts on :8000 — no retraining; skipped gracefully without Python
 * Ctrl+C stops everything.
 */
import { spawn, spawnSync, execSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomBytes, createHash } from "node:crypto";
import net from "node:net";
import path from "node:path";

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1")), "..");
const web = path.join(root, "apps/web");
const ml = path.join(root, "services/ml");
const kids = [];
const sh = process.platform === "win32";

function run(cmd, args, cwd, name) {
  const p = spawn(cmd, args, { cwd, shell: sh, stdio: ["ignore", "pipe", "pipe"] });
  const tag = `[${name}]`;
  p.stdout.on("data", (d) => process.stdout.write(d.toString().split("\n").filter(Boolean).map((l) => `${tag} ${l}\n`).join("")));
  p.stderr.on("data", (d) => process.stderr.write(d.toString().split("\n").filter(Boolean).map((l) => `${tag} ${l}\n`).join("")));
  kids.push(p);
  return p;
}

const waitPort = (port, ms = 60_000) =>
  new Promise((resolve, reject) => {
    const t0 = Date.now();
    const tryOnce = () => {
      const s = net.connect(port, "127.0.0.1");
      s.on("connect", () => (s.end(), resolve()));
      s.on("error", () => (Date.now() - t0 > ms ? reject(new Error(`port ${port} not up`)) : setTimeout(tryOnce, 500)));
    };
    tryOnce();
  });

function ensureEnv() {
  const envPath = path.join(web, ".env");
  if (existsSync(envPath)) return;
  let s = readFileSync(path.join(root, ".env.example"), "utf8");
  s = s
    .replace(/^MASTER_KEY_B64=.*$/m, `MASTER_KEY_B64="${randomBytes(32).toString("base64")}"`)
    .replace(/^SESSION_SECRET=.*$/m, `SESSION_SECRET="${randomBytes(32).toString("hex")}"`);
  writeFileSync(envPath, s);
  console.log("[up] created apps/web/.env with fresh keys");
}

/** Find a Python 3.10–3.12 interpreter (wheels for the pinned numpy/lightgbm exist for these). */
function findPython() {
  // MM_PYTHON=none simulates a machine without Python; MM_PYTHON=/path/to/python forces one.
  if (process.env.MM_PYTHON === "none") return null;
  if (process.env.MM_PYTHON) return { cmd: process.env.MM_PYTHON, pre: [], version: "env" };
  const candidates = sh ? [["py", ["-3.11"]], ["py", ["-3.12"]], ["py", ["-3.10"]], ["python", []], ["python3", []]] : [["python3.11", []], ["python3", []], ["python", []]];
  for (const [cmd, pre] of candidates) {
    const r = spawnSync(cmd, [...pre, "-c", "import sys;print('%d.%d'%sys.version_info[:2])"], { encoding: "utf8", shell: false });
    const v = r.status === 0 ? r.stdout.trim() : "";
    const [maj, min] = v.split(".").map(Number);
    if (maj === 3 && min >= 10 && min <= 12) return { cmd, pre, version: v };
  }
  return null;
}

const runP = (cmd, args, cwd, name) =>
  new Promise((resolve, reject) => {
    const p = run(cmd, args, cwd, name);
    p.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${name} exited ${code}`))));
  });

/** Fresh clone: create services/ml/.venv, install runtime deps once, serve the COMMITTED artifacts (no retraining). */
async function startML() {
  const venvPy = path.join(ml, sh ? ".venv/Scripts/python.exe" : ".venv/bin/python");
  const model = path.join(ml, "artifacts/v0.1.0/model.joblib");
  if (!existsSync(model)) throw new Error("model artifacts missing (services/ml/artifacts/v0.1.0)");
  if (!existsSync(venvPy)) {
    const py = findPython();
    if (!py) throw new Error("Python 3.10–3.12 not found; install it to enable risk scoring");
    console.log(`[ml] creating virtualenv with Python ${py.version}…`);
    await runP(py.cmd, [...py.pre, "-m", "venv", ".venv"], ml, "ml-setup");
  }
  const req = path.join(ml, "requirements-serve.txt");
  const stamp = path.join(ml, ".venv/.mm-serve-req.sha256");
  const want = createHash("sha256").update(readFileSync(req)).digest("hex");
  if (!existsSync(stamp) || readFileSync(stamp, "utf8").trim() !== want) {
    console.log("[ml] installing runtime dependencies (first run only, a few minutes)…");
    await runP(venvPy, ["-m", "pip", "install", "--disable-pip-version-check", "-q", "-r", "requirements-serve.txt"], ml, "ml-setup");
    writeFileSync(stamp, want);
  }
  run(venvPy, ["-m", "uvicorn", "api.main:app", "--port", "8000"], ml, "ml");
  await waitPort(8000, 120_000);
  console.log("[ml] risk-scoring service ready on :8000 (committed model v0.1.0, synthetic-trained)");
}

async function main() {
  // Windows MAX_PATH (260): embedded Postgres' extension files sit ~110 chars deep in node_modules,
  // so a long checkout path makes initdb fail with 'extension "plpgsql" is not available'.
  if (sh && root.length > 140) {
    console.error(`[up] Your checkout path is ${root.length} characters long. On Windows, embedded Postgres needs it under ~140.\n[up] Clone to a shorter path (e.g. C:\\src\\mindmom) or enable Win32 long paths, then retry.`);
    process.exit(1);
  }
  ensureEnv();
  const dbAlreadyUp = await waitPort(54329, 300).then(() => true, () => false);
  if (!dbAlreadyUp) run("pnpm", ["localdb"], web, "db");
  await waitPort(54329);
  console.log("[up] postgres ready");
  const ex = (c) => execSync(c, { cwd: web, stdio: "inherit", shell: true });
  ex("pnpm exec prisma generate");
  ex("pnpm exec prisma db push --skip-generate");
  ex("pnpm exec prisma db execute --file prisma/sql/audit_append_only.sql --schema prisma/schema.prisma");
  // ML runs in parallel with the web app: first page load never waits for pip.
  void startML().catch((e) => console.warn(`[ml] not started (${e.message}). The safety layer, crisis flow and demo still work.`));
  try {
    const n = execSync(`pnpm exec tsx --env-file=.env -e "import('./lib/db').then(async({prisma})=>{console.log(await prisma.mother.count());await prisma.$disconnect()})"`, { cwd: web, shell: true }).toString().trim().split("\n").pop();
    if (n === "0") ex("pnpm demo:reset");
  } catch {
    console.warn("[up] could not check/seed demo data; run `pnpm --filter web demo:reset` manually");
  }
  run("pnpm", ["dev"], web, "web");
  console.log("\n[up] open http://localhost:3000  ·  /mom  ·  /clinic  ·  /asha  ·  /demo\n");
}

const stop = () => {
  for (const k of kids) {
    try {
      if (sh) execSync(`taskkill /pid ${k.pid} /T /F`, { stdio: "ignore" });
      else k.kill("SIGINT");
    } catch {}
  }
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
main().catch((e) => {
  console.error(e);
  stop();
});
