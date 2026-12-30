import { env } from "./env.ts";
import { query } from "./db.ts";
import { newToken, sha256 } from "./crypto.ts";
import { fail } from "./http.ts";

export type Role = "client" | "staff" | "admin" | "ceo";
export type SessionUser = {
  id: number; username: string; email: string; displayName: string; role: Role; status: "pending" | "active" | "disabled";
  totpEnabled: boolean; mustChangePassword: boolean; sessionId: number; phone: string | null; avatar: number | null;
};
export const PRIVILEGED: Role[] = ["staff", "admin", "ceo"];

export const COOKIE = () => (env().production ? "__Host-sid" : "sid");
/** Privileged roles get short sessions; clients can stay signed in longer. idle = sliding, abs = hard limit. */
const LIFE = (role: Role) => (PRIVILEGED.includes(role) ? { idle: 2 * 3600, abs: 12 * 3600 } : { idle: 7 * 86400, abs: 30 * 86400 });

export function cookieHeader(token: string, maxAgeSec: number) {
  return `${COOKIE()}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${env().production ? "; Secure" : ""}`;
}
export const clearCookieHeader = () => `${COOKIE()}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${env().production ? "; Secure" : ""}`;

export async function createSession(userId: number, role: Role, ip: string, ua: string | null): Promise<{ token: string; maxAge: number }> {
  const token = newToken();
  const { abs } = LIFE(role);
  await query("INSERT INTO sessions (token_hash, user_id, expires_at, ip, user_agent) VALUES ($1,$2, now() + make_interval(secs => $3), $4, $5)", [sha256(token), userId, abs, ip, ua?.slice(0, 300) ?? null]);
  return { token, maxAge: abs };
}

function cookieValue(req: Request, name = COOKIE()): string | null {
  const raw = req.headers.get("cookie");
  if (!raw) return null;
  for (const part of raw.split(";")) { const i = part.indexOf("="); if (i > 0 && part.slice(0, i).trim() === name) return part.slice(i + 1).trim(); }
  return null;
}

type Row = { sid: string; id: string; username: string; email: string; display_name: string; role: Role; status: SessionUser["status"]; totp_enabled_at: Date | null; must_change_password: boolean; last_seen_at: Date; email_verified_at: Date | null; phone: string | null; avatar_file_id: string | null };

/** A customer who confirmed their e-mail but has not been reviewed by the CEO yet: may sign in, but sees only their own account.
 *  Every API route refuses them unless it says allowPending (deny by default). */
export const limitedAccount = (status: string, role: Role, verifiedAt: Date | null) => status === "pending" && role === "client" && !!verifiedAt;

/** The signed-in user for this request, or null. Checks expiry, idle time, revocation, account status. */
/* passive: a background signal that does not count as activity, so the idle timeout keeps running */
export async function currentUser(req: Request, passive = false): Promise<SessionUser | null> {
  const token = cookieValue(req);
  if (!token || token.length > 100) return null;
  const r = await query<Row>(
    `SELECT s.id AS sid, u.id, u.username, u.email, u.display_name, u.role, u.status, u.totp_enabled_at, u.must_change_password, u.email_verified_at, s.last_seen_at, u.phone, u.avatar_file_id
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.revoked_at IS NULL AND s.expires_at > now() AND u.deleted_at IS NULL`, [sha256(token)]);
  const x = r.rows[0];
  if (!x || !(x.status === "active" || limitedAccount(x.status, x.role, x.email_verified_at))) return null;
  const idle = LIFE(x.role).idle;
  if (Date.now() - x.last_seen_at.getTime() > idle * 1000) { await query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [x.sid]); return null; }
  if (!passive && Date.now() - x.last_seen_at.getTime() > 60_000) await query("UPDATE sessions SET last_seen_at = now() WHERE id = $1", [x.sid]);
  return { id: Number(x.id), username: x.username, email: x.email, displayName: x.display_name, role: x.role, status: x.status, totpEnabled: !!x.totp_enabled_at, mustChangePassword: x.must_change_password, sessionId: Number(x.sid), phone: x.phone, avatar: x.avatar_file_id ? Number(x.avatar_file_id) : null };
}

/* ---------- remembered devices: skip the authenticator code (never the password) for 30 days ---------- */
const TRUST_SEC = 30 * 86400;
const TRUST_COOKIE = () => (env().production ? "__Host-td" : "td");
const fingerprint = (passwordHash: string, totpSecretEnc: string) => sha256(`${passwordHash}|${totpSecretEnc}`);

export async function isTrustedDevice(req: Request, userId: number, passwordHash: string, totpSecretEnc: string): Promise<boolean> {
  const token = cookieValue(req, TRUST_COOKIE());
  if (!token || token.length > 100) return false;
  const r = await query("SELECT 1 FROM trusted_devices WHERE token_hash = $1 AND user_id = $2 AND fingerprint = $3 AND expires_at > now()", [sha256(token), userId, fingerprint(passwordHash, totpSecretEnc)]);
  return !!r.rowCount;
}

/** Returns the Set-Cookie header for a newly remembered device. */
export async function trustDevice(userId: number, passwordHash: string, totpSecretEnc: string, ip: string, ua: string | null): Promise<string> {
  const token = newToken();
  await query("INSERT INTO trusted_devices (token_hash, user_id, fingerprint, expires_at, ip, user_agent) VALUES ($1,$2,$3, now() + make_interval(secs => $4), $5, $6)", [sha256(token), userId, fingerprint(passwordHash, totpSecretEnc), TRUST_SEC, ip, ua?.slice(0, 300) ?? null]);
  return `${TRUST_COOKIE()}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${TRUST_SEC}${env().production ? "; Secure" : ""}`;
}

/** Signs the user out. Without an exception (sign out everywhere, admin action) remembered devices are forgotten too. */
export const revokeUserSessions = async (userId: number, exceptSessionId?: number) => {
  if (exceptSessionId === undefined) await query("DELETE FROM trusted_devices WHERE user_id = $1", [userId]);
  return query("UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL AND ($2::bigint IS NULL OR id <> $2)", [userId, exceptSessionId ?? null]);
};

/** Gate for protected API routes. Privileged roles must have two-factor on before they can use anything sensitive. */
export async function requireUser(req: Request, opts: { roles?: Role[]; allowPasswordChange?: boolean; allowTotpSetup?: boolean; allowPending?: boolean; passive?: boolean } = {}): Promise<SessionUser | Response> {
  const u = await currentUser(req, opts.passive);
  if (!u) return fail(401, "unauthorized");
  if (u.status === "pending" && !opts.allowPending) return fail(403, "pending_approval");
  if (opts.roles && !opts.roles.includes(u.role)) return fail(403, "forbidden");
  if (u.mustChangePassword && !opts.allowPasswordChange) return fail(403, "password_change_required");
  if (PRIVILEGED.includes(u.role) && !u.totpEnabled && !opts.allowTotpSetup) return fail(403, "totp_setup_required");
  return u;
}

/* ---------- rate limiting / lockout (stored in the DB so it survives restarts) ---------- */
export async function record(kind: string, subject: string | null, ip: string, ok: boolean) {
  await query("INSERT INTO attempts (kind, subject, ip, ok) VALUES ($1,$2,$3,$4)", [kind, subject, ip, ok]);
}
async function failures(kind: string, by: { ip?: string; subject?: string }, windowSec: number) {
  const r = await query<{ n: string }>(
    "SELECT count(*) AS n FROM attempts WHERE kind = $1 AND ok = FALSE AND at > now() - make_interval(secs => $2) AND ($3::text IS NULL OR ip = $3) AND ($4::text IS NULL OR subject = $4)",
    [kind, windowSec, by.ip ?? null, by.subject ?? null]);
  return Number(r.rows[0].n);
}
/** Locked when: 5 failures for this ID from this IP in 15 min, or 30 for this ID from anywhere in an hour, or 60 from this IP in 15 min. */
export async function loginLocked(username: string, ip: string): Promise<boolean> {
  const [a, b, c] = await Promise.all([
    failures("login", { subject: username, ip }, 900),
    failures("login", { subject: username }, 3600),
    failures("login", { ip }, 900),
  ]);
  return a >= 5 || b >= 30 || c >= 60;
}
/** Generic limiter for open endpoints: max `limit` attempts (any outcome) per `windowSec` from one IP. */
export async function overLimit(kind: string, ip: string, limit: number, windowSec: number): Promise<boolean> {
  const r = await query<{ n: string }>("SELECT count(*) AS n FROM attempts WHERE kind = $1 AND ip = $2 AND at > now() - make_interval(secs => $3)", [kind, ip, windowSec]);
  return Number(r.rows[0].n) >= limit;
}

/* ---------- input rules (same as the sign-up form) ---------- */
export const RESERVED = new Set(["admin", "administrator", "root", "support", "system", "staff", "ceo", "owner", "manager", "shabahang", "info", "contact", "null", "undefined", "api", "login", "panel"]);
export const validUsername = (u: string) => /^[A-Za-z0-9._]{3,32}$/.test(u) && !RESERVED.has(u.toLowerCase());
const COMMON = new Set(["12345678", "123456789", "1234567890", "password", "password1", "qwertyui", "qwerty123", "11111111", "00000000", "iloveyou", "abc12345", "asdfghjk", "shabahang"]);
export function passwordProblem(pw: string, username: string): string | null {
  if (pw.length < 8) return "short";
  if (pw.length > 128) return "long";
  if (COMMON.has(pw.toLowerCase()) || pw.toLowerCase() === username.toLowerCase() || /^(.)\1+$/.test(pw)) return "weak";
  return null;
}
