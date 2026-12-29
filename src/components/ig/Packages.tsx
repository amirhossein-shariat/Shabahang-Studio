"use client";

/* Admin / CEO: activate an Instagram package for a customer, choose the executors, end or reopen it. */
import { useCallback, useEffect, useState } from "react";
import { parseDate, showDate, today, keyOf, PLAN_FA, nf } from "@/lib/ig/model";

type Person = { id: number; name: string; username: string; role: string };
type Pack = { id: number; clientId: number; name: string; username: string; plan: "bronze" | "silver" | "gold"; months: number; startDate: string; ended: boolean; staff: number[] };
type Data = { packages: Pack[]; clients: Person[]; executors: Person[] };
const field = "mt-1 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-text placeholder:text-muted focus:border-gold";
const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-5";
const btn = "rounded-full border border-gold/60 px-5 py-2 text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight disabled:opacity-50";
const ERR: Record<string, string> = { exists: "این کارفرما همین حالا یک پکیج فعال دارد.", no_client: "کارفرمای فعالی با این مشخصات نیست.", bad_request: "تاریخ یا اطلاعات درست نیست." };

export default function Packages({ onChanged }: { onChanged: () => void }) {
  const [data, setData] = useState<Data | null>(null);
  const [edit, setEdit] = useState<number | "new" | null>(null);
  const [note, setNote] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/ig/packages", { credentials: "same-origin" }).then((x) => x.json()).catch(() => null);
    if (r?.ok) setData(r);
  }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  async function post(body: Record<string, unknown>) {
    const r = await fetch("/api/ig/packages", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" }).then((x) => x.json()).catch(() => null);
    if (r?.ok) { setNote("انجام شد."); setEdit(null); await load(); onChanged(); }
    else setNote(ERR[r?.error] ?? "انجام نشد. دوباره امتحان کنید.");
  }

  if (!data) return <p className="text-muted">…</p>;
  const free = data.clients.filter((c) => !data.packages.some((p) => p.clientId === c.id && !p.ended));
  const who = (ids: number[]) => data.executors.filter((e) => ids.includes(e.id)).map((e) => e.name).join("، ") || "تعیین نشده (فقط ادمین و مدیرعامل)";

  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-black">پکیج‌های اینستاگرام</h2>
        <button type="button" className={btn} onClick={() => { setEdit("new"); setNote(""); }}>+ فعال‌سازی پکیج</button>
      </div>
      {note && <p role="status" className="mt-3 text-sm text-gold-light">{note}</p>}
      {edit === "new" && (free.length === 0
        ? <p className={card + " mt-4 text-sm leading-7 text-muted"}>کارفرمای فعالِ بدون پکیج نیست. اول کارفرما در سایت ثبت‌نام کند و از تب «کاربران» فعال شود.</p>
        : <Form clients={free} executors={data.executors} onCancel={() => setEdit(null)} onSave={(v) => post({ action: "create", ...v })} />)}
      <ul className="mt-5 space-y-3">
        {data.packages.length === 0 && <li className="text-sm text-muted">هنوز پکیجی فعال نشده است.</li>}
        {data.packages.map((p) => (
          <li key={p.id} className={card}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-black">{p.name} <span dir="ltr" className="font-latin text-sm font-normal text-muted">@{p.username}</span></p>
                <p className="mt-1 text-xs leading-6 text-muted">{PLAN_FA[p.plan]} · {nf.format(p.months)} ماهه · شروع {showDate(p.startDate)} · مجری: {who(p.staff)}{p.ended ? " · پایان‌یافته" : ""}</p>
              </div>
              <div className="flex gap-2">
                {p.ended ? <button type="button" className={btn} onClick={() => post({ action: "reopen", id: p.id })}>فعال‌سازی دوباره</button> : (
                  <>
                    <button type="button" className={btn} onClick={() => { setEdit(p.id); setNote(""); }}>ویرایش</button>
                    <button type="button" className={btn} onClick={() => { if (confirm(`پکیج «${p.name}» پایان یابد؟ اطلاعاتش پاک نمی‌شود و قابل فعال‌سازی دوباره است.`)) void post({ action: "end", id: p.id }); }}>پایان</button>
                  </>
                )}
              </div>
            </div>
            {edit === p.id && <Form executors={data.executors} initial={p} onCancel={() => setEdit(null)} onSave={(v) => post({ action: "update", id: p.id, ...v })} />}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Form({ clients, executors, initial, onSave, onCancel }: { clients?: Person[]; executors: Person[]; initial?: Pack; onSave: (v: Record<string, unknown>) => void; onCancel: () => void }) {
  const [bad, setBad] = useState(false);
  const t = today();
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const startDate = parseDate(String(d.get("start")));
    if (!startDate) return setBad(true);
    onSave({ clientId: Number(d.get("client")), plan: d.get("plan"), months: Number(d.get("months")), startDate, staff: d.getAll("staff").map(Number) });
  }
  return (
    <form onSubmit={submit} className="mt-4 grid gap-3 rounded-2xl border border-gold/30 p-4 text-sm sm:grid-cols-2">
      {clients && <label className="sm:col-span-2">کارفرما<select name="client" required className={field + " select-field"}>{clients.map((c) => <option key={c.id} value={c.id} className="bg-midnight">{c.name} (@{c.username})</option>)}</select></label>}
      <label>پکیج<select name="plan" defaultValue={initial?.plan ?? "silver"} className={field + " select-field"}>{(["bronze", "silver", "gold"] as const).map((k) => <option key={k} value={k} className="bg-midnight">{PLAN_FA[k]}</option>)}</select></label>
      <label>مدت<select name="months" defaultValue={initial?.months ?? 1} className={field + " select-field"}>{[1, 3, 6, 12].map((m) => <option key={m} value={m} className="bg-midnight">{nf.format(m)} ماهه</option>)}</select></label>
      <label className="sm:col-span-2">تاریخ شروع (شمسی)<input name="start" dir="ltr" defaultValue={showDate(initial?.startDate ?? keyOf(t.jy, t.jm, t.jd))} className={field + " text-end"} /></label>
      {bad && <p role="alert" className="text-amber sm:col-span-2">تاریخ را مثل ۱۴۰۵/۱۰/۰۸ بنویسید.</p>}
      <fieldset className="sm:col-span-2">
        <legend>مجری‌ها</legend>
        <div className="mt-2 flex flex-wrap gap-3">{executors.map((x) => <label key={x.id} className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-2"><input type="checkbox" name="staff" value={x.id} defaultChecked={initial?.staff.includes(x.id)} />{x.name}</label>)}</div>
        <p className="mt-2 text-xs text-muted">ادمین و مدیرعامل همیشه به همه‌ی پکیج‌ها دسترسی دارند.</p>
      </fieldset>
      <div className="flex gap-2 sm:col-span-2"><button type="submit" className={btn}>ثبت</button><button type="button" className={btn} onClick={onCancel}>انصراف</button></div>
    </form>
  );
}
