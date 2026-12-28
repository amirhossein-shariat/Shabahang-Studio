import { query } from "@/server/db";
import { consumeToken } from "@/server/accounts";
import { audit } from "@/server/audit";
import { alertOwner } from "@/server/notify";
import { clientIp, fail, guardMutation, json, readJson, str, safe } from "@/server/http";
import { overLimit, record } from "@/server/auth";

export const dynamic = "force-dynamic";

async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("verify", ip, 20, 3600)) return fail(429, "too_many_requests");
  const b = await readJson(req); const token = b && str(b.token, 100);
  await record("verify", null, ip, true);
  if (!token) return fail(400, "bad_token");
  const uid = await consumeToken(token, "verify_email");
  if (!uid) return fail(400, "bad_token");
  const r = await query<{ username: string; display_name: string; status: string }>("UPDATE users SET email_verified_at = COALESCE(email_verified_at, now()), updated_at = now() WHERE id = $1 RETURNING username, display_name, status", [uid]);
  await audit({ actorId: uid, action: "email_verified", target: `user:${uid}`, ip });
  const u = r.rows[0];
  if (u?.status === "pending") alertOwner("ثبت‌نام جدید منتظر تأیید", `${u.display_name} (${u.username}) ایمیل خود را تأیید کرد و منتظر فعال‌سازی توسط ادمین است.`);
  return json({ ok: true });
}

export const POST = safe(postHandler);
