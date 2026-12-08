/* Applies db/migrations/*.sql in order, once each, under an advisory lock (safe to run on every start).
 * Run: node tools/migrate.ts   (needs DATABASE_URL; Node 22.18+ runs .ts files directly) */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import pg from "pg";

const dir = join(import.meta.dirname, "..", "db", "migrations");
const url = process.env.DATABASE_URL;
if (!url) { console.error("DATABASE_URL is required"); process.exit(1); }
const c = new pg.Client({ connectionString: url });
await c.connect();
try {
  await c.query("SELECT pg_advisory_lock(727001)");
  await c.query("CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())");
  const done = new Set((await c.query("SELECT name FROM schema_migrations")).rows.map((r: { name: string }) => r.name));
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".sql")).sort()) {
    if (done.has(f)) continue;
    console.log("applying", f);
    await c.query("BEGIN");
    try { await c.query(readFileSync(join(dir, f), "utf8")); await c.query("INSERT INTO schema_migrations (name) VALUES ($1)", [f]); await c.query("COMMIT"); }
    catch (e) { await c.query("ROLLBACK"); throw e; }
  }
  console.log("database is up to date");
} finally { await c.query("SELECT pg_advisory_unlock(727001)").catch(() => {}); await c.end(); }
