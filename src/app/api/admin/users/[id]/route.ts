import { randomBytes } from "node:crypto";
import { query, tx } from "@/server/db";
import { hashPassword } from "@/server/crypto";
import { requireUser, revokeUserSessions, type Role } from "@/server/auth";
import { audit } from "@/server/audit";
import { queueMail } from "@/server/mail";
import { clientIp, fail, guardMutation, json, readJson, safe } from "@/server/http";
import { env } from "@/server/env";

export const dynamic = "force-dynamic";

const ROLES: Role[] = ["client", "staff", "admin", "ceo"];
const tempPassword = () => randomBytes(12).toString("base64url").slice(0, 14);

/**
 * Account actions. Rules: nobody changes their own role/status; an admin manages only clients and staff; only the CEO
 * creates admins or other CEOs, deletes (soft) or restores accounts. Every action is audited and ends the user's sessions where it should.
 * Body: {action: approve|disable|enable|verify_email|set_role|temp_password|delete|restore, role?}
 */
async function postHandler(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const bad = guardMutation(req); if (bad) return bad;
  const me = await requireUser(req, { roles: ["admin", "ceo"] }); if (me instanceof Response) return me;
  const { id: rawId } = await ctx.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) return fail(400, "bad_id");
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  const action = String(b.action ?? "");
  const ip = clientIp(req);
  if (id === me.id) return fail(403, "not_on_yourself");

  const t = (await query<{ id: string; username: string; email: string; display_name: string; role: Role; status: string; email_verified_at: Date | null; deleted_at: Date | null }>("SELECT id, username, email, display_name, role, status, email_verified_at, deleted_at FROM users WHERE id = $1", [id])).rows[0];
  if (!t) return fail(404, "not_found");
  if (me.role !== "ceo" && (t.role === "admin" || t.role === "ceo")) return fail(403, "forbidden");
  if (t.deleted_at && action !== "restore") return fail(409, "deleted");
  const log = (a: string, meta: Record<string, unknown> = {}) => audit({ actorId: me.id, action: a, target: `user:${id}`, ip, meta });

  switch (action) {
    case "verify_email":
      await query("UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()), updated_at = now() WHERE id = $1", [id]);
      await log("admin_verify_email"); break;
    case "approve":
      if (t.status === "active") return fail(409, "already_active");
      if (!t.email_verified_at) return fail(409, "email_not_verified");
      await query("UPDATE users SET status = 'active', updated_at = now() WHERE id = $1", [id]);
      await log("account_approved");
      void queueMail(t.email, "حساب شما فعال شد | شباهنگ استودیو", `سلام ${t.display_name}،\n\nحساب شما فعال شد. از این لینک وارد شوید:\n${env().siteUrl}/fa/login`).catch(() => {});
      break;
    case "disable":
      await tx(async (c) => { await c.query("UPDATE users SET status = 'disabled', updated_at = now() WHERE id = $1", [id]); await c.query("UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL", [id]); await audit({ actorId: me.id, action: "account_disabled", target: `user:${id}`, ip }, c); });
      break;
    case "enable":
      if (t.status !== "disabled") return fail(409, "not_disabled");
      await query("UPDATE users SET status = 'active', failed_logins = 0, updated_at = now() WHERE id = $1", [id]);
      await log("account_enabled"); break;
    case "set_role": {
      const role = String(b.role ?? "") as Role;
      if (!ROLES.includes(role)) return fail(400, "bad_role");
      if ((role === "admin" || role === "ceo") && me.role !== "ceo") return fail(403, "ceo_only");
      await tx(async (c) => { await c.query("UPDATE users SET role = $2, updated_at = now() WHERE id = $1", [id, role]); await c.query("UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL", [id]); await audit({ actorId: me.id, action: "role_changed", target: `user:${id}`, ip, meta: { from: t.role, to: role } }, c); });
      break;
    }
    case "temp_password": {
      const pw = tempPassword();
      const hash = await hashPassword(pw);
      await tx(async (c) => { await c.query("UPDATE users SET password_hash = $2, must_change_password = TRUE, failed_logins = 0, updated_at = now() WHERE id = $1", [id, hash]); await c.query("UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL", [id]); await audit({ actorId: me.id, action: "temp_password_issued", target: `user:${id}`, ip }, c); });
      return json({ ok: true, temporaryPassword: pw }); // shown once to the admin; the user must change it at the next sign-in
    }
    case "delete":
      if (me.role !== "ceo") return fail(403, "ceo_only");
      await tx(async (c) => { await c.query("UPDATE users SET deleted_at = now(), status = 'disabled', updated_at = now() WHERE id = $1", [id]); await revokeUserSessions(id); await audit({ actorId: me.id, action: "account_deleted", target: `user:${id}`, ip }, c); });
      break;
    case "restore":
      if (me.role !== "ceo") return fail(403, "ceo_only");
      if (!t.deleted_at) return fail(409, "not_deleted");
      await query("UPDATE users SET deleted_at = NULL, updated_at = now() WHERE id = $1", [id]);
      await log("account_restored"); break;
    default:
      return fail(400, "bad_action");
  }
  return json({ ok: true });
}

export const POST = safe(postHandler);
