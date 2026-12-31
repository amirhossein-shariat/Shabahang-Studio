"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ServiceIcon from "./ServiceIcon";
import { LogoMark } from "./Logo";
import type { LoginDict } from "@/dictionaries/login";

const field = "mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-text placeholder:text-muted transition-colors focus:border-gold";

function score(p: string) {
  let n = 0;
  if (p.length >= 8) n++;
  if (p.length >= 12) n++;
  if (/[a-zA-Z؀-ۿ]/.test(p) && /\d/.test(p)) n++;
  if (/[^A-Za-z0-9؀-ۿ]/.test(p) || (/[a-z]/.test(p) && /[A-Z]/.test(p))) n++;
  return n;
}

type Msg = "" | "required" | "badId" | "short" | "mismatch" | "notReady" | "invalid";

const CODE = {
  fa: {
    remember: "این دستگاه را ۳۰ روز به خاطر بسپار", code: "کد ۶ رقمی", verifyTitle: "کد تأیید ایمیل", resetTitle: "بازیابی رمز", newPw: "رمز جدید", newPw2: "تکرار رمز جدید",
    verifyBtn: "تأیید", idNotEmail: "برای ورود، شناسه کاربری خود را وارد کنید، نه ایمیل.", resetBtn: "ثبت رمز جدید", resend: "ارسال دوباره کد", resent: "اگر حسابی با این ایمیل ثبت شده باشد، کد تازه‌ای برایش ارسال می‌شود.", back: "بازگشت",
    signupSent: "کد تأیید به ایمیل شما ارسال شد و تا ۱۵ دقیقه معتبر است. اگر آن را در صندوق ورودی نمی‌بینید، پوشه اسپم (Spam) را هم بررسی کنید.", resetSent: "اگر این ایمیل در سایت ثبت شده باشد، کد بازیابی برایش ارسال می‌شود و تا ۱۵ دقیقه معتبر است. اگر آن را در صندوق ورودی نمی‌بینید، پوشه اسپم (Spam) را هم بررسی کنید.",
    badCode: "کد درست نیست یا منقضی شده است.", verifyOk: "ایمیل تأیید شد. حالا با شناسه و رمزتان وارد شوید.", resetOk: "رمز عوض شد. با رمز جدید وارد شوید.",
  },
  en: {
    remember: "Remember this device for 30 days", code: "6-digit code", verifyTitle: "Email confirmation code", resetTitle: "Reset password", newPw: "New password", newPw2: "Repeat new password",
    verifyBtn: "Confirm", idNotEmail: "Sign in with your user ID, not your email.", resetBtn: "Save new password", resend: "Send the code again", resent: "If an account uses this email, we will send it a new code.", back: "Back",
    signupSent: "We sent a confirmation code to your email. It is valid for 15 minutes. If you cannot find it in your inbox, please check your spam folder.", resetSent: "If this email is registered, we will send it a reset code, valid for 15 minutes. If you cannot find it in your inbox, please check your spam folder.",
    badCode: "The code is wrong or has expired.", verifyOk: "Email confirmed. You can now sign in with your ID and password.", resetOk: "Password changed. Sign in with the new one.",
  },
} as const;

/** Sign-in, sign-up and forgot-password against /api/auth/*. */
export default function LoginForm({ t, lang }: { t: LoginDict; lang: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<"login" | "signup">("login");
  const [show, setShow] = useState(false);
  const [help, setHelp] = useState(false);
  const [pw, setPw] = useState("");
  const [msg, setMsg] = useState<Msg>("");
  const [note, setNote] = useState<{ tab: "login" | "signup"; text: string; ok?: boolean } | null>(null);
  const [needTotp, setNeedTotp] = useState(false);
  const [busy, setBusy] = useState(false);
  /** What was just typed, kept in memory only, so a new customer lands in the panel right after confirming the e-mail. */
  const creds = useRef<{ username: string; password: string } | null>(null);
  /** Second step after sign-up ("verify") or "forgot password" ("reset"): type the e-mailed code. */
  const [step, setStep] = useState<{ kind: "verify" | "reset"; email: string } | null>(null);
  const [codeNote, setCodeNote] = useState<{ text: string; ok?: boolean } | null>(null);
  const C = CODE[lang === "en" ? "en" : "fa"];
  const sc = score(pw);
  const level = pw.length === 0 ? -1 : sc <= 1 ? 0 : sc <= 3 ? 1 : 2;
  const levels = [t.signup.strength.weak, t.signup.strength.fair, t.signup.strength.strong];
  const bar = ["bg-amber", "bg-gold", "bg-emerald-400"];

  function go(next: "login" | "signup") {
    setTab(next);
    setMsg("");
    setNote(null);
  }

  /** POST JSON to our own API; always resolves to {status, data}. */
  async function api(path: string, body: unknown): Promise<{ status: number; data: Record<string, unknown> }> {
    try {
      const r = await fetch(path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
      return { status: r.status, data: await r.json().catch(() => ({})) };
    } catch { return { status: 0, data: {} }; }
  }
  const E = t.live.err;
  const errText = (status: number, code: unknown): string => {
    if (status === 0) return E.network;
    switch (code) {
      case "invalid": return t.login.invalid;
      case "locked": return E.locked;
      case "too_many_requests": return E.tooMany;
      case "invalid_totp": return E.invalidTotp;
      case "pending_approval": return E.pending;
      case "email_not_verified": return E.notVerified;
      case "disabled": return E.disabled;
      case "username_taken": return E.taken;
      case "bad_email": return E.badEmail;
      case "bad_phone": return E.badPhone;
      case "bad_code": return C.badCode;
      case "bad_id": return t.signup.badId;
      case "short": return t.signup.short;
      case "weak": return E.weak;
      case "long": return E.long;
      case "required": return t.signup.requiredAll;
      default: return E.generic;
    }
  };

  function onLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const id = String(d.get("handle") ?? "").trim();
    const pw = String(d.get("password") ?? "");
    if (!id || !pw) return setMsg("required");
    if (id.includes("@")) return setNote({ tab: "login", text: C.idNotEmail });
    setBusy(true); setNote(null);
    api("/api/auth/login", { username: id, password: pw, totp: String(d.get("totp") ?? ""), remember: d.get("remember") === "on" }).then(({ status, data }) => {
      setBusy(false);
      if (data.ok) { offerToSave(id, pw); return router.push(`/${lang}/panel`); }
      if (data.error === "totp_required") { setNeedTotp(true); return; }
      if (data.error === "email_not_verified") { creds.current = { username: id, password: pw }; setCodeNote(null); setStep({ kind: "verify", email: "" }); }
      setNote({ tab: "login", text: errText(status, data.error) });
    });
  }

  function onForgot(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const email = String(new FormData(e.currentTarget).get("email") ?? "").trim();
    if (!email) return;
    setBusy(true); setNote(null);
    api("/api/auth/forgot", { email, lang }).then(({ status, data }) => {
      setBusy(false);
      if (!data.ok) return setNote({ tab: "login", text: errText(status, data.error) });
      setHelp(false); setCodeNote({ text: C.resetSent, ok: true }); setStep({ kind: "reset", email });
    });
  }

  /** Asks Chrome, Edge and Android to show "Save password?" for the ID that just signed in. Other browsers decide by themselves
   *  from the form fields; the site never stores the password. */
  function offerToSave(id: string, password: string) {
    const Cred = (window as unknown as { PasswordCredential?: new (d: { id: string; password: string }) => Credential }).PasswordCredential;
    if (Cred) void navigator.credentials.store(new Cred({ id, password })).catch(() => {});
  }

  /** An address that the browser or keyboard put here (not typed letter by letter) is taken out again: sign-in is by user ID. */
  function dropFilledEmail(e: React.FormEvent<HTMLInputElement>) {
    const kind = (e.nativeEvent as InputEvent).inputType;
    if ((!kind || kind === "insertReplacementText") && e.currentTarget.value.includes("@")) e.currentTarget.value = "";
  }

  /** Choosing a suggested e-mail must not also fill the user ID below it (browsers treat that field as a second login box). */
  function dropEchoedEmail(e: React.FormEvent<HTMLFormElement>) {
    const form = e.currentTarget;
    setTimeout(() => {
      const mail = form.elements.namedItem("email") as HTMLInputElement | null, id = form.elements.namedItem("handle") as HTMLInputElement | null;
      if (mail && id && id.value.includes("@") && id.value.toLowerCase() === mail.value.toLowerCase()) id.value = "";
      const saved = form.elements.namedItem("username") as HTMLInputElement | null;
      if (saved && id) saved.value = id.value;
    });
  }

  function onSignup(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const name = String(d.get("name") ?? "").trim();
    const id = String(d.get("handle") ?? "").trim();
    const p = String(d.get("password") ?? "");
    const c = String(d.get("confirm") ?? "");
    const email = String(d.get("email") ?? "").trim();
    const phone = String(d.get("phone") ?? "").trim();
    if (!name || !id || !p || !c || !email || !phone) return setMsg("required");
    if (!/^[A-Za-z0-9._]{3,32}$/.test(id)) return setMsg("badId");
    if (p.length < 8) return setMsg("short");
    if (p !== c) return setMsg("mismatch");
    setBusy(true); setNote(null);
    api("/api/auth/register", { name, username: id, email, phone, password: p, lang, hp_x7: String(d.get("hp_x7") ?? "") }).then(({ status, data }) => {
      setBusy(false);
      if (data.ok) { creds.current = { username: id, password: p }; (e.target as HTMLFormElement).reset?.(); setPw(""); setCodeNote({ text: C.signupSent, ok: true }); return setStep({ kind: "verify", email }); }
      setNote({ tab: "signup", text: errText(status, data.error) });
    });
  }

  function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!step) return;
    const d = new FormData(e.currentTarget);
    const email = step.email || String(d.get("email") ?? "").trim();
    const code = String(d.get("code") ?? "").trim();
    const p1 = String(d.get("p1") ?? ""), p2 = String(d.get("p2") ?? "");
    if (!email || !code) return setCodeNote({ text: t.signup.requiredAll });
    if (step.kind === "reset" && p1.length < 8) return setCodeNote({ text: t.signup.short });
    if (step.kind === "reset" && p1 !== p2) return setCodeNote({ text: t.signup.mismatch });
    setBusy(true); setCodeNote(null);
    const done = step.kind === "verify" ? C.verifyOk : C.resetOk;
    api(step.kind === "verify" ? "/api/auth/verify-email" : "/api/auth/reset", step.kind === "verify" ? { email, code } : { email, code, password: p1 }).then(({ status, data }) => {
      if (!data.ok) { setBusy(false); return setCodeNote({ text: errText(status, data.error) }); }
      const finish = () => { setBusy(false); setStep(null); setTab("login"); setMsg(""); setNote({ tab: "login", text: done, ok: true }); };
      const c = step.kind === "verify" ? creds.current : null;
      creds.current = null;
      if (!c) return finish();
      api("/api/auth/login", c).then((r) => {
        if (!r.data.ok) return finish();
        offerToSave(c.username, c.password);
        router.push(`/${lang}/panel`);
      });
    });
  }

  function resend() {
    if (!step) return;
    const email = step.email || String((document.getElementById("code-email") as HTMLInputElement | null)?.value ?? "").trim();
    if (!email) return setCodeNote({ text: t.signup.requiredAll });
    setBusy(true); setCodeNote(null);
    api(step.kind === "verify" ? "/api/auth/verify-email" : "/api/auth/forgot", step.kind === "verify" ? { email, lang, resend: true } : { email, lang }).then(({ status, data }) => {
      setBusy(false);
      setCodeNote(data.ok ? { text: C.resent, ok: true } : { text: errText(status, data.error) });
    });
  }

  const eye = (
    <button
      type="button"
      data-toggle-pw
      onClick={() => setShow((v) => !v)}
      aria-label={show ? t.hide : t.show}
      aria-pressed={show}
      className="absolute inset-y-0 end-2 my-auto flex h-9 w-9 items-center justify-center rounded-lg text-muted transition hover:text-gold"
    >
      <ServiceIcon name={show ? "eyeOff" : "eye"} size={20} />
    </button>
  );

  /** Status line under a form; only the visible form shows the current message. */
  const message = (kind: "login" | "signup") => (
    <div role="status" aria-live="polite" className="mt-4 min-h-6 short:mt-2 text-center text-sm">
      {tab !== kind ? null : note && note.tab === kind ? (
        <p className={note.ok ? "text-emerald-400" : "text-amber"}>{note.text}</p>
      ) : msg === "notReady" ? (
        <p className="text-muted">{kind === "login" ? t.login.notReady : t.signup.notReady}</p>
      ) : msg === "invalid" ? (
        <p className="text-amber">{t.login.invalid}</p>
      ) : msg ? (
        <p className="text-amber">{msg === "required" ? (kind === "login" ? t.login.required : t.signup.requiredAll) : t.signup[msg]}</p>
      ) : null}
    </div>
  );

  const heading = tab === "login" ? t.login : t.signup;

  return (
    <div style={{ "--d": 0.15 } as React.CSSProperties} className="cine-card relative mx-auto w-full max-w-md">
      {/* glow behind the card */}
      <div aria-hidden="true" className="nebula-a pointer-events-none absolute -inset-10 -z-10 rounded-full bg-[radial-gradient(circle,rgba(123,108,246,.35),rgba(232,198,130,.12)_45%,transparent_70%)] blur-2xl" />
      {/* animated light running around the border */}
      <div className="relative overflow-hidden rounded-[1.75rem] p-px">
        <div aria-hidden="true" className="auth-ring absolute -inset-[60%] bg-[conic-gradient(from_0deg,transparent_0deg,rgba(232,198,130,.9)_60deg,transparent_130deg,rgba(123,108,246,.8)_220deg,transparent_300deg)]" />
        <div className="cine-kids cine-sweep relative rounded-[calc(1.75rem-1px)] bg-[#0b0e27]/95 p-7 backdrop-blur-xl sm:p-9 short:p-5 short:sm:p-6">
          <div className="flex flex-col items-center text-center">
            <span className="cine-pop flex short:hidden h-14 w-14 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 shadow-[0_0_30px_-6px_rgba(232,198,130,.6)]"><LogoMark size={26} /></span>
            <h1 className="mt-5 text-2xl font-black short:mt-0">{heading.title}</h1>
            <p className="mt-1 text-sm text-muted">{heading.sub}</p>
          </div>

          {step && (
            <form method="post" onSubmit={onCode} noValidate>
              <h2 className="mt-7 text-center text-lg font-black">{step.kind === "verify" ? C.verifyTitle : C.resetTitle}</h2>
              {step.email ? <p dir="ltr" className="mt-2 text-center text-sm text-muted">{step.email}</p> : (
                <label htmlFor="code-email" className="mt-5 block text-sm">{t.live.email}
                  <input id="code-email" name="email" type="email" dir="ltr" autoComplete="email" className={field} />
                </label>
              )}
              <label htmlFor="code" className="mt-5 block text-sm">{C.code}
                <input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" maxLength={8} dir="ltr" placeholder="------" className={field + " text-center text-xl tracking-[0.5em]"} />
              </label>
              {step.kind === "reset" && (
                <>
                  <label htmlFor="p1" className="mt-5 block text-sm">{C.newPw}<input id="p1" name="p1" type="password" autoComplete="new-password" className={field} /></label>
                  <label htmlFor="p2" className="mt-5 block text-sm">{C.newPw2}<input id="p2" name="p2" type="password" autoComplete="new-password" className={field} /></label>
                </>
              )}
              <button type="submit" disabled={busy} className="mt-6 w-full rounded-full bg-gold px-8 py-3.5 text-sm font-bold text-midnight transition hover:bg-gold-light disabled:opacity-60">{step.kind === "verify" ? C.verifyBtn : C.resetBtn}</button>
              <p role="status" aria-live="polite" className={"mt-4 min-h-6 text-center text-sm " + (codeNote?.ok ? "text-emerald-400" : "text-amber")}>{codeNote?.text}</p>
              <div className="mt-2 flex justify-between text-sm">
                <button type="button" onClick={resend} disabled={busy} className="text-gold disabled:opacity-60">{C.resend}</button>
                <button type="button" onClick={() => { creds.current = null; setStep(null); setNote(null); }} className="text-muted hover:text-gold">{C.back}</button>
              </div>
            </form>
          )}

          <div hidden={!!step}>
          <div role="tablist" aria-label={t.tabs.login + " / " + t.tabs.signup} className="mt-7 short:mt-3 grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-black/20 p-1">
            {(["login", "signup"] as const).map((k) => (
              <button
                key={k}
                type="button"
                role="tab"
                data-tab={k}
                aria-selected={tab === k}
                onClick={() => go(k)}
                className={"rounded-full px-4 py-2.5 text-sm font-bold transition " + (tab === k ? "bg-gold text-midnight" : "text-muted hover:text-gold")}
              >
                {t.tabs[k]}
              </button>
            ))}
          </div>

          <form method="post" id="login-form" hidden={tab !== "login"} onSubmit={onLogin} noValidate>
            <label htmlFor="login-id" className="mt-6 short:mt-4 block text-sm">{t.login.id}
              <input id="login-id" name="handle" onInput={dropFilledEmail} autoComplete="username" autoCapitalize="none" spellCheck={false} placeholder={t.login.idHint} className={field} />
            </label>
            <label htmlFor="password" className="mt-5 short:mt-3 block text-sm">{t.login.password}
              <span className="relative mt-2 block">
                <input id="password" name="password" type={show ? "text" : "password"} autoComplete="current-password" className={field.replace("mt-2 ", "") + " pe-12"} />
                {eye}
              </span>
            </label>
            {needTotp && (
              <label htmlFor="totp" className="mt-5 block text-sm">{t.live.totp}
                <input id="totp" name="totp" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder={t.live.totpHint} dir="ltr" autoFocus className={field} />
              </label>
            )}
            {needTotp && (
              <label htmlFor="remember" className="mt-3 flex items-center gap-2 text-sm text-muted">
                <input id="remember" name="remember" type="checkbox" className="h-4 w-4 accent-gold" />
                {C.remember}
              </label>
            )}
            <div className="mt-4 flex items-center justify-end text-sm">
              <button type="button" onClick={() => setHelp((v) => !v)} aria-expanded={help} className="text-gold transition hover:text-gold">{t.login.forgot}</button>
            </div>
            <button type="submit" disabled={busy} className="mt-6 short:mt-4 w-full rounded-full bg-gold px-8 py-3.5 text-sm font-bold text-midnight transition hover:bg-gold-light disabled:opacity-60">{t.login.submit}</button>
            {message("login")}
            <p className="mt-2 text-center text-sm text-muted short:hidden">{t.login.toSignup} <button type="button" onClick={() => go("signup")} className="font-bold text-gold hover:text-gold">{t.login.toSignupLink}</button></p>
          </form>

          {tab === "login" && help && (
            <form method="post" onSubmit={onForgot} className="mt-4 rounded-xl border border-white/10 bg-black/20 p-4">
              <label htmlFor="fg-email" className="block text-sm">{t.live.forgotEmail}
                <input id="fg-email" name="email" type="email" dir="ltr" autoComplete="email" className={field} />
              </label>
              <button type="submit" disabled={busy} className="mt-4 w-full rounded-full border border-gold/60 px-6 py-2.5 text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight disabled:opacity-60">{t.live.forgotSend}</button>
            </form>
          )}

          <form method="post" id="signup-form" hidden={tab !== "signup"} onSubmit={onSignup} onInput={dropEchoedEmail} onBlur={dropEchoedEmail} noValidate>
            <label htmlFor="su-name" className="mt-6 block text-sm">{t.signup.name}
              <input id="su-name" name="name" autoComplete="name" placeholder={t.signup.nameHint} className={field} />
            </label>
            {(
              <label htmlFor="su-email" className="mt-5 block text-sm">{t.live.email}
                <input id="su-email" name="email" type="email" dir="ltr" autoComplete="email" placeholder={t.live.emailHint} className={field} />
              </label>
            )}
            <label htmlFor="su-phone" className="mt-5 block text-sm">{t.signup.phone}
              <input id="su-phone" name="phone" type="tel" inputMode="tel" dir="ltr" autoComplete="tel" maxLength={20} placeholder="09xx xxx xxxx" className={field} />
            </label>
            <input name="hp_x7" tabIndex={-1} autoComplete="off" data-1p-ignore data-lpignore="true" data-bwignore="true" data-form-type="other" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />
            <label htmlFor="su-id" className="mt-5 block text-sm">{t.signup.id}
              <input id="su-id" name="handle" autoComplete="nickname" autoCapitalize="none" spellCheck={false} placeholder={t.signup.idHint} className={field} />
            </label>
            {/* read-only copy of the ID: the password manager saves this as the user name; autofill never writes into it */}
            <input name="username" autoComplete="username" readOnly tabIndex={-1} aria-hidden="true" className="absolute -left-[9999px] h-px w-px opacity-0" />
            <label htmlFor="su-password" className="mt-5 block text-sm">{t.signup.password}
              <span className="relative mt-2 block">
                <input id="su-password" name="password" type={show ? "text" : "password"} autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} className={field.replace("mt-2 ", "") + " pe-12"} />
                {eye}
              </span>
            </label>
            <div className="mt-3" aria-live="polite">
              <div className="flex gap-1.5" aria-hidden="true">
                {[0, 1, 2].map((i) => <span key={i} className={"h-1.5 flex-1 rounded-full transition-colors duration-300 " + (i <= level ? bar[level] : "bg-white/10")} />)}
              </div>
              <p className="mt-1.5 min-h-5 text-xs text-muted">{level >= 0 && <>{t.signup.strength.label}: <span className="font-bold text-text">{levels[level]}</span></>}</p>
            </div>
            <label htmlFor="su-confirm" className="mt-3 block text-sm">{t.signup.confirm}
              <input id="su-confirm" name="confirm" type={show ? "text" : "password"} autoComplete="new-password" className={field} />
            </label>
            <button type="submit" disabled={busy} className="mt-6 w-full rounded-full bg-gold px-8 py-3.5 text-sm font-bold text-midnight transition hover:bg-gold-light disabled:opacity-60">{t.signup.submit}</button>
            {message("signup")}
            <p className="mt-2 text-center text-sm text-muted">{t.signup.toLogin} <button type="button" onClick={() => go("login")} className="font-bold text-gold hover:text-gold">{t.signup.toLoginLink}</button></p>
          </form>
          </div>
        </div>
      </div>
    </div>
  );
}
