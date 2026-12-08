import { query } from "./db.ts";
import { newToken, sha256 } from "./crypto.ts";
import { env } from "./env.ts";
import { queueMail } from "./mail.ts";

export type Lang = "fa" | "en";
export const asLang = (v: unknown): Lang => (v === "en" ? "en" : "fa");

/** One-time e-mail token. Only the hash is stored; older unused tokens of the same purpose are voided. */
export async function issueToken(userId: number, purpose: "verify_email" | "reset_password", ttlSec: number): Promise<string> {
  const token = newToken();
  await query("UPDATE email_tokens SET used_at = now() WHERE user_id = $1 AND purpose = $2 AND used_at IS NULL", [userId, purpose]);
  await query("INSERT INTO email_tokens (user_id, purpose, token_hash, expires_at) VALUES ($1,$2,$3, now() + make_interval(secs => $4))", [userId, purpose, sha256(token), ttlSec]);
  return token;
}

/** Marks the token used and returns its user, or null if unknown / used / expired. Atomic: a token works once even under a race. */
export async function consumeToken(token: string, purpose: "verify_email" | "reset_password"): Promise<number | null> {
  if (!token || token.length > 100) return null;
  const r = await query<{ user_id: string }>("UPDATE email_tokens SET used_at = now() WHERE token_hash = $1 AND purpose = $2 AND used_at IS NULL AND expires_at > now() RETURNING user_id", [sha256(token), purpose]);
  return r.rows[0] ? Number(r.rows[0].user_id) : null;
}

export async function mailVerification(userId: number, email: string, name: string, lang: Lang) {
  const t = await issueToken(userId, "verify_email", 48 * 3600);
  const link = `${env().siteUrl}/${lang}/verify?token=${t}`;
  await queueMail(email, "تأیید ایمیل | شباهنگ استودیو", `سلام ${name}،\n\nبرای تأیید ایمیل و تکمیل ثبت‌نام روی لینک زیر بزنید (۴۸ ساعت اعتبار دارد):\n${link}\n\nپس از تأیید، حساب شما برای بررسی و فعال‌سازی به تیم شباهنگ می‌رسد.\nاگر شما ثبت‌نام نکرده‌اید، این پیام را نادیده بگیرید.`);
}

export async function mailReset(userId: number, email: string, name: string, lang: Lang) {
  const t = await issueToken(userId, "reset_password", 3600);
  const link = `${env().siteUrl}/${lang}/reset?token=${t}`;
  await queueMail(email, "بازنشانی رمز | شباهنگ استودیو", `سلام ${name}،\n\nبرای انتخاب رمز جدید روی لینک زیر بزنید (یک ساعت اعتبار دارد و فقط یک بار کار می‌کند):\n${link}\n\nاگر شما درخواست نداده‌اید، این پیام را نادیده بگیرید؛ رمز شما تغییری نکرده است.`);
}

export const userDto = (u: { id: number | string; username: string; email: string; display_name: string; role: string; status: string; email_verified_at: Date | null; totp_enabled_at: Date | null; created_at: Date; last_login_at: Date | null; must_change_password?: boolean; deleted_at?: Date | null }) => ({
  id: Number(u.id), username: u.username, email: u.email, name: u.display_name, role: u.role, status: u.status,
  emailVerified: !!u.email_verified_at, totp: !!u.totp_enabled_at, createdAt: u.created_at, lastLoginAt: u.last_login_at, mustChangePassword: !!u.must_change_password, deleted: !!u.deleted_at,
});
