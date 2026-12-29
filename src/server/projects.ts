/* Who may open which project, applying changes atomically, history, notifications. */
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { query, tx } from "./db.ts";
import { audit } from "./audit.ts";
import type { SessionUser } from "./auth.ts";
import { applyProject, emptyDoc, forCustomer, type Project, type ProjectCommand, type ProjectDoc, type ProjectNote } from "../lib/projects.ts";

type Row = { id: string; client_id: string; client_name: string; title: string; service: string; data: ProjectDoc; rev: string; staff: { id: number; name: string }[] | null };
const newId = () => randomUUID().slice(0, 12);

/** The one access rule for projects: $1 = user id, $2 = role. */
const ACCESS = `SELECT p.id, p.client_id, c.display_name AS client_name, p.title, p.service, p.data, p.rev,
    (SELECT json_agg(json_build_object('id', u.id, 'name', u.display_name) ORDER BY u.id) FROM project_staff s JOIN users u ON u.id = s.user_id WHERE s.project_id = p.id) AS staff
  FROM projects p JOIN users c ON c.id = p.client_id AND c.deleted_at IS NULL
  WHERE p.deleted_at IS NULL AND (
    ($2 = 'client' AND p.client_id = $1) OR
    ($2 = 'staff' AND EXISTS (SELECT 1 FROM project_staff s WHERE s.project_id = p.id AND s.user_id = $1)) OR
    ($2 IN ('admin','ceo')))`;

const hydrate = (r: Row): Project => ({ ...r.data, events: r.data.events ?? [], id: String(r.id), clientId: Number(r.client_id), clientName: r.client_name, title: r.title, service: r.service, staff: (r.staff ?? []).map((s) => ({ id: Number(s.id), name: s.name })) });
const view = (u: SessionUser, p: Project) => (u.role === "client" ? forCustomer(p) : p);
const docOf = (p: Project): ProjectDoc => ({ stages: p.stages, reports: p.reports, deliveries: p.deliveries, events: p.events, rating: p.rating });

export async function projectsFor(u: SessionUser): Promise<Project[]> {
  const r = await query<Row>(`${ACCESS} ORDER BY p.id DESC LIMIT 200`, [u.id, u.role]);
  return r.rows.map((x) => view(u, hydrate(x)));
}

async function addNotes(c: PoolClient, pid: string, clientId: number, actor: SessionUser, notes: ProjectNote[]) {
  for (const n of notes) {
    const to = n.to === "client" ? [String(clientId)]
      : (await c.query<{ id: string }>(`SELECT u.id FROM project_staff s JOIN users u ON u.id = s.user_id AND u.status = 'active' AND u.deleted_at IS NULL WHERE s.project_id = $1
           UNION SELECT id FROM users WHERE role = 'ceo' AND status = 'active' AND deleted_at IS NULL`, [pid])).rows.map((x) => String(x.id));
    for (const id of to) {
      if (id === String(actor.id)) continue;
      const t = n.t.slice(0, 2000), link = `project|${pid}`;
      const dup = await c.query("UPDATE panel_notes SET created_at = now() WHERE user_id = $1 AND project_id = $2 AND text = $3 AND read_at IS NULL", [id, pid, t]);
      if (!dup.rowCount) await c.query("INSERT INTO panel_notes (user_id, project_id, text, link) VALUES ($1,$2,$3,$4)", [id, pid, t, link]);
    }
  }
}

export async function runProjectCommand(u: SessionUser, ip: string, pid: string, cmd: ProjectCommand) {
  return tx(async (c) => {
    const found = await c.query<Row>(`${ACCESS} AND p.id = $3 FOR UPDATE OF p`, [u.id, u.role, pid]);
    const row = found.rows[0];
    if (!row) return { status: 404, error: "not_found" as const };
    const before = hydrate(row), next = structuredClone(before);
    const res = applyProject(next, row.title, { role: u.role === "client" ? "client" : "staff", name: u.displayName }, cmd, newId, new Date().toISOString());
    if (res.error) return { status: res.error === "forbidden" ? 403 : res.error === "bad_request" ? 400 : 409, error: res.error, project: view(u, before) };
    const doc = JSON.stringify(docOf(next));
    if (doc.length > 1024 * 1024) return { status: 409, error: "limit" as const, project: view(u, before) };
    await c.query("INSERT INTO project_history (project_id, rev, actor_id, command, data) VALUES ($1,$2,$3,$4,$5)", [pid, row.rev, u.id, cmd.a, JSON.stringify(row.data)]);
    await c.query("UPDATE projects SET data = $2, rev = rev + 1, updated_at = now() WHERE id = $1", [pid, doc]);
    if (res.audit) await audit({ actorId: u.id, action: `پروژه: ${res.audit}`.slice(0, 500), target: `project:${pid}`, ip }, c);
    await addNotes(c, pid, before.clientId, u, res.notes);
    return { status: 200, toast: res.toast, project: view(u, next) };
  });
}

/* ---------- create / edit / remove (admin and CEO) ---------- */
export type ProjectInput = { title: string; service: string; staff: number[] };
const setStaff = async (c: PoolClient, pid: string | number, staff: number[]) => {
  await c.query("DELETE FROM project_staff WHERE project_id = $1", [pid]);
  await c.query("INSERT INTO project_staff (project_id, user_id) SELECT $1, id FROM users WHERE id = ANY($2::bigint[]) AND role <> 'client' AND status = 'active' AND deleted_at IS NULL", [pid, staff]);
};

export async function createProject(actor: SessionUser, ip: string, clientId: number, p: ProjectInput): Promise<{ result: "ok" | "no_client"; id?: string }> {
  return tx(async (c) => {
    const cu = await c.query("SELECT 1 FROM users WHERE id = $1 AND role = 'client' AND status = 'active' AND deleted_at IS NULL", [clientId]);
    if (!cu.rowCount) return { result: "no_client" as const };
    const r = await c.query<{ id: string }>("INSERT INTO projects (client_id, title, service, data, created_by) VALUES ($1,$2,$3,$4,$5) RETURNING id", [clientId, p.title, p.service, JSON.stringify(emptyDoc(p.service, newId)), actor.id]);
    const id = String(r.rows[0].id);
    await setStaff(c, id, p.staff);
    await audit({ actorId: actor.id, action: "پروژه: ساخته شد", target: `project:${id} user:${clientId}`, ip }, c);
    await addNotes(c, id, clientId, actor, [{ to: "client", t: `پروژه‌ی «${p.title}» برای شما ساخته شد.` }]);
    return { result: "ok" as const, id };
  });
}

export async function changeProject(actor: SessionUser, ip: string, pid: number, action: "update" | "delete" | "restore", p: ProjectInput | null): Promise<"ok" | "not_found"> {
  return tx(async (c) => {
    if (!(await c.query("SELECT 1 FROM projects WHERE id = $1 FOR UPDATE", [pid])).rowCount) return "not_found";
    if (action === "delete") await c.query("UPDATE projects SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL", [pid]);
    else if (action === "restore") await c.query("UPDATE projects SET deleted_at = NULL WHERE id = $1", [pid]);
    else if (p) {
      await c.query("UPDATE projects SET title = $2, service = $3, rev = rev + 1, updated_at = now() WHERE id = $1", [pid, p.title, p.service]);
      await setStaff(c, pid, p.staff);
    }
    await audit({ actorId: actor.id, action: `پروژه: ${action === "update" ? "ویرایش و واگذاری" : action === "delete" ? "حذف" : "بازیابی"}`, target: `project:${pid}${p ? ` staff:${p.staff.join(",")}` : ""}`, ip }, c);
    return "ok";
  });
}

export async function projectAdmin() {
  const [removed, people] = await Promise.all([
    query<{ id: string; title: string; client_name: string }>("SELECT p.id, p.title, c.display_name AS client_name FROM projects p JOIN users c ON c.id = p.client_id WHERE p.deleted_at IS NOT NULL ORDER BY p.deleted_at DESC LIMIT 50"),
    query<{ id: string; display_name: string; role: string }>("SELECT id, display_name, role FROM users WHERE status = 'active' AND deleted_at IS NULL ORDER BY display_name LIMIT 500"),
  ]);
  const person = (x: { id: string; display_name: string }) => ({ id: Number(x.id), name: x.display_name });
  return { removed: removed.rows.map((x) => ({ id: String(x.id), title: x.title, client: x.client_name })), clients: people.rows.filter((x) => x.role === "client").map(person), executors: people.rows.filter((x) => x.role !== "client").map(person) };
}
