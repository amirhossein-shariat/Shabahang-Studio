import { query } from "@/server/db";
import { asLang, consumeToken, mailVerification } from "@/server/accounts";
import { checkCode, latinDigits } from "@/server/codes";
import { audit } from "@/server/audit";
import { alertOwner } from "@/server/notify";
import { env } from "@/server/env";
import { clientIp, fail, guardMutation, isEmail, json, readJson, str, safe } from "@/server/http";
import { overLimit, record } from "@/server/auth";

export const dynamic = "force-dynamic";

async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("verify", ip, 20, 3600)) return fail(429, "too_many_requests");
  const b = await readJson(req); const token = b && str(b.token, 100);
  await record("verify", null, ip, true);
  let uid: number | null = null;
  if (token) uid = await consumeToken(token, "verify_email"); // links sent before codes were introduced
  else {
    const email = b && str(b.email, 254)?.toLowerCase();
    if (!email || !isEmail(email)) return fail(400, "bad_email");
    const f = await query<{ id: string; display_name: string }>("SELECT id, display_name FROM users WHERE email_lower = $1 AND deleted_at IS NULL AND email_verified_at IS NULL AND status = 'pending'", [email]);
    const p = f.rows[0];
    if (b.resend === true) {
      // Same answer whether or not the address has an account.
      if (p) void mailVerification(Number(p.id), email, p.display_name, asLang(b.lang)).catch((e) => console.error("[resend]", e));
      return json({ ok: true });
    }
    const code = latinDigits(str(b.code, 20) ?? "").replace(/\s/g, "");
    if (p && (await checkCode(Number(p.id), "verify_email", code, true))) uid = Number(p.id);
  }
  if (!uid) return fail(400, token ? "bad_token" : "bad_code");
  const r = await query<{ username: string; display_name: string; status: string }>("UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()), updated_at = now() WHERE id = $1 RETURNING username, display_name, status", [uid]);
  await audit({ actorId: uid, action: "email_verified", target: `user:${uid}`, ip });
  const u = r.rows[0];
  if (u?.status === "pending") alertOwner("ثبت‌نام جدید منتظر بررسی", `${u.display_name} (${u.username}) ایمیل خود را تأیید کرد. تا تعیین تکلیف شما فقط حساب خودش را می‌بیند.\nبررسی در پنل: ${env().siteUrl}/fa/panel`);
  return json({ ok: true });
}

export const POST = safe(postHandler);
