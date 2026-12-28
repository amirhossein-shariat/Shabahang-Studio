import { query } from "@/server/db";
import { requireUser } from "@/server/auth";
import { json, safe } from "@/server/http";

export const dynamic = "force-dynamic";

async function getHandler(req: Request) {
  const u = await requireUser(req, { roles: ["admin", "ceo"] }); if (u instanceof Response) return u;
  const r = await query("SELECT id, name, reach, service, message, lang, status, created_at FROM contact_messages WHERE status <> 'archived' ORDER BY id DESC LIMIT 200");
  return json({ ok: true, messages: r.rows.map((m) => ({ ...m, id: Number(m.id) })) });
}

export const GET = safe(getHandler);
