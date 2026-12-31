"use client";
/* The panel frame: a sidebar on wide screens, a top bar with a drawer on phones. */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Icon, Badge, card } from "./ui";
import Tour, { type TourState } from "./Tour";

export type NavItem = { key: string; label: string; icon: string; badge?: number; heading?: string; children?: NavItem[] };

function Nav({ items, current, pick, entry }: { items: NavItem[]; current: string; pick: (k: string) => void; entry: boolean }) {
  const box = useRef<HTMLDivElement>(null), pill = useRef<HTMLElement>(null);
  // a group is open when the person opened it, or (until they say otherwise) while one of its pages is showing
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const row = (i: NavItem, sub = false) => (
    <button key={i.key} type="button" data-v={i.key.startsWith("p:") ? "projects" : i.key} aria-current={current === i.key ? "page" : undefined} onClick={() => pick(i.key)} className={"flex w-full items-center gap-3 rounded-xl py-3 pe-4 text-start text-sm font-bold " + (sub ? "ps-11 " : "ps-4 ") + (current === i.key ? "text-gold-light" : "text-muted hover:text-gold")}>
      <Icon k={i.icon} className={sub ? "h-4 w-4" : "h-5 w-5"} /><span className="flex-1">{i.label}</span><Badge n={i.badge ?? 0} />
    </button>
  );
  useLayoutEffect(() => {
    const el = box.current?.querySelector<HTMLElement>("[aria-current=page]"), p = pill.current;
    if (!p) return;
    if (!el) { p.style.opacity = "0"; return; }
    p.style.opacity = "1"; p.style.transform = `translateY(${el.offsetTop}px)`; p.style.height = `${el.offsetHeight}px`;
  });
  useEffect(() => { if (entry) box.current?.querySelector<HTMLElement>("[aria-current=page]")?.focus({ preventScroll: true }); }, [entry]);
  return (
    <nav aria-label="پنل" className="mt-4 flex-1 overflow-y-auto">
      <div className="relative">
        <i ref={pill} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-11 rounded-xl border border-gold/50 bg-gradient-to-l from-gold/25 to-gold/5 opacity-0 shadow-[0_0_22px_-8px_rgba(232,198,130,.7)] transition-[transform,height,opacity] duration-500 ease-[cubic-bezier(.32,.72,0,1)]"><b className="absolute inset-y-2.5 start-0 w-1 rounded-full bg-gold" /></i>
        <div ref={box} data-slot="items" className="relative space-y-1">
          {items.map((i) => {
            if (i.heading) return <p key={i.key} data-v={i.key === "h" ? "projects-h" : undefined} className="px-4 pb-1 pt-4 text-[11px] font-black text-muted">{i.heading}</p>;
            if (!i.children) return row(i);
            const inside = i.children.some((c) => c.key === current), open = opened[i.key] ?? inside;
            return (
              <div key={i.key}>
                <button type="button" data-v={i.key} aria-expanded={open} onClick={() => setOpened((o) => ({ ...o, [i.key]: !open }))} className={"flex w-full items-center gap-3 rounded-xl px-4 py-3 text-start text-sm font-bold " + (inside ? "text-gold-light" : "text-muted hover:text-gold")}>
                  <Icon k={i.icon} /><span className="flex-1">{i.label}</span>{!open && <Badge n={i.badge ?? 0} />}<span className={"transition-transform duration-300 " + (open ? "rotate-180" : "")}><Icon k="chevron" className="h-4 w-4" /></span>
                </button>
                {open && <div className="space-y-1">{i.children.map((c) => row(c, true))}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </nav>
  );
}

export default function Shell({ items, current, pick, name, roleLabel, siteHref, onLogout, status, tour, setTour, children }: { items: NavItem[]; current: string; pick: (k: string) => void; name: string; roleLabel: string; siteHref: string; onLogout: () => void; status: string; tour: TourState; setTour: (s: TourState) => void; children: React.ReactNode }) {
  const [menu, setMenu] = useState<"" | "in" | "out">("");
  const close = () => { setMenu((m) => (m ? "out" : "")); setTimeout(() => setMenu((m) => (m === "out" ? "" : m)), 340); };
  useEffect(() => {
    if (!menu) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", esc);
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", esc); document.body.style.overflow = ""; };
  }, [menu]);
  const go = (k: string) => { pick(k); window.scrollTo(0, 0); if (menu) setTimeout(close, 380); };
  // the guide points at the menu, so on a phone the drawer opens with it and closes after it
  const startTour = (s: TourState) => {
    const phone = window.matchMedia("(max-width: 767px)").matches;
    setTour(s);
    if (s >= 0 && phone) setMenu("in"); else if (s < 0 && tour >= 0) close();
    window.scrollTo(0, 0);
  };
  const touring = tour >= 0;
  useEffect(() => {
    if (!touring || !window.matchMedia("(max-width: 767px)").matches) return;
    const t = setTimeout(() => setMenu("in"), 0);
    return () => clearTimeout(t);
  }, [touring]);
  const total = items.reduce((n, i) => n + (i.badge ?? 0), 0);
  const brand = (x: boolean) => (
    <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
      <div className="min-w-0"><p className="text-lg font-black text-gold">شباهنگ</p><p className="truncate text-xs text-muted">{name} · {roleLabel}</p></div>
      {x && <button type="button" onClick={close} aria-label="بستن منو" className="flex h-9 w-9 items-center justify-center rounded-full border border-white/15"><Icon k="x" /></button>}
    </div>
  );
  const foot = (
    <div className="mt-3 flex gap-2 border-t border-white/10 pt-3 text-xs font-bold">
      <Link href={siteHref} className="flex-1 rounded-xl border border-white/15 px-3 py-2 text-center text-muted hover:text-gold">صفحه اصلی سایت</Link>
      <button type="button" onClick={onLogout} className="rounded-xl border border-white/15 px-4 py-2 text-muted hover:text-gold">خروج</button>
    </div>
  );
  return (
    <div data-panel-root className="mx-auto flex min-h-svh w-full max-w-7xl flex-col gap-4 px-4 pb-4 md:flex-row md:gap-6 md:items-start md:px-8 md:pb-4 md:pt-4">
      <div className="sticky top-0 z-40 -mx-4 flex items-center justify-between border-b border-white/10 bg-midnight/70 px-4 py-3 backdrop-blur-md md:hidden">
        <button type="button" onClick={() => setMenu("in")} aria-label="منو" aria-expanded={menu === "in"} className="flex h-10 items-center gap-2 rounded-full border border-white/15 px-3"><Icon k="menu" /><Badge n={total} /></button>
        <p className="font-black text-gold">شباهنگ <span className="text-xs font-normal text-muted">{roleLabel}</span></p>
      </div>
      <aside className="hidden shrink-0 md:sticky md:top-4 md:block md:h-[calc(100svh-2rem)] md:w-64">
        <div className={card + " flex h-full flex-col !p-4"}>{brand(false)}<Nav items={items} current={current} pick={go} entry={false} />{foot}</div>
      </aside>
      {menu && (
        <div className="md:hidden">
          <div onClick={close} className={"pn-backdrop fixed inset-0 z-[61] bg-black/60 " + (menu === "in" ? "pn-in" : "pn-out")} />
          <aside className={"pn-drawer fixed inset-y-0 start-0 z-[62] w-72 max-w-[85vw] p-3 " + (menu === "in" ? "pn-in" : "pn-out")}>
            <div className={card + " flex h-full flex-col !bg-[#0b0e27] !p-4 !backdrop-blur-none"}>{brand(true)}<Nav items={items} current={current} pick={go} entry />{foot}</div>
          </aside>
        </div>
      )}
      <main className="min-w-0 flex-1">
        {/* takes no room while empty, so a short tab does not scroll */}
        <p role="status" aria-live="polite" className={status ? "mb-2 text-xs text-muted" : "sr-only"}>{status}</p>
        {children}
      </main>
      <Tour step={tour} keys={items.flatMap((i) => (i.heading ? (i.key === "h" ? ["projects"] : []) : [i.key.startsWith("p:") ? "projects" : i.key]))} set={startTour} />
    </div>
  );
}
