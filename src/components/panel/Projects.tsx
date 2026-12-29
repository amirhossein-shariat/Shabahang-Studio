"use client";
/* Projects: the customer follows stages, reports and deliveries; the executor records them; the manager creates and assigns. */
import { useCallback, useEffect, useState } from "react";
import { STAGE_TEMPLATES, type Project, type ProjectCommand } from "@/lib/projects";
import { PILLARS } from "@/data/services";
import { jMonthLen, weekCol, MONTHS, WEEKDAYS, tehranToday } from "@/lib/ig/jalali";
import { card, btn, btnGold, input, row, nf, faDate, call, draft, Empty, Head, Bar } from "./ui";

export const serviceName = (id: string) => PILLARS.find((p) => p.id === id)?.name.fa ?? id;
export const progress = (p: Project) => (p.stages.length ? (p.stages.filter((s) => s.done).length / p.stages.length) * 100 : 0);
type Person = { id: number; name: string };
type AdminData = { clients: Person[]; executors: Person[]; removed: { id: string; title: string; client: string }[] };
export type Role = "client" | "staff" | "admin" | "ceo";

/** Text box whose content survives reloads until it is sent. */
function Draft({ k, rows = 2, placeholder, value, set }: { k: string; rows?: number; placeholder: string; value: string; set: (v: string) => void }) {
  return <textarea rows={rows} placeholder={placeholder} aria-label={placeholder} value={value} onChange={(e) => { set(e.target.value); draft.set(k, e.target.value); }} className={input + " resize-y"} />;
}
function useDraft(k: string) {
  const [v, setV] = useState(() => draft.get(k));
  return [v, setV, () => { setV(""); draft.set(k, ""); }] as const;
}

export default function Projects({ role, userId, projects, open, setOpen, reload, send, toast, goOrder }: {
  role: Role; userId: number; projects: Project[]; open: string; setOpen: (id: string) => void; reload: () => void;
  send: (pid: string, cmd: ProjectCommand) => Promise<boolean>; toast: (t: string) => void; goOrder: () => void;
}) {
  const manager = role === "admin" || role === "ceo";
  const p = projects.find((x) => x.id === open);
  if (p) return <Detail key={p.id} p={p} role={role} userId={userId} back={() => setOpen("")} send={send} reload={reload} toast={toast} goOrder={goOrder} />;
  return (
    <section className="pn-view">
      <Head title="پروژه‌ها" sub={role === "client" ? "پروژه‌های شما" : manager ? "همه‌ی پروژه‌ها" : "پروژه‌های واگذارشده به شما"} />
      {manager && <Manage reload={reload} toast={toast} />}
      {projects.length === 0 ? <Empty>{role === "client" ? "هنوز پروژه‌ای برای شما ثبت نشده است." : "پروژه‌ای وجود ندارد."}</Empty> : (
        <div className="grid gap-5 md:grid-cols-2">
          {projects.map((x) => (
            <button key={x.id} type="button" onClick={() => setOpen(x.id)} className={card + " text-start transition hover:border-gold/50"}>
              <h2 className="font-black">{x.title}</h2>
              <p className="mt-1 text-xs text-muted">{serviceName(x.service)}{role !== "client" && ` · ${x.clientName}`}</p>
              <Bar pct={progress(x)} />
              <p className="mt-2 text-xs text-muted">{nf.format(x.stages.filter((s) => s.done).length)} از {nf.format(x.stages.length)} مرحله</p>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ProjectForm({ admin, initial, submit, label }: { admin: AdminData; initial?: Project; label: string; submit: (v: { clientId: number; title: string; service: string; staff: number[] }) => Promise<boolean> }) {
  const [busy, setBusy] = useState(false);
  return (
    <form className="mt-3 grid gap-3 sm:grid-cols-2" onSubmit={async (e) => {
      e.preventDefault();
      const f = e.currentTarget, d = new FormData(f);
      setBusy(true);
      const ok = await submit({ clientId: Number(d.get("client")), title: String(d.get("title")), service: String(d.get("service")), staff: d.getAll("staff").map(Number) });
      setBusy(false);
      if (ok && !initial) f.reset();
    }}>
      {!initial && <label className="text-xs text-muted">کارفرما<select name="client" required className={input + " select-field mt-1"}><option value="" className="bg-midnight">انتخاب کنید</option>{admin.clients.map((c) => <option key={c.id} value={c.id} className="bg-midnight">{c.name}</option>)}</select></label>}
      <label className="text-xs text-muted">عنوان پروژه<input name="title" required maxLength={120} defaultValue={initial?.title} className={input + " mt-1"} /></label>
      <label className="text-xs text-muted">خدمت<select name="service" required defaultValue={initial?.service ?? "brand"} className={input + " select-field mt-1"}>{Object.keys(STAGE_TEMPLATES).map((s) => <option key={s} value={s} className="bg-midnight">{serviceName(s)}</option>)}</select></label>
      <fieldset className="text-xs text-muted sm:col-span-2"><legend>مجریان</legend><div className="mt-2 flex flex-wrap gap-3">
        {admin.executors.length === 0 && <span>حساب مجری وجود ندارد.</span>}
        {admin.executors.map((x) => <label key={x.id} className="flex items-center gap-2 text-sm text-text"><input type="checkbox" name="staff" value={x.id} defaultChecked={initial?.staff.some((s) => s.id === x.id)} />{x.name}</label>)}
      </div></fieldset>
      <button type="submit" disabled={busy} className={btnGold + " justify-self-start"}>{label}</button>
    </form>
  );
}

function Manage({ reload, toast }: { reload: () => void; toast: (t: string) => void }) {
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [show, setShow] = useState(false);
  const load = useCallback(async () => { const r = await call<AdminData>("/api/projects/admin"); if (r.ok) setAdmin(r); }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  return (
    <div className={card + " mb-5"}>
      <button type="button" className={btn} aria-expanded={show} onClick={() => setShow(!show)}>{show ? "بستن" : "+ پروژه‌ی جدید"}</button>
      {show && admin && <ProjectForm admin={admin} label="ساخت پروژه" submit={async (v) => {
        const r = await call("/api/projects/admin", { action: "create", ...v });
        toast(r.ok ? "پروژه ساخته شد." : "ساخته نشد. ورودی‌ها را بررسی کنید.");
        if (r.ok) { setShow(false); reload(); }
        return !!r.ok;
      }} />}
      {show && admin && admin.removed.length > 0 && (
        <div className="mt-5 border-t border-white/10 pt-3"><p className="text-xs text-muted">پروژه‌های حذف‌شده</p>
          {admin.removed.map((x) => <p key={x.id} className="mt-2 flex items-center justify-between gap-3 text-sm"><span>{x.title} · {x.client}</span><button type="button" className={btn} onClick={async () => { await call("/api/projects/admin", { action: "restore", id: Number(x.id) }); reload(); void load(); }}>بازیابی</button></p>)}
        </div>
      )}
    </div>
  );
}

function Detail({ p, role, userId, back, send, reload, toast, goOrder }: { p: Project; role: Role; userId: number; back: () => void; send: (pid: string, cmd: ProjectCommand) => Promise<boolean>; reload: () => void; toast: (t: string) => void; goOrder: () => void }) {
  const client = role === "client", manager = role === "admin" || role === "ceo";
  const key = (s: string) => `pd:${userId}:${p.id}:${s}`;
  const [busy, setBusy] = useState(false);
  const run = async (cmd: ProjectCommand) => { if (busy) return false; setBusy(true); const ok = await send(p.id, cmd); setBusy(false); return ok; };
  const deliveries = p.deliveries.filter((d) => !d.removed), reports = p.reports.filter((r) => !r.removed);
  const allOk = deliveries.length > 0 && deliveries.every((d) => d.st === "ok");
  return (
    <section className="pn-view">
      <div><button type="button" onClick={back} className="mb-3 text-sm text-gold">‹ بازگشت به پروژه‌ها</button>
        <Head title={p.title} sub={<>{serviceName(p.service)}{!client && ` · کارفرما: ${p.clientName}`}{p.staff.length > 0 && <> · مجری: {p.staff.map((s) => s.name).join("، ")}</>}</>} /></div>
      <div className={card}><h3 className="font-black">مراحل پروژه</h3><Stepper p={p} edit={!client} toggle={(id) => void run({ a: "stageToggle", id })} />{!client && <StageEditor p={p} run={run} />}</div>
      <Calendar p={p} role={role} run={run} userId={userId} />
      <div className={card + " mt-4"}>
        <h3 className="font-black">گزارش‌های مجری</h3>
        {!client && <ReportForm k={key("rep")} run={run} />}
        <div className="mt-3 grid gap-2">
          {(client ? reports : p.reports).length === 0 && <Empty>هنوز گزارشی ثبت نشده.</Empty>}
          {[...(client ? reports : p.reports)].reverse().map((r) => (
            <div key={r.id} className={row + " text-sm" + (r.removed ? " opacity-50" : "")}>
              <div className="flex flex-wrap justify-between gap-2 text-xs text-muted"><span>{faDate(r.at)}{!client && r.who && ` · ${r.who}`}</span>{!client && <span className={r.vis ? "text-emerald-400" : "text-amber"}>{r.removed ? "حذف‌شده" : r.vis ? "نمایش به کارفرما" : "فقط داخلی"}</span>}</div>
              <p className="mt-1 whitespace-pre-wrap leading-7">{r.t}</p>
              {!client && <div className="mt-2 flex gap-2">{!r.removed && <button type="button" className={btn} onClick={() => void run({ a: "reportVis", id: r.id })}>{r.vis ? "پنهان از کارفرما" : "نمایش به کارفرما"}</button>}<button type="button" className={btn} onClick={() => void run({ a: r.removed ? "reportRestore" : "reportDel", id: r.id })}>{r.removed ? "بازیابی" : "حذف"}</button></div>}
            </div>
          ))}
        </div>
      </div>
      <div className={card + " mt-4"}>
        <h3 className="font-black">تحویل‌ها</h3>
        {!client && <DeliveryForm k={key("del")} run={run} />}
        <div className="mt-3 grid gap-2">
          {deliveries.length === 0 && <Empty>تحویلی وجود ندارد.</Empty>}
          {deliveries.map((d) => (
            <div key={d.id} className={row}>
              <div className="flex justify-between gap-3 text-sm"><span className="font-bold">{d.title}</span><span className={d.st === "ok" ? "text-emerald-400" : d.st === "edit" ? "text-amber" : "text-[#b8aeff]"}>{d.st === "ok" ? "تأیید شد" : d.st === "edit" ? "ویرایش خواسته شد" : "منتظر تأیید"}</span></div>
              {d.url && <a href={d.url} target="_blank" rel="noreferrer noopener" className="mt-2 inline-block text-xs text-gold underline">{/^https?:\/\/(t\.me|telegram\.me)\//.test(d.url) ? "باز کردن در تلگرام" : "دیدن فایل"}</a>}
              {d.note && <p className="mt-2 whitespace-pre-wrap text-xs text-muted">«{d.note}»</p>}
              {client && d.st === "await" && <Decide k={key(`edit:${d.id}`)} approve={() => void run({ a: "approve", id: d.id })} edit={(t) => run({ a: "edit", id: d.id, t })} />}
              {!client && <button type="button" className={btn + " mt-3"} onClick={() => void run({ a: "deliveryDel", id: d.id })}>حذف</button>}
            </div>
          ))}
          {!client && p.deliveries.filter((d) => d.removed).map((d) => <p key={d.id} className="flex items-center justify-between gap-3 text-xs text-muted"><span>حذف‌شده: {d.title}</span><button type="button" className={btn} onClick={() => void run({ a: "deliveryRestore", id: d.id })}>بازیابی</button></p>)}
        </div>
      </div>
      {client && allOk && (p.rating ? <div className={card + " mt-4"}><p className="font-bold">ممنون از امتیاز شما: <span className="text-gold">{"★".repeat(p.rating.stars)}</span></p></div> : <Rate k={key("rate")} run={run} />)}
      {!client && p.rating && <div className={card + " mt-4 text-sm"}><p className="font-bold">امتیاز کارفرما: <span className="text-gold">{"★".repeat(p.rating.stars)}</span></p>{p.rating.text && <p className="mt-2 text-muted">{p.rating.text}</p>}</div>}
      {client && allOk && <div className={card + " mt-4 !border-gold/30"}><h3 className="font-black">پیشنهاد برای ادامه</h3><p className="mt-1 text-sm text-muted">بعد از {serviceName(p.service)}، معمولاً کارفرمایان کاتالوگ یا پکیج اینستاگرام سفارش می‌دهند.</p><button type="button" className={btn + " mt-3"} onClick={goOrder}>دیدن خدمات</button></div>}
      {manager && <Assign p={p} reload={reload} toast={toast} back={back} />}
    </section>
  );
}

/* Timeline: horizontal on wide screens, vertical on phones */
function Stepper({ p, edit, toggle }: { p: Project; edit: boolean; toggle: (id: string) => void }) {
  const n = p.stages.length;
  return (
    <>
      <ol className="mt-5 flex flex-col md:flex-row">
        {p.stages.map((s, i) => {
          const cur = !s.done && p.stages.slice(0, i).every((x) => x.done);
          const dot = s.done ? "border-emerald-400 bg-emerald-400 text-midnight" : cur ? "border-gold bg-gold text-midnight shadow-[0_0_18px_rgba(232,198,130,.55)]" : "border-white/20 bg-[#0b0e27] text-muted";
          const inner = (<>
            {i < n - 1 && <span aria-hidden="true" className={"pn-line absolute start-[15px] top-8 h-[calc(100%-1rem)] w-0.5 md:start-1/2 md:top-[15px] md:h-0.5 md:w-full " + (s.done ? "bg-gradient-to-b from-emerald-400 to-emerald-400/60 md:bg-gradient-to-l" : "bg-white/10")} />}
            <span className={"relative z-[1] flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black " + dot}>{s.done ? "✓" : nf.format(i + 1)}</span>
            <span className="flex flex-col md:items-center"><span className={"text-sm md:mt-2 " + (cur ? "font-bold text-gold-light" : s.done ? "text-text" : "text-muted")}>{s.n}</span><span className={"hidden text-[11px] md:block " + (cur ? "text-gold" : "text-muted")}>{s.done ? "انجام شد" : cur ? "در حال انجام" : "در انتظار"}</span></span>
          </>);
          return <li key={s.id} className="relative flex items-start gap-3 pb-7 md:flex-1 md:flex-col md:items-center md:pb-0 md:text-center">{edit ? <button type="button" onClick={() => toggle(s.id)} className="contents">{inner}</button> : inner}</li>;
        })}
      </ol>
      {edit && <p className="mt-3 text-xs text-muted">برای تغییر وضعیت مرحله روی آن بزنید.</p>}
    </>
  );
}

function StageEditor({ p, run }: { p: Project; run: (c: ProjectCommand) => Promise<boolean> }) {
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  return (
    <div className="mt-3">
      <button type="button" className={btn} aria-expanded={show} onClick={() => setShow(!show)}>ویرایش مرحله‌ها</button>
      {show && (
        <div className="mt-3 grid gap-2">
          {p.stages.map((s, i) => (
            <div key={`${s.id}:${s.n}`} className="flex flex-wrap items-center gap-2">
              <input defaultValue={s.n} maxLength={60} aria-label="نام مرحله" className={input + " !w-auto flex-1"} onBlur={(e) => { const t = e.target.value.trim(); if (t && t !== s.n) void run({ a: "stageRename", id: s.id, t }); }} />
              <button type="button" className={btn} disabled={i === 0} aria-label="بالا" onClick={() => void run({ a: "stageMove", id: s.id, d: -1 })}>↑</button>
              <button type="button" className={btn} disabled={i === p.stages.length - 1} aria-label="پایین" onClick={() => void run({ a: "stageMove", id: s.id, d: 1 })}>↓</button>
              <button type="button" className={btn} onClick={() => { if (confirm(`مرحله‌ی «${s.n}» حذف شود؟`)) void run({ a: "stageDel", id: s.id }); }}>حذف</button>
            </div>
          ))}
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (name.trim()) void run({ a: "stageAdd", t: name }).then((ok) => ok && setName("")); }}>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder="مرحله‌ی تازه" aria-label="مرحله‌ی تازه" className={input + " flex-1"} />
            <button type="submit" className={btn}>افزودن</button>
          </form>
        </div>
      )}
    </div>
  );
}

function ReportForm({ k, run }: { k: string; run: (c: ProjectCommand) => Promise<boolean> }) {
  const [t, set, clear] = useDraft(k);
  const [vis, setVis] = useState(false);
  return (
    <form className="mt-3 grid gap-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void run({ a: "reportAdd", t, vis }).then((ok) => { if (ok) { clear(); setVis(false); } }); }}>
      <Draft k={k} placeholder="گزارش کار…" value={t} set={set} />
      <div className="flex flex-wrap items-center justify-between gap-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={vis} onChange={(e) => setVis(e.target.checked)} />نمایش به کارفرما</label><button type="submit" className={btnGold}>ثبت گزارش</button></div>
    </form>
  );
}

function DeliveryForm({ k, run }: { k: string; run: (c: ProjectCommand) => Promise<boolean> }) {
  const [t, set, clear] = useDraft(k);
  const [url, setUrl, clearUrl] = useDraft(k + ":url");
  return (
    <form className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void run({ a: "deliveryAdd", t, url }).then((ok) => { if (ok) { clear(); clearUrl(); } }); }}>
      <input value={t} maxLength={120} onChange={(e) => { set(e.target.value); draft.set(k, e.target.value); }} placeholder="عنوان تحویل" aria-label="عنوان تحویل" className={input} />
      <input value={url} dir="ltr" maxLength={600} onChange={(e) => { setUrl(e.target.value); draft.set(k + ":url", e.target.value); }} placeholder="https://…" aria-label="لینک فایل (اختیاری)" className={input} />
      <button type="submit" className={btnGold}>ارسال برای تأیید</button>
    </form>
  );
}

function Decide({ k, approve, edit }: { k: string; approve: () => void; edit: (t: string) => Promise<boolean> }) {
  const [t, set, clear] = useDraft(k);
  const [show, setShow] = useState(!!t);
  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2"><button type="button" className={btnGold} onClick={approve}>تأیید تحویل</button><button type="button" className={btn} onClick={() => setShow(!show)}>درخواست ویرایش</button></div>
      {show && <form className="mt-3" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void edit(t).then((ok) => ok && clear()); }}><Draft k={k} rows={3} placeholder="چه چیزی باید تغییر کند؟" value={t} set={set} /><button type="submit" className={btn + " mt-2"}>ارسال درخواست</button></form>}
    </div>
  );
}

function Rate({ k, run }: { k: string; run: (c: ProjectCommand) => Promise<boolean> }) {
  const [stars, setStars] = useState(0);
  const [t, set, clear] = useDraft(k);
  return (
    <div className={card + " mt-4"}>
      <h3 className="font-black">این پروژه چطور بود؟</h3>
      <div className="mt-2 flex gap-1 text-2xl">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${nf.format(n)} ستاره`} aria-pressed={stars === n} onClick={() => setStars(n)} className={n <= stars ? "text-gold" : "text-muted"}>★</button>)}</div>
      {stars > 0 && <><div className="mt-3"><Draft k={k} placeholder="اگر می‌خواهید توضیح بدهید (اختیاری)" value={t} set={set} /></div><button type="button" className={btn + " mt-2"} onClick={() => void run({ a: "rate", stars, t }).then((ok) => ok && clear())}>ثبت امتیاز</button></>}
    </div>
  );
}

function Calendar({ p, role, run, userId }: { p: Project; role: Role; run: (c: ProjectCommand) => Promise<boolean>; userId: number }) {
  const client = role === "client";
  const [today] = useState(tehranToday);
  const [ym, setYm] = useState({ y: today.jy, m: today.jm });
  const [day, setDay] = useState(0);
  const on = (d: number) => p.events.filter((e) => !e.removed && e.date === `${ym.y}-${ym.m}-${d}`);
  const move = (by: number) => { let m = ym.m + by, y = ym.y; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; } setYm({ y, m }); setDay(0); };
  const arrow = "flex h-9 w-9 items-center justify-center rounded-full border border-white/15 hover:border-gold";
  return (
    <div className={card + " mt-4"}>
      <div className="flex items-center justify-between gap-3"><h3 className="font-black">تقویم</h3>
        <div className="flex items-center gap-2"><button type="button" onClick={() => move(-1)} className={arrow} aria-label="ماه قبل">›</button><span className="min-w-28 text-center text-sm font-bold">{MONTHS[ym.m - 1]} {nf.format(ym.y).replace(/٬/g, "")}</span><button type="button" onClick={() => move(1)} className={arrow} aria-label="ماه بعد">‹</button></div></div>
      <div className="mt-4 grid !grid-cols-7 gap-1 text-center text-[11px] text-muted sm:gap-1.5">
        {WEEKDAYS.map((w) => <div key={w} className="truncate pb-1 font-bold">{w.length > 3 ? <><span className="sm:hidden">{w[0]}</span><span className="hidden sm:inline">{w}</span></> : w}</div>)}
        {Array.from({ length: weekCol(ym.y, ym.m, 1) }, (_, i) => <div key={`o${i}`} />)}
        {Array.from({ length: jMonthLen(ym.y, ym.m) }, (_, i) => i + 1).map((d) => {
          const evs = on(d), isToday = ym.y === today.jy && ym.m === today.jm && d === today.jd;
          return (
            <button key={d} type="button" aria-pressed={day === d} onClick={() => setDay(day === d ? 0 : d)} className={"flex min-h-14 flex-col items-center gap-0.5 rounded-xl border p-1 text-xs text-text sm:min-h-20 sm:items-start sm:p-2 " + (day === d ? "border-gold bg-gold/15" : evs.length ? "border-gold/30 bg-white/[0.05]" : "border-white/5 bg-white/[0.02]")}>
              <span className={isToday ? "flex h-6 w-6 items-center justify-center rounded-full bg-gold font-black text-midnight" : "font-bold"}>{nf.format(d)}</span>
              {evs.slice(0, 2).map((e) => <span key={e.id} className="hidden w-full truncate text-[10px] text-gold-light sm:block">{e.title}</span>)}
              {evs.length > 0 && <span className="flex gap-0.5 sm:hidden">{evs.slice(0, 4).map((e) => <i key={e.id} className="h-1.5 w-1.5 rounded-full bg-gold" />)}</span>}
            </button>
          );
        })}
      </div>
      {day === 0 ? <p className="mt-4 text-center text-sm text-muted">روی یک روز بزنید تا کارهای آن روز را ببینید.</p> : (
        <div className="mt-5 border-t border-white/10 pt-4">
          <h4 className="text-lg font-black text-gold-light">{WEEKDAYS[weekCol(ym.y, ym.m, day)]} {nf.format(day)} {MONTHS[ym.m - 1]}</h4>
          <div className="mt-3 grid gap-3">
            {on(day).length === 0 && <Empty>برای این روز کاری ثبت نشده.</Empty>}
            {on(day).map((e) => (
              <div key={e.id} className={row}>
                <p><span className="text-xs text-gold">{e.kind}</span><span className="mx-2 text-white/20">|</span><span className="font-black">{e.title}</span></p>
                {e.detail && <p className="mt-2 whitespace-pre-wrap text-sm leading-7 text-white/70">{e.detail}</p>}
                <div className="mt-3 grid gap-2">{e.comments.map((c) => <div key={c.id} className="rounded-lg bg-black/25 px-3 py-2 text-sm"><p className={"text-[11px] " + (c.from === "client" ? "text-muted" : "text-[#b8aeff]")}>{c.from === "client" ? "کارفرما" : "تیم شباهنگ"} · {faDate(c.at)}</p><p className="mt-0.5 whitespace-pre-wrap">{c.t}</p></div>)}</div>
                <Comment k={`pd:${userId}:${p.id}:ev:${e.id}`} client={client} send={(t) => run({ a: "eventComment", id: e.id, t })} />
                {!client && <button type="button" className={btn + " mt-2"} onClick={() => void run({ a: "eventDel", id: e.id })}>حذف از تقویم</button>}
              </div>
            ))}
            {!client && <EventForm key={`${ym.y}-${ym.m}-${day}`} k={`pd:${userId}:${p.id}:newev`} add={(v) => run({ a: "eventAdd", date: `${ym.y}-${ym.m}-${day}`, ...v })} />}
          </div>
        </div>
      )}
    </div>
  );
}

function Comment({ k, client, send }: { k: string; client: boolean; send: (t: string) => Promise<boolean> }) {
  const [t, set, clear] = useDraft(k);
  return (
    <form className="mt-3 flex items-end gap-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void send(t).then((ok) => ok && clear()); }}>
      <Draft k={k} rows={1} placeholder={client ? "نظر شما برای مجری…" : "پاسخ یا نظر…"} value={t} set={set} />
      <button type="submit" className={btnGold + " shrink-0"}>ثبت نظر</button>
    </form>
  );
}

function EventForm({ k, add }: { k: string; add: (v: { kind: string; t: string; detail: string }) => Promise<boolean> }) {
  const [t, set, clear] = useDraft(k);
  const [kind, setKind] = useState("");
  const [detail, setDetail, clearDetail] = useDraft(k + ":d");
  return (
    <form className="grid gap-2 rounded-xl border border-dashed border-white/15 p-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) void add({ kind, t, detail }).then((ok) => { if (ok) { clear(); clearDetail(); setKind(""); } }); }}>
      <input value={kind} maxLength={30} onChange={(e) => setKind(e.target.value)} placeholder="نوع (مثلاً جلسه، تحویل)" aria-label="نوع" className={input} />
      <input value={t} maxLength={120} onChange={(e) => { set(e.target.value); draft.set(k, e.target.value); }} placeholder="عنوان کار این روز" aria-label="عنوان" className={input} />
      <div className="sm:col-span-2"><Draft k={k + ":d"} placeholder="توضیح (اختیاری)" value={detail} set={setDetail} /></div>
      <button type="submit" className={btn + " justify-self-start"}>افزودن به تقویم</button>
    </form>
  );
}

function Assign({ p, reload, toast, back }: { p: Project; reload: () => void; toast: (t: string) => void; back: () => void }) {
  const [admin, setAdmin] = useState<AdminData | null>(null);
  const [show, setShow] = useState(false);
  async function toggle() {
    setShow(!show);
    if (!admin) { const r = await call<AdminData>("/api/projects/admin"); if (r.ok) setAdmin(r); }
  }
  return (
    <div className={card + " mt-4"}>
      <button type="button" className={btn} aria-expanded={show} onClick={() => void toggle()}>واگذاری و ویرایش پروژه</button>
      {show && admin && <ProjectForm admin={admin} initial={p} label="ذخیره" submit={async (v) => {
        const r = await call("/api/projects/admin", { action: "update", id: Number(p.id), title: v.title, service: v.service, staff: v.staff });
        toast(r.ok ? "ذخیره شد." : "ذخیره نشد.");
        if (r.ok) reload();
        return !!r.ok;
      }} />}
      {show && <button type="button" className={btn + " mt-4"} onClick={async () => { if (!confirm(`پروژه‌ی «${p.title}» حذف نرم شود؟ (قابل بازیابی است)`)) return; const r = await call("/api/projects/admin", { action: "delete", id: Number(p.id) }); if (r.ok) { back(); reload(); } }}>حذف پروژه</button>}
    </div>
  );
}
