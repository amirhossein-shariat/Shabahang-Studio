import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { query } from "./db.ts";
import { env } from "./env.ts";

export type Purpose = "verify_email" | "reset_password";
const TTL_SEC = 15 * 60, MAX_TRIES = 5, PER_HOUR = 5, PER_DAY = 10;

/** Persian and Arabic digits typed on a phone keyboard count as normal digits. */
export const latinDigits = (s: string) => s.replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) & 15));

const hash = (userId: number, purpose: Purpose, code: string) => createHmac("sha256", env().appSecret).update(`code:v1:${userId}:${purpose}:${code}`).digest("hex");

/** A fresh 6-digit code replacing the previous one, or null when this account asked too often (limits brute force and mail flooding). */
export async function issueCode(userId: number, purpose: Purpose): Promise<string | null> {
  const subject = `user:${userId}:${purpose}`;
  const n = await query<{ hour: string; day: string }>("SELECT count(*) FILTER (WHERE at > now() - interval '1 hour') AS hour, count(*) AS day FROM attempts WHERE kind = 'code_sent' AND subject = $1 AND at > now() - interval '1 day'", [subject]);
  if (Number(n.rows[0].hour) >= PER_HOUR || Number(n.rows[0].day) >= PER_DAY) return null;
  await query("INSERT INTO attempts (kind, subject, ip, ok) VALUES ('code_sent', $1, '-', TRUE)", [subject]);
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  await query(`INSERT INTO email_codes (user_id, purpose, code_hash, expires_at) VALUES ($1,$2,$3, now() + make_interval(secs => $4))
    ON CONFLICT (user_id, purpose) DO UPDATE SET code_hash = EXCLUDED.code_hash, expires_at = EXCLUDED.expires_at, attempts = 0, used_at = NULL`, [userId, purpose, hash(userId, purpose, code), TTL_SEC]);
  return code;
}

/** Every call costs one of the 5 tries. consume=true also spends the code (atomic: it works once). */
export async function checkCode(userId: number, purpose: Purpose, code: string, consume: boolean): Promise<boolean> {
  if (!/^\d{6}$/.test(code)) return false;
  const r = await query<{ code_hash: string }>("UPDATE email_codes SET attempts = attempts + 1 WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now() AND attempts < $3 RETURNING code_hash", [userId, purpose, MAX_TRIES]);
  if (!r.rows[0]) return false;
  const want = Buffer.from(r.rows[0].code_hash), got = Buffer.from(hash(userId, purpose, code));
  if (!timingSafeEqual(want, got)) return false;
  // a correct code does not use up a try
  await query("UPDATE email_codes SET attempts = attempts - 1 WHERE user_id = $1 AND purpose = $2", [userId, purpose]);
  if (!consume) return true;
  const used = await query("UPDATE email_codes SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL AND code_hash = $3", [userId, purpose, r.rows[0].code_hash]);
  return !!used.rowCount;
}
