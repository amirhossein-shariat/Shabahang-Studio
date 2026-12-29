import { safe, guardMutation, readJson, json, fail, str } from "@/server/http";
import { requireUser } from "@/server/auth";
import { contactsFor, openThread, sendMessage, watchedThreads, watchThread } from "@/server/messages";

const id = (v: string | null) => (v && /^\d{1,15}$/.test(v) ? Number(v) : null);

/** ?with=ID opens a thread; without it only the contact list. CEO only: ?watch=1[&a=ID&b=ID] (read-only oversight). */
export const GET = safe(async (req: Request) => {
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const q = new URL(req.url).searchParams;
  if (q.get("watch")) {
    if (u.role !== "ceo") return fail(403, "forbidden");
    const a = id(q.get("a")), b = id(q.get("b"));
    const messages = a && b ? await watchThread(a, b) : [];
    return messages ? json({ ok: true, watched: await watchedThreads(), messages }) : fail(404, "not_found");
  }
  const other = id(q.get("with"));
  const messages = other ? await openThread(u, other) : [];
  if (!messages) return fail(403, "forbidden");
  return json({ ok: true, contacts: await contactsFor(u), messages });
});

export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const b = await readJson<{ to?: unknown; body?: unknown; file?: unknown }>(req, 32 * 1024);
  const to = Number(b?.to), file = Number.isSafeInteger(b?.file) && Number(b?.file) > 0 ? Number(b?.file) : null, body = str(b?.body, 4000);
  if (!Number.isSafeInteger(to) || to <= 0 || to === u.id || (!body && !file)) return fail(400, "bad_request");
  const r = await sendMessage(u, to, body ?? "", file);
  return r === "ok" ? json({ ok: true }) : fail(r === "too_many" ? 429 : 403, r === "too_many" ? "too_many_requests" : "forbidden");
});
