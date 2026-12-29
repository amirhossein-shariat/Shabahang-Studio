import { safe, guardMutation, readJson, json, fail, clientIp } from "@/server/http";
import { requireUser } from "@/server/auth";
import { packageAdmin, checkPackage, createPackage, changePackage } from "@/server/ig";

const roles = ["admin", "ceo"] as const;

export const GET = safe(async (req: Request) => {
  const u = await requireUser(req, { roles: [...roles] });
  if (u instanceof Response) return u;
  return json({ ok: true, ...(await packageAdmin()) });
});

/** { action: "create", clientId, plan, months, startDate, staff } | { action: "update" | "end" | "reopen", id, ... } */
export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req, { roles: [...roles] });
  if (u instanceof Response) return u;
  const body = await readJson(req);
  if (!body) return fail(400, "bad_request");
  const action = body.action;
  if (action === "create") {
    const p = checkPackage(body), clientId = Number(body.clientId);
    if (!p || !Number.isSafeInteger(clientId)) return fail(400, "bad_request");
    const r = await createPackage(u, clientIp(req), clientId, p);
    return r === "ok" ? json({ ok: true }) : fail(409, r);
  }
  if (action === "update" || action === "end" || action === "reopen") {
    const id = Number(body.id), p = action === "update" ? checkPackage(body) : null;
    if (!Number.isSafeInteger(id) || (action === "update" && !p)) return fail(400, "bad_request");
    const r = await changePackage(u, clientIp(req), id, action, p);
    return r === "ok" ? json({ ok: true }) : fail(r === "not_found" ? 404 : 409, r);
  }
  return fail(400, "bad_request");
});
