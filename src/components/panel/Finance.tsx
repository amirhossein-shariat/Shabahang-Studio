"use client";
/* «امور مالی» (customer), «رسیدها و پرداخت‌ها» and «کارت‌ها و حساب‌های بانکی» (CEO/admin) — same layout as the approved demo. */
import { useCallback, useEffect, useRef, useState } from "react";
import { UNIT_FA, TERMS_FA, METHODS, total, type Account, type Invoice, type Unit, type UnitSt, type Terms, type FinanceCommand } from "@/lib/finance";
import { card, btn, btnGold, input, row, nf, call, upload, Empty, Head, Icon } from "./ui";

type Data = { invoices: Invoice[]; accounts: Account[]; clients: { id: number; name: string }[]; defaults: Record<string, number> };
type Post = (body: unknown, done?: string) => Promise<boolean>;
type Toast = (t: string) => void;

const UNIT_CLS: Record<UnitSt, string> = { unpaid: "border-amber/50 text-amber", pending: "border-violet/60 text-[#b8aeff]", paid: "border-emerald-400/60 text-emerald-400", rejected: "border-red-400/60 text-red-300" };
const Chip = ({ st }: { st: UnitSt }) => <span className={"shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold " + UNIT_CLS[st]}>{UNIT_FA[st]}</span>;
const MONEY = (n: number) => `${nf.format(n)} میلیون تومان`;
const ERR: Record<string, string> = { state: "وضعیت این مورد عوض شده است.", last: "حداقل یک کارت باید فعال بماند.", forbidden: "اجازه‌ی این کار را ندارید.", bad_request: "ورودی‌ها را بررسی کنید.", no_client: "کارفرما پیدا نشد." };
const num = (s: string) => Number(s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٫]/g, ".").replace(/[^\d.]/g, "")) || 0;

function useFinance(toast: Toast) {
  const [data, setData] = useState<Data | null>(null);
  const load = useCallback(async () => { const r = await call<Data>("/api/finance"); if (r.ok) setData(r); }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  const post: Post = useCallback(async (body, done) => {
    const r = await call<Data>("/api/finance", body);
    if (r.ok) { setData(r); if (done) toast(done); return true; }
    toast(ERR[r.error ?? ""] ?? "ذخیره نشد؛ دوباره امتحان کنید."); void load(); return false;
  }, [toast, load]);
  return { data, post };
}

function Copy({ v, toast }: { v: string; toast: Toast }) {
  return <button type="button" onClick={() => { void navigator.clipboard?.writeText(v).then(() => toast("کپی شد.")); }} className="rounded-full border border-white/15 px-2.5 py-0.5 text-[11px] text-muted transition hover:border-gold hover:text-gold">کپی</button>;
}
function AccountBlock({ a, toast }: { a: Account | undefined; toast: Toast }) {
  if (!a) return <p className="rounded-xl border border-gold/25 bg-gold/5 p-4 text-sm text-muted">حساب مقصد هنوز ثبت نشده است.</p>;
  return (
    <div className="rounded-xl border border-gold/25 bg-gold/5 p-4 text-sm">
      <p className="flex flex-wrap items-center gap-2"><span className="text-xs text-muted">شماره کارت</span><span dir="ltr" className="font-latin">{a.card || "[شماره کارت]"}</span>{a.card && <Copy v={a.card} toast={toast} />}</p>
      <p className="mt-2 flex flex-wrap items-center gap-2"><span className="text-xs text-muted">شماره شبا</span><span dir="ltr" className="break-all font-latin">{a.sheba.length > 2 ? a.sheba : "[شماره شبا]"}</span>{a.sheba.length > 2 && <Copy v={a.sheba} toast={toast} />}</p>
      <p className="mt-3 border-t border-white/10 pt-3 font-bold">{a.holder || "[نام صاحب حساب]"} <span className="text-xs font-normal text-muted">· {a.bank || "[نام بانک]"}</span></p>
    </div>
  );
}

function PayForm({ i, u, account, post, close, toast }: { i: Invoice; u: Unit; account: Account | undefined; post: Post; close: () => void; toast: Toast }) {
  const [method, setMethod] = useState("");
  const [track, setTrack] = useState("");
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  async function send() {
    const f = file.current?.files?.[0];
    if (!track.trim()) return toast("شماره پیگیری را وارد کنید.");
    if (!f) return toast("عکس رسید را انتخاب کنید.");
    setBusy(true);
    const up = await upload(f, f.name, "receipt");
    if ("error" in up) toast(up.error);
    else if (await post({ id: i.id, cmd: { a: "pay", unit: u.id, method, track, file: up.id } satisfies FinanceCommand }, "پرداخت ثبت شد و منتظر تأیید است.")) close();
    setBusy(false);
  }
  return (
    <div className="mt-3 rounded-xl border border-white/10 bg-black/20 p-4">
      <p className="text-sm font-bold">نحوه‌ی پرداخت</p>
      <div className="mt-2 flex flex-wrap gap-2">{i.methods.map((m) => <button key={m} type="button" aria-pressed={method === m} onClick={() => setMethod(m)} className={"rounded-full border px-4 py-1.5 text-xs font-bold " + (method === m ? "border-gold bg-gold/15 text-gold-light" : "border-white/15 text-muted")}>{m}</button>)}</div>
      {!method ? <p className="mt-3 text-xs text-muted">یکی از روش‌ها را انتخاب کنید.</p> : (
        <div className="mt-3 grid gap-3">
          <AccountBlock a={account} toast={toast} />
          <label className="block text-xs text-muted">شماره پیگیری<input dir="ltr" value={track} maxLength={60} onChange={(e) => setTrack(e.target.value)} className={input + " mt-1"} placeholder="شماره پیگیری تراکنش" /></label>
          <label className="block text-xs text-muted">عکس رسید<input ref={file} type="file" accept="image/*,application/pdf" className={input + " mt-1 text-xs"} /></label>
          <div className="flex gap-2"><button type="button" disabled={busy} onClick={() => void send()} className={btnGold}>{busy ? "در حال ارسال…" : "ثبت پرداخت"}</button><button type="button" onClick={close} className={btn}>انصراف</button></div>
        </div>
      )}
    </div>
  );
}

const Paid = ({ u }: { u: Unit }) => (u.method || u.track || u.file ? (
  <p className="mt-2 text-xs text-muted">{u.method}{u.track && <> · شماره پیگیری: <span dir="ltr">{u.track}</span></>}{u.file && <> · <a href={`/api/files/${u.file.id}`} target="_blank" rel="noreferrer" className="text-gold-light underline">📎 {u.file.name}</a></>}</p>
) : null);

export function ClientFinance({ userId, toast }: { userId: number; toast: Toast }) {
  const { data, post } = useFinance(toast);
  const [pay, setPay] = useState("");
  const [view, setView] = useState<Invoice | null>(null);
  if (!data) return <p className="text-muted">…</p>;
  const acc = (id: number | null) => data.accounts.find((a) => a.id === (id ?? data.defaults[userId]));
  return (
    <section className="pn-view">
      <Head title="امور مالی" />
      <div className={card + " mb-8"}><h2 className="mb-3 font-black">حساب مقصد واریز</h2><AccountBlock a={acc(null)} toast={toast} /></div>
      {data.invoices.length === 0 && <Empty>هنوز فاکتوری برای شما صادر نشده است.</Empty>}
      {data.invoices.map((i) => (
        <div key={i.id} className="mb-8 overflow-hidden rounded-3xl border border-white/15 bg-white/[0.05] shadow-[0_0_40px_-18px_rgba(232,198,130,.5)]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 bg-gradient-to-l from-gold/10 to-transparent p-5">
            <div><p className="text-xs text-muted">فاکتور شماره {nf.format(i.id)} · صدور: {i.issued}</p><h2 className="mt-1 text-lg font-black">{i.title}</h2></div>
            <div className="text-end"><p className="text-xl font-black text-gold-light">{nf.format(total(i))} <span className="text-xs font-normal text-muted">میلیون تومان</span></p><p className="mt-1 text-xs text-muted">شرایط پرداخت: <span className="font-bold text-text">{TERMS_FA[i.terms]}</span> · {nf.format(i.units.filter((u) => u.st === "paid").length)} از {nf.format(i.units.length)} پرداخت‌شده</p></div>
          </div>
          <div className="p-5">
            <div className="grid gap-3">
              {i.units.map((u) => {
                const can = (u.st === "unpaid" || u.st === "rejected") && (i.terms === "cash" || i.terms === "inst");
                const open = pay === `${i.id}:${u.id}`;
                return (
                  <div key={u.id} className={row}>
                    <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><span className="font-bold">{u.label}: {MONEY(u.amount)}</span><Chip st={u.st} /></div>
                    <p className="mt-1 text-xs text-muted">سررسید: {u.due}</p>
                    {u.note && <p className="mt-1 text-xs text-muted">{u.note}</p>}
                    {u.st === "rejected" && <p className="mt-2 text-xs text-red-300">دلیل رد: {u.reason}</p>}
                    {(u.st === "pending" || u.st === "paid") && <Paid u={u} />}
                    {can && !open && <button type="button" onClick={() => setPay(`${i.id}:${u.id}`)} className={btnGold + " mt-3"}>پرداخت</button>}
                    {i.terms === "cheque" && <p className="mt-2 text-xs text-muted">چک را مدیرعامل ثبت و وصول می‌کند.</p>}
                    {i.terms === "credit" && <p className="mt-2 text-xs text-muted">سرویس اعتباری؛ تسویه طبق توافق.</p>}
                    {can && open && <PayForm i={i} u={u} account={acc(i.accountId)} post={post} close={() => setPay("")} toast={toast} />}
                  </div>
                );
              })}
            </div>
            <button type="button" onClick={() => setView(i)} className={btn + " mt-4"}>مشاهده‌ی فاکتور</button>
          </div>
        </div>
      ))}
      {view && (
        <div className="fixed inset-0 z-[66] flex items-center justify-center overflow-y-auto bg-black/60 p-4" role="dialog" aria-modal="true" aria-label={view.title}>
          <div className={card + " w-full max-w-lg !bg-[#0b0e27]"}>
            <div className="flex items-start justify-between gap-3"><div><p className="text-xs text-muted">فاکتور غیررسمی · شماره {nf.format(view.id)}</p><h3 className="mt-1 text-lg font-black">{view.title}</h3><p className="mt-1 text-xs text-muted">تاریخ صدور: {view.issued}</p></div><button type="button" onClick={() => setView(null)} className="rounded-full border border-white/15 px-3 py-1 text-xs">بستن</button></div>
            <div className="mt-4 divide-y divide-white/10 text-sm">{view.lines.map((l, k) => <div key={k} className="flex justify-between gap-3 py-2"><span>{l.t}</span><span className="shrink-0">{MONEY(l.amt)}</span></div>)}<div className="flex justify-between py-3 font-black text-gold-light"><span>جمع کل</span><span>{MONEY(total(view))}</span></div></div>
            <p className="text-xs text-muted">شرایط پرداخت: {TERMS_FA[view.terms]}</p>
          </div>
        </div>
      )}
    </section>
  );
}

type Draft = { client: number; title: string; terms: Terms; methods: string[]; accountId: number; lines: { t: string; amt: string }[]; units: { label: string; amount: string; due: string; note: string }[] };
const DRAFT = "sh-invoice-draft";
const blank = (): Draft => ({ client: 0, title: "", terms: "cash", methods: [...METHODS.slice(0, 3)], accountId: 0, lines: [{ t: "", amt: "" }], units: [{ label: "تسویه‌ی نقدی", amount: "", due: "", note: "" }] });

function NewInvoice({ data, post, close }: { data: Data; post: Post; close: () => void }) {
  const [d, set] = useState<Draft>(() => { try { return { ...blank(), ...JSON.parse(localStorage.getItem(DRAFT) ?? "{}") }; } catch { return blank(); } });
  useEffect(() => { try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* storage unavailable */ } }, [d]);
  const sel = "mt-1 w-full rounded-xl border border-white/15 bg-midnight px-3 py-2 text-sm text-text";
  const line = (k: number, p: Partial<Draft["lines"][number]>) => set({ ...d, lines: d.lines.map((x, j) => (j === k ? { ...x, ...p } : x)) });
  const unit = (k: number, p: Partial<Draft["units"][number]>) => set({ ...d, units: d.units.map((x, j) => (j === k ? { ...x, ...p } : x)) });
  async function submit() {
    const ok = await post({ create: { client: d.client, invoice: { ...d, lines: d.lines.map((l) => ({ t: l.t, amt: num(l.amt) })), units: d.units.map((u) => ({ ...u, amount: num(u.amount) })), accountId: d.accountId || null } } }, "فاکتور صادر شد.");
    if (ok) { try { localStorage.removeItem(DRAFT); } catch { /* ignore */ } close(); }
  }
  const sum = d.lines.reduce((n, l) => n + num(l.amt), 0), paid = d.units.reduce((n, u) => n + num(u.amount), 0);
  return (
    <div className={card + " mb-8 grid gap-4"}>
      <h2 className="font-black">فاکتور جدید برای کارفرما</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-xs text-muted">کارفرما<select value={d.client} onChange={(e) => set({ ...d, client: Number(e.target.value) })} className={sel}><option value={0}>انتخاب کنید</option>{data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="block text-xs text-muted">عنوان<input value={d.title} maxLength={200} onChange={(e) => set({ ...d, title: e.target.value })} className={input + " mt-1"} /></label>
        <label className="block text-xs text-muted">شرایط پرداخت<select value={d.terms} onChange={(e) => set({ ...d, terms: e.target.value as Terms })} className={sel}>{(Object.keys(TERMS_FA) as Terms[]).map((k) => <option key={k} value={k}>{TERMS_FA[k]}</option>)}</select></label>
        <label className="block text-xs text-muted">حساب مقصد<select value={d.accountId} onChange={(e) => set({ ...d, accountId: Number(e.target.value) })} className={sel}><option value={0}>حساب پیش‌فرض کارفرما</option>{data.accounts.filter((a) => a.on).map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
      </div>
      <div className="flex flex-wrap gap-2">{METHODS.map((m) => <button key={m} type="button" aria-pressed={d.methods.includes(m)} onClick={() => set({ ...d, methods: d.methods.includes(m) ? d.methods.filter((x) => x !== m) : [...d.methods, m] })} className={"rounded-full border px-3 py-1 text-xs font-bold " + (d.methods.includes(m) ? "border-gold bg-gold/15 text-gold-light" : "border-white/15 text-muted")}>{m}</button>)}</div>
      <div className="grid gap-2"><p className="text-sm font-bold">اقلام (مبلغ به میلیون تومان)</p>
        {d.lines.map((l, k) => <div key={k} className="grid grid-cols-[minmax(0,1fr)_6rem_auto] gap-2"><input aria-label="شرح" placeholder="شرح خدمت" value={l.t} maxLength={200} onChange={(e) => line(k, { t: e.target.value })} className={input} /><input aria-label="مبلغ" placeholder="مبلغ" inputMode="decimal" value={l.amt} onChange={(e) => line(k, { amt: e.target.value })} className={input} />{d.lines.length > 1 && <button type="button" aria-label="حذف ردیف" onClick={() => set({ ...d, lines: d.lines.filter((_, j) => j !== k) })} className="rounded-xl border border-white/15 px-3 text-muted">✕</button>}</div>)}
        <button type="button" onClick={() => set({ ...d, lines: [...d.lines, { t: "", amt: "" }] })} className={btn + " justify-self-start"}>+ ردیف</button></div>
      <div className="grid gap-2"><p className="text-sm font-bold">مراحل پرداخت</p>
        {d.units.map((u, k) => <div key={k} className={row + " grid gap-2 sm:grid-cols-3"}><input aria-label="عنوان مرحله" placeholder="مثلاً پیش‌پرداخت" value={u.label} maxLength={80} onChange={(e) => unit(k, { label: e.target.value })} className={input} /><input aria-label="مبلغ مرحله" placeholder="مبلغ" inputMode="decimal" value={u.amount} onChange={(e) => unit(k, { amount: e.target.value })} className={input} /><input aria-label="سررسید" placeholder="سررسید، مثل ۱۴۰۵/۱۰/۲۰" value={u.due} maxLength={20} onChange={(e) => unit(k, { due: e.target.value })} className={input} /><input aria-label="توضیح" placeholder={d.terms === "cheque" ? "شماره چک و بانک" : "توضیح (اختیاری)"} value={u.note} maxLength={200} onChange={(e) => unit(k, { note: e.target.value })} className={input + " sm:col-span-2"} />{d.units.length > 1 && <button type="button" onClick={() => set({ ...d, units: d.units.filter((_, j) => j !== k) })} className="text-xs text-muted">حذف مرحله</button>}</div>)}
        <button type="button" onClick={() => set({ ...d, units: [...d.units, { label: "", amount: "", due: "", note: "" }] })} className={btn + " justify-self-start"}>+ مرحله</button></div>
      <p className="text-sm text-muted">جمع اقلام: {MONEY(sum)}{Math.abs(sum - paid) > 0.001 && <span className="text-amber"> · جمع مراحل ({MONEY(paid)}) با آن برابر نیست</span>}</p>
      <div className="flex gap-2"><button type="button" onClick={() => void submit()} className={btnGold}>صدور فاکتور</button><button type="button" onClick={close} className={btn}>بستن (پیش‌نویس می‌ماند)</button></div>
    </div>
  );
}

export function Receipts({ toast }: { toast: Toast }) {
  const { data, post } = useFinance(toast);
  const [making, setMaking] = useState(false);
  const [rej, setRej] = useState("");
  const [reason, setReason] = useState("");
  if (!data) return <p className="text-muted">…</p>;
  const sel = "mt-1 w-full rounded-xl border border-white/15 bg-midnight px-3 py-2 text-sm text-text";
  const cmd = (i: Invoice, c: FinanceCommand) => post({ id: i.id, cmd: c }, "ذخیره شد.");
  return (
    <section className="pn-view">
      <Head title="فاکتورها و رسیدها" sub="شرایط پرداخت هر فاکتور را تعیین کنید (بعداً هم قابل تغییر است)؛ رسیدهای ثبت‌شده را تأیید یا با دلیل رد کنید." />
      {making ? <NewInvoice data={data} post={post} close={() => setMaking(false)} /> : <button type="button" onClick={() => setMaking(true)} className={btnGold + " mb-6"}>فاکتور جدید برای کارفرما</button>}
      {data.invoices.length === 0 && <Empty>هنوز فاکتوری صادر نشده است.</Empty>}
      {data.invoices.map((i) => (
        <div key={i.id} className="mb-8 overflow-hidden rounded-3xl border border-white/15 bg-white/[0.05]">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 bg-gradient-to-l from-gold/10 to-transparent p-5">
            <div><p className="text-xs text-muted">فاکتور {nf.format(i.id)} · {i.issued} · {i.clientName}</p><h2 className="mt-1 text-lg font-black">{i.title}</h2></div>
            <p className="text-xl font-black text-gold-light">{nf.format(total(i))} <span className="text-xs font-normal text-muted">میلیون تومان</span></p>
          </div>
          <div className="grid gap-5 p-5 md:grid-cols-3">
            <label className="block text-xs text-muted">شرایط پرداخت<select value={i.terms} onChange={(e) => void cmd(i, { a: "terms", v: e.target.value as Terms })} className={sel}>{(Object.keys(TERMS_FA) as Terms[]).map((k) => <option key={k} value={k}>{TERMS_FA[k]}</option>)}</select></label>
            <label className="block text-xs text-muted">حساب مقصد<select value={i.accountId ?? 0} onChange={(e) => void cmd(i, { a: "account", id: Number(e.target.value) })} className={sel}>{!i.accountId && <option value={0}>حساب پیش‌فرض کارفرما</option>}{data.accounts.filter((a) => a.on || a.id === i.accountId).map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select></label>
            <div className="text-xs text-muted">روش‌های مجاز پرداخت<div className="mt-2 flex flex-wrap gap-2">{METHODS.map((m) => <button key={m} type="button" aria-pressed={i.methods.includes(m)} onClick={() => void cmd(i, { a: "method", m })} className={"rounded-full border px-3 py-1 text-xs font-bold " + (i.methods.includes(m) ? "border-gold bg-gold/15 text-gold-light" : "border-white/15 text-muted")}>{m}</button>)}</div></div>
          </div>
          <div className="grid gap-3 px-5 pb-5">
            {i.units.map((u) => {
              const key = `${i.id}:${u.id}`;
              return (
                <div key={u.id} className={row + " text-sm"}>
                  <div className="flex flex-wrap items-center justify-between gap-3"><span className="font-bold">{u.label}: {MONEY(u.amount)}</span><Chip st={u.st} /></div>
                  <p className="mt-1 text-xs text-muted">سررسید: {u.due}{u.note ? ` · ${u.note}` : ""}</p>
                  <Paid u={u} />
                  {u.st === "pending" && <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={() => void cmd(i, { a: "approve", unit: u.id })} className={btnGold}>تأیید رسید</button><button type="button" onClick={() => { setRej(key); setReason(""); }} className={btn}>رد با دلیل</button></div>}
                  {u.st !== "paid" && (i.terms === "cheque" || i.terms === "credit") && <button type="button" onClick={() => { if (confirm(`«${u.label}» وصول‌شده ثبت شود؟`)) void cmd(i, { a: "settle", unit: u.id }); }} className={btn + " mt-3"}>ثبت وصول</button>}
                  {rej === key && u.st === "pending" && <div className="mt-3 flex gap-2"><input value={reason} maxLength={300} onChange={(e) => setReason(e.target.value)} className={input} placeholder="دلیل رد" /><button type="button" onClick={() => { if (!reason.trim()) return toast("دلیل رد را بنویسید."); void cmd(i, { a: "reject", unit: u.id, reason }); setRej(""); }} className={btn}>ثبت</button></div>}
                </div>
              );
            })}
            <button type="button" onClick={() => { if (confirm("این فاکتور از فهرست برداشته شود؟ (حذف نرم است و داده نابود نمی‌شود)")) void post({ remove: i.id }, "برداشته شد."); }} className="justify-self-start text-xs text-muted hover:text-red-300">حذف فاکتور</button>
          </div>
        </div>
      ))}
    </section>
  );
}

export function Accounts({ toast }: { toast: Toast }) {
  const { data, post } = useFinance(toast);
  const [client, setClient] = useState(0);
  if (!data) return <p className="text-muted">…</p>;
  const def = data.defaults[client];
  const who = client ? data.clients.find((c) => c.id === client)?.name ?? "" : "همه";
  const save = (id: number, field: keyof Account, value: string, old: string) => { if (value.trim() !== old) void post({ account: { a: "save", id, field, value } }, "ذخیره شد."); };
  const F = (a: Account, k: "label" | "holder" | "bank" | "card" | "sheba", label: string, ltr = false) => <label className="block text-xs text-muted">{label}<input key={a[k]} defaultValue={a[k]} dir={ltr ? "ltr" : undefined} maxLength={80} onBlur={(e) => save(a.id, k, e.target.value, a[k])} className={input + " mt-1"} /></label>;
  return (
    <section className="pn-view">
      <Head title="کارت‌ها و حساب‌های بانکی" sub="چند حساب ثبت کنید و برای هر فاکتور یا هر کارفرما هر زمان خواستید تغییر دهید." />
      <label className="mb-5 block max-w-xs text-xs text-muted">حساب پیش‌فرض برای<select value={client} onChange={(e) => setClient(Number(e.target.value))} className="mt-1 w-full rounded-xl border border-white/15 bg-midnight px-3 py-2 text-sm text-text"><option value={0}>همه‌ی کارفرمایان</option>{data.clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <div className="grid gap-5">
        {data.accounts.map((a) => (
          <div key={a.id} className={card + (a.on ? "" : " opacity-60")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-black">{a.label} {a.id === def && <span className="me-2 rounded-full border border-gold/50 px-2 py-0.5 text-[10px] text-gold">پیش‌فرض {who}</span>}</h2>
              <div className="flex gap-2">{a.id !== def && <button type="button" onClick={() => void post({ account: { a: "default", id: a.id, client } }, "ذخیره شد.")} className={btn}>انتخاب به‌عنوان پیش‌فرض</button>}<button type="button" onClick={() => void post({ account: { a: "toggle", id: a.id } })} className={btn}>{a.on ? "غیرفعال" : "فعال"}</button></div>
            </div>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">{F(a, "label", "عنوان")}{F(a, "holder", "نام صاحب حساب")}{F(a, "bank", "بانک")}{F(a, "card", "شماره کارت", true)}{F(a, "sheba", "شماره شبا", true)}</div>
          </div>
        ))}
      </div>
      <button type="button" onClick={() => void post({ account: { a: "add" } })} className={btnGold + " mt-4"}>افزودن کارت</button>
    </section>
  );
}

/** «امور مالی مدیرعامل»: deliberately empty until the owner defines it (spec §10). */
export const Money = () => (
  <section className="pn-view"><Head title="امور مالی مدیرعامل" />
    <div className={card + " text-center"}><p className="flex justify-center text-gold"><Icon k="money" className="h-9 w-9" /></p><p className="mt-3 font-bold">این بخش فقط برای مدیرعامل است</p><p className="mt-2 text-sm text-muted">سود، هزینه‌ها و حقوق کارکنان را مالک خودش کامل می‌کند. فعلاً فقط مسیر محافظت‌شده و بررسی نقش وجود دارد؛ هیچ داده‌ای ساخته نشده است.</p></div>
  </section>
);

/** Dashboard card: the first thing that still has to be paid. */
export function PayCard({ go }: { go: (v: string) => void }) {
  const [data, setData] = useState<Data | null>(null);
  useEffect(() => { void call<Data>("/api/finance").then((r) => r.ok && setData(r)); }, []);
  const open = (data?.invoices ?? []).flatMap((i) => (i.terms === "cheque" ? [] : i.units.filter((u) => u.st === "unpaid" || u.st === "rejected").map((u) => ({ i, u }))));
  if (!open.length) return null;
  const sum = open.reduce((n, x) => n + x.u.amount, 0);
  return (
    <div className={card + " mb-5"}><h2 className="font-black">پرداخت</h2><p className="mt-3 text-sm text-muted">{open[0].u.label} — {open[0].i.title}</p><p className="mt-1 text-2xl font-black text-gold-light">{nf.format(open[0].u.amount)} <span className="text-sm font-normal text-muted">میلیون تومان</span></p>
      <p className="mt-1 text-xs text-muted">سررسید: {open[0].u.due}{open.length > 1 && ` · و ${nf.format(open.length - 1)} مورد دیگر (جمع ${nf.format(sum)} میلیون)`}</p><button type="button" onClick={() => go("finance")} className={btn + " mt-4"}>رفتن به امور مالی</button></div>
  );
}
