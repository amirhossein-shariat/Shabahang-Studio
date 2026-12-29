import { safe, guardMutation, json, fail, clientIp } from "@/server/http";
import { requireUser } from "@/server/auth";
import { ownerList, ownerSave, ownerRemove, docGet, docPut, cleanContacts, cleanSettings } from "@/server/owner";

/** /api/owner/invoices[/:id] · /api/owner/settings · /api/owner/contacts — the CEO's invoice tool. */
type Ctx = { params: Promise<{ path: string[] }> };
const ceo = (req: Request) => requireUser(req, { roles: ["ceo"] });

async function body(req: Request): Promise<unknown> {
  if (Number(req.headers.get("content-length") ?? 0) > 256 * 1024) return undefined;
  const t = await req.text();
  try { return t.length <= 256 * 1024 ? JSON.parse(t) : undefined; } catch { return undefined; }
}

export const GET = safe(async (req: Request, { params }: Ctx) => {
  const u = await ceo(req);
  if (u instanceof Response) return u;
  const [what] = (await params).path;
  if (what === "invoices") return json(await ownerList());
  if (what === "settings") return json((await docGet("settings")) ?? {});
  if (what === "contacts") return json(await docGet("contacts"));
  return fail(404, "not_found");
});

export const PUT = safe(async (req: Request, { params }: Ctx) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await ceo(req);
  if (u instanceof Response) return u;
  const [what] = (await params).path;
  const b = await body(req);
  if (b === null || typeof b !== "object") return fail(400, "bad_request");
  if (what === "invoices" && !Array.isArray(b) && Array.isArray((b as { items?: unknown }).items)) {
    const r = await ownerSave(u, clientIp(req), b as Record<string, unknown>);
    return r ? json(r) : fail(404, "not_found");
  }
  if (what === "settings" && !Array.isArray(b)) { await docPut(what, cleanSettings(b)); return json({ ok: true }); }
  if (what === "contacts" && Array.isArray(b)) { await docPut(what, cleanContacts(b)); return json({ ok: true }); }
  return fail(400, "bad_request");
});

export const DELETE = safe(async (req: Request, { params }: Ctx) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await ceo(req);
  if (u instanceof Response) return u;
  const [what, id] = (await params).path;
  if (what !== "invoices" || !id) return fail(404, "not_found");
  await ownerRemove(u, clientIp(req), id);
  return json({ ok: true });
});
