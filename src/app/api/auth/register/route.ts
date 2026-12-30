import { query } from "@/server/db";
import { hashPassword } from "@/server/crypto";
import { record, overLimit, validUsername, passwordProblem } from "@/server/auth";
import { cleanPhone } from "@/server/phone";
import { asLang, mailAlreadyRegistered, mailVerification } from "@/server/accounts";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, isEmail, json, readJson, str, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Self sign-up ALWAYS creates a pending client. Roles come only from an admin, never from this request. */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("signup", ip, 5, 3600)) return fail(429, "too_many_requests", {}, { "Retry-After": "3600" });
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  if (typeof b.hp_x7 === "string" && b.hp_x7) {
    // Trap field filled: pretend success, but leave a trace so a wrongly caught person can be seen (rate limit above bounds it)
    await record("signup", null, ip, false);
    await audit({ actorId: null, action: "signup_trapped", target: str(b.email, 254)?.toLowerCase() ?? undefined, ip });
    return json({ ok: true });
  }
  const name = str(b.name, 100), username = str(b.username, 32), email = str(b.email, 254)?.toLowerCase(), password = typeof b.password === "string" ? b.password : "";
  if (!name || !username || !email || !password || !str(b.phone, 30)) return fail(400, "required");
  if (!validUsername(username)) return fail(400, "bad_id");
  if (!isEmail(email)) return fail(400, "bad_email");
  const phone = cleanPhone(b.phone); if (!phone) return fail(400, "bad_phone");
  const pp = passwordProblem(password, username); if (pp) return fail(400, pp);
  await record("signup", username.toLowerCase(), ip, true);

  const taken = await query("SELECT 1 FROM users WHERE username_lower = $1", [username.toLowerCase()]);
  if (taken.rowCount) return fail(409, "username_taken");
  const dupMail = await query<{ id: string; username: string; display_name: string; deleted_at: Date | null }>("SELECT id, username, display_name, deleted_at FROM users WHERE email_lower = $1", [email]);
  const owner = dupMail.rows[0];
  if (owner) {
    // Same answer as a new sign-up (the address is not revealed); only its owner is told by e-mail.
    // No new card appears for this, so it leaves a line in the audit log.
    await audit({ actorId: null, action: "signup_duplicate_email", target: `user:${owner.id}`, ip });
    if (!owner.deleted_at) await mailAlreadyRegistered(email, owner.display_name, owner.username, asLang(b.lang));
    return json({ ok: true });
  }

  try {
    const hash = await hashPassword(password);
    const r = await query<{ id: string }>("INSERT INTO users (username, username_lower, email, email_lower, display_name, password_hash, phone) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id", [username, username.toLowerCase(), email, email, name, hash, phone]);
    const id = Number(r.rows[0].id);
    await audit({ actorId: id, action: "signup", target: `user:${id}`, ip });
    await mailVerification(id, email, name, asLang(b.lang));
  } catch (e) {
    if ((e as { code?: string }).code === "23505") return fail(409, "username_taken");
    throw e;
  }
  return json({ ok: true });
}

export const POST = safe(postHandler);
