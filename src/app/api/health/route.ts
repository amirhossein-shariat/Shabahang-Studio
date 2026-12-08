import { query } from "@/server/db";
import { json } from "@/server/http";

export const dynamic = "force-dynamic";
/** For the load balancer / uptime monitor: 200 only when the database answers. Reveals nothing else. */
export async function GET() {
  try { await query("SELECT 1"); return json({ ok: true }); } catch { return json({ ok: false }, 503); }
}
