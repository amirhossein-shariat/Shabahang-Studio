"use client";
/* The five-step guide of the approved demo: a gold ring around the menu item and a small card next to it. */
import { useEffect, useRef } from "react";
import { card, btn, btnGold, nf } from "./ui";

export const TOUR: { k: string; t: string; d: string }[] = [
  { k: "home", t: "پیشخوان", d: "هر چیزی که منتظر اقدام شماست در یک نگاه: تأیید تحویل، فاکتور و پیام." },
  { k: "projects", t: "پروژه‌ها", d: "نوار مراحل، گزارش‌های مجری، تقویم محتوا و تحویل‌ها اینجاست. روی روز تقویم بزنید و برای هر مورد نظر بگذارید." },
  { k: "messages", t: "پیام‌ها", d: "با مدیرعامل یا مجری خودتان گفت‌وگو کنید. Enter ارسال می‌کند و Shift+Enter خط بعد می‌رود." },
  { k: "finance", t: "امور مالی", d: "هر فاکتور یک کادر جدا دارد؛ فاکتور را ببینید و با دکمه‌ی «پرداخت» شیوه‌ی پرداخت را ثبت کنید." },
  { k: "order", t: "سفارش جدید", d: "پکیج یا خدمت تازه سفارش دهید یا پکیج فعالتان را تمدید کنید." },
];
/** -2 = the welcome question, -1 = off, otherwise the step */
export type TourState = number;

const visible = (k: string) => Array.from(document.querySelectorAll<HTMLElement>(`nav [data-v="${k}"]`)).find((e) => e.getClientRects().length);

export default function Tour({ step, keys, set }: { step: TourState; keys: string[]; set: (s: TourState) => void }) {
  const ring = useRef<HTMLDivElement>(null), tip = useRef<HTMLDivElement>(null);
  const steps = TOUR.filter((s) => keys.includes(s.k));
  const s = step >= 0 ? steps[step] : undefined;
  useEffect(() => {
    if (!s) return;
    const place = () => {
      const el = visible(s.k) ?? visible(`${s.k}-h`), r0 = ring.current, t = tip.current;
      if (!el || !r0 || !t) return;
      el.scrollIntoView({ block: "nearest", inline: "center" });
      const r = el.getBoundingClientRect(), w = t.offsetWidth;
      Object.assign(r0.style, { left: `${r.left - 6}px`, top: `${r.top - 6}px`, width: `${r.width + 12}px`, height: `${r.height + 12}px` });
      let left = r.left - w - 20, top = r.top - 6;
      if (left < 12) { left = Math.min(Math.max(12, r.left + r.width / 2 - w / 2), window.innerWidth - w - 12); top = r.bottom + 16; }
      Object.assign(t.style, { left: `${left}px`, top: `${Math.max(12, Math.min(top, window.innerHeight - t.offsetHeight - 12))}px`, visibility: "visible" });
    };
    place();
    const timer = setTimeout(place, 320); // once more after the drawer has slid in
    window.addEventListener("resize", place);
    return () => { clearTimeout(timer); window.removeEventListener("resize", place); };
  }, [s]);

  if (step === -2) return (
    <div className="fixed inset-0 z-[65] flex items-end justify-center bg-black/60 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label="خوش آمدید">
      <div className={card + " max-w-sm !bg-[#0b0e27] text-center"}>
        <p className="text-lg font-black">خوش آمدید</p>
        <p className="mt-2 text-sm text-muted">می‌خواهید یک آموزش کوتاه ۵ مرحله‌ای با نشان دادن تب‌ها ببینید؟</p>
        <div className="mt-4 flex justify-center gap-2"><button type="button" onClick={() => set(0)} className={btnGold}>شروع آموزش</button><button type="button" onClick={() => set(-1)} className={btn}>بعداً</button></div>
      </div>
    </div>
  );
  if (!s) return null;
  return (
    <>
      <div className="fixed inset-0 z-[63]" />
      <div ref={ring} aria-hidden="true" className="pointer-events-none fixed z-[64] rounded-xl outline-2 outline-gold transition-all duration-300 outline-solid" style={{ boxShadow: "0 0 0 9999px rgba(3,4,12,.74),0 0 24px rgba(232,198,130,.6)" }} />
      <div ref={tip} role="dialog" aria-label={s.t} className={card + " fixed z-[65] w-72 max-w-[calc(100vw-24px)] !bg-[#0b0e27]"} style={{ visibility: "hidden" }}>
        <p className="text-xs text-muted">مرحله {nf.format(step + 1)} از {nf.format(steps.length)}</p>
        <p className="mt-1 text-lg font-black text-gold-light">{s.t}</p>
        <p className="mt-2 text-sm leading-7 text-muted">{s.d}</p>
        <div className="mt-4 flex gap-2"><button type="button" onClick={() => set(step >= steps.length - 1 ? -1 : step + 1)} className={btnGold}>{step >= steps.length - 1 ? "پایان" : "بعدی"}</button><button type="button" onClick={() => set(-1)} className={btn}>بستن</button></div>
      </div>
    </>
  );
}
