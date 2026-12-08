import pg from "pg";
import { env } from "./env.ts";

/** One pool per process. Types: BIGINT comes back as a string by default, so ids are converted where used. */
const g = globalThis as unknown as { __pool?: pg.Pool };

export function pool(): pg.Pool {
  if (!g.__pool) {
    g.__pool = new pg.Pool({ connectionString: env().databaseUrl, max: 10, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 5_000, statement_timeout: 15_000 });
    g.__pool.on("error", (err) => console.error("[db] idle client error", err.message));
  }
  return g.__pool;
}

export type Q = { query: <R extends pg.QueryResultRow = pg.QueryResultRow>(text: string, values?: unknown[]) => Promise<pg.QueryResult<R>> };

export const query: Q["query"] = (text, values) => pool().query(text, values);

/** Run several statements atomically. */
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await pool().connect();
  try {
    await c.query("BEGIN");
    const r = await fn(c);
    await c.query("COMMIT");
    return r;
  } catch (e) {
    await c.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}
