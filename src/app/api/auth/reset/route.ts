import { query, tx } from "@/server/db";
import { hashPassword } from "@/server/crypto";
import { consumeToken } from "@/server/accounts";
import { checkCode, latinDigits } from "@/server/codes";
import { overLimit, passwordProblem, record } from "@/server/auth";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, isEmail, json, readJson, str, safe } from "@/server/http";

export const dynamic = "force-dynamic";

async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("reset", ip, 10, 3600)) return fail(429, "too_many_requests");
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  const token = str(b.token, 100), password = typeof b.password === "string" ? b.password : "";
  await record("reset", null, ip, true);
  // Check the new password BEFORE spending the one-time code, so a typo does not burn it.
  const generic = passwordProblem(password, ""); if (generic) return fail(400, generic);
  let uid: number | null = null;
  if (token) { // links sent before codes were introduced
    const probe = await query<{ username: string }>("SELECT u.username FROM email_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = encode(sha256(convert_to($1,'UTF8')),'hex') AND t.purpose = 'reset_password' AND t.used_at IS NULL AND t.expires_at > now()", [token]);
    if (!probe.rows[0]) return fail(400, "bad_token");
    const pp = passwordProblem(password, probe.rows[0].username); if (pp) return fail(400, pp);
    uid = await consumeToken(token, "reset_password");
    if (!uid) return fail(400, "bad_token");
  } else {
    const email = str(b.email, 254)?.toLowerCase(), code = latinDigits(str(b.code, 20) ?? "").replace(/\s/g, "");
    if (!email || !isEmail(email)) return fail(400, "bad_email");
    const r = await query<{ id: string; username: string }>("SELECT id, username FROM users WHERE email_lower = $1 AND deleted_at IS NULL AND status <> 'disabled'", [email]);
    const u = r.rows[0];
    if (!u || !(await checkCode(Number(u.id), "reset_password", code, false))) return fail(400, "bad_code");
    const pp = passwordProblem(password, u.username); if (pp) return fail(400, pp);
    if (!(await checkCode(Number(u.id), "reset_password", code, true))) return fail(400, "bad_code");
    uid = Number(u.id);
  }
  const hash = await hashPassword(password);
  await tx(async (c) => {
    await c.query("UPDATE users SET password_hash = $2, must_change_password = FALSE, failed_logins = 0, email_verified_at = COALESCE(email_verified_at, now()), updated_at = now() WHERE id = $1", [uid, hash]);
    await c.query("UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL", [uid]);
    await c.query("DELETE FROM trusted_devices WHERE user_id = $1", [uid]);
    await audit({ actorId: uid, action: "password_reset", target: `user:${uid}`, ip }, c);
  });
  return json({ ok: true });
}

export const POST = safe(postHandler);
