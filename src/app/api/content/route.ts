import { safe, guardMutation, json, fail, clientIp } from "@/server/http";
import { requireUser } from "@/server/auth";
import { contentState, saveDraft, saveVersion, version, publish } from "@/server/content";

const ceo = (req: Request) => requireUser(req, { roles: ["ceo"] });

export const GET = safe(async (req: Request) => {
  const u = await ceo(req);
  if (u instanceof Response) return u;
  const id = Number(new URL(req.url).searchParams.get("version") ?? 0);
  if (id) { const data = await version(id); return data ? json({ ok: true, data }) : fail(404, "not_found"); }
  return json({ ok: true, ...(await contentState()) });
});

export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await ceo(req);
  if (u instanceof Response) return u;
  const MAX = 900 * 1024;
  if (Number(req.headers.get("content-length") ?? 0) > MAX) return fail(413, "too_large");
  const t = await req.text();
  if (t.length > MAX) return fail(413, "too_large");
  let b: { draft?: unknown; version?: { note?: unknown; changes?: unknown; data?: unknown }; publish?: unknown };
  try { b = JSON.parse(t); } catch { return fail(400, "bad_request"); }
  if (b?.draft !== undefined) return (await saveDraft(b.draft)) ? json({ ok: true }) : fail(400, "bad_request");
  if (b?.version) return (await saveVersion(u, clientIp(req), b.version.note, b.version.changes, b.version.data)) ? json({ ok: true, ...(await contentState()) }) : fail(400, "bad_request");
  if (b?.publish === true) {
    const r = await publish(u, clientIp(req));
    return "error" in r ? json({ ok: false, error: r.error }, 409) : json({ ok: true, ...r });
  }
  return fail(400, "bad_request");
});
