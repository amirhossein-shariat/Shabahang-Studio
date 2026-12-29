"use client";
/* The first screen of each role, and «سفارش جدید». */
import { useEffect, useState } from "react";
import { PILLARS } from "@/data/services";
import type { Project } from "@/lib/projects";
import type { Note } from "@/components/ig/store";
import type { Contact } from "./Messages";
import { card, btn, btnGold, row, nf, faDate, faWhen, call, Bar, Empty, Head, Icon, Badge } from "./ui";
import { progress, serviceName } from "./Projects";

type Go = (view: string, id?: string) => void;
type Pack = { title: string; left: number; total: number } | null;

export function ClientHome({ name, pack, projects, notes, contacts, go, renew, above, below }: { name: string; pack: Pack; projects: Project[]; notes: Note[]; contacts: Contact[]; go: Go; renew: () => void; above: React.ReactNode; below: React.ReactNode }) {
  const active = projects.filter((p) => p.stages.some((s) => !s.done) || p.deliveries.some((d) => d.st !== "ok"));
  const unread = notes.filter((n) => !n.read).length;
  const talks = contacts.filter((c) => c.last).slice(0, 3);
  const approvals = projects.flatMap((p) => p.deliveries.filter((d) => d.st === "await").map((d) => ({ p, d })));
  return (
    <section className="pn-view">
      <Head title={`سلام، ${name}`} sub="خلاصه‌ی وضعیت شما." />
      {above}
      {approvals.length > 0 && <div className={card + " mb-5 !border-gold/40"}><h2 className="font-black">منتظر تأیید شما</h2><div className="mt-3 grid gap-2">{approvals.map(({ p, d }) => <button key={d.id} type="button" onClick={() => go("projects", p.id)} className={row + " flex items-center justify-between gap-3 text-start text-sm"}><span><b>{d.title}</b><span className="block text-xs text-muted">{p.title}</span></span><span className="text-gold">‹</span></button>)}</div></div>}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className={card + " lg:col-span-2"}>
          <h2 className="font-black">پکیج‌ها و پروژه‌های فعال</h2>
          <div className="mt-4 grid gap-3">
            {pack && (
              <div className="rounded-xl border border-white/[0.12] bg-black/25 p-4">
                <button type="button" onClick={() => go("ig")} className="block w-full text-start hover:text-gold-light"><span className="flex items-start justify-between gap-3"><span className="font-bold">{pack.title}</span><span className="shrink-0 text-xs text-muted"><b className="text-lg text-gold-light">{nf.format(pack.left)}</b> روز مانده</span></span><Bar pct={pack.total ? ((pack.total - pack.left) / pack.total) * 100 : 0} /></button>
                <div className="mt-3 flex items-center justify-between gap-2"><span className="text-[11px] text-muted">برای دیدن بزنید</span><button type="button" onClick={renew} className={btn}>تمدید</button></div>
              </div>
            )}
            {active.map((p) => (
              <button key={p.id} type="button" onClick={() => go("projects", p.id)} className="rounded-xl border border-white/[0.12] bg-black/25 p-4 text-start hover:text-gold-light">
                <span className="flex items-start justify-between gap-3"><span className="font-bold">{p.title}</span><span className="shrink-0 text-xs text-muted">{nf.format(p.stages.filter((s) => s.done).length)} از {nf.format(p.stages.length)} مرحله</span></span><Bar pct={progress(p)} />
              </button>
            ))}
            {!pack && active.length === 0 && <><Empty>پکیج یا پروژه‌ی فعالی ندارید.</Empty><button type="button" onClick={() => go("order")} className={btnGold + " justify-self-center"}>سفارش جدید</button></>}
          </div>
        </div>
        <div className={card}>
          <div className="flex items-center justify-between gap-2"><h2 className="flex items-center gap-2 font-black"><span className="text-gold"><Icon k="notes" /></span>اعلان‌ها</h2>{unread > 0 && <span className="rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-black text-midnight">{nf.format(unread)} جدید</span>}</div>
          <div className="mt-3 grid gap-1.5">
            {notes.slice(0, 3).map((n) => <p key={n.id} className="flex items-start gap-2 rounded-lg border border-white/[0.12] bg-black/25 px-3 py-2 text-xs"><i aria-hidden="true" className={"mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full " + (n.read ? "bg-white/25" : "bg-gold")} /><span className={"flex-1 " + (n.read ? "text-muted" : "")}>{n.text}</span></p>)}
            {notes.length === 0 && <p className="text-xs text-muted">اعلان تازه‌ای نیست.</p>}
          </div>
          <button type="button" onClick={() => go("notes")} className="mt-3 text-xs font-bold text-gold">همه‌ی اعلان‌ها ‹</button>
        </div>
        <div className={card}>
          <h2 className="flex items-center gap-2 font-black"><span className="text-gold"><Icon k="messages" /></span>پیام‌ها</h2>
          <div className="mt-3 grid gap-1.5">
            {talks.map((c) => <button key={c.id} type="button" onClick={() => go("messages", String(c.id))} className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.12] bg-black/25 px-3 py-2 text-start text-xs"><span><b>{c.name}</b><span className="block text-muted">{c.last && faWhen(c.last)}</span></span><Badge n={c.unread} /></button>)}
            {talks.length === 0 && <p className="text-xs text-muted">هنوز گفت‌وگویی ندارید.</p>}
          </div>
          <button type="button" onClick={() => go("messages")} className="mt-3 text-xs font-bold text-gold">رفتن به پیام‌ها ‹</button>
        </div>
      </div>
      {below}
    </section>
  );
}

/** Project part of the executor's «کارتابل». */
export function StaffWork({ projects, unread, go, title }: { projects: Project[]; unread: number; go: Go; title: boolean }) {
  const edits = projects.flatMap((p) => p.deliveries.filter((d) => !d.removed && d.st === "edit").map((d) => ({ p, d })));
  const open = projects.filter((p) => p.stages.some((s) => !s.done));
  return (
    <section className="pn-view mt-4">
      {title && <Head title="کارتابل" sub="کارهای امروز شما در یک نگاه." />}
      <div className="grid !grid-cols-2 gap-5">
        <button type="button" onClick={() => go("messages")} className={card + " text-start hover:border-gold/50"}><p className="text-3xl font-black text-gold-light">{nf.format(unread)}</p><p className="mt-1 text-sm text-muted">پیام خوانده‌نشده</p></button>
        <button type="button" onClick={() => go("projects")} className={card + " text-start hover:border-gold/50"}><p className="text-3xl font-black text-gold-light">{nf.format(open.length)}</p><p className="mt-1 text-sm text-muted">پروژه‌ی در حال انجام</p></button>
      </div>
      <div className="mt-4 grid gap-5 md:grid-cols-2">
        <div className={card}><h2 className="font-black">درخواست‌های ویرایش</h2><div className="mt-3 grid gap-2">{edits.length === 0 ? <Empty>همه‌چیز مرتب است.</Empty> : edits.map(({ p, d }) => <button key={d.id} type="button" onClick={() => go("projects", p.id)} className={row + " text-start text-sm"}><b>{d.title}</b><span className="block text-xs text-muted">{p.clientName} · {p.title}</span><span className="block text-xs text-amber">{d.note}</span></button>)}</div></div>
        <div className={card}><h2 className="font-black">پروژه‌های در جریان</h2><div className="mt-3 grid gap-2">{open.length === 0 ? <Empty>پروژه‌ای در جریان نیست.</Empty> : open.map((p) => <button key={p.id} type="button" onClick={() => go("projects", p.id)} className={row + " text-start text-sm"}><b>{p.title}</b><span className="block text-xs text-muted">{p.clientName} · مرحله‌ی «{p.stages.find((s) => !s.done)?.n}»</span><Bar pct={progress(p)} /></button>)}</div></div>
      </div>
    </section>
  );
}

export function CeoHome({ projects, unread, go, ceo }: { projects: Project[]; unread: number; go: Go; ceo: boolean }) {
  const [pending, setPending] = useState(0);
  const [events, setEvents] = useState<{ id: number; at: string; actor: string | null; action: string }[]>([]);
  useEffect(() => {
    void call<{ users: unknown[] }>("/api/admin/users?status=pending").then((r) => r.ok && setPending(r.users.length));
    if (ceo) void call<{ rows: { id: number; at: string; actor: string | null; action: string }[] }>("/api/admin/audit?limit=5").then((r) => r.ok && setEvents(r.rows));
  }, [ceo]);
  const waiting = projects.reduce((n, p) => n + p.deliveries.filter((d) => !d.removed && d.st === "await").length, 0);
  const edits = projects.reduce((n, p) => n + p.deliveries.filter((d) => !d.removed && d.st === "edit").length, 0);
  const tile = (view: string, icon: string, n: number, label: string) => (
    <button type="button" onClick={() => go(view)} className={card + " text-start transition hover:border-gold/50"}><span className="flex h-10 w-10 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold"><Icon k={icon} /></span><p className="mt-4 text-4xl font-black text-gold-light">{nf.format(n)}</p><p className="mt-2 text-sm text-muted">{label}</p></button>
  );
  return (
    <section className="pn-view">
      <Head title={ceo ? "پیشخوان مدیرعامل" : "پیشخوان"} sub="چیزهایی که به تصمیم شما نیاز دارند." />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {tile("users", "users", pending, "حساب منتظر تأیید")}{tile("projects", "projects", waiting, "تحویل منتظر تأیید کارفرما")}{tile("projects", "projects", edits, "درخواست ویرایش")}{tile("messages", "messages", unread, "پیام خوانده‌نشده")}
      </div>
      {ceo && (
        <div className={card + " mt-4"}><h2 className="font-black">آخرین رویدادها</h2>
          <div className="mt-3 grid gap-2 text-sm">{events.map((e) => <p key={e.id} className="flex justify-between gap-3 rounded-xl bg-white/[0.03] px-4 py-2"><span dir="auto" className="min-w-0 truncate">{e.action === "login" ? "ورود به حساب" : e.action}{e.actor && ` · ${e.actor}`}</span><span className="shrink-0 text-xs text-muted">{faDate(e.at)}</span></p>)}</div>
        </div>
      )}
    </section>
  );
}

/** A request goes to the CEO as a normal message, so the answer arrives in «پیام‌ها». */
export function Order({ contacts, toast, go, renewing }: { contacts: Contact[]; toast: (t: string) => void; go: Go; renewing: string }) {
  const [busy, setBusy] = useState("");
  async function ask(key: string, body: string) {
    const ceo = contacts.find((c) => c.role === "ceo");
    if (!ceo) return toast("در حال حاضر امکان ثبت درخواست نیست؛ از «تماس با ما» پیام بدهید.");
    if (busy || !confirm(`این درخواست برای مدیرعامل ارسال شود؟\n${body}`)) return;
    setBusy(key);
    const r = await call("/api/messages", { to: ceo.id, body });
    setBusy("");
    toast(r.ok ? "درخواست ارسال شد؛ پاسخ را در «پیام‌ها» می‌بینید." : "ارسال نشد. دوباره امتحان کنید.");
    if (r.ok) go("messages", String(ceo.id));
  }
  return (
    <section className="pn-view">
      <Head title="سفارش جدید" sub="خدمت یا پکیج تازه سفارش دهید یا پکیج فعالتان را تمدید کنید." />
      <div className="grid gap-5 sm:grid-cols-2">
        {PILLARS.filter((p) => p.enabled).map((p) => (
          <div key={p.id} className={card}><h2 className="font-black">{serviceName(p.id)}</h2><p className="mt-1 text-sm text-muted">{p.line.fa}</p>
            <div className="mt-3 flex gap-2"><button type="button" disabled={!!busy} className={btnGold} onClick={() => void ask(p.id, `درخواست سفارش تازه: ${p.name.fa}`)}>ثبت درخواست</button>{p.id === "growth" && renewing && <button type="button" disabled={!!busy} className={btn} onClick={() => void ask("renew", `درخواست تمدید: ${renewing}`)}>تمدید پکیج</button>}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
