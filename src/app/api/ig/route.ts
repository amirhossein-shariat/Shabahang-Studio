import { safe, guardMutation, readJson, json, fail, clientIp } from "@/server/http";
import { requireUser } from "@/server/auth";
import { workspacesFor, notesFor, runCommand, readNotes } from "@/server/ig";
import type { Command } from "@/lib/ig/actions";

/** The signed-in user's Instagram workspaces (filtered by role) and notifications. */
export const GET = safe(async (req: Request) => {
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const [clients, notes] = await Promise.all([workspacesFor(u), notesFor(u)]);
  return json({ ok: true, clients, notes });
});

/** One change: { wid, cmd } — or { read: "all" | noteId } to mark notifications as read. */
export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const body = await readJson<{ wid?: unknown; cmd?: unknown; read?: unknown }>(req, 64 * 1024);
  if (!body) return fail(400, "bad_request");
  if (body.read !== undefined) {
    const id = body.read === "all" ? undefined : Number(body.read);
    if (id !== undefined && !Number.isSafeInteger(id)) return fail(400, "bad_request");
    await readNotes(u, id);
    return json({ ok: true });
  }
  const wid = typeof body.wid === "string" && /^\d{1,15}$/.test(body.wid) ? body.wid : null;
  const cmd = body.cmd && typeof body.cmd === "object" && typeof (body.cmd as Command).a === "string" ? (body.cmd as Command) : null;
  if (!wid || !cmd) return fail(400, "bad_request");
  const r = await runCommand(u, clientIp(req), wid, cmd);
  return json({ ok: r.status === 200, saved: r.saved, error: r.error, toast: r.toast, ask: r.ask, created: r.created, client: r.client }, r.status);
});
