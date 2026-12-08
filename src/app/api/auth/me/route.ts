import { currentUser, PRIVILEGED } from "@/server/auth";
import { fail, json } from "@/server/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const u = await currentUser(req);
  if (!u) return fail(401, "unauthorized");
  return json({ ok: true, user: { id: u.id, username: u.username, email: u.email, name: u.displayName, role: u.role, totp: u.totpEnabled, mustChangePassword: u.mustChangePassword, totpRequired: PRIVILEGED.includes(u.role) && !u.totpEnabled } });
}
