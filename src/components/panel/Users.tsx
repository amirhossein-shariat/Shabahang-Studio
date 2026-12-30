"use client";
/* «کاربران و حساب‌ها»: one horizontal card per account. Each value has its own kind of control (role: a small menu of names;
 * access: on/off switch; one-off jobs: labelled buttons). Tapping the card itself opens nothing. The server decides what is allowed (src/app/api/admin/users). */
import { useCallback, useEffect, useRef, useState } from "react";
import { Avatar, Icon, btn, btnGold, card, call, faWhen, input } from "@/components/panel/ui";

type Role = "client" | "staff" | "admin" | "ceo";
type Status = "pending" | "active" | "disabled";
type UserRow = { id: number; username: string; email: string; name: string; role: Role; status: Status; emailVerified: boolean; phone: string | null; avatar: number | null; online: boolean; lastLoginAt: string | null; deleted: boolean };
type Panel = "disable" | "temp" | "delete" | null;
type Snack = { ok: boolean; text: string; undo?: () => void };
type Run = (u: UserRow, action: string, extra?: Record<string, unknown>) => Promise<{ ok: boolean; temporaryPassword?: string }>;

const ROLES: Record<Role, { label: string; tone: string }> = {
  client: { label: "کارفرما", tone: "border-gold/50 bg-gold/10 text-gold-light" },
  staff: { label: "مجری", tone: "border-violet/60 bg-violet/15 text-[#c9c1ff]" },
  admin: { label: "ادمین", tone: "border-amber/60 bg-amber/10 text-[#f4b48f]" },
  ceo: { label: "مدیرعامل", tone: "border-emerald-400/50 bg-emerald-400/10 text-emerald-300" },
};
const FILTERS = [["", "همه"], ["pending", "منتظر تأیید"], ["active", "فعال"], ["disabled", "غیرفعال"], ["deleted", "حذف‌شده‌ها"]] as const;
const ERR: Record<string, string> = {
  forbidden: "اجازه این کار را ندارید.", ceo_only: "فقط مدیرعامل می‌تواند این کار را بکند.", not_on_yourself: "این کار روی حساب خودتان ممکن نیست.",
  email_not_verified: "ایمیل این کاربر هنوز تأیید نشده؛ اول «تأیید ایمیل» را بزنید.", too_many_requests: "درخواست‌ها زیاد بود؛ کمی بعد دوباره امتحان کنید.",
};
const DONE: Record<string, string> = { approve: "حساب تأیید شد.", disable: "دسترسی بسته شد.", enable: "دسترسی باز شد.", verify_email: "ایمیل تأیید شد.", set_role: "نقش تغییر کرد.", restore: "حساب بازیابی شد. دسترسی‌اش هنوز بسته است." };

export default function Users({ me }: { me: { id: number; role: Role } }) {
  const [rows, setRows] = useState<UserRow[] | null>(null);
  const [filter, setFilter] = useState<string>("");
  const [q, setQ] = useState("");
  const [snack, setSnack] = useState<Snack | null>(null);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const mine = ++latest.current;
    const deleted = filter === "deleted";
    const r = await call<{ users: UserRow[] }>(`/api/admin/users?status=${deleted ? "" : filter}&q=${encodeURIComponent(q)}${deleted ? "&deleted=1" : ""}`);
    if (mine === latest.current && r.ok) setRows(r.users); // an older, slower answer never replaces a newer one
  }, [filter, q]);
  useEffect(() => { const t = setTimeout(load, q ? 250 : 0); return () => clearTimeout(t); }, [load, q]);
  // a new sign-up shows up by itself, while this tab is on screen
  useEffect(() => {
    const again = () => { if (document.visibilityState === "visible") void load(); };
    const poll = setInterval(again, 10000);
    document.addEventListener("visibilitychange", again);
    return () => { clearInterval(poll); document.removeEventListener("visibilitychange", again); };
  }, [load]);
  useEffect(() => { if (!snack) return; const t = setTimeout(() => setSnack(null), snack.undo ? 10000 : 4000); return () => clearTimeout(t); }, [snack]);

  const run: Run = async (u, action, extra = {}) => {
    const r = await call<{ temporaryPassword?: string }>(`/api/admin/users/${u.id}`, { action, ...extra });
    if (!r.ok) setSnack({ ok: false, text: ERR[r.error ?? ""] ?? "انجام نشد. دوباره امتحان کنید." });
    else if (action === "delete") {
      // undo puts the account back exactly as usable as it was
      setSnack({ ok: true, text: `حساب «${u.name}» حذف شد.`, undo: () => { void (async () => { const back = await run(u, "restore"); if (back.ok && u.status === "active") await run(u, "enable"); })(); } });
    } else if (DONE[action]) setSnack({ ok: true, text: DONE[action] });
    await load();
    return { ok: !!r.ok, temporaryPassword: r.temporaryPassword };
  };

  return (
    <section>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="relative block lg:w-72">
          <span className="sr-only">جست‌وجوی کاربر</span>
          <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center text-muted"><Icon k="search" className="h-4 w-4" /></span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} className={input + " !ps-10"} placeholder="جست‌وجو با نام، شناسه یا ایمیل" />
        </label>
        <div role="group" aria-label="فیلتر وضعیت" className="flex flex-wrap gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1">
          {FILTERS.filter(([k]) => k !== "deleted" || me.role === "ceo").map(([k, label]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => { setFilter(k); setRows(null); }} className={"rounded-xl px-3 py-2 text-xs font-bold " + (filter === k ? "bg-gold text-midnight" : "text-muted hover:text-gold")}>{label}</button>
          ))}
        </div>
      </div>

      <ul className="mt-5 space-y-3">
        {rows === null && <li className="text-sm text-muted">…</li>}
        {rows?.length === 0 && <li className="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-muted">{q ? "کاربری با این مشخصات پیدا نشد." : "موردی نیست."}</li>}
        {rows?.map((u) => <UserCard key={u.id} u={u} me={me} run={run} />)}
      </ul>

      {snack && (
        <div role="status" className={"fixed inset-x-4 bottom-6 z-[90] mx-auto flex w-fit max-w-md items-center gap-4 rounded-2xl border bg-[#12163f] px-5 py-3 text-sm shadow-2xl " + (snack.ok ? "border-emerald-400/50" : "border-amber/60")}>
          <span>{snack.text}</span>
          {snack.undo && <button type="button" className="font-black text-gold" onClick={() => { const undo = snack.undo!; setSnack(null); undo(); }}>برگرداندن</button>}
        </div>
      )}
    </section>
  );
}

const quiet = "inline-flex items-center gap-2 rounded-xl border border-white/15 px-3 py-2 text-xs font-bold text-text hover:border-gold/60 hover:text-gold disabled:opacity-50";

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <div className="min-w-0 text-center"><p className="mb-1.5 text-[11px] text-muted">{label}</p><div className="flex min-h-9 items-center justify-center">{children}</div></div>;
}

function UserCard({ u, me, run }: { u: UserRow; me: { id: number; role: Role }; run: Run }) {
  const [panel, setPanel] = useState<Panel>(null);
  const [busy, setBusy] = useState(false);
  const [menu, setMenu] = useState(false);
  const [password, setPassword] = useState("");
  const [copied, setCopied] = useState(false);
  const self = u.id === me.id;
  const editable = !self && (me.role === "ceo" || (u.role !== "admin" && u.role !== "ceo"));
  const live = editable && !u.deleted;
  const choices: Role[] = me.role === "ceo" ? ["client", "staff", "admin", "ceo"] : ["client", "staff"];

  async function go(action: string, extra?: Record<string, unknown>) {
    setBusy(true);
    const r = await run(u, action, extra);
    setBusy(false);
    if (!r.ok) return;
    if (r.temporaryPassword) { setPassword(r.temporaryPassword); setCopied(false); }
    setPanel(null);
  }
  const open = (p: Panel) => { setMenu(false); setPassword(""); setPanel(panel === p ? null : p); };

  return (
    <li data-user={u.username} className={card + (menu ? " relative z-30" : "") + (u.deleted || u.status === "disabled" ? " !border-white/10" : u.status === "pending" ? " !border-gold/50" : "")}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Avatar id={u.id} name={u.name} photo={u.avatar} online={self || u.online} tone={ROLES[u.role].tone} />
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-black">{u.name}</span>
              {self && <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold">حساب شما</span>}
            </p>
            {/* one detail per line, all starting from the same edge */}
            <div className="mt-1 text-xs leading-5 text-muted">
              <p><span dir="ltr" className="font-latin">@{u.username}</span></p>
              <p className="break-all"><span dir="ltr">{u.email}</span>{!u.emailVerified && <span className="ms-2 text-[11px] text-amber">تأیید نشده</span>}</p>
              {u.phone && <p><span dir="ltr" className="select-all text-text">{u.phone}</span></p>}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-t border-white/10 pt-3 lg:flex-nowrap lg:justify-start lg:border-t-0 lg:pt-0">
          <div className="lg:w-32">
            <Field label="نقش">
              {live
                ? <RoleMenu user={u} choices={choices} busy={busy} onPick={(r) => void go("set_role", { role: r })} onOpen={() => { setPanel(null); setPassword(""); }} open={menu} setOpen={setMenu} />
                : <span className={"inline-flex items-center rounded-xl border px-3 py-2 text-xs font-bold " + ROLES[u.role].tone}>{ROLES[u.role].label}</span>}
            </Field>
          </div>
          <div className="lg:w-32">
            <Field label="دسترسی">
              {u.deleted ? <span className="text-xs font-bold text-amber">حذف‌شده</span>
                : u.status === "pending" ? <span className="rounded-full border border-gold/60 px-3 py-1 text-[11px] font-bold text-gold">منتظر تأیید</span>
                : live ? (
                  <button type="button" role="switch" aria-checked={u.status === "active"} aria-label={`دسترسی ${u.name}`} disabled={busy} onClick={() => (u.status === "active" ? open("disable") : void go("enable"))} className="inline-flex items-center gap-2 text-xs font-bold disabled:opacity-50">
                    <span className={"flex h-6 w-11 items-center rounded-full p-0.5 transition-colors " + (u.status === "active" ? "justify-end bg-emerald-500/80" : "justify-start bg-white/20")}><span className="h-5 w-5 rounded-full bg-white shadow" /></span>
                    {u.status === "active" ? "فعال" : "غیرفعال"}
                  </button>
                ) : <span className={"text-xs font-bold " + (u.status === "active" ? "text-emerald-400" : "text-amber")}>{u.status === "active" ? "فعال" : "غیرفعال"}</span>}
            </Field>
          </div>
          <div className="lg:w-36">
            <Field label="آخرین ورود"><span className="text-xs">{u.lastLoginAt ? faWhen(u.lastLoginAt) : "هنوز وارد نشده"}</span></Field>
          </div>
        </div>
      </div>

      {editable && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/10 pt-3">
          {u.deleted ? (
            <>
              <button type="button" disabled={busy} onClick={() => void go("restore")} className={btnGold + " inline-flex items-center gap-2"}><Icon k="restore" className="h-4 w-4" />بازیابی حساب</button>
              <span className="text-[11px] text-muted">بعد از بازیابی، دسترسی را خودتان روشن کنید.</span>
            </>
          ) : (
            <>
              {u.status === "pending" && <button type="button" disabled={busy || !u.emailVerified} onClick={() => void go("approve")} className={btnGold + " inline-flex items-center gap-2"}><Icon k="check" className="h-4 w-4" />تأیید حساب</button>}
              {!u.emailVerified && <button type="button" disabled={busy} onClick={() => void go("verify_email")} className={quiet}><Icon k="check" className="h-4 w-4" />تأیید ایمیل</button>}
              <button type="button" aria-expanded={panel === "temp"} onClick={() => open("temp")} className={quiet}><Icon k="key" className="h-4 w-4" />ساخت رمز موقت</button>
              {u.status === "pending" && !u.emailVerified && <span className="text-[11px] text-muted">برای تأیید حساب، اول ایمیل را تأیید کنید.</span>}
              {me.role === "ceo" && <button type="button" aria-expanded={panel === "delete"} onClick={() => open("delete")} className={quiet + " ms-auto !text-amber hover:!border-amber"}><Icon k="trash" className="h-4 w-4" />حذف حساب</button>}
            </>
          )}
        </div>
      )}
      {!editable && !self && <p className="mt-3 text-[11px] text-muted">این حساب را فقط مدیرعامل می‌تواند تغییر دهد.</p>}

      {live && panel === "disable" && <Ask text="دسترسی بسته شود؟ کاربر از همه دستگاه‌ها خارج می‌شود و تا دوباره روشنش نکنید نمی‌تواند وارد شود. اطلاعاتش می‌ماند." yes="بله، غیرفعال شود" busy={busy} onYes={() => void go("disable")} onNo={() => setPanel(null)} />}
      {live && panel === "temp" && <Ask text="رمز فعلی کاربر باطل می‌شود و یک رمز موقت ساخته می‌شود که باید در ورود بعدی عوضش کند." yes="ساخت رمز موقت" busy={busy} onYes={() => void go("temp_password")} onNo={() => setPanel(null)} />}
      {live && panel === "delete" && <Ask text="این حساب از فهرست برداشته می‌شود. چیزی پاک نمی‌شود و از «حذف‌شده‌ها» قابل بازیابی است؛ ایمیل و شناسه‌اش هم رزرو می‌ماند." yes="حذف حساب" busy={busy} onYes={() => void go("delete")} onNo={() => setPanel(null)} />}

      {password && (
        <div className="mt-3 rounded-xl border border-emerald-400/50 bg-emerald-400/10 p-4">
          <p className="text-xs leading-6">رمز موقت «{u.name}»؛ فقط همین یک‌بار نمایش داده می‌شود.</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <code dir="ltr" className="select-all break-all rounded-lg bg-black/40 px-3 py-2 text-sm">{password}</code>
            <button type="button" className={quiet} onClick={() => { void navigator.clipboard?.writeText(password).then(() => setCopied(true)).catch(() => {}); }}><Icon k={copied ? "check" : "copy"} className="h-4 w-4" />{copied ? "کپی شد" : "کپی"}</button>
            <button type="button" className={quiet} onClick={() => setPassword("")}>بستن</button>
          </div>
        </div>
      )}
    </li>
  );
}

function RoleMenu({ user, choices, busy, open, setOpen, onOpen, onPick }: { user: UserRow; choices: Role[]; busy: boolean; open: boolean; setOpen: (v: boolean) => void; onOpen: () => void; onPick: (r: Role) => void }) {
  const [next, setNext] = useState<Role | null>(null); // a second tap confirms: a role change signs the person out
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("pointerdown", away); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", esc); };
  }, [open, setOpen]);
  return (
    <div ref={box} className="relative">
      <button type="button" aria-haspopup="true" aria-expanded={open} aria-label={`نقش: ${ROLES[user.role].label}؛ تغییر`} disabled={busy} onClick={() => { setNext(null); if (!open) onOpen(); setOpen(!open); }} className={"inline-flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold disabled:opacity-50 " + ROLES[user.role].tone}>{ROLES[user.role].label}<Icon k="chevron" className="h-3.5 w-3.5" /></button>
      {open && (
        <div className="absolute start-0 top-full z-10 mt-1.5 w-44 rounded-xl border border-gold/40 bg-[#12163f] p-1.5 shadow-2xl">
          {next ? (
            <div className="p-1.5">
              <p className="text-xs leading-6">نقش به «{ROLES[next].label}» تغییر کند؟</p>
              <div className="mt-2 flex gap-2">
                <button type="button" autoFocus onClick={() => { setOpen(false); onPick(next); }} className={btnGold + " !px-4 !py-2"}>بله</button>
                <button type="button" onClick={() => setOpen(false)} className={btn}>نه</button>
              </div>
            </div>
          ) : choices.map((r) => (
            <button key={r} type="button" aria-current={r === user.role} onClick={() => (r === user.role ? setOpen(false) : setNext(r))} className={"flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-start text-xs font-bold " + (r === user.role ? "bg-gold/10 text-gold-light" : "text-text hover:bg-white/10")}>
              {ROLES[r].label}{r === user.role && <Icon k="check" className="h-3.5 w-3.5" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Ask({ text, yes, busy, onYes, onNo }: { text: string; yes: string; busy: boolean; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alertdialog" aria-label={yes} className="mt-3 rounded-xl border border-amber/50 bg-amber/10 p-4">
      <p className="text-xs leading-6">{text}</p>
      <div className="mt-3 flex gap-2">
        <button type="button" disabled={busy} onClick={onYes} className={btnGold}>{yes}</button>
        <button type="button" autoFocus onClick={onNo} className={btn}>انصراف</button>
      </div>
    </div>
  );
}
