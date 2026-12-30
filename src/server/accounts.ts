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

/** The name is typed by whoever filled the form, and the mail may reach a stranger: one short line, never a link. */
export const mailName = (name: string) => {
  const n = name.replace(/\s+/g, " ").trim().slice(0, 40);
  return /:\/\/|www\.|\.[a-z]{2,}(\/|\s|$)|@/i.test(n) ? "" : n;
};
const helloFa = (name: string) => (mailName(name) ? `سلام ${mailName(name)} عزیز،` : "سلام،");
const helloEn = (name: string) => (mailName(name) ? `Dear ${mailName(name)},` : "Hello,");
const signFa = () => `با احترام\nتیم شباهنگ استودیو\n${env().siteUrl}`;
const signEn = () => `Kind regards,\nThe Shabahang Studio team\n${env().siteUrl}`;

export async function mailVerification(userId: number, email: string, name: string, lang: Lang) {
  const code = await issueCode(userId, "verify_email");
  if (!code) return;
  if (lang === "en") await queueMail(email, "Confirm your email | Shabahang Studio", `${helloEn(name)}\n\nWelcome to Shabahang Studio. To finish signing up, enter this code on the sign-in page:\n\nConfirmation code: ${code}\n\nThe code is valid for 15 minutes. Please do not share it; our team will never ask you for it.\n\nIf you did not sign up, you can safely ignore this email.\n\n${signEn()}`);
  else await queueMail(email, "کد تأیید ثبت‌نام | شباهنگ استودیو", `${helloFa(name)}\n\nبه شباهنگ استودیو خوش آمدید. برای تکمیل ثبت‌نام، این کد را در صفحه ورود سایت وارد کنید:\n\nکد تأیید: ${code}\n\nاین کد تا ۱۵ دقیقه معتبر است. لطفاً آن را در اختیار کسی قرار ندهید؛ همکاران ما هرگز این کد را از شما نمی‌خواهند.\n\nاگر شما ثبت‌نام نکرده‌اید، این ایمیل را نادیده بگیرید.\n\n${signFa()}`);
}

/** Someone signed up with an address that already has an account: tell the owner, at most 3 times a day. */
export async function mailAlreadyRegistered(email: string, name: string, username: string, lang: Lang) {
  const n = await query<{ n: string }>("SELECT count(*) AS n FROM attempts WHERE kind = 'dup_notice' AND subject = $1 AND at > now() - interval '1 day'", [email]);
  if (Number(n.rows[0].n) >= 3) return;
  await query("INSERT INTO attempts (kind, subject, ip, ok) VALUES ('dup_notice', $1, '-', TRUE)", [email]);
  if (lang === "en") await queueMail(email, "You already have an account | Shabahang Studio", `${helloEn(name)}\n\nWe received a sign-up request with this email address. It already has an account (user ID: ${username}), so no new account was made.\n\nTo get in, open the sign-in page and choose "Forgot your password?".\n\nIf this was not you, no action is needed.\n\n${signEn()}`);
  else await queueMail(email, "این ایمیل قبلاً حساب دارد | شباهنگ استودیو", `${helloFa(name)}\n\nبرای این ایمیل درخواست ثبت‌نام دریافت کردیم، اما از قبل حساب دارد (شناسه کاربری: ${username})؛ بنابراین حساب تازه‌ای ساخته نشد.\n\nبرای ورود، در صفحه ورود گزینه «رمز را فراموش کرده‌اید؟» را بزنید.\n\nاگر این درخواست از شما نبوده، نیازی به کاری نیست.\n\n${signFa()}`);
}

export async function mailReset(userId: number, email: string, name: string, lang: Lang) {
  const code = await issueCode(userId, "reset_password");
  if (!code) return;
  if (lang === "en") await queueMail(email, "Reset your password | Shabahang Studio", `${helloEn(name)}\n\nWe received a request to reset the password of your account. Enter this code on the sign-in page and choose a new password:\n\nReset code: ${code}\n\nThe code is valid for 15 minutes and works once. Please do not share it; our team will never ask you for it.\n\nIf you did not ask for this, ignore this email. Your password has not changed.\n\n${signEn()}`);
  else await queueMail(email, "بازیابی رمز عبور | شباهنگ استودیو", `${helloFa(name)}\n\nدرخواست بازیابی رمز عبور حساب شما را دریافت کردیم. این کد را در صفحه ورود سایت وارد کنید و رمز تازه‌ای بسازید:\n\nکد بازیابی: ${code}\n\nاین کد تا ۱۵ دقیقه معتبر است و فقط یک بار کار می‌کند. لطفاً آن را در اختیار کسی قرار ندهید؛ همکاران ما هرگز این کد را از شما نمی‌خواهند.\n\nاگر شما چنین درخواستی نداده‌اید، این ایمیل را نادیده بگیرید؛ رمز شما تغییری نکرده است.\n\n${signFa()}`);
}

export async function mailApproved(email: string, name: string) {
  await queueMail(email, "حساب شما فعال شد | شباهنگ استودیو", `${helloFa(name)}\n\nحساب شما بررسی و فعال شد. اکنون همه بخش‌های پنل، از سفارش پروژه و گفت‌وگو تا امور مالی، در دسترس شماست.\n\nورود به پنل:\n${env().siteUrl}/fa/login\n\n${signFa()}`);
}

export const userDto = (u: { id: number | string; username: string; email: string; display_name: string; role: string; status: string; email_verified_at: Date | null; totp_enabled_at: Date | null; created_at: Date; last_login_at: Date | null; must_change_password?: boolean; deleted_at?: Date | null; phone?: string | null; avatar_file_id?: string | number | null; online?: boolean }) => ({
  id: Number(u.id), username: u.username, email: u.email, name: u.display_name, role: u.role, status: u.status,
  emailVerified: !!u.email_verified_at, totp: !!u.totp_enabled_at, createdAt: u.created_at, lastLoginAt: u.last_login_at, mustChangePassword: !!u.must_change_password, deleted: !!u.deleted_at, phone: u.phone ?? null, avatar: u.avatar_file_id ? Number(u.avatar_file_id) : null, online: !!u.online,
});
