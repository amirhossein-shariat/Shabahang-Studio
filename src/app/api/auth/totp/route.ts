import { query } from "@/server/db";
import { checkTotp, newTotpSecret, otpauthUrl, seal, unseal, verifyPassword } from "@/server/crypto";
import { overLimit, PRIVILEGED, record, requireUser } from "@/server/auth";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, json, readJson, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Two-factor with an authenticator app (never SMS). {action:"setup"} -> secret; {action:"enable",code}; {action:"disable",code,password} (not allowed for staff/admin/ceo). */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const u = await requireUser(req, { allowTotpSetup: true, allowPasswordChange: false, allowPending: true }); if (u instanceof Response) return u;
  const ip = clientIp(req);
  if (await overLimit("totp", ip, 20, 900)) return fail(429, "too_many_requests");
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  const row = (await query<{ totp_secret_enc: string | null; totp_enabled_at: Date | null; totp_last_step: string | null; password_hash: string }>("SELECT totp_secret_enc, totp_enabled_at, totp_last_step, password_hash FROM users WHERE id = $1", [u.id])).rows[0];
  const code = typeof b.code === "string" ? b.code.replace(/\s/g, "") : "";

  if (b.action === "setup") {
    if (row.totp_enabled_at) return fail(409, "already_enabled");
    const secret = newTotpSecret();
    await query("UPDATE users SET totp_secret_enc = $2 WHERE id = $1", [u.id, seal(secret)]);
    return json({ ok: true, secret, otpauth: otpauthUrl(secret, u.username) });
  }
  if (b.action === "enable") {
    if (row.totp_enabled_at || !row.totp_secret_enc) return fail(409, "not_in_setup");
    await record("totp", String(u.id), ip, true);
    const step = checkTotp(unseal(row.totp_secret_enc), code, null);
    if (step === null) return fail(400, "invalid_totp");
    await query("UPDATE users SET totp_enabled_at = now(), totp_last_step = $2 WHERE id = $1", [u.id, step]);
    await audit({ actorId: u.id, action: "totp_enabled", target: `user:${u.id}`, ip });
    return json({ ok: true });
  }
  if (b.action === "disable") {
    if (PRIVILEGED.includes(u.role)) return fail(403, "totp_mandatory");
    if (!row.totp_enabled_at || !row.totp_secret_enc) return fail(409, "not_enabled");
    await record("totp", String(u.id), ip, true);
    const pw = typeof b.password === "string" ? b.password : "";
    if (!(await verifyPassword(pw, row.password_hash))) return fail(403, "wrong_password");
    if (checkTotp(unseal(row.totp_secret_enc), code, row.totp_last_step === null ? null : Number(row.totp_last_step)) === null) return fail(400, "invalid_totp");
    await query("UPDATE users SET totp_enabled_at = NULL, totp_secret_enc = NULL, totp_last_step = NULL WHERE id = $1", [u.id]);
    await audit({ actorId: u.id, action: "totp_disabled", target: `user:${u.id}`, ip });
    return json({ ok: true });
  }
  return fail(400, "bad_action");
}

export const POST = safe(postHandler);
