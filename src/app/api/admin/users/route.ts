import { query } from "@/server/db";
import { requireUser } from "@/server/auth";
import { userDto } from "@/server/accounts";
import { latinDigits } from "@/server/codes";
import { json, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Account list for admin and CEO. Filters: ?status=pending|active|disabled &q=text &deleted=1 (CEO only). */
async function getHandler(req: Request) {
  const u = await requireUser(req, { roles: ["admin", "ceo"] }); if (u instanceof Response) return u;
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const q = (url.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 64);
  const deleted = u.role === "ceo" && url.searchParams.get("deleted") === "1";
  const r = await query("SELECT id, username, email, display_name, role, status, email_verified_at, totp_enabled_at, created_at, last_login_at, must_change_password, deleted_at, phone, avatar_file_id, COALESCE(last_active_at > now() - interval '75 seconds', FALSE) AS online FROM users WHERE (deleted_at IS NOT NULL) = $1 AND ($2::text IS NULL OR status = $2) AND ($3 = '' OR username_lower LIKE '%' || $3 || '%' OR email_lower LIKE '%' || $3 || '%' OR lower(display_name) LIKE '%' || $3 || '%' OR phone LIKE '%' || $4 || '%') ORDER BY (status = 'pending') DESC, created_at DESC LIMIT 300",
    [deleted, ["pending", "active", "disabled"].includes(status ?? "") ? status : null, q.replace(/[%_\\]/g, ""), latinDigits(q).replace(/[%_\\\s]/g, "")]);
  return json({ ok: true, users: r.rows.map((x) => userDto(x as Parameters<typeof userDto>[0])) });
}

export const GET = safe(getHandler);
