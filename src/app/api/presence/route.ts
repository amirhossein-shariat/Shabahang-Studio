import { safe, guardMutation, json } from "@/server/http";
import { requireUser } from "@/server/auth";
import { query } from "@/server/db";

export const dynamic = "force-dynamic";

/** «I am looking at the panel», sent while the tab is on screen. Passive: it never keeps an idle session alive. */
export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req, { passive: true });
  if (u instanceof Response) return u;
  await query("UPDATE users SET last_active_at = now() WHERE id = $1", [u.id]);
  return json({ ok: true });
});
