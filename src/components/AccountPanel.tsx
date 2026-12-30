"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import IgBoard, { type IgView } from "@/components/ig/IgBoard";
import Packages from "@/components/ig/Packages";
import { IgStore, type Note as PanelNote } from "@/components/ig/store";
import { igNavBadge, igPack } from "@/lib/ig/views";
import Shell, { type NavItem } from "@/components/panel/Shell";
import Projects from "@/components/panel/Projects";
import MessagesView, { type Contact } from "@/components/panel/Messages";
import { ClientHome, StaffWork, CeoHome, Order } from "@/components/panel/Home";
import { Head, btnGold } from "@/components/panel/ui";
import { ClientFinance, Receipts, Accounts, Money, PayCard } from "@/components/panel/Finance";
import OwnerInvoices from "@/components/panel/OwnerInvoices";
import PageManager from "@/components/panel/PageManager";
import type { Invoice } from "@/lib/finance";
import type { Project, ProjectCommand } from "@/lib/projects";

/** The panel: Instagram workspace (customer and executor), notifications, account, security; for admin/CEO also packages, users,
 *  contact messages and the audit log.
 *  Persian only, like the demo panels. Every action goes to /api; the server decides what is allowed. */
type Me = { id: number; username: string; email: string; name: string; role: "client" | "staff" | "admin" | "ceo"; status: "pending" | "active"; totp: boolean; mustChangePassword: boolean; totpRequired: boolean };
type UserRow = { id: number; username: string; email: string; name: string; role: Me["role"]; status: "pending" | "active" | "disabled"; emailVerified: boolean; totp: boolean; createdAt: string; lastLoginAt: string | null; deleted: boolean };
type Msg = { id: number; name: string; reach: string; service: string | null; message: string; status: string; created_at: string };
type Log = { id: number; at: string; actor: string | null; action: string; target: string | null; ip: string | null };

const field = "mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-text placeholder:text-muted transition-colors focus:border-gold";
const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-6";
const btn = "rounded-full border border-gold/60 px-5 py-2 text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight disabled:opacity-50";
const ROLE = { client: "کارفرما", staff: "مجری", admin: "ادمین", ceo: "مدیرعامل" } as const;
const STATUS = { pending: "منتظر تأیید", active: "فعال", disabled: "غیرفعال" } as const;
const ERR: Record<string, string> = {
  wrong_password: "رمز فعلی درست نیست.", weak: "این رمز ضعیف یا رایج است.", short: "رمز باید حداقل ۸ نویسه باشد.", same_password: "رمز جدید باید با قبلی فرق کند.", invalid_totp: "کد درست نیست.",
  forbidden: "اجازه‌ی این کار را ندارید.", ceo_only: "فقط مدیرعامل می‌تواند این کار را بکند.", not_on_yourself: "این کار روی حساب خودتان ممکن نیست.", email_not_verified: "ایمیل این کاربر هنوز تأیید نشده؛ ابتدا «تأیید دستی ایمیل» را بزنید.",
  too_many_requests: "درخواست‌ها زیاد بود؛ کمی بعد دوباره امتحان کنید.", totp_mandatory: "برای این نقش، دو‌مرحله‌ای اجباری است.",
};
const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" }) : "—");

async function call<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T & { ok?: boolean; error?: string }> {
  try {
    const r = await fetch(path, body === undefined ? { credentials: "same-origin" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    return { ...(await r.json().catch(() => ({}))), ...(r.ok ? {} : { ok: false }) } as T & { ok?: boolean; error?: string };
  } catch { return { ok: false, error: "network" } as T & { ok?: boolean; error?: string }; }
}
const say = (e?: string) => (e && ERR[e]) || "انجام نشد. دوباره امتحان کنید.";

export default function AccountPanel({ lang }: { lang: string }) {
  const router = useRouter();
  const [me, setMe] = useState<Me | null | undefined>(undefined);
  const [tab, setTab] = useState("");
  const [store] = useState(() => new IgStore());
  const [version, setVersion] = useState(0);
  const [, setTick] = useState(0);
  const [toast, setToast] = useState("");
  const [projects, setProjects] = useState<Project[] | null>(null);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [pid, setPid] = useState("");
  const [startWith, setStartWith] = useState(0);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const notice = useCallback((t: string) => { setToast(t); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(""), 4000); }, []);

  const load = useCallback(async () => { const r = await call<{ user: Me }>("/api/auth/me"); setMe(r.ok && r.user ? r.user : null); }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  useEffect(() => { if (me === null) router.replace(`/${lang}/login`); }, [me, lang, router]);

  // a new customer the CEO has not reviewed yet: own account only (the server refuses everything else)
  const pending = me?.status === "pending";
  const ready = !!me && !pending && !me.mustChangePassword && !me.totpRequired;
  useEffect(() => {
    if (!pending) return;
    const back = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", back);
    return () => document.removeEventListener("visibilitychange", back);
  }, [pending, load]);
  const loadProjects = useCallback(async () => { const r = await call<{ projects: Project[] }>("/api/projects"); if (r.ok) setProjects(r.projects); }, []);
  const loadContacts = useCallback(async () => { const r = await call<{ contacts: Contact[] }>("/api/messages"); if (r.ok) setContacts(r.contacts); }, []);
  useEffect(() => {
    store.bind({
      change: () => setVersion((v) => v + 1),
      status: () => setTick((v) => v + 1),
      toast: notice,
      signedOut: () => router.replace(`/${lang}/login`),
    });
    if (!ready) return;
    const first = setTimeout(() => { void store.load(); void loadProjects(); void loadContacts(); }, 0);
    // coming back to the window shows what the other side did meanwhile (never while something is being typed)
    const back = () => { if (document.visibilityState === "visible" && !store.unsaved && !(document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement)) { void store.load(); void loadProjects(); void loadContacts(); } };
    document.addEventListener("visibilitychange", back);
    const poll = setInterval(() => { if (document.visibilityState === "visible") void loadContacts(); }, 30000);
    return () => { clearTimeout(first); clearInterval(poll); document.removeEventListener("visibilitychange", back); };
  }, [store, ready, router, lang, notice, loadProjects, loadContacts]);

  const [receipts, setReceipts] = useState(0);
  const isManager = me?.role === "admin" || me?.role === "ceo";
  useEffect(() => {
    if (!ready || !isManager) return;
    void call<{ invoices: Invoice[] }>("/api/finance").then((r) => { if (r.ok !== false && r.invoices) setReceipts(r.invoices.reduce((n, i) => n + i.units.filter((u) => u.st === "pending").length, 0)); });
  }, [ready, isManager, tab]);

  const go = useCallback((view: string, id?: string) => {
    if (view === "projects") setPid(id ?? "");
    if (view === "messages") setStartWith(Number(id ?? 0));
    setTab(view);
    window.scrollTo(0, 0);
  }, []);
  const openView = useCallback((v: IgView) => setTab(v), []);
  const sendProject = useCallback(async (id: string, cmd: ProjectCommand) => {
    const r = await call<{ project?: Project; toast?: string }>("/api/projects", { pid: id, cmd });
    const fresh = r.project;
    if (fresh) setProjects((list) => (list ?? []).map((p) => (p.id === fresh.id ? fresh : p)));
    if (r.toast) notice(r.toast);
    else if (!r.ok) notice(r.error === "state" ? "وضعیت این مورد عوض شده است." : r.error === "limit" ? "به سقف مجاز رسیده‌اید." : "ذخیره نشد. ورودی و اتصال را بررسی کنید.");
    if (!r.ok && !fresh) void loadProjects();
    return !!r.ok;
  }, [notice, loadProjects]);

  // the first visit of a customer offers the guide once; it can be replayed from «حساب کاربری»
  const [tour, setTourState] = useState(-1);
  const meId = me?.id, isClient = me?.role === "client" && !pending;
  useEffect(() => {
    if (!ready || !isClient) return;
    const t = setTimeout(() => { try { if (!localStorage.getItem(`sh-tour-${meId}`)) setTourState(-2); } catch { /* storage unavailable */ } }, 600);
    return () => clearTimeout(t);
  }, [ready, isClient, meId]);
  const setTour = useCallback((s: number) => { setTourState(s); try { localStorage.setItem(`sh-tour-${meId}`, "1"); } catch { /* ignore */ } }, [meId]);

  if (!me) return <p className="py-24 text-center text-muted">…</p>;
  const locked = me.mustChangePassword || me.totpRequired;
  const manager = me.role === "admin" || me.role === "ceo";
  const role = me.role === "client" ? "client" : "staff";
  const unreadNotes = store.notes.filter((n) => !n.read).length;
  const unreadMsgs = contacts.reduce((n, c) => n + c.unread, 0);
  const ctx = { D: { clients: store.clients }, role, S: store.S } as const;
  const igBadge = (k: "clients" | "ig") => (store.loaded ? igNavBadge(ctx, k) : 0);
  const hasIg = store.clients.length > 0;
  const list = projects ?? [];
  const pack = store.loaded && role === "client" ? igPack(ctx) : null;

  const security: NavItem = { key: "security", label: "امنیت", icon: "security" };
  const account: NavItem = { key: "account", label: "حساب کاربری", icon: "account" };
  const notes: NavItem = { key: "notes", label: "اعلان‌ها", icon: "notes", badge: unreadNotes };
  const messages: NavItem = { key: "messages", label: "پیام‌ها", icon: "messages", badge: unreadMsgs };
  const items: NavItem[] = locked ? [security, account]
    : pending ? [{ key: "home", label: "پیشخوان", icon: "dash" }, account, security]
    : me.role === "client" ? [
      { key: "home", label: "پیشخوان", icon: "dash" }, messages, { key: "finance", label: "امور مالی", icon: "finance" }, notes, account, security,
      { key: "h", label: "", icon: "", heading: "پروژه‌ها" },
      ...(hasIg ? [{ key: "ig", label: "پکیج اینستاگرام", icon: "ig", badge: igBadge("ig") }] : []),
      ...list.map((p) => ({ key: `p:${p.id}`, label: p.title, icon: "projects" })),
      { key: "order", label: "سفارش جدید", icon: "order" },
    ] : manager ? [
      { key: "home", label: "پیشخوان", icon: "dash" },
      { key: "users", label: "کاربران و حساب‌ها", icon: "users" },
      ...(me.role === "ceo" ? [{ key: "invoices", label: "فاکتورها", icon: "invoices" }, { key: "pages", label: "مدیریت صفحات", icon: "pages" }] : []),
      { key: "receipts", label: "رسیدها و پرداخت‌ها", icon: "receipts", badge: receipts },
      ...(me.role === "ceo" ? [{ key: "accounts", label: "کارت‌ها و حساب‌های بانکی", icon: "accounts" }] : []),
      { key: "projects", label: "پروژه‌ها", icon: "projects" },
      { key: "packages", label: "پکیج‌های اینستاگرام", icon: "packages" },
      { key: "clients", label: "میز کار اینستاگرام", icon: "ig", badge: igBadge("clients") },
      messages, notes,
      { key: "contact", label: "پیام‌های تماس", icon: "contact" },
      ...(me.role === "ceo" ? [{ key: "audit", label: "لاگ ممیزی", icon: "audit" }, { key: "money", label: "امور مالی", icon: "money" }] : []),
      account, security,
    ] : [
      { key: "home", label: "کارتابل", icon: "dash" },
      { key: "clients", label: "کارفرمایان من", icon: "clients", badge: igBadge("clients") },
      { key: "projects", label: "پروژه‌ها", icon: "projects" },
      messages, notes, account, security,
    ];
  const want = tab === "projects" && me.role === "client" && pid ? `p:${pid}` : tab;
  const cur = locked ? (tab === "account" ? "account" : "security") : items.some((i) => i.key === want) ? want : tab === "projects" ? "projects" : "home";
  const view = cur.startsWith("p:") ? "projects" : cur;
  const pick = (k: string) => (k.startsWith("p:") ? go("projects", k.slice(2)) : go(k));

  async function logout(all = false) { await call("/api/auth/logout", { all }); router.replace(`/${lang}/login`); }
  const loading = <p className="text-muted">…</p>;
  const board = (view: IgView) => <IgBoard store={store} view={view} role={role} userId={me.id} version={version} onView={openView} />;
  const status = store.status === "saving" ? "در حال ذخیره…" : store.status === "saved" ? "ذخیره شد ✓" : store.status === "failed" ? "ذخیره نشد؛ دوباره تلاش می‌شود یا اتصال را بررسی کنید." : "";

  return (
    <Shell items={items} current={cur} pick={pick} name={me.name} roleLabel={ROLE[me.role]} siteHref={`/${lang}`} onLogout={() => void logout()} status={status} tour={tour} setTour={setTour}>
      {locked && <p role="alert" className="mb-6 rounded-xl border border-amber/50 bg-amber/10 p-4 text-sm leading-7">{me.mustChangePassword ? "رمز شما موقت است؛ ابتدا رمز جدید انتخاب کنید." : "برای نقش شما، تأیید دومرحله‌ای با برنامه‌ی احراز هویت اجباری است؛ ابتدا آن را فعال کنید."}</p>}
      {!locked && pending && cur === "home" && <PendingHome name={me.name} lang={lang} />}
      {!locked && !pending && cur === "home" && (!store.loaded || !projects ? loading
        : me.role === "client" ? <ClientHome name={me.name} pack={pack} projects={list} notes={store.notes} contacts={contacts} go={go} renew={() => go("order")} above={<>{hasIg && board("await")}<PayCard go={go} /></>} below={hasIg ? board("boxes") : null} />
        : manager ? <CeoHome projects={list} unread={unreadMsgs} receipts={receipts} go={go} ceo={me.role === "ceo"} />
        : <>{hasIg && board("home")}<StaffWork projects={list} unread={unreadMsgs} go={go} title={!hasIg} /></>)}
      {!locked && (cur === "clients" || cur === "ig") && (store.loaded ? board(cur) : loading)}
      {!locked && view === "projects" && (projects ? <Projects role={me.role} userId={me.id} projects={list} open={pid} setOpen={setPid} reload={() => void loadProjects()} send={sendProject} toast={notice} goOrder={() => go("order")} /> : loading)}
      {!locked && cur === "messages" && <MessagesView key={startWith} userId={me.id} role={me.role} onContacts={setContacts} startWith={startWith} />}
      {!locked && cur === "finance" && <ClientFinance userId={me.id} toast={notice} />}
      {!locked && cur === "receipts" && <Receipts toast={notice} />}
      {!locked && cur === "accounts" && <Accounts toast={notice} />}
      {!locked && cur === "invoices" && <OwnerInvoices />}
      {!locked && cur === "money" && <Money />}
      {!locked && cur === "pages" && <PageManager />}
      {!locked && cur === "order" && <Order contacts={contacts} toast={notice} go={go} renewing={pack?.title ?? ""} />}
      {!locked && cur === "notes" && <Notes store={store} open={(n) => { const [kind, id] = (n.link ?? "").split("|"); if (kind === "project") { if (!n.read) void store.readNotes(n.id); void loadProjects(); go("projects", id); return; } if (kind === "finance" || kind === "receipts") { if (!n.read) void store.readNotes(n.id); go(kind); return; } openNote(store, n, role); setTab(role === "staff" ? "clients" : "ig"); setVersion((v) => v + 1); }} />}
      {!locked && cur === "packages" && <><Head title="پکیج‌های اینستاگرام" /><Packages onChanged={() => void store.load()} /></>}
      {cur === "account" && <><Head title="حساب کاربری" /><Account me={me} onAll={() => logout(true)} onTour={locked || pending || me.role === "ceo" ? undefined : () => { window.scrollTo(0, 0); setTour(0); }} /></>}
      {cur === "security" && <><Head title="امنیت" /><Security me={me} reload={load} /></>}
      {!locked && cur === "users" && <><Head title="کاربران و حساب‌ها" /><Users me={me} /></>}
      {!locked && cur === "contact" && <><Head title="پیام‌های تماس" /><Messages /></>}
      {!locked && cur === "audit" && <><Head title="لاگ ممیزی" /><Audit /></>}
      {toast && <p role="status" className="fixed inset-x-4 bottom-6 z-[90] mx-auto w-fit max-w-md rounded-2xl border border-gold/50 bg-[#12163f] px-5 py-3 text-center text-sm shadow-2xl">{toast}</p>}
    </Shell>
  );
}

function PendingHome({ name, lang }: { name: string; lang: string }) {
  const links = [
    ["خدمات ما", "همه‌ی کارهایی که برای برند شما انجام می‌دهیم", "services"],
    ["پکیج‌های اینستاگرام", "مدیریت پیج، ریلز و محتوا با قیمت", "services/growth"],
    ["طراحی سایت", "پکیج‌های ساخت و پشتیبانی سایت", "services/website"],
    ["تماس با ما", "پیش از فعال‌سازی هم پاسخ‌گو هستیم", "contact"],
  ] as const;
  return (
    <section>
      <Head title={`سلام ${name}، خوش آمدید`} />
      <p role="status" className="mt-4 rounded-2xl border border-gold/40 bg-gold/5 p-5 text-sm leading-8">حساب شما ساخته شد و در انتظار بررسی مدیریت است. پس از تأیید، سفارش پروژه، پیام‌ها و امور مالی برایتان باز می‌شود و نتیجه را با ایمیل خبر می‌دهیم.</p>
      <ul className="mt-5 grid gap-4 md:grid-cols-2">
        {links.map(([title, text, path]) => (
          <li key={path}><a href={`/${lang}/${path}`} className={card + " block h-full transition hover:border-gold/60"}><span className="font-black text-gold">{title}</span><span className="mt-2 block text-sm leading-7 text-muted">{text}</span></a></li>
        ))}
      </ul>
    </section>
  );
}

/** Jump to what a notification points to ("tab|item"). */
function openNote(store: IgStore, n: PanelNote, role: "staff" | "client") {
  if (!n.read) void store.readNotes(n.id);
  const [tab = "", item = ""] = (n.link ?? "").split("|");
  const S = store.S, cl = store.clients.find((c) => c.id === n.wid);
  S.reqFor = ""; S.day = 0; S.item = item.startsWith("r:") || item.startsWith("sg") || role === "staff" ? item : "";
  if (role === "staff") { S.cid = cl?.id ?? ""; S.tab = tab === "reply" ? "replies" : tab === "rep" ? "report" : tab === "pack" ? "sum" : tab || "sum"; return; }
  S.ctab = tab || "strategy";
  const it = tab === "cal" ? cl?.items.find((x) => x.id === item) : undefined;
  if (it) { const [y, m, d] = it.date.split("-").map(Number); S.cy = y; S.cm = m; S.day = d; S.item = item; }
}

function Notes({ store, open }: { store: IgStore; open: (n: PanelNote) => void }) {
  return (
    <section>
      <div className="flex items-start justify-between gap-3"><Head title="اعلان‌ها" />{store.notes.some((n) => !n.read && !n.sticky) && <button type="button" className={btn} onClick={() => void store.readNotes("all")}>همه خوانده شد</button>}</div>
      <ul className="mt-5 space-y-3">
        {store.notes.length === 0 && <li className="text-sm text-muted">اعلانی ندارید.</li>}
        {store.notes.map((n) => (
          <li key={n.id}>
            <button type="button" onClick={() => open(n)} className={"w-full rounded-2xl border p-4 text-start text-sm leading-7 transition hover:border-gold/60 " + (n.read ? "border-white/10 text-muted" : "border-gold/40 bg-gold/5")}>
              {n.text}
              <span className="mt-1 block text-xs text-muted">{fmt(n.at)}{n.sticky && !n.read ? " · منتظر تصمیم شما" : ""}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Account({ me, onAll, onTour }: { me: Me; onAll: () => void; onTour?: () => void }) {
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
    <section className={card}>
      <h2 className="font-black">اطلاعات حساب</h2>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-muted">شناسه‌ی کاربری</dt><dd dir="ltr" className="mt-1 text-start font-latin">{me.username}</dd></div>
        <div><dt className="text-muted">ایمیل</dt><dd dir="ltr" className="mt-1 text-start font-latin">{me.email}</dd></div>
        <div><dt className="text-muted">نقش</dt><dd className="mt-1">{ROLE[me.role]}</dd></div>
        <div><dt className="text-muted">تأیید دومرحله‌ای</dt><dd className="mt-1">{me.totp ? "فعال" : "غیرفعال"}</dd></div>
      </dl>
      <button type="button" className={btn + " mt-4"} onClick={onAll}>خروج از همه‌ی دستگاه‌ها</button>
    </section>
    {onTour && <section className={card}><h2 className="font-black">آموزش</h2><p className="mt-1 text-sm text-muted">راهنمای ۵ مرحله‌ای با نشان دادن تب‌ها؛ هر زمان می‌توانید دوباره ببینید.</p><button type="button" onClick={onTour} className={btnGold + " mt-3"}>شروع آموزش</button></section>}
    </div>
  );
}

function Security({ me, reload }: { me: Me; reload: () => Promise<void> }) {
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);

  async function changePw(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, d = new FormData(f);
    const r = await call("/api/auth/password", { current: d.get("cur"), next: d.get("next") });
    setNote(r.ok ? { ok: true, text: "رمز عوض شد و از دستگاه‌های دیگر خارج شدید." } : { ok: false, text: say(r.error) });
    if (r.ok) { f.reset(); void reload(); }
  }
  async function startTotp() {
    const r = await call<{ secret: string; otpauth: string }>("/api/auth/totp", { action: "setup" });
    if (!r.ok) return setNote({ ok: false, text: say(r.error) });
    setSetup({ secret: r.secret, qr: await QRCode.toDataURL(r.otpauth, { margin: 1, width: 220 }) });
  }
  async function enableTotp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const r = await call("/api/auth/totp", { action: "enable", code: new FormData(e.currentTarget).get("code") });
    if (r.ok) { setSetup(null); setNote({ ok: true, text: "تأیید دومرحله‌ای فعال شد." }); void reload(); } else setNote({ ok: false, text: say(r.error) });
  }
  async function disableTotp(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const r = await call("/api/auth/totp", { action: "disable", code: d.get("code"), password: d.get("pw") });
    if (r.ok) { setNote({ ok: true, text: "تأیید دومرحله‌ای غیرفعال شد." }); void reload(); } else setNote({ ok: false, text: say(r.error) });
  }

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className={card}>
        <h2 className="font-black">تغییر رمز عبور</h2>
        <form onSubmit={changePw} className="mt-4">
          <label htmlFor="cur" className="block text-sm">رمز فعلی<input id="cur" name="cur" type="password" autoComplete="current-password" required className={field} /></label>
          <label htmlFor="next" className="mt-4 block text-sm">رمز جدید (حداقل ۸ نویسه)<input id="next" name="next" type="password" autoComplete="new-password" required minLength={8} className={field} /></label>
          <button type="submit" className={btn + " mt-5"}>ثبت رمز جدید</button>
        </form>
      </section>
      <section className={card}>
        <h2 className="font-black">تأیید دومرحله‌ای (برنامه‌ی احراز هویت)</h2>
        <p className="mt-2 text-sm leading-7 text-muted">با برنامه‌هایی مثل Google Authenticator یا Aegis؛ بدون پیامک.</p>
        {me.totp ? (
          me.role === "client" ? (
            <form onSubmit={disableTotp} className="mt-4">
              <p className="text-sm text-emerald-400">فعال است.</p>
              <label htmlFor="pw" className="mt-3 block text-sm">رمز عبور<input id="pw" name="pw" type="password" required className={field} /></label>
              <label htmlFor="dc" className="mt-3 block text-sm">کد فعلی برنامه<input id="dc" name="code" inputMode="numeric" dir="ltr" required className={field} /></label>
              <button type="submit" className={btn + " mt-4"}>غیرفعال کردن</button>
            </form>
          ) : <p className="mt-4 text-sm text-emerald-400">فعال است (برای این نقش اجباری است).</p>
        ) : setup ? (
          <form onSubmit={enableTotp} className="mt-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={setup.qr} alt="کد QR برای افزودن حساب به برنامه‌ی احراز هویت" width={220} height={220} className="rounded-xl bg-white p-2" />
            <p className="mt-3 text-xs text-muted">یا کلید را دستی وارد کنید:</p>
            <code dir="ltr" className="mt-1 block break-all rounded-lg bg-black/30 p-2 text-start text-sm">{setup.secret}</code>
            <label htmlFor="code" className="mt-4 block text-sm">کد ۶ رقمی برنامه<input id="code" name="code" inputMode="numeric" dir="ltr" autoComplete="one-time-code" required className={field} /></label>
            <button type="submit" className={btn + " mt-4"}>فعال‌سازی</button>
          </form>
        ) : <button type="button" className={btn + " mt-4"} onClick={startTotp}>شروع فعال‌سازی</button>}
      </section>
      {note && <p role="status" aria-live="polite" className={"text-sm md:col-span-2 " + (note.ok ? "text-emerald-400" : "text-amber")}>{note.text}</p>}
    </div>
  );
}

function Users({ me }: { me: Me }) {
  const [rows, setRows] = useState<UserRow[]>([]);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [deleted, setDeleted] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const load = useCallback(async () => {
    const r = await call<{ users: UserRow[] }>(`/api/admin/users?status=${status}&q=${encodeURIComponent(q)}${deleted ? "&deleted=1" : ""}`);
    if (r.ok) setRows(r.users);
  }, [status, q, deleted]);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);

  async function act(u: UserRow, action: string, extra: Record<string, unknown> = {}) {
    if (action === "delete" && !confirm(`حساب «${u.username}» حذف نرم شود؟ (قابل بازیابی است)`)) return;
    if (action === "disable" && !confirm(`حساب «${u.username}» غیرفعال و از همه‌ی دستگاه‌ها خارج شود؟`)) return;
    const r = await call<{ temporaryPassword?: string }>(`/api/admin/users/${u.id}`, { action, ...extra });
    if (r.ok) setNote({ ok: true, text: r.temporaryPassword ? `رمز موقت (فقط یک‌بار نمایش داده می‌شود): ${r.temporaryPassword}` : "انجام شد." }); else setNote({ ok: false, text: say(r.error) });
    void load();
  }
  const can = (u: UserRow) => u.id !== me.id && (me.role === "ceo" || (u.role !== "admin" && u.role !== "ceo"));

  return (
    <section>
      <div className="flex flex-wrap items-end gap-3">
        <label className="text-sm">جست‌وجو<input value={q} onChange={(e) => setQ(e.target.value)} className={field + " !mt-1 w-56"} placeholder="شناسه، نام یا ایمیل" /></label>
        <label className="text-sm">وضعیت
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={field + " select-field !mt-1 w-40"}><option value="" className="bg-midnight">همه</option>{(["pending", "active", "disabled"] as const).map((s) => <option key={s} value={s} className="bg-midnight">{STATUS[s]}</option>)}</select>
        </label>
        {me.role === "ceo" && <label className="flex items-center gap-2 pb-3 text-sm"><input type="checkbox" checked={deleted} onChange={(e) => setDeleted(e.target.checked)} />حذف‌شده‌ها</label>}
      </div>
      {note && <p role="status" aria-live="polite" className={"mt-4 break-all text-sm " + (note.ok ? "text-emerald-400" : "text-amber")}>{note.text}</p>}
      <ul className="mt-6 space-y-3">
        {rows.length === 0 && <li className="text-sm text-muted">موردی نیست.</li>}
        {rows.map((u) => (
          <li key={u.id} className={card + " !p-5"}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-black">{u.name} <span dir="ltr" className="font-latin text-sm font-normal text-muted">@{u.username}</span></p>
                <p dir="ltr" className="mt-1 text-start text-xs text-muted">{u.email}{u.emailVerified ? " ✓" : " (تأییدنشده)"}</p>
              </div>
              <p className="text-xs text-muted">{ROLE[u.role]} · <span className={u.status === "active" ? "text-emerald-400" : u.status === "pending" ? "text-gold" : "text-amber"}>{STATUS[u.status]}</span> · ورود: {fmt(u.lastLoginAt)}</p>
            </div>
            {can(u) && (
              <div className="mt-4 flex flex-wrap gap-2">
                {u.deleted ? <button className={btn} onClick={() => act(u, "restore")}>بازیابی</button> : (
                  <>
                    {!u.emailVerified && <button className={btn} onClick={() => act(u, "verify_email")}>تأیید دستی ایمیل</button>}
                    {u.status === "pending" && <button className={btn} onClick={() => act(u, "approve")}>فعال‌سازی حساب</button>}
                    {u.status === "active" && <button className={btn} onClick={() => act(u, "disable")}>غیرفعال</button>}
                    {u.status === "disabled" && <button className={btn} onClick={() => act(u, "enable")}>فعال دوباره</button>}
                    <button className={btn} onClick={() => act(u, "temp_password")}>رمز موقت</button>
                    <select aria-label="تغییر نقش" value={u.role} onChange={(e) => act(u, "set_role", { role: e.target.value })} className="select-field rounded-full border border-white/20 bg-transparent px-3 py-2 text-sm">
                      {(["client", "staff", ...(me.role === "ceo" ? ["admin", "ceo"] : [])] as const).map((r) => <option key={r} value={r} className="bg-midnight">{ROLE[r as Me["role"]]}</option>)}
                    </select>
                    {me.role === "ceo" && <button className={btn} onClick={() => act(u, "delete")}>حذف (نرم)</button>}
                  </>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function Messages() {
  const [rows, setRows] = useState<Msg[]>([]);
  const load = useCallback(async () => { const r = await call<{ messages: Msg[] }>("/api/admin/messages"); if (r.ok) setRows(r.messages); }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  async function set(id: number, status: string) { await call(`/api/admin/messages/${id}`, { status }); void load(); }
  return (
    <ul className="space-y-3">
      {rows.length === 0 && <li className="text-sm text-muted">پیامی نیست.</li>}
      {rows.map((m) => (
        <li key={m.id} className={card + " !p-5"}>
          <p className="font-black">{m.name} <span className="text-sm font-normal text-muted">· {m.service ?? "—"} · {fmt(m.created_at)}</span></p>
          <p dir="auto" className="mt-1 text-sm text-gold-light">{m.reach}</p>
          <p dir="auto" className="mt-3 whitespace-pre-wrap text-sm leading-7 text-muted">{m.message}</p>
          <div className="mt-4 flex gap-2">
            {m.status === "new" && <button className={btn} onClick={() => set(m.id, "read")}>خوانده شد</button>}
            {m.status !== "answered" && <button className={btn} onClick={() => set(m.id, "answered")}>پاسخ داده شد</button>}
            <button className={btn} onClick={() => set(m.id, "archived")}>بایگانی</button>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Audit() {
  const [rows, setRows] = useState<Log[]>([]);
  useEffect(() => { void call<{ rows: Log[] }>("/api/admin/audit?limit=200").then((r) => r.ok && setRows(r.rows)); }, []);
  return (
    <div className="overflow-x-auto rounded-2xl border border-white/10">
      <table className="w-full min-w-[640px] text-sm">
        <thead><tr className="border-b border-white/10 text-start text-muted"><th className="p-3 text-start font-normal">زمان</th><th className="p-3 text-start font-normal">کاربر</th><th className="p-3 text-start font-normal">رویداد</th><th className="p-3 text-start font-normal">هدف</th><th className="p-3 text-start font-normal">IP</th></tr></thead>
        <tbody>{rows.map((r) => (<tr key={r.id} className="border-b border-white/5"><td className="p-3">{fmt(r.at)}</td><td dir="ltr" className="p-3 text-start">{r.actor ?? "—"}</td><td dir="ltr" className="p-3 text-start font-latin">{r.action}</td><td dir="ltr" className="p-3 text-start text-muted">{r.target ?? "—"}</td><td dir="ltr" className="p-3 text-start text-muted">{r.ip ?? "—"}</td></tr>))}</tbody>
      </table>
    </div>
  );
}
