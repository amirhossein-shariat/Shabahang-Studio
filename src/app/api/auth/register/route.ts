import { query } from "@/server/db";
import { hashPassword } from "@/server/crypto";
import { record, overLimit, validUsername, passwordProblem } from "@/server/auth";
import { asLang, mailVerification } from "@/server/accounts";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, isEmail, json, readJson, str, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Self sign-up ALWAYS creates a pending client. Roles come only from an admin, never from this request. */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("signup", ip, 5, 3600)) return fail(429, "too_many_requests", {}, { "Retry-After": "3600" });
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  if (typeof b.website === "string" && b.website) return json({ ok: true }); // honeypot: pretend success
  const name = str(b.name, 100), username = str(b.username, 32), email = str(b.email, 254)?.toLowerCase(), password = typeof b.password === "string" ? b.password : "";
  if (!name || !username || !email || !password) return fail(400, "required");
  if (!validUsername(username)) return fail(400, "bad_id");
  if (!isEmail(email)) return fail(400, "bad_email");
  const pp = passwordProblem(password, username); if (pp) return fail(400, pp);
  await record("signup", username.toLowerCase(), ip, true);

  const taken = await query("SELECT 1 FROM users WHERE username_lower = $1", [username.toLowerCase()]);
  if (taken.rowCount) return fail(409, "username_taken");
  const dupMail = await query("SELECT 1 FROM users WHERE email_lower = $1", [email]);
  if (dupMail.rowCount) return json({ ok: true }); // do not reveal that the address is registered

  try {
    const hash = await hashPassword(password);
    const r = await query<{ id: string }>("INSERT INTO users (username, username_lower, email, email_lower, display_name, password_hash) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [username, username.toLowerCase(), email, email, name, hash]);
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
