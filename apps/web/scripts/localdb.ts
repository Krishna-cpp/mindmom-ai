/**
 * Docker-free offline Postgres for local dev and venue-Wi-Fi-proof demos.
 * Usage: pnpm localdb   (keeps running; Ctrl+C to stop)
 * Then use DATABASE_URL=postgresql://postgres:postgres@localhost:54329/mindmom
 */
import EmbeddedPostgres from "embedded-postgres";
import path from "node:path";
import { existsSync } from "node:fs";

const dir = path.resolve(process.cwd(), ".localdb");
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: "postgres",
  password: "postgres",
  port: 54329,
  persistent: true,
});

async function main() {
  if (!existsSync(path.join(dir, "PG_VERSION"))) await pg.initialise();
  await pg.start();
  try {
    await pg.createDatabase("mindmom");
  } catch {
    /* already exists */
  }
  console.log("[localdb] Postgres ready on postgresql://postgres:postgres@localhost:54329/mindmom");
  const stop = async () => {
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
  setInterval(() => {}, 1 << 30);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
