import { query, tx } from "@/server/db";
import { hashPassword, verifyPassword } from "@/server/crypto";
import { overLimit, passwordProblem, record, requireUser } from "@/server/auth";
import { audit } from "@/server/audit";
import { clientIp, fail, guardMutation, json, readJson, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Change own password (also the forced change after an admin-issued temporary password). Signs out every other device. */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const u = await requireUser(req, { allowPasswordChange: true, allowTotpSetup: true, allowPending: true }); if (u instanceof Response) return u;
  const ip = clientIp(req);
  if (await overLimit("password", ip, 10, 3600)) return fail(429, "too_many_requests");
  const b = await readJson(req); if (!b) return fail(400, "bad_request");
  const cur = typeof b.current === "string" ? b.current : "", next = typeof b.next === "string" ? b.next : "";
  await record("password", String(u.id), ip, true);
  const r = await query<{ password_hash: string }>("SELECT password_hash FROM users WHERE id = $1", [u.id]);
  if (!(await verifyPassword(cur, r.rows[0].password_hash))) return fail(403, "wrong_password");
  const pp = passwordProblem(next, u.username); if (pp) return fail(400, pp);
  if (next === cur) return fail(400, "same_password");
  const hash = await hashPassword(next);
  await tx(async (c) => {
    await c.query("UPDATE users SET password_hash = $2, must_change_password = FALSE, updated_at = now() WHERE id = $1", [u.id, hash]);
    await c.query("UPDATE sessions SET revoked_at = now() WHERE user_id = $1 AND revoked_at IS NULL AND id <> $2", [u.id, u.sessionId]);
    await audit({ actorId: u.id, action: "password_changed", target: `user:${u.id}`, ip }, c);
  });
  return json({ ok: true });
}

export const POST = safe(postHandler);
