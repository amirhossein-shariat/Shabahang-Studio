import { query } from "./db.ts";
import { newToken, sha256 } from "./crypto.ts";
import { env } from "./env.ts";
import { queueMail } from "./mail.ts";
import { issueCode } from "./codes.ts";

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
  const code = await issueCode(userId, "verify_email");
  if (!code) return;
  if (lang === "en") await queueMail(email, "Your confirmation code | Shabahang Studio", `Hello ${name},\n\nYour confirmation code is: ${code}\nIt is valid for 15 minutes.\n\nIf you did not sign up, ignore this message.`);
  else await queueMail(email, "کد تأیید | شباهنگ استودیو", `سلام ${name}،\n\nکد تأیید شما: ${code}\nاین کد ۱۵ دقیقه اعتبار دارد.\n\nاگر شما ثبت‌نام نکرده‌اید، این پیام را نادیده بگیرید.`);
}

/** Someone signed up with an address that already has an account: tell the owner, at most 3 times a day. */
export async function mailAlreadyRegistered(email: string, name: string, username: string, lang: Lang) {
  const n = await query<{ n: string }>("SELECT count(*) AS n FROM attempts WHERE kind = 'dup_notice' AND subject = $1 AND at > now() - interval '1 day'", [email]);
  if (Number(n.rows[0].n) >= 3) return;
  await query("INSERT INTO attempts (kind, subject, ip, ok) VALUES ('dup_notice', $1, '-', TRUE)", [email]);
  if (lang === "en") await queueMail(email, "You already have an account | Shabahang Studio", `Hello ${name},\n\nSomeone tried to sign up with this address, but it already has an account (user ID: ${username}). No new account was made.\n\nTo get in, open the sign-in page and use "Forgot your password?".\n\nIf this was not you, ignore this message.`);
  else await queueMail(email, "این ایمیل قبلاً حساب دارد | شباهنگ استودیو", `سلام ${name}،\n\nبا این ایمیل درخواست ساخت حساب ثبت شد، ولی قبلاً حساب دارد (شناسه: ${username}). حساب تازه‌ای ساخته نشد.\n\nبرای ورود، در صفحه‌ی ورود «رمز را فراموش کرده‌اید؟» را بزنید.\n\nاگر شما نبودید، این پیام را نادیده بگیرید.`);
}

export async function mailReset(userId: number, email: string, name: string, lang: Lang) {
  const code = await issueCode(userId, "reset_password");
  if (!code) return;
  if (lang === "en") await queueMail(email, "Password reset code | Shabahang Studio", `Hello ${name},\n\nYour password reset code is: ${code}\nIt is valid for 15 minutes and works once.\n\nIf you did not ask for it, ignore this message; your password is unchanged.`);
  else await queueMail(email, "کد بازنشانی رمز | شباهنگ استودیو", `سلام ${name}،\n\nکد بازنشانی رمز شما: ${code}\nاین کد ۱۵ دقیقه اعتبار دارد و فقط یک بار کار می‌کند.\n\nاگر شما درخواست نداده‌اید، این پیام را نادیده بگیرید؛ رمز شما تغییری نکرده است.`);
}

export const userDto = (u: { id: number | string; username: string; email: string; display_name: string; role: string; status: string; email_verified_at: Date | null; totp_enabled_at: Date | null; created_at: Date; last_login_at: Date | null; must_change_password?: boolean; deleted_at?: Date | null }) => ({
  id: Number(u.id), username: u.username, email: u.email, name: u.display_name, role: u.role, status: u.status,
  emailVerified: !!u.email_verified_at, totp: !!u.totp_enabled_at, createdAt: u.created_at, lastLoginAt: u.last_login_at, mustChangePassword: !!u.must_change_password, deleted: !!u.deleted_at,
});
