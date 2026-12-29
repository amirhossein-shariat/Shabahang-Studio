/* Customer invoices, shared by the server and the panel. Amounts are in million toman, like the site's price lists. */
export type Terms = "cash" | "inst" | "cheque" | "credit";
export type UnitSt = "unpaid" | "pending" | "paid" | "rejected";
export type Unit = { id: string; label: string; amount: number; due: string; st: UnitSt; note?: string; method?: string; track?: string; file?: { id: number; name: string } | null; reason?: string };
export type InvoiceDoc = { title: string; issued: string; lines: { t: string; amt: number }[]; terms: Terms; methods: string[]; accountId: number | null; units: Unit[] };
export type Account = { id: number; label: string; holder: string; bank: string; card: string; sheba: string; on: boolean };
export type Invoice = InvoiceDoc & { id: number; clientId: number; clientName: string };

export const UNIT_FA: Record<UnitSt, string> = { unpaid: "پرداخت‌نشده", pending: "در انتظار تأیید", paid: "پرداخت‌شده", rejected: "ردشده" };
export const TERMS_FA: Record<Terms, string> = { cash: "نقدی", inst: "قسطی", cheque: "چکی", credit: "اعتباری" };
export const METHODS = ["کارت‌به‌کارت", "پل", "پایا", "ساتنا"];
export const total = (i: InvoiceDoc) => Math.round(i.lines.reduce((n, l) => n + l.amt, 0) * 1000) / 1000;

export type FinanceCommand =
  | { a: "pay"; unit: string; method: string; track: string; file: number }
  | { a: "approve" | "settle"; unit: string }
  | { a: "reject"; unit: string; reason: string }
  | { a: "terms"; v: Terms }
  | { a: "method"; m: string }
  | { a: "account"; id: number };

const s = (v: unknown, max: number) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : "");
const money = (v: unknown) => (typeof v === "number" && Number.isFinite(v) && v > 0 && v <= 1_000_000 ? Math.round(v * 1000) / 1000 : 0);

/** A new invoice as typed by the CEO/admin; null when something is missing or impossible. */
export function parseInvoice(x: unknown, issued: string, newId: () => string): InvoiceDoc | null {
  const v = (x ?? {}) as Record<string, unknown>;
  const title = s(v.title, 200), terms = v.terms as Terms;
  if (!title || !(terms in TERMS_FA) || !Array.isArray(v.lines) || !Array.isArray(v.units) || !Array.isArray(v.methods)) return null;
  const lines = (v.lines as Record<string, unknown>[]).map((l) => ({ t: s(l?.t, 200), amt: money(l?.amt) }));
  const units: Unit[] = (v.units as Record<string, unknown>[]).map((u) => ({ id: newId(), label: s(u?.label, 80), amount: money(u?.amount), due: s(u?.due, 20), note: s(u?.note, 200) || undefined, st: "unpaid" }));
  const methods = METHODS.filter((m) => (v.methods as unknown[]).includes(m));
  if (!lines.length || lines.length > 30 || !units.length || units.length > 36 || !methods.length) return null;
  if (lines.some((l) => !l.t || !l.amt) || units.some((u) => !u.label || !u.amount || !u.due)) return null;
  const accountId = Number.isSafeInteger(v.accountId) && Number(v.accountId) > 0 ? Number(v.accountId) : null;
  return { title, issued, lines, terms, methods, accountId, units };
}
