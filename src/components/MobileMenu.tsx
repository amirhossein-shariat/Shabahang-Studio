"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Phone navigation: the links that the desktop header shows in a row, plus the other language. */
export default function MobileMenu({ links, other, label, closeLabel }: { links: { href: string; label: string; sub?: boolean }[]; other: { href: string; lang: string; label: string }; label: string; closeLabel: string }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const path = usePathname();
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    window.addEventListener("keydown", key); document.addEventListener("pointerdown", out);
    return () => { window.removeEventListener("keydown", key); document.removeEventListener("pointerdown", out); };
  }, [open]);
  const close = () => setOpen(false);
  return (
    <div ref={box} className="md:hidden">
      <button type="button" aria-expanded={open} aria-controls="site-menu" aria-label={open ? closeLabel : label} onClick={() => setOpen(!open)} className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-text">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d={open ? "M6 6l12 12M18 6 6 18" : "M4 7h16M4 12h16M4 17h16"} /></svg>
      </button>
      <nav id="site-menu" aria-label={label} hidden={!open} className="absolute inset-x-0 top-full max-h-[calc(100svh-100%)] overflow-y-auto border-b border-white/10 bg-[#080a1c] px-5 pb-5 pt-2 shadow-2xl">
        <ul>
          {links.map((l) => (
            <li key={l.href}><Link href={l.href} onClick={close} aria-current={path === l.href ? "page" : undefined} className={"block border-b border-white/5 py-3 aria-[current=page]:text-gold " + (l.sub ? "ps-5 text-sm text-muted" : "font-bold")}>{l.label}</Link></li>
          ))}
          <li><Link href={other.href} hrefLang={other.lang} lang={other.lang} onClick={close} className="block py-3 text-sm text-muted">{other.label}</Link></li>
        </ul>
      </nav>
    </div>
  );
}
