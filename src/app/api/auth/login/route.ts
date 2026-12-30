import { query } from "@/server/db";
import { burnPasswordTime, checkTotp, unseal, verifyPassword } from "@/server/crypto";
import { clientIp, fail, guardMutation, json, readJson, safe } from "@/server/http";
import { cookieHeader, createSession, isTrustedDevice, limitedAccount, loginLocked, record, trustDevice, type Role } from "@/server/auth";
import { audit } from "@/server/audit";
import { latinDigits } from "@/server/codes";

export const dynamic = "force-dynamic";

type U = { id: string; username: string; display_name: string; password_hash: string; role: Role; status: string; email_verified_at: Date | null; totp_secret_enc: string | null; totp_enabled_at: Date | null; totp_last_step: string | null; must_change_password: boolean };

async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  const username = typeof b.username === "string" ? b.username.trim().toLowerCase().slice(0, 64) : "";
  const password = typeof b.password === "string" ? b.password.slice(0, 256) : "";
  const code = typeof b.totp === "string" ? latinDigits(b.totp).replace(/\s/g, "") : "";
  if (!username || !password) return fail(400, "required");
  if (await loginLocked(username, ip)) return fail(429, "locked", {}, { "Retry-After": "900" });

  const r = await query<U>("SELECT id, username, display_name, password_hash, role, status, email_verified_at, totp_secret_enc, totp_enabled_at, totp_last_step, must_change_password FROM users WHERE username_lower = $1 AND deleted_at IS NULL", [username]);
  const u = r.rows[0];
  if (!u) { await burnPasswordTime(password); await record("login", username, ip, false); return fail(401, "invalid"); }
  const uid = Number(u.id);
  if (!(await verifyPassword(password, u.password_hash))) {
    await record("login", username, ip, false);
    await query("UPDATE users SET failed_logins = failed_logins + 1 WHERE id = $1", [uid]);
    await audit({ actorId: uid, action: "login_failed", target: `user:${uid}`, ip });
    return fail(401, "invalid");
  }
  if (u.status === "disabled") return fail(403, "disabled");
  if (u.status === "pending" && !limitedAccount(u.status, u.role, u.email_verified_at)) return fail(403, u.email_verified_at ? "pending_approval" : "email_not_verified");

  let trustCookie = "";
  if (u.totp_enabled_at && u.totp_secret_enc && !(await isTrustedDevice(req, uid, u.password_hash, u.totp_secret_enc))) {
    if (!code) return fail(401, "totp_required");
    const step = checkTotp(unseal(u.totp_secret_enc), code, u.totp_last_step === null ? null : Number(u.totp_last_step));
    if (step === null) { await record("login", username, ip, false); await audit({ actorId: uid, action: "login_totp_failed", target: `user:${uid}`, ip }); return fail(401, "invalid_totp"); }
    await query("UPDATE users SET totp_last_step = $2 WHERE id = $1", [uid, step]);
    if (b.remember === true) {
      trustCookie = await trustDevice(uid, u.password_hash, u.totp_secret_enc, ip, req.headers.get("user-agent"));
      await audit({ actorId: uid, action: "trusted_device_added", target: `user:${uid}`, ip });
    }
  }

  await record("login", username, ip, true);
  const s = await createSession(uid, u.role, ip, req.headers.get("user-agent"));
  await query("UPDATE users SET failed_logins = 0, last_login_at = now(), last_login_ip = $2 WHERE id = $1", [uid, ip]);
  await audit({ actorId: uid, action: "login", target: `user:${uid}`, ip, meta: { role: u.role } });
  const res = json({ ok: true, user: { name: u.display_name, role: u.role, totp: !!u.totp_enabled_at, mustChangePassword: u.must_change_password } }, 200, { "Set-Cookie": cookieHeader(s.token, s.maxAge) });
  if (trustCookie) res.headers.append("Set-Cookie", trustCookie);
  return res;
}

export const POST = safe(postHandler);
