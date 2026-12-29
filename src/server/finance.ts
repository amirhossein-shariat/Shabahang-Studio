/* Who may see and change money records. The customer only ever touches their own unit's payment; bank accounts are the CEO's alone. */
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { query, tx } from "./db.ts";
import { audit } from "./audit.ts";
import type { SessionUser } from "./auth.ts";
import { METHODS, TERMS_FA, parseInvoice, type Account, type FinanceCommand, type Invoice, type InvoiceDoc } from "../lib/finance.ts";
import { toFaDigits, tehranToday, pad2 } from "../lib/ig/jalali.ts";

type Row = { id: string; client_id: string; client_name: string; data: InvoiceDoc };
const SELECT = "SELECT i.id, i.client_id, u.display_name AS client_name, i.data FROM client_invoices i JOIN users u ON u.id = i.client_id AND u.deleted_at IS NULL WHERE i.deleted_at IS NULL";
const hydrate = (r: Row): Invoice => ({ ...r.data, id: Number(r.id), clientId: Number(r.client_id), clientName: r.client_name });
const manager = (u: SessionUser) => u.role === "admin" || u.role === "ceo";
const history = (c: PoolClient, target: string, actor: number, command: string, data: unknown) =>
  c.query("INSERT INTO finance_history (target, actor_id, command, data) VALUES ($1,$2,$3,$4)", [target, actor, command, JSON.stringify(data)]);
const note = (c: PoolClient, userId: number | string, text: string, link: string) => c.query("INSERT INTO panel_notes (user_id, text, link) VALUES ($1,$2,$3)", [userId, text.slice(0, 2000), link]);
const noteManagers = async (c: PoolClient, text: string) => {
  const r = await c.query<{ id: string }>("SELECT id FROM users WHERE role IN ('ceo','admin') AND status = 'active' AND deleted_at IS NULL");
  for (const x of r.rows) await note(c, x.id, text, "receipts|");
};

async function accounts(): Promise<Account[]> {
  const r = await query<{ id: string; data: Omit<Account, "id"> }>("SELECT id, data FROM bank_accounts ORDER BY id");
  return r.rows.map((x) => ({ ...x.data, id: Number(x.id) }));
}
const defaults = async () => new Map((await query<{ client_id: string; account_id: string }>("SELECT client_id, account_id FROM account_defaults")).rows.map((x) => [Number(x.client_id), Number(x.account_id)]));

export async function financeFor(u: SessionUser) {
  const [all, def, inv] = await Promise.all([accounts(), defaults(),
    query<Row>(`${SELECT} AND ($1::bigint IS NULL OR i.client_id = $1) ORDER BY i.id DESC LIMIT 300`, [manager(u) ? null : u.id])]);
  const invoices = inv.rows.map(hydrate);
  if (manager(u)) {
    const clients = (await query<{ id: string; display_name: string }>("SELECT id, display_name FROM users WHERE role = 'client' AND status = 'active' AND deleted_at IS NULL ORDER BY display_name LIMIT 500")).rows.map((x) => ({ id: Number(x.id), name: x.display_name }));
    return { invoices, accounts: all, clients, defaults: Object.fromEntries(def) };
  }
  // the customer sees only the accounts named on their invoices and their default one
  const mine = def.get(u.id) ?? def.get(0) ?? 0;
  const wanted = new Set([mine, ...invoices.map((i) => i.accountId ?? 0)]);
  return { invoices, accounts: all.filter((a) => wanted.has(a.id)), clients: [], defaults: { [u.id]: mine } };
}

export async function createInvoice(actor: SessionUser, ip: string, clientId: number, input: unknown): Promise<"ok" | "bad_request" | "no_client"> {
  const t = tehranToday();
  const doc = parseInvoice(input, toFaDigits(`${t.jy}/${pad2(t.jm)}/${pad2(t.jd)}`), () => randomUUID().slice(0, 12));
  if (!doc) return "bad_request";
  return tx(async (c) => {
    if (!(await c.query("SELECT 1 FROM users WHERE id = $1 AND role = 'client' AND status = 'active' AND deleted_at IS NULL", [clientId])).rowCount) return "no_client" as const;
    if (doc.accountId && !(await c.query("SELECT 1 FROM bank_accounts WHERE id = $1", [doc.accountId])).rowCount) return "bad_request" as const;
    const r = await c.query<{ id: string }>("INSERT INTO client_invoices (client_id, data, created_by) VALUES ($1,$2,$3) RETURNING id", [clientId, JSON.stringify(doc), actor.id]);
    await audit({ actorId: actor.id, action: "مالی: فاکتور ساخته شد", target: `invoice:${r.rows[0].id} user:${clientId}`, ip }, c);
    await note(c, clientId, `فاکتور «${doc.title}» برای شما صادر شد.`, "finance|");
    return "ok" as const;
  });
}

export async function removeInvoice(actor: SessionUser, ip: string, id: number) {
  return tx(async (c) => {
    const r = await c.query("UPDATE client_invoices SET deleted_at = now() WHERE id = $1 AND deleted_at IS NULL", [id]);
    if (!r.rowCount) return "not_found" as const;
    await audit({ actorId: actor.id, action: "مالی: فاکتور حذف شد (نرم)", target: `invoice:${id}`, ip }, c);
    return "ok" as const;
  });
}

export async function runFinance(u: SessionUser, ip: string, id: number, cmd: FinanceCommand): Promise<"ok" | "not_found" | "forbidden" | "bad_request" | "state"> {
  if (cmd.a === "pay" ? u.role !== "client" : !manager(u)) return "forbidden";
  return tx(async (c) => {
    const found = await c.query<Row>(`${SELECT} AND i.id = $1 AND ($2::bigint IS NULL OR i.client_id = $2) FOR UPDATE OF i`, [id, manager(u) ? null : u.id]);
    const row = found.rows[0];
    if (!row) return "not_found" as const;
    const doc = structuredClone(row.data), client = Number(row.client_id);
    const unit = "unit" in cmd ? doc.units.find((x) => x.id === cmd.unit) : undefined;
    if ("unit" in cmd && !unit) return "not_found" as const;
    let log = "";
    if (cmd.a === "pay" && unit) {
      const track = typeof cmd.track === "string" ? cmd.track.trim().slice(0, 60) : "";
      if (!track || !doc.methods.includes(cmd.method)) return "bad_request" as const;
      if ((unit.st !== "unpaid" && unit.st !== "rejected") || (doc.terms !== "cash" && doc.terms !== "inst")) return "state" as const;
      const f = await c.query<{ name: string }>("SELECT name FROM files WHERE id = $1 AND owner_id = $2 AND kind = 'receipt'", [Number(cmd.file) || 0, u.id]);
      if (!f.rowCount) return "bad_request" as const;
      Object.assign(unit, { st: "pending", method: cmd.method, track, file: { id: Number(cmd.file), name: f.rows[0].name }, reason: "" });
      log = `ثبت پرداخت «${unit.label}»`;
      await noteManagers(c, `پرداخت جدید برای «${unit.label}» (${cmd.method})`);
    } else if (cmd.a === "approve" && unit) {
      if (unit.st !== "pending") return "state" as const;
      unit.st = "paid"; log = `تأیید رسید «${unit.label}»`;
      await note(c, client, `پرداخت «${unit.label}» تأیید شد.`, "finance|");
    } else if (cmd.a === "settle" && unit) { // cheques and credit are recorded as collected by the studio
      if (unit.st === "paid" || (doc.terms !== "cheque" && doc.terms !== "credit")) return "state" as const;
      unit.st = "paid"; log = `ثبت وصول «${unit.label}»`;
      await note(c, client, `وصول «${unit.label}» ثبت شد.`, "finance|");
    } else if (cmd.a === "reject" && unit) {
      const reason = typeof cmd.reason === "string" ? cmd.reason.trim().slice(0, 300) : "";
      if (!reason) return "bad_request" as const;
      if (unit.st !== "pending") return "state" as const;
      unit.st = "rejected"; unit.reason = reason; log = `رد رسید «${unit.label}»`;
      await note(c, client, `پرداخت «${unit.label}» رد شد: ${reason}`, "finance|");
    } else if (cmd.a === "terms") {
      if (!(cmd.v in TERMS_FA)) return "bad_request" as const;
      doc.terms = cmd.v; log = `تغییر شرایط پرداخت به ${TERMS_FA[cmd.v]}`;
      await note(c, client, `شرایط پرداخت «${doc.title}» به‌روز شد.`, "finance|");
    } else if (cmd.a === "method") {
      if (!METHODS.includes(cmd.m)) return "bad_request" as const;
      const next = METHODS.filter((m) => (m === cmd.m ? !doc.methods.includes(m) : doc.methods.includes(m)));
      doc.methods = next.length ? next : [cmd.m]; log = "تغییر روش‌های پرداخت";
      await note(c, client, `روش‌های پرداخت «${doc.title}» به‌روز شد.`, "finance|");
    } else if (cmd.a === "account") {
      if (!(await c.query("SELECT 1 FROM bank_accounts WHERE id = $1", [Number(cmd.id) || 0])).rowCount) return "bad_request" as const;
      doc.accountId = Number(cmd.id); log = "تغییر حساب مقصد فاکتور";
    } else return "bad_request" as const;
    await history(c, `invoice:${id}`, u.id, cmd.a, row.data);
    await c.query("UPDATE client_invoices SET data = $2, updated_at = now() WHERE id = $1", [id, JSON.stringify(doc)]);
    await audit({ actorId: u.id, action: `مالی: ${log}`.slice(0, 500), target: `invoice:${id}`, ip }, c);
    return "ok" as const;
  });
}

/* ---------- bank accounts: CEO only, so nobody else can redirect customers' money ---------- */
export type AccountCommand = { a: "add" } | { a: "save"; id: number; field: string; value: string } | { a: "toggle"; id: number } | { a: "default"; id: number; client?: number };
const FIELDS = ["label", "holder", "bank", "card", "sheba"];

export async function runAccount(u: SessionUser, ip: string, cmd: AccountCommand): Promise<"ok" | "forbidden" | "bad_request" | "last"> {
  if (u.role !== "ceo") return "forbidden";
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(727004, 0)");
    let log = "", target = "";
    if (cmd.a === "add") {
      const n = Number((await c.query<{ n: string }>("SELECT count(*) AS n FROM bank_accounts")).rows[0].n);
      if (n >= 20) return "bad_request" as const;
      const r = await c.query<{ id: string }>("INSERT INTO bank_accounts (data) VALUES ($1) RETURNING id", [JSON.stringify({ label: `کارت ${toFaDigits(String(n + 1))}`, holder: "", bank: "", card: "", sheba: "IR", on: true })]);
      await c.query("INSERT INTO account_defaults (client_id, account_id) VALUES (0, $1) ON CONFLICT DO NOTHING", [r.rows[0].id]);
      log = "افزودن کارت"; target = `account:${r.rows[0].id}`;
    } else {
      const found = await c.query<{ data: Omit<Account, "id"> }>("SELECT data FROM bank_accounts WHERE id = $1 FOR UPDATE", [Number(cmd.id) || 0]);
      const data = found.rows[0]?.data;
      if (!data) return "bad_request" as const;
      target = `account:${cmd.id}`;
      if (cmd.a === "default") {
        const client = Number(cmd.client) || 0;
        await c.query("INSERT INTO account_defaults (client_id, account_id) VALUES ($1,$2) ON CONFLICT (client_id) DO UPDATE SET account_id = $2", [client, cmd.id]);
        log = "تغییر حساب پیش‌فرض"; target += ` user:${client}`;
      } else {
        const next = { ...data };
        if (cmd.a === "save") {
          if (!FIELDS.includes(cmd.field) || typeof cmd.value !== "string" || cmd.value.length > 80) return "bad_request" as const;
          (next as unknown as Record<string, string>)[cmd.field] = cmd.value.trim(); log = "ویرایش کارت";
        } else {
          if (data.on && Number((await c.query<{ n: string }>("SELECT count(*) AS n FROM bank_accounts WHERE (data->>'on')::boolean")).rows[0].n) <= 1) return "last" as const;
          next.on = !data.on; log = next.on ? "فعال‌سازی کارت" : "غیرفعال‌سازی کارت";
        }
        await history(c, target, u.id, cmd.a, data);
        await c.query("UPDATE bank_accounts SET data = $2, updated_at = now() WHERE id = $1", [cmd.id, JSON.stringify(next)]);
      }
    }
    await audit({ actorId: u.id, action: `مالی: ${log}`, target, ip }, c);
    return "ok" as const;
  });
}
