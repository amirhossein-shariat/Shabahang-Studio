/* Storage behind the owner's A4 invoice tool. CEO only (checked in the route). Removing only marks. */
import { query, tx } from "./db.ts";
import { audit } from "./audit.ts";
import type { SessionUser } from "./auth.ts";

type Inv = Record<string, unknown> & { id?: string };
const id4 = (n: number | string) => String(n).padStart(4, "0");

export const ownerList = async () => (await query<{ data: Inv }>("SELECT data FROM owner_invoices WHERE deleted_at IS NULL ORDER BY number DESC LIMIT 2000")).rows.map((r) => r.data);

const str = (v: unknown, max = 200) => (typeof v === "string" ? v.slice(0, max) : "");
const n = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1e15 ? v : 0);
const obj = (v: unknown) => (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
/** Keeps only the known fields with the right types, so a stored record can always be drawn. */
const clean = (v: Inv) => ({
  date: str(v.date, 20), customerName: str(v.customerName), customerPhone: str(v.customerPhone, 40),
  items: (Array.isArray(v.items) ? v.items : []).slice(0, 200).map((x) => ({ desc: str(obj(x).desc, 500), qty: n(obj(x).qty), price: n(obj(x).price) })),
  discount: n(v.discount), discountType: v.discountType === "percent" ? "percent" : "amount", note: str(v.note, 2000), paid: v.paid === true,
});
export const cleanContacts = (v: unknown[]) => v.slice(0, 2000).map((x) => ({ name: str(obj(x).name), phone: str(obj(x).phone, 40) })).filter((x) => x.name);
export const cleanSettings = (v: object) => Object.fromEntries(Object.entries(v).slice(0, 30).filter(([, x]) => typeof x === "string").map(([k, x]) => [k.slice(0, 40), str(x, 500)]));

/** Without an id a new record gets the next number (never reused, also not after removal). */
export async function ownerSave(u: SessionUser, ip: string, input: Inv): Promise<Inv | null> {
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(727005, 0)");
    const now = new Date().toISOString();
    let number: number, before: Inv | null = null;
    if (input.id) {
      const r = await c.query<{ number: string; data: Inv }>("SELECT number, data FROM owner_invoices WHERE number = $1 AND deleted_at IS NULL", [/^\d{1,9}$/.test(String(input.id)) ? Number(input.id) : 0]);
      if (!r.rowCount) return null;
      number = Number(r.rows[0].number); before = r.rows[0].data;
    } else number = Number((await c.query<{ n: string }>("SELECT COALESCE(max(number),0)+1 AS n FROM owner_invoices")).rows[0].n);
    const rec = { ...clean(input), id: id4(number), number, createdAt: before?.createdAt ?? now, updatedAt: now };
    if (before) await c.query("INSERT INTO finance_history (target, actor_id, command, data) VALUES ($1,$2,'save',$3)", [`owner:${number}`, u.id, JSON.stringify(before)]);
    await c.query("INSERT INTO owner_invoices (number, data) VALUES ($1,$2) ON CONFLICT (number) DO UPDATE SET data = $2, updated_at = now()", [number, JSON.stringify(rec)]);
    await audit({ actorId: u.id, action: before ? "فاکتورساز: ویرایش" : "فاکتورساز: ساخته شد", target: `owner-invoice:${number}`, ip }, c);
    return rec;
  });
}

export async function ownerRemove(u: SessionUser, ip: string, id: string) {
  await tx(async (c) => {
    const r = await c.query("UPDATE owner_invoices SET deleted_at = now() WHERE number = $1 AND deleted_at IS NULL", [/^\d{1,9}$/.test(id) ? Number(id) : 0]);
    if (r.rowCount) await audit({ actorId: u.id, action: "فاکتورساز: حذف (نرم)", target: `owner-invoice:${id}`, ip }, c);
  });
}

export const docGet = async (key: "settings" | "contacts") => (await query<{ data: unknown }>("SELECT data FROM owner_docs WHERE key = $1", [key])).rows[0]?.data ?? null;
export const docPut = (key: "settings" | "contacts", data: unknown) => query("INSERT INTO owner_docs (key, data) VALUES ($1,$2) ON CONFLICT (key) DO UPDATE SET data = $2, updated_at = now()", [key, JSON.stringify(data)]);
