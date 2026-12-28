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
  // Least privilege: the web app connects as a separate role that cannot change the schema, drop the audit triggers, or edit/delete audit rows.
  const appPw = process.env.APP_DB_PASSWORD;
  if (appPw) {
    const role = process.env.APP_DB_USER || "shabahang_app";
    if (!/^[a-z_][a-z0-9_]*$/.test(role)) throw new Error("bad APP_DB_USER");
    const lit = (await c.query("SELECT quote_literal($1) AS v", [appPw])).rows[0].v;
    const exists = (await c.query("SELECT 1 FROM pg_roles WHERE rolname = $1", [role])).rowCount;
    await c.query(`${exists ? "ALTER" : "CREATE"} ROLE ${role} LOGIN PASSWORD ${lit} NOSUPERUSER NOCREATEDB NOCREATEROLE`);
    await c.query(`GRANT CONNECT ON DATABASE ${(await c.query("SELECT quote_ident(current_database()) AS d")).rows[0].d} TO ${role}`);
    await c.query(`GRANT USAGE ON SCHEMA public TO ${role}`);
    await c.query(`REVOKE ALL ON ALL TABLES IN SCHEMA public FROM ${role}`);
    await c.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`);
    await c.query(`REVOKE ALL ON schema_migrations FROM ${role}`);
    await c.query(`REVOKE UPDATE, DELETE, TRUNCATE ON audit_log FROM ${role}`);
    await c.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${role}`);
    console.log(`app role "${role}" ready (no DDL, audit_log insert-only)`);
  } else console.warn("APP_DB_PASSWORD not set: the app will use the owner role (less safe)");
  console.log("database is up to date");
} finally { await c.query("SELECT pg_advisory_unlock(727001)").catch(() => {}); await c.end(); }
