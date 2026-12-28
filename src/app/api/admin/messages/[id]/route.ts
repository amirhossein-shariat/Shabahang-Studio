import { query } from "@/server/db";
import { requireUser } from "@/server/auth";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, json, readJson, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Status only moves around (new/read/answered/archived); messages are never hard-deleted from the app. */
async function postHandler(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const bad = guardMutation(req); if (bad) return bad;
  const u = await requireUser(req, { roles: ["admin", "ceo"] }); if (u instanceof Response) return u;
  const id = Number((await ctx.params).id);
  const b = await readJson(req); const status = String(b?.status ?? "");
  if (!Number.isInteger(id) || !["new", "read", "answered", "archived"].includes(status)) return fail(400, "bad_request");
  const r = await query("UPDATE contact_messages SET status = $2 WHERE id = $1", [id, status]);
  if (!r.rowCount) return fail(404, "not_found");
  await audit({ actorId: u.id, action: "message_status", target: `message:${id}`, ip: clientIp(req), meta: { status } });
  return json({ ok: true });
}

export const POST = safe(postHandler);
