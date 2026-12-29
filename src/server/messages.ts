/* Panel messages: one thread per pair. Who may write to whom is decided here, on every request. */
import { query, tx } from "./db.ts";
import type { SessionUser, Role } from "./auth.ts";

export type Contact = { id: number; name: string; role: Role; unread: number; last: string | null };
export type ChatMsg = { id: number; from: number; body: string; at: string; seen: boolean };

/** $1 = user id, $2 = role. The people this user may exchange messages with. */
const CONTACTS = `
  WITH mine AS (                                                   -- customer ↔ executor links
    SELECT w.client_id, s.user_id AS staff_id FROM ig_workspaces w JOIN ig_staff s ON s.workspace_id = w.id WHERE w.ended_at IS NULL
    UNION SELECT p.client_id, s.user_id FROM projects p JOIN project_staff s ON s.project_id = p.id WHERE p.deleted_at IS NULL)
  SELECT u.id, u.display_name, u.role FROM users u
   WHERE u.id <> $1 AND u.status = 'active' AND u.deleted_at IS NULL AND (
     ($2 = 'client' AND (u.role = 'ceo' OR (u.role IN ('staff','admin') AND EXISTS (SELECT 1 FROM mine m WHERE m.client_id = $1 AND m.staff_id = u.id)))) OR
     ($2 = 'staff'  AND (u.role IN ('ceo','admin') OR (u.role = 'client' AND EXISTS (SELECT 1 FROM mine m WHERE m.staff_id = $1 AND m.client_id = u.id)))) OR
     ($2 IN ('admin','ceo')))`;

const pair = (a: number, b: number) => (a < b ? [a, b] : [b, a]);

export async function contactsFor(u: SessionUser): Promise<Contact[]> {
  const r = await query<{ id: string; display_name: string; role: Role; unread: string; last: Date | null }>(
    `SELECT c.id, c.display_name, c.role,
        (SELECT count(*) FROM messages m WHERE m.u1 = LEAST(c.id, $1) AND m.u2 = GREATEST(c.id, $1) AND m.sender_id = c.id AND m.seen_at IS NULL) AS unread,
        (SELECT max(m.created_at) FROM messages m WHERE m.u1 = LEAST(c.id, $1) AND m.u2 = GREATEST(c.id, $1)) AS last
       FROM (${CONTACTS}) c ORDER BY last DESC NULLS LAST, c.role = 'ceo' DESC, c.display_name LIMIT 300`, [u.id, u.role]);
  return r.rows.map((x) => ({ id: Number(x.id), name: x.display_name, role: x.role, unread: Number(x.unread), last: x.last?.toISOString() ?? null }));
}

const mayTalk = async (u: SessionUser, other: number) => !!(await query(`SELECT 1 FROM (${CONTACTS}) c WHERE c.id = $3`, [u.id, u.role, other])).rowCount;

async function history(a: number, b: number): Promise<ChatMsg[]> {
  const r = await query<{ id: string; sender_id: string; body: string; created_at: Date; seen_at: Date | null }>(
    "SELECT id, sender_id, body, created_at, seen_at FROM (SELECT * FROM messages WHERE u1 = $1 AND u2 = $2 ORDER BY id DESC LIMIT 200) x ORDER BY id", pair(a, b));
  return r.rows.map((m) => ({ id: Number(m.id), from: Number(m.sender_id), body: m.body, at: m.created_at.toISOString(), seen: !!m.seen_at }));
}

/** Open a thread: the other side's messages become «seen». Returns null when this pair may not talk. */
export async function openThread(u: SessionUser, other: number): Promise<ChatMsg[] | null> {
  if (!(await mayTalk(u, other))) return null;
  await query("UPDATE messages SET seen_at = now() WHERE u1 = $1 AND u2 = $2 AND sender_id = $3 AND seen_at IS NULL", [...pair(u.id, other), other]);
  return history(u.id, other);
}

export async function sendMessage(u: SessionUser, other: number, body: string): Promise<"ok" | "forbidden" | "too_many"> {
  if (!(await mayTalk(u, other))) return "forbidden";
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(727002, $1)", [u.id]); // the rate limit cannot be raced
    const n = await c.query<{ n: number }>("SELECT count(*)::int AS n FROM messages WHERE (u1 = $1 OR u2 = $1) AND sender_id = $1 AND created_at > now() - interval '1 minute'", [u.id]);
    if (n.rows[0].n >= 30) return "too_many" as const;
    await c.query("INSERT INTO messages (u1, u2, sender_id, body) VALUES ($1,$2,$3,$4)", [...pair(u.id, other), u.id, body]);
    return "ok" as const;
  });
}

/* ---------- CEO oversight: customer ↔ executor threads, read-only, nothing is marked as seen ---------- */
export async function watchedThreads() {
  const r = await query<{ cid: string; client: string; sid: string; staff: string; last: Date }>(
    `SELECT c.id AS cid, c.display_name AS client, s.id AS sid, s.display_name AS staff, max(m.created_at) AS last
       FROM messages m
       JOIN users c ON c.id IN (m.u1, m.u2) AND c.role = 'client'
       JOIN users s ON s.id IN (m.u1, m.u2) AND s.role IN ('staff','admin')
      GROUP BY c.id, c.display_name, s.id, s.display_name ORDER BY last DESC LIMIT 200`);
  return r.rows.map((x) => ({ a: Number(x.cid), aName: x.client, b: Number(x.sid), bName: x.staff }));
}
export async function watchThread(a: number, b: number): Promise<ChatMsg[] | null> {
  const ok = await query("SELECT 1 FROM users c, users s WHERE c.id = $1 AND c.role = 'client' AND s.id = $2 AND s.role IN ('staff','admin')", [a, b]);
  return ok.rowCount ? history(a, b) : null;
}
