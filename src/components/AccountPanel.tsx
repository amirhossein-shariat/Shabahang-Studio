"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";

/** The real panel shell (phase 1): account, security (two-factor, password), and for admin/CEO: users, contact messages, audit log.
 *  Persian only, like the demo panels. Every action goes to /api; the server decides what is allowed. */
type Me = { id: number; username: string; email: string; name: string; role: "client" | "staff" | "admin" | "ceo"; totp: boolean; mustChangePassword: boolean; totpRequired: boolean };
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
const fmt = (s: string | null) => (s ? new Date(s).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short" }) : "—");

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
  const [tab, setTab] = useState("account");

  const load = useCallback(async () => { const r = await call<{ user: Me }>("/api/auth/me"); setMe(r.ok && r.user ? r.user : null); }, []);
  useEffect(() => { const t = setTimeout(load, 0); return () => clearTimeout(t); }, [load]);
  useEffect(() => { if (me === null) router.replace(`/${lang}/login`); }, [me, lang, router]);

  if (!me) return <p className="py-24 text-center text-muted">…</p>;
  const locked = me.mustChangePassword || me.totpRequired;
  const staff = me.role === "admin" || me.role === "ceo";
  const tabs = [["account", "حساب من"], ["security", "امنیت"], ...(staff && !locked ? [["users", "کاربران"], ["messages", "پیام‌های تماس"]] : []), ...(me.role === "ceo" && !locked ? [["audit", "لاگ ممیزی"]] : [])] as [string, string][];
  const cur = locked ? "security" : tab;

  async function logout(all = false) { await call("/api/auth/logout", { all }); router.replace(`/${lang}/login`); }

  return (
    <div className="mx-auto w-full max-w-5xl px-5 pt-32 pb-24 md:px-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm font-bold text-gold">{ROLE[me.role]}</p>
          <h1 className="mt-1 text-3xl font-black">{me.name}</h1>
        </div>
        <div className="flex gap-2"><Link href={`/${lang}`} className={btn}>سایت</Link><button type="button" className={btn} onClick={() => logout()}>خروج</button></div>
      </header>
      {locked && <p role="alert" className="mt-6 rounded-xl border border-amber/50 bg-amber/10 p-4 text-sm leading-7">{me.mustChangePassword ? "رمز شما موقت است؛ ابتدا رمز جدید انتخاب کنید." : "برای نقش شما، تأیید دومرحله‌ای با برنامه‌ی احراز هویت اجباری است؛ ابتدا آن را فعال کنید."}</p>}
      <nav role="tablist" aria-label="بخش‌های پنل" className="mt-8 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={cur === k} onClick={() => setTab(k)} className={"rounded-full px-5 py-2 text-sm font-bold transition " + (cur === k ? "bg-gold text-midnight" : "border border-white/15 text-muted hover:text-gold")}>{l}</button>
        ))}
      </nav>
      <div className="mt-8">
        {cur === "account" && <Account me={me} onAll={() => logout(true)} />}
        {cur === "security" && <Security me={me} reload={load} />}
        {cur === "users" && <Users me={me} />}
        {cur === "messages" && <Messages />}
        {cur === "audit" && <Audit />}
      </div>
    </div>
  );
}

function Account({ me, onAll }: { me: Me; onAll: () => void }) {
  return (
    <section className={card}>
      <h2 className="font-black">اطلاعات حساب</h2>
      <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
        <div><dt className="text-muted">شناسه‌ی کاربری</dt><dd dir="ltr" className="mt-1 text-start font-latin">{me.username}</dd></div>
        <div><dt className="text-muted">ایمیل</dt><dd dir="ltr" className="mt-1 text-start font-latin">{me.email}</dd></div>
        <div><dt className="text-muted">نقش</dt><dd className="mt-1">{ROLE[me.role]}</dd></div>
        <div><dt className="text-muted">تأیید دومرحله‌ای</dt><dd className="mt-1">{me.totp ? "فعال" : "غیرفعال"}</dd></div>
      </dl>
      <p className="mt-6 text-sm leading-7 text-muted">بخش‌های پروژه، امور مالی و پیام‌ها در مرحله‌های بعدی به همین پنل اضافه می‌شوند.</p>
      <button type="button" className={btn + " mt-4"} onClick={onAll}>خروج از همه‌ی دستگاه‌ها</button>
    </section>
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
