import { clearCookieHeader, currentUser, revokeUserSessions } from "@/server/auth";
import { audit } from "@/server/audit";
import { query } from "@/server/db";
import { clientIp, guardMutation, json, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Body: {} = this device only; {"all":true} = every device. */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const u = await currentUser(req);
  if (u) {
    const all = await req.json().then((b) => b?.all === true).catch(() => false);
    if (all) await revokeUserSessions(u.id); else await query("UPDATE sessions SET revoked_at = now() WHERE id = $1", [u.sessionId]);
    await query("UPDATE users SET last_active_at = NULL WHERE id = $1", [u.id]); // shown offline at once; another open device reports again
    await audit({ actorId: u.id, action: all ? "logout_all" : "logout", target: `user:${u.id}`, ip: clientIp(req) });
  }
  return json({ ok: true }, 200, { "Set-Cookie": clearCookieHeader() });
}

export const POST = safe(postHandler);
