import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { tx, query } from "./db.ts";

/** Append-only, hash-chained audit log. Each row's hash covers the previous hash, so editing or removing history is detectable (tools/audit-verify). */
export type AuditInput = { actorId?: number | null; action: string; target?: string | null; ip?: string | null; meta?: Record<string, unknown> };

const digest = (prev: string, at: string, a: AuditInput) =>
  createHash("sha256").update(JSON.stringify([prev, at, a.actorId ?? null, a.action, a.target ?? null, a.ip ?? null, a.meta ?? {}])).digest("hex");

async function write(c: PoolClient, a: AuditInput) {
  const head = await c.query<{ last_hash: string }>("SELECT last_hash FROM audit_head WHERE id = 1 FOR UPDATE");
  const prev = head.rows[0].last_hash;
  const at = new Date().toISOString();
  const hash = digest(prev, at, a);
  await c.query("INSERT INTO audit_log (at, actor_id, action, target, ip, meta, prev_hash, hash) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [at, a.actorId ?? null, a.action, a.target ?? null, a.ip ?? null, JSON.stringify(a.meta ?? {}), prev, hash]);
  await c.query("UPDATE audit_head SET last_hash = $1 WHERE id = 1", [hash]);
}

/** Write inside an existing transaction (pass its client) or on its own. Never throws into the caller's happy path unless inside their tx. */
export async function audit(a: AuditInput, c?: PoolClient) {
  if (c) return write(c, a);
  return tx((cl) => write(cl, a));
}

export async function verifyAuditChain(): Promise<{ ok: boolean; rows: number; badId?: number }> {
  const r = await query<{ id: string; at: Date; actor_id: string | null; action: string; target: string | null; ip: string | null; meta: Record<string, unknown>; prev_hash: string; hash: string }>("SELECT * FROM audit_log ORDER BY id");
  let prev = "GENESIS";
  for (const row of r.rows) {
    const want = digest(prev, row.at.toISOString(), { actorId: row.actor_id === null ? null : Number(row.actor_id), action: row.action, target: row.target, ip: row.ip, meta: row.meta });
    if (row.prev_hash !== prev || row.hash !== want) return { ok: false, rows: r.rows.length, badId: Number(row.id) };
    prev = row.hash;
  }
  return { ok: true, rows: r.rows.length };
}
