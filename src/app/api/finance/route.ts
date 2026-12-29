import { safe, guardMutation, readJson, json, fail, clientIp } from "@/server/http";
import { requireUser } from "@/server/auth";
import { financeFor, createInvoice, removeInvoice, runFinance, runAccount, type AccountCommand } from "@/server/finance";
import type { FinanceCommand } from "@/lib/finance";

const ROLES = { roles: ["client", "admin", "ceo"] as ("client" | "admin" | "ceo")[] };
const STATUS = { ok: 200, not_found: 404, forbidden: 403, bad_request: 400, state: 409, no_client: 404, last: 409 } as const;

export const GET = safe(async (req: Request) => {
  const u = await requireUser(req, ROLES);
  if (u instanceof Response) return u;
  return json({ ok: true, ...(await financeFor(u)) });
});

export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req, ROLES);
  if (u instanceof Response) return u;
  const b = await readJson<{ id?: unknown; cmd?: FinanceCommand; create?: { client?: unknown; invoice?: unknown }; remove?: unknown; account?: AccountCommand }>(req, 32 * 1024);
  if (!b) return fail(400, "bad_request");
  const ip = clientIp(req), manager = u.role === "admin" || u.role === "ceo";
  let r: keyof typeof STATUS;
  if (b.account) r = await runAccount(u, ip, b.account);
  else if (b.create) r = manager ? await createInvoice(u, ip, Number(b.create.client) || 0, b.create.invoice) : "forbidden";
  else if (b.remove) r = manager ? await removeInvoice(u, ip, Number(b.remove) || 0) : "forbidden";
  else if (b.cmd && Number.isSafeInteger(b.id)) r = await runFinance(u, ip, Number(b.id), b.cmd);
  else return fail(400, "bad_request");
  if (r !== "ok") return fail(STATUS[r], r);
  return json({ ok: true, ...(await financeFor(u)) });
});
