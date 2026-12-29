/* Server side of the Instagram workspaces: who may open which one, applying commands atomically, history, notifications. */
import type { PoolClient } from "pg";
import { query, tx, type Q } from "./db.ts";
import { audit } from "./audit.ts";
import type { SessionUser } from "./auth.ts";
import { emptyWorkspace, pendingFor, parseKey, validKey, type IgClient } from "../lib/ig/model.ts";
import { apply, type Command, type Note } from "../lib/ig/actions.ts";
import { forClient } from "../lib/ig/project.ts";
import { projectsFor } from "./projects.ts";

type Row = { id: string; client_id: string; plan: IgClient["plan"]; months: number; start_date: string; data: IgClient; rev: string; client_name: string };

/** The workspaces this user may open. Every read and write goes through this one rule. */
const ACCESS = `SELECT w.id, w.client_id, w.plan, w.months, w.start_date, w.data, w.rev, c.display_name AS client_name
  FROM ig_workspaces w JOIN users c ON c.id = w.client_id AND c.deleted_at IS NULL
  WHERE w.ended_at IS NULL AND (
    ($2 = 'client' AND w.client_id = $1) OR
    ($2 = 'staff' AND EXISTS (SELECT 1 FROM ig_staff s WHERE s.workspace_id = w.id AND s.user_id = $1)) OR
    ($2 IN ('admin','ceo'))
  )`;

/** Columns are the truth for package facts and the name; the document holds the work. */
const hydrate = (r: Row): IgClient => ({ ...r.data, id: String(r.id), userId: String(r.client_id), name: r.client_name, plan: r.plan, months: r.months, startDate: r.start_date });
const view = (u: SessionUser, cl: IgClient) => (u.role === "client" ? forClient(cl) : cl);

export async function workspacesFor(u: SessionUser): Promise<IgClient[]> {
  const r = await query<Row>(`${ACCESS} ORDER BY w.id`, [u.id, u.role]);
  return r.rows.map((row) => view(u, hydrate(row)));
}

async function addNotes(c: PoolClient, wid: string, clientId: string, actor: SessionUser, notes: Note[]) {
  for (const n of notes) {
    const sql = n.to === "client" ? "SELECT $1::bigint AS id"
      : n.to === "ceo" ? "SELECT id FROM users WHERE role = 'ceo' AND status = 'active' AND deleted_at IS NULL AND $1::bigint IS NOT NULL"
      // the assigned executors; if nobody is assigned, the CEO
      : `WITH s AS (SELECT u.id FROM ig_staff a JOIN users u ON u.id = a.user_id AND u.status = 'active' AND u.deleted_at IS NULL WHERE a.workspace_id = $1)
         SELECT id FROM s UNION ALL SELECT id FROM users WHERE role = 'ceo' AND status = 'active' AND deleted_at IS NULL AND NOT EXISTS (SELECT 1 FROM s)`;
    const to = await c.query<{ id: string }>(sql, [n.to === "client" ? clientId : wid]);
    for (const t of to.rows) {
      if (String(t.id) === String(actor.id)) continue;
      // repeated edits must not flood the list: an identical unread note is refreshed instead
      const dup = await c.query("UPDATE panel_notes SET created_at = now(), sticky = sticky OR $5 WHERE user_id = $1 AND workspace_id = $2 AND text = $3 AND link IS NOT DISTINCT FROM $4 AND read_at IS NULL", [t.id, wid, n.t.slice(0, 2000), n.link ?? null, !!n.sticky]);
      if (!dup.rowCount) await c.query("INSERT INTO panel_notes (user_id, workspace_id, text, link, sticky) VALUES ($1,$2,$3,$4,$5)", [t.id, wid, n.t.slice(0, 2000), n.link ?? null, !!n.sticky]);
    }
  }
}

export type RunResult = { status: number; saved?: boolean; error?: string; toast?: string; ask?: { t: string; link: string; dec: boolean }; created?: string; client?: IgClient };
const MAX_BYTES = 4 * 1024 * 1024;

export async function runCommand(u: SessionUser, ip: string, wid: string, cmd: Command): Promise<RunResult> {
  return tx(async (c) => {
    const found = await c.query<Row>(`${ACCESS} AND w.id = $3 FOR UPDATE OF w`, [u.id, u.role, wid]);
    const row = found.rows[0];
    if (!row) return { status: 404, error: "not_found" };
    const before = hydrate(row), next = structuredClone(before);
    const res = apply(next, { role: u.role === "client" ? "client" : "staff", name: u.displayName }, cmd);
    if (res.error) return { status: res.error === "forbidden" ? 403 : 409, error: res.error, client: view(u, before) };
    let current = before;
    if (res.changed) {
      const doc = JSON.stringify(next);
      if (doc.length > MAX_BYTES) return { status: 409, error: "limit", client: view(u, before) };
      // snapshot the previous version; rapid autosaves of one person are folded into one snapshot per 3 minutes
      const quiet = cmd.a === "field" || cmd.a === "seen" || cmd.a === "sseen";
      if (cmd.a !== "seen" && cmd.a !== "sseen") {
        await c.query(`INSERT INTO ig_history (workspace_id, rev, actor_id, command, data)
          SELECT $1,$2,$3,$4,$5 WHERE NOT $6 OR NOT EXISTS (SELECT 1 FROM ig_history WHERE workspace_id = $1 AND actor_id = $3 AND at > now() - interval '3 minutes')`,
          [wid, row.rev, u.id, cmd.a, JSON.stringify(row.data), quiet]);
      }
      await c.query("UPDATE ig_workspaces SET data = $2, rev = rev + 1, updated_at = now() WHERE id = $1", [wid, doc]);
      current = next;
    }
    for (const a of res.audit) await audit({ actorId: u.id, action: `ig: ${a.action}`.slice(0, 500), target: `ig:${wid} ${a.target}`.slice(0, 200), ip }, c);
    await addNotes(c, wid, row.client_id, u, res.notes);
    return { status: 200, saved: res.changed || res.notes.length > 0, toast: res.toast, ask: res.ask, created: res.created, client: view(u, current) };
  });
}

/* ---------- packages (admin / CEO) ---------- */
export type Person = { id: number; name: string; username: string; role: string };
export async function packageAdmin(db: Q = { query }) {
  const [ws, people] = await Promise.all([
    db.query<{ id: string; client_id: string; name: string; username: string; plan: string; months: number; start_date: string; ended_at: Date | null; staff: string[] | null }>(
      `SELECT w.id, w.client_id, u.display_name AS name, u.username, w.plan, w.months, w.start_date, w.ended_at,
        (SELECT array_agg(s.user_id::text) FROM ig_staff s WHERE s.workspace_id = w.id) AS staff
       FROM ig_workspaces w JOIN users u ON u.id = w.client_id ORDER BY w.ended_at IS NOT NULL, w.id DESC LIMIT 200`),
    db.query<{ id: string; display_name: string; username: string; role: string }>("SELECT id, display_name, username, role FROM users WHERE status = 'active' AND deleted_at IS NULL ORDER BY display_name LIMIT 500"),
  ]);
  const person = (p: (typeof people.rows)[number]): Person => ({ id: Number(p.id), name: p.display_name, username: p.username, role: p.role });
  return {
    packages: ws.rows.map((w) => ({ id: Number(w.id), clientId: Number(w.client_id), name: w.name, username: w.username, plan: w.plan, months: w.months, startDate: w.start_date, ended: !!w.ended_at, staff: (w.staff ?? []).map(Number) })),
    clients: people.rows.filter((p) => p.role === "client").map(person),
    executors: people.rows.filter((p) => p.role !== "client").map(person),
  };
}

export type PackageInput = { plan: IgClient["plan"]; months: number; startDate: string; staff: number[] };
export function checkPackage(v: Record<string, unknown>): PackageInput | null {
  const plan = v.plan, months = Number(v.months), startDate = typeof v.startDate === "string" ? v.startDate : "";
  if (plan !== "bronze" && plan !== "silver" && plan !== "gold") return null;
  if (![1, 3, 6, 12].includes(months) || !validKey(startDate)) return null;
  const staff = Array.isArray(v.staff) ? [...new Set(v.staff.map(Number).filter((n) => Number.isInteger(n) && n > 0))].slice(0, 20) : [];
  return { plan, months, startDate: ((k) => `${k.y}-${k.m}-${k.d}`)(parseKey(startDate)), staff };
}
const setStaff = async (c: PoolClient, wid: string | number, staff: number[]) => {
  await c.query("DELETE FROM ig_staff WHERE workspace_id = $1", [wid]);
  await c.query("INSERT INTO ig_staff (workspace_id, user_id) SELECT $1, id FROM users WHERE id = ANY($2::bigint[]) AND role <> 'client' AND status = 'active' AND deleted_at IS NULL", [wid, staff]);
};

export async function createPackage(actor: SessionUser, ip: string, clientId: number, p: PackageInput): Promise<"ok" | "no_client" | "exists"> {
  return tx(async (c) => {
    const cu = await c.query<{ display_name: string }>("SELECT display_name FROM users WHERE id = $1 AND role = 'client' AND status = 'active' AND deleted_at IS NULL FOR UPDATE", [clientId]);
    if (!cu.rows[0]) return "no_client";
    if ((await c.query("SELECT 1 FROM ig_workspaces WHERE client_id = $1 AND ended_at IS NULL", [clientId])).rowCount) return "exists";
    const doc = emptyWorkspace({ id: "", userId: String(clientId), name: cu.rows[0].display_name, plan: p.plan, months: p.months, startDate: p.startDate, now: Date.now() });
    const w = await c.query<{ id: string }>("INSERT INTO ig_workspaces (client_id, plan, months, start_date, data, created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [clientId, p.plan, p.months, p.startDate, JSON.stringify(doc), actor.id]);
    await setStaff(c, w.rows[0].id, p.staff);
    await audit({ actorId: actor.id, action: "ig: package created", target: `ig:${w.rows[0].id} user:${clientId} ${p.plan}/${p.months}`, ip }, c);
    await c.query("INSERT INTO panel_notes (user_id, workspace_id, text, link) VALUES ($1,$2,$3,$4)", [clientId, w.rows[0].id, "پکیج اینستاگرام شما فعال شد.", "pack|"]);
    return "ok";
  });
}

export async function changePackage(actor: SessionUser, ip: string, wid: number, action: "update" | "end" | "reopen", p: PackageInput | null): Promise<"ok" | "not_found" | "exists"> {
  return tx(async (c) => {
    const w = await c.query<{ client_id: string; ended_at: Date | null }>("SELECT client_id, ended_at FROM ig_workspaces WHERE id = $1 FOR UPDATE", [wid]);
    if (!w.rows[0]) return "not_found";
    if (action === "end") await c.query("UPDATE ig_workspaces SET ended_at = now() WHERE id = $1 AND ended_at IS NULL", [wid]);
    else if (action === "reopen") {
      if ((await c.query("SELECT 1 FROM ig_workspaces WHERE client_id = $1 AND ended_at IS NULL AND id <> $2", [w.rows[0].client_id, wid])).rowCount) return "exists";
      await c.query("UPDATE ig_workspaces SET ended_at = NULL WHERE id = $1", [wid]);
    } else if (p) {
      await c.query("UPDATE ig_workspaces SET plan = $2, months = $3, start_date = $4, rev = rev + 1, updated_at = now() WHERE id = $1", [wid, p.plan, p.months, p.startDate]);
      await setStaff(c, wid, p.staff);
    }
    await audit({ actorId: actor.id, action: `ig: package ${action}`, target: `ig:${wid}${p ? ` ${p.plan}/${p.months} staff:${p.staff.join(",")}` : ""}`, ip }, c);
    return "ok";
  });
}

/* ---------- notifications ---------- */
export type PanelNote = { id: number; text: string; link: string | null; sticky: boolean; read: boolean; wid: string | null; at: string };
export async function notesFor(u: SessionUser): Promise<PanelNote[]> {
  const r = await query<{ id: string; text: string; link: string | null; sticky: boolean; read_at: Date | null; workspace_id: string | null; project_id: string | null; created_at: Date }>(
    "SELECT id, text, link, sticky, read_at, workspace_id, project_id, created_at FROM panel_notes WHERE user_id = $1 ORDER BY created_at DESC, id DESC LIMIT 60", [u.id]);
  const mine = new Map((await workspacesFor(u)).map((w) => [w.id, w]));
  const projects = new Set((await projectsFor(u)).map((p) => p.id));
  return r.rows
    // access removed (or package ended, project removed) → the note disappears too
    .filter((n) => (!n.workspace_id || mine.has(String(n.workspace_id))) && (!n.project_id || projects.has(String(n.project_id))))
    .map((n) => {
      const cl = n.workspace_id ? mine.get(String(n.workspace_id)) : undefined;
      // a sticky note stays unread until the thing it points to is decided
      const waiting = n.sticky && !!cl && !!n.link && pendingFor(cl, n.link);
      return { id: Number(n.id), text: n.text, link: n.link, sticky: n.sticky, read: n.sticky ? !waiting : !!n.read_at, wid: n.workspace_id && String(n.workspace_id), at: n.created_at.toISOString() };
    });
}
export const readNotes = (u: SessionUser, id?: number) => query("UPDATE panel_notes SET read_at = now() WHERE user_id = $1 AND read_at IS NULL AND ($2::bigint IS NULL OR id = $2)", [u.id, id ?? null]);
