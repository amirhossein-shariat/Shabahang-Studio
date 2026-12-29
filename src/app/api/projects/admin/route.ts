import { safe, guardMutation, readJson, json, fail, clientIp, str } from "@/server/http";
import { requireUser } from "@/server/auth";
import { projectAdmin, createProject, changeProject, type ProjectInput } from "@/server/projects";
import { STAGE_TEMPLATES } from "@/lib/projects";

/** Creating, assigning and removing projects: admin and CEO only. */
export const GET = safe(async (req: Request) => {
  const u = await requireUser(req, { roles: ["admin", "ceo"] });
  if (u instanceof Response) return u;
  return json({ ok: true, ...(await projectAdmin()) });
});

function input(v: Record<string, unknown>): ProjectInput | null {
  const title = str(v.title, 120), service = typeof v.service === "string" && Object.hasOwn(STAGE_TEMPLATES, v.service) ? v.service : null;
  if (!title || !service) return null;
  const staff = Array.isArray(v.staff) ? [...new Set(v.staff.map(Number).filter((n) => Number.isSafeInteger(n) && n > 0))].slice(0, 20) : [];
  return { title, service, staff };
}

export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req, { roles: ["admin", "ceo"] });
  if (u instanceof Response) return u;
  const b = await readJson(req);
  if (!b) return fail(400, "bad_request");
  if (b.action === "create") {
    const p = input(b), clientId = Number(b.clientId);
    if (!p || !Number.isSafeInteger(clientId)) return fail(400, "bad_request");
    const r = await createProject(u, clientIp(req), clientId, p);
    return r.result === "ok" ? json({ ok: true, id: r.id }) : fail(409, r.result);
  }
  const id = Number(b.id), action = b.action;
  if (!Number.isSafeInteger(id) || (action !== "update" && action !== "delete" && action !== "restore")) return fail(400, "bad_request");
  const p = action === "update" ? input(b) : null;
  if (action === "update" && !p) return fail(400, "bad_request");
  const r = await changeProject(u, clientIp(req), id, action, p);
  return r === "ok" ? json({ ok: true }) : fail(404, r);
});
