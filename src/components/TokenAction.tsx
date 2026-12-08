"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";

const field = "mt-2 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-text placeholder:text-muted transition-colors focus:border-gold";
const T = {
  fa: {
    verifyTitle: "تأیید ایمیل", verifyText: "برای تکمیل ثبت‌نام روی دکمه‌ی زیر بزنید.", verifyBtn: "تأیید ایمیل", verifyOk: "ایمیل شما تأیید شد. حساب برای فعال‌سازی به تیم شباهنگ رسید و پس از فعال شدن ایمیل می‌گیرید.",
    resetTitle: "انتخاب رمز جدید", resetPw: "رمز جدید", resetPw2: "تکرار رمز جدید", resetBtn: "ثبت رمز جدید", resetOk: "رمز شما عوض شد. با رمز جدید وارد شوید.",
    bad: "این لینک نامعتبر یا منقضی شده است.", weak: "این رمز ضعیف یا بسیار رایج است.", short: "رمز باید حداقل ۸ نویسه باشد.", mismatch: "رمز و تکرار آن یکسان نیستند.", net: "ارتباط با سرور برقرار نشد.", login: "رفتن به صفحه‌ی ورود",
  },
  en: {
    verifyTitle: "Verify your email", verifyText: "Press the button below to finish signing up.", verifyBtn: "Verify email", verifyOk: "Your email is verified. The account is now with the Shabahang team for activation, and you will get an email when it is active.",
    resetTitle: "Choose a new password", resetPw: "New password", resetPw2: "Repeat new password", resetBtn: "Save new password", resetOk: "Your password was changed. Sign in with the new one.",
    bad: "This link is invalid or has expired.", weak: "This password is weak or too common.", short: "The password must be at least 8 characters.", mismatch: "The passwords do not match.", net: "Could not reach the server.", login: "Go to sign in",
  },
} as const;

/** One component for the two e-mail links: ?token= verification (button, so mail scanners cannot use the link up) and password reset. */
export default function TokenAction({ kind, lang }: { kind: "verify" | "reset"; lang: "fa" | "en" }) {
  const t = T[lang];
  const token = useSearchParams().get("token") ?? "";
  const [state, setState] = useState<"idle" | "busy" | "ok">("idle");
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    let body: Record<string, string> = { token };
    if (kind === "reset") {
      const d = new FormData(e.currentTarget), a = String(d.get("p1") ?? ""), b = String(d.get("p2") ?? "");
      if (a.length < 8) return setErr(t.short);
      if (a !== b) return setErr(t.mismatch);
      body = { token, password: a };
    }
    setState("busy");
    try {
      const r = await fetch(kind === "verify" ? "/api/auth/verify-email" : "/api/auth/reset", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (j.ok) return setState("ok");
      setState("idle");
      setErr(j.error === "weak" ? t.weak : j.error === "short" ? t.short : t.bad);
    } catch { setState("idle"); setErr(t.net); }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-white/10 bg-white/[0.04] p-8 text-center backdrop-blur-sm">
      <h1 className="text-2xl font-black">{kind === "verify" ? t.verifyTitle : t.resetTitle}</h1>
      {!token ? <p className="mt-6 text-amber">{t.bad}</p> : state === "ok" ? (
        <>
          <p className="mt-6 leading-8 text-emerald-400">{kind === "verify" ? t.verifyOk : t.resetOk}</p>
          <Link href={`/${lang}/login`} className="mt-6 inline-block rounded-full bg-gold px-8 py-3 text-sm font-bold text-midnight hover:bg-gold-light">{t.login}</Link>
        </>
      ) : (
        <form onSubmit={submit} className="mt-6 text-start" noValidate>
          {kind === "verify" ? <p className="text-center text-sm leading-7 text-muted">{t.verifyText}</p> : (
            <>
              <label htmlFor="p1" className="block text-sm">{t.resetPw}<input id="p1" name="p1" type="password" autoComplete="new-password" className={field} /></label>
              <label htmlFor="p2" className="mt-4 block text-sm">{t.resetPw2}<input id="p2" name="p2" type="password" autoComplete="new-password" className={field} /></label>
            </>
          )}
          <button type="submit" disabled={state === "busy"} className="mt-6 w-full rounded-full bg-gold px-8 py-3.5 text-sm font-bold text-midnight hover:bg-gold-light disabled:opacity-60">{kind === "verify" ? t.verifyBtn : t.resetBtn}</button>
          <p role="status" aria-live="polite" className="mt-4 min-h-6 text-center text-sm text-amber">{err}</p>
        </form>
      )}
    </div>
  );
}
