import { query } from "@/server/db";
import { requireUser } from "@/server/auth";
import { json, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** The audit log is for the CEO only. Newest first; ?before=<id> to page back. */
async function getHandler(req: Request) {
  const u = await requireUser(req, { roles: ["ceo"] }); if (u instanceof Response) return u;
  const url = new URL(req.url);
  const before = Number(url.searchParams.get("before") ?? 0) || null;
  const limit = Math.min(200, Math.max(1, Number(url.searchParams.get("limit") ?? 100) || 100));
  const r = await query<{ id: string; at: Date; actor_id: string | null; actor: string | null; action: string; target: string | null; ip: string | null; meta: unknown }>(
    "SELECT a.id, a.at, a.actor_id, u.username AS actor, a.action, a.target, a.ip, a.meta FROM audit_log a LEFT JOIN users u ON u.id = a.actor_id WHERE ($1::bigint IS NULL OR a.id < $1) ORDER BY a.id DESC LIMIT $2", [before, limit]);
  return json({ ok: true, rows: r.rows.map((x) => ({ id: Number(x.id), at: x.at, actor: x.actor, action: x.action, target: x.target, ip: x.ip, meta: x.meta })) });
}

export const GET = safe(getHandler);
