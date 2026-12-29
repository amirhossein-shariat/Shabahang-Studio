import { safe, guardMutation, readJson, json, fail, clientIp } from "@/server/http";
import { requireUser } from "@/server/auth";
import { projectsFor, runProjectCommand } from "@/server/projects";
import type { ProjectCommand } from "@/lib/projects";

/** The signed-in user's projects, filtered by role. */
export const GET = safe(async (req: Request) => {
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  return json({ ok: true, projects: await projectsFor(u) });
});

/** One change to one project: { pid, cmd }. */
export const POST = safe(async (req: Request) => {
  const g = guardMutation(req);
  if (g) return g;
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const body = await readJson<{ pid?: unknown; cmd?: unknown }>(req, 32 * 1024);
  const pid = typeof body?.pid === "string" && /^\d{1,15}$/.test(body.pid) ? body.pid : null;
  const cmd = body?.cmd && typeof body.cmd === "object" && typeof (body.cmd as ProjectCommand).a === "string" ? (body.cmd as ProjectCommand) : null;
  if (!pid || !cmd) return fail(400, "bad_request");
  const r = await runProjectCommand(u, clientIp(req), pid, cmd);
  return json({ ok: r.status === 200, error: r.error, toast: r.toast, project: r.project }, r.status);
});
