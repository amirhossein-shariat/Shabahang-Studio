import { query } from "@/server/db";
import { asLang, mailReset } from "@/server/accounts";
import { overLimit, record } from "@/server/auth";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, isEmail, json, readJson, str, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Always answers the same, so it cannot be used to find out which e-mail addresses have accounts. */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("forgot", ip, 5, 3600)) return fail(429, "too_many_requests", {}, { "Retry-After": "3600" });
  const b = await readJson(req); const email = b && str(b.email, 254)?.toLowerCase();
  await record("forgot", email ?? null, ip, true);
  if (!email || !isEmail(email)) return fail(400, "bad_email");
  const r = await query<{ id: string; display_name: string; status: string }>("SELECT id, display_name, status FROM users WHERE email_lower = $1 AND deleted_at IS NULL", [email]);
  const u = r.rows[0];
  // Work happens after we answer, so response time does not reveal whether the address has an account.
  if (u && u.status !== "disabled") void (async () => { await mailReset(Number(u.id), email, u.display_name, asLang(b?.lang)); await audit({ actorId: Number(u.id), action: "password_reset_requested", target: `user:${u.id}`, ip }); })().catch((e) => console.error("[forgot]", e));
  return json({ ok: true });
}

export const POST = safe(postHandler);
