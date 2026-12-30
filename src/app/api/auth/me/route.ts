import { currentUser, PRIVILEGED } from "@/server/auth";
import { json, safe } from "@/server/http";

export const dynamic = "force-dynamic";

async function getHandler(req: Request) {
  const u = await currentUser(req);
  if (!u) return json({ ok: true, user: null }); // 200 so anonymous page loads leave no error in the console
  return json({ ok: true, user: { id: u.id, username: u.username, email: u.email, name: u.displayName, role: u.role, status: u.status, phone: u.phone, avatar: u.avatar, totp: u.totpEnabled, mustChangePassword: u.mustChangePassword, totpRequired: PRIVILEGED.includes(u.role) && !u.totpEnabled } });
}

export const GET = safe(getHandler);
