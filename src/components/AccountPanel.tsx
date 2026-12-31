"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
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
import { Head, btnGold, Avatar, Icon } from "@/components/panel/ui";
import { loadPhoto } from "@/lib/square-photo";
import PhotoCrop from "./panel/PhotoCrop";
import { ClientFinance, Receipts, Accounts, Money, PayCard } from "@/components/panel/Finance";
import OwnerInvoices from "@/components/panel/OwnerInvoices";
import Users from "@/components/panel/Users";
import type { Invoice } from "@/lib/finance";
import type { Project, ProjectCommand } from "@/lib/projects";

/** The panel: Instagram workspace (customer and executor), notifications, account, security; for admin/CEO also packages, users,
 *  contact messages and the audit log.
 *  Persian only, like the demo panels. Every action goes to /api; the server decides what is allowed. */
type Me = { id: number; username: string; email: string; name: string; role: "client" | "staff" | "admin" | "ceo"; status: "pending" | "active"; totp: boolean; mustChangePassword: boolean; totpRequired: boolean; phone: string | null; avatar: number | null };
type Msg = { id: number; name: string; reach: string; service: string | null; message: string; status: string; created_at: string };
type Log = { id: number; at: string; actor: string | null; action: string; target: string | null; ip: string | null };

const field = "mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-text placeholder:text-muted transition-colors focus:border-gold";
const card = "rounded-2xl border border-white/10 bg-white/[0.03] p-6";
const btn = "rounded-full border border-gold/60 px-5 py-2 text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight disabled:opacity-50";
const ROLE = { client: "کارفرما", staff: "مجری", admin: "ادمین", ceo: "مدیرعامل" } as const;
const ERR: Record<string, string> = {
  wrong_password: "رمز فعلی درست نیست.", weak: "این رمز ضعیف یا رایج است.", short: "رمز باید حداقل ۸ نویسه باشد.", same_password: "رمز جدید باید با قبلی فرق کند.", invalid_totp: "کد درست نیست.",
  forbidden: "اجازه این کار را ندارید.", ceo_only: "فقط مدیرعامل می‌تواند این کار را بکند.", not_on_yourself: "این کار روی حساب خودتان ممکن نیست.", email_not_verified: "ایمیل این کاربر هنوز تأیید نشده؛ ابتدا «تأیید دستی ایمیل» را بزنید.",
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
  // tells the others «I am here» while the panel is on screen (the dot on the photo)
  useEffect(() => {
    if (!ready) return;
    const here = () => { if (document.visibilityState === "visible") void call("/api/presence", {}); };
    here();
    const beat = setInterval(here, 30000);
    document.addEventListener("visibilitychange", here);
    return () => { clearInterval(beat); document.removeEventListener("visibilitychange", here); };
  }, [ready]);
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

  const account: NavItem = { key: "account", label: "حساب کاربری", icon: "account" };
  const notes: NavItem = { key: "notes", label: "اعلان‌ها", icon: "notes", badge: unreadNotes };
  const messages: NavItem = { key: "messages", label: "پیام‌ها", icon: "messages", badge: unreadMsgs };
  const items: NavItem[] = locked ? [account]
    : pending ? [{ key: "home", label: "پیشخوان", icon: "dash" }, account]
    : me.role === "client" ? [
      { key: "home", label: "پیشخوان", icon: "dash" }, messages, { key: "finance", label: "امور مالی", icon: "finance" }, notes, account,
      { key: "h", label: "", icon: "", heading: "پروژه‌ها" },
      ...(hasIg ? [{ key: "ig", label: "پکیج اینستاگرام", icon: "ig", badge: igBadge("ig") }] : []),
      ...list.map((p) => ({ key: `p:${p.id}`, label: p.title, icon: "projects" })),
      { key: "order", label: "سفارش جدید", icon: "order" },
    ] : manager ? [
      { key: "home", label: "پیشخوان", icon: "dash" },
      { key: "users", label: "کاربران و حساب‌ها", icon: "users" },
      // the CEO's money pages sit under one heading; an admin only has the receipts
      ...(me.role === "ceo" ? [{ key: "fin", label: "امور مالی", icon: "finance", badge: receipts, children: [
        { key: "invoices", label: "فاکتورها", icon: "invoices" },
        { key: "receipts", label: "رسیدها و پرداخت‌ها", icon: "receipts", badge: receipts },
        { key: "accounts", label: "کارت‌ها و حساب‌های بانکی", icon: "accounts" },
        { key: "money", label: "حسابداری", icon: "money" },
      ] }] : [{ key: "receipts", label: "رسیدها و پرداخت‌ها", icon: "receipts", badge: receipts }]),
      { key: "projects", label: "پروژه‌ها", icon: "projects" },
      { key: "packages", label: "پکیج‌های اینستاگرام", icon: "packages" },
      { key: "clients", label: "میز کار اینستاگرام", icon: "ig", badge: igBadge("clients") },
      messages, notes,
      { key: "contact", label: "پیام‌های تماس", icon: "contact" },
      ...(me.role === "ceo" ? [{ key: "audit", label: "لاگ ممیزی", icon: "audit" }] : []),
      account,
    ] : [
      { key: "home", label: "کارتابل", icon: "dash" },
      { key: "clients", label: "کارفرمایان من", icon: "clients", badge: igBadge("clients") },
      { key: "projects", label: "پروژه‌ها", icon: "projects" },
      messages, notes, account,
    ];
  const want = tab === "projects" && me.role === "client" && pid ? `p:${pid}` : tab;
  const cur = locked ? "account" : items.some((i) => i.key === want || i.children?.some((c) => c.key === want)) ? want : tab === "projects" ? "projects" : "home";
  const view = cur.startsWith("p:") ? "projects" : cur;
  const pick = (k: string) => (k.startsWith("p:") ? go("projects", k.slice(2)) : go(k));

  async function logout(all = false) { await call("/api/auth/logout", { all }); router.replace(`/${lang}/login`); }
  const loading = <p className="text-muted">…</p>;
  const board = (view: IgView) => <IgBoard store={store} view={view} role={role} userId={me.id} version={version} onView={openView} />;
  const status = store.status === "saving" ? "در حال ذخیره…" : store.status === "saved" ? "ذخیره شد ✓" : store.status === "failed" ? "ذخیره نشد؛ دوباره تلاش می‌شود یا اتصال را بررسی کنید." : "";

  return (
    <Shell items={items} current={cur} pick={pick} name={me.name} roleLabel={ROLE[me.role]} siteHref={`/${lang}`} onLogout={() => void logout()} status={status} tour={tour} setTour={setTour}>
      {locked && <p role="alert" className="mb-6 rounded-xl border border-amber/50 bg-amber/10 p-4 text-sm leading-7">{me.mustChangePassword ? "رمز شما موقت است؛ ابتدا رمز جدید انتخاب کنید." : "برای نقش شما، تأیید دومرحله‌ای با برنامه احراز هویت اجباری است؛ ابتدا آن را فعال کنید."}</p>}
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
      {!locked && cur === "order" && <Order contacts={contacts} toast={notice} go={go} renewing={pack?.title ?? ""} />}
      {!locked && cur === "notes" && <Notes store={store} open={(n) => { const [kind, id] = (n.link ?? "").split("|"); if (kind === "project") { if (!n.read) void store.readNotes(n.id); void loadProjects(); go("projects", id); return; } if (kind === "finance" || kind === "receipts") { if (!n.read) void store.readNotes(n.id); go(kind); return; } openNote(store, n, role); setTab(role === "staff" ? "clients" : "ig"); setVersion((v) => v + 1); }} />}
      {!locked && cur === "packages" && <><Head title="پکیج‌های اینستاگرام" /><Packages onChanged={() => void store.load()} /></>}
      {cur === "account" && <><Head title="حساب کاربری" /><Account me={me} canPhoto={ready} reload={load} onAll={() => logout(true)} onTour={locked || pending || me.role === "ceo" ? undefined : () => { window.scrollTo(0, 0); setTour(0); }} /></>}
      {!locked && cur === "users" && <><Head title="کاربران و حساب‌ها" /><Users me={me} /></>}
      {!locked && cur === "contact" && <><Head title="پیام‌های تماس" /><Messages /></>}
      {!locked && cur === "audit" && <><Head title="لاگ ممیزی" /><Audit /></>}
      {toast && <p role="status" className="fixed inset-x-4 bottom-6 z-[90] mx-auto w-fit max-w-md rounded-2xl border border-gold/50 bg-[#12163f] px-5 py-3 text-center text-sm shadow-2xl">{toast}</p>}
    </Shell>
  );
}

function PendingHome({ name, lang }: { name: string; lang: string }) {
  const links = [
    ["خدمات ما", "همه کارهایی که برای برند شما انجام می‌دهیم", "services"],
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

const PHOTO_ERR: Record<string, string> = {
  type: "این فایل عکس قابل‌استفاده‌ای نیست؛ عکس دیگری انتخاب کنید.", too_big: "حجم عکس زیاد است؛ عکس دیگری انتخاب کنید.", too_many: "امروز عکس را چند بار عوض کرده‌اید؛ فردا دوباره امتحان کنید.",
};
const online = {
  subscribe: (f: () => void) => { window.addEventListener("online", f); window.addEventListener("offline", f); return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); }; },
  now: () => navigator.onLine,
};

function Photo({ me, canPhoto, reload }: { me: Me; canPhoto: boolean; reload: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [picked, setPicked] = useState<HTMLCanvasElement | null>(null);
  const here = useSyncExternalStore(online.subscribe, online.now, () => true);
  async function send(method: "POST" | "DELETE", body?: Blob) {
    const r = await fetch("/api/avatar", { method, credentials: "same-origin", ...(body ? { headers: { "content-type": "application/octet-stream" }, body } : {}) });
    const j = (await r.json().catch(() => ({}))) as { error?: string };
    if (r.ok) await reload(); else setError(PHOTO_ERR[j.error ?? ""] ?? "انجام نشد. دوباره امتحان کنید.");
  }
  async function work(job: () => Promise<void>) {
    setBusy(true); setError("");
    try { await job(); } catch { setError("انجام نشد؛ عکس دیگری انتخاب کنید یا اتصال را بررسی کنید."); }
    setBusy(false);
  }
  return (
    <div className="flex flex-col items-center text-center">
      <Avatar id={me.id} name={me.name} photo={me.avatar} online={here} size="h-20 w-20 text-2xl md:h-24 md:w-24 md:text-3xl" tone="border-gold/50 bg-gold/10 text-gold-light" />
      <p className="mt-3 text-lg font-black">{me.name}</p>
      <p className="text-xs text-muted">{ROLE[me.role]}</p>
      {canPhoto && (
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <label className={btn + " cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-gold" + (busy ? " pointer-events-none opacity-50" : "")}>
            {busy ? "در حال ذخیره…" : me.avatar ? "تغییر عکس" : "افزودن عکس"}
            <input type="file" accept="image/*" className="sr-only" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void work(async () => setPicked(await loadPhoto(f))); }} />
          </label>
          {me.avatar && <button type="button" disabled={busy} onClick={() => void work(() => send("DELETE"))} aria-label="حذف عکس" className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-muted hover:border-amber hover:text-amber"><Icon k="trash" className="h-4 w-4" /></button>}
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-xs text-amber">{error}</p>}
      {picked && <PhotoCrop picture={picked} onCancel={() => setPicked(null)} onDone={(b) => { setPicked(null); void work(() => send("POST", b)); }} />}
    </div>
  );
}

function Account({ me, canPhoto, reload, onAll, onTour }: { me: Me; canPhoto: boolean; reload: () => Promise<void>; onAll: () => void; onTour?: () => void }) {
  // label on one side, value on the other; a value too long for that moves to its own line, so nothing overlaps
  const rows: [string, React.ReactNode][] = [
    ["شناسه کاربری", <span key="u" dir="ltr" className="font-latin">{me.username}</span>],
    ["ایمیل", <span key="e" dir="ltr" className="break-all font-latin">{me.email}</span>],
    ...(me.phone ? [["شماره موبایل", <span key="p" dir="ltr" className="font-latin">{me.phone}</span>] as [string, React.ReactNode]] : []),
  ];
  return (
    <div className="grid items-start gap-5 md:grid-cols-2">
    <section className={card + " max-md:!p-4"}>
      <h2 className="sr-only">اطلاعات حساب</h2>
      <Photo me={me} canPhoto={canPhoto} reload={reload} />
      <dl className="mt-4 divide-y md:mt-5 divide-white/10 rounded-xl border border-white/10 bg-black/20 text-sm">
        {rows.map(([label, value]) => <div key={label} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5 md:py-3"><dt className="shrink-0 text-muted">{label}</dt><dd className="ms-auto min-w-0 max-w-full text-end">{value}</dd></div>)}
      </dl>
      <Security me={me} reload={reload} />
      <div className="mt-3 flex gap-2 md:mt-4">
        <button type="button" className={btn + " flex-1"} onClick={onAll}>خروج از همه دستگاه‌ها</button>
        {/* on a phone the guide is a button here, so the tab fits the screen */}
        {onTour && <button type="button" onClick={onTour} className={btnGold + " md:hidden"}>آموزش پنل</button>}
      </div>
    </section>
    {onTour && <section className={card + " max-md:hidden"}><h2 className="font-black">آموزش</h2><p className="mt-1 text-sm text-muted">راهنمای ۵ مرحله‌ای با نشان دادن تب‌ها؛ هر زمان می‌توانید دوباره ببینید.</p><button type="button" onClick={onTour} className={btnGold + " mt-3"}>شروع آموزش</button></section>}
    </div>
  );
}

function Security({ me, reload }: { me: Me; reload: () => Promise<void> }) {
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [setup, setSetup] = useState<{ secret: string; qr: string } | null>(null);
  // closed rows keep the tab short; what the account is still required to do stands open
  const [chosen, setChosen] = useState<"" | "pw" | "totp" | null>(null);
  const open = chosen ?? (me.mustChangePassword ? "pw" : me.totpRequired ? "totp" : "");
  const toggle = (k: "pw" | "totp") => { setNote(null); setChosen(open === k ? "" : k); };
  const head = (k: "pw" | "totp", label: string, extra?: React.ReactNode) => (
    <button type="button" data-sec={k} aria-expanded={open === k} onClick={() => toggle(k)} className="flex w-full items-center gap-3 px-4 py-2.5 text-start md:py-3">
      <span className="flex-1 text-muted">{label}</span>{extra}<span className={"text-muted transition-transform duration-300 " + (open === k ? "rotate-180" : "")}><Icon k="chevron" className="h-4 w-4" /></span>
    </button>
  );

  async function changePw(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = e.currentTarget, d = new FormData(f);
    const r = await call("/api/auth/password", { current: d.get("cur"), next: d.get("next") });
    setNote(r.ok ? { ok: true, text: "رمز عوض شد و از دستگاه‌های دیگر خارج شدید." } : { ok: false, text: say(r.error) });
    if (r.ok) { f.reset(); setChosen(null); await reload(); }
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
    <div className="mt-3 divide-y divide-white/10 rounded-xl border border-white/10 bg-black/20 text-sm">
      <div>
        {head("pw", "تغییر رمز عبور")}
        {open === "pw" && (
          <form onSubmit={changePw} className="px-4 pb-4">
            <label htmlFor="cur" className="block text-sm">رمز فعلی<input id="cur" name="cur" type="password" autoComplete="current-password" required className={field} /></label>
            <label htmlFor="next" className="mt-4 block text-sm">رمز جدید (حداقل ۸ نویسه)<input id="next" name="next" type="password" autoComplete="new-password" required minLength={8} className={field} /></label>
            <button type="submit" className={btn + " mt-4"}>ثبت رمز جدید</button>
          </form>
        )}
      </div>
      <div>
        {head("totp", "تأیید دومرحله‌ای", <span className={"rounded-full border px-3 py-0.5 text-[11px] font-bold " + (me.totp ? "border-emerald-400/50 text-emerald-300" : "border-white/20 text-muted")}>{me.totp ? "فعال" : "غیرفعال"}</span>)}
        {open === "totp" && (
          <div className="px-4 pb-4">
            <p className="text-xs leading-6 text-muted">با برنامه‌هایی مثل Google Authenticator یا Aegis؛ بدون پیامک.</p>
            {me.totp ? (
              me.role === "client" ? (
                <form onSubmit={disableTotp} className="mt-3">
                  <label htmlFor="pw" className="block text-sm">رمز عبور<input id="pw" name="pw" type="password" required className={field} /></label>
                  <label htmlFor="dc" className="mt-3 block text-sm">کد فعلی برنامه<input id="dc" name="code" inputMode="numeric" dir="ltr" required className={field} /></label>
                  <button type="submit" className={btn + " mt-4"}>غیرفعال کردن</button>
                </form>
              ) : <p className="mt-2 text-xs text-muted">برای نقش شما اجباری است و خاموش نمی‌شود.</p>
            ) : setup ? (
              <form onSubmit={enableTotp} className="mt-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={setup.qr} alt="کد QR برای افزودن حساب به برنامه احراز هویت" width={220} height={220} className="mx-auto rounded-xl bg-white p-2" />
                <p className="mt-3 text-xs text-muted">یا کلید را دستی وارد کنید:</p>
                <code dir="ltr" className="mt-1 block break-all rounded-lg bg-black/30 p-2 text-start text-sm">{setup.secret}</code>
                <label htmlFor="code" className="mt-4 block text-sm">کد ۶ رقمی برنامه<input id="code" name="code" inputMode="numeric" dir="ltr" autoComplete="one-time-code" required className={field} /></label>
                <button type="submit" className={btn + " mt-4"}>فعال‌سازی</button>
              </form>
            ) : <button type="button" className={btn + " mt-3"} onClick={startTotp}>شروع فعال‌سازی</button>}
          </div>
        )}
      </div>
      {note && <p role="status" aria-live="polite" className={"px-4 py-3 text-xs " + (note.ok ? "text-emerald-400" : "text-amber")}>{note.text}</p>}
    </div>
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
