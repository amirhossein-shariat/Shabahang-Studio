"use client";
/* Shared look of the panel (the same classes and icons as the approved demo). */

export const card = "rounded-2xl border border-white/[0.15] bg-[#161b4a]/35 p-5 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)] backdrop-blur-sm";
export const btn = "rounded-full border border-gold/50 px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold hover:text-midnight disabled:opacity-50";
export const btnGold = "rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-midnight disabled:opacity-50";
export const input = "w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-sm text-text placeholder:text-muted focus:border-gold";
export const row = "rounded-xl border border-white/10 bg-white/[0.03] p-4";
export const nf = new Intl.NumberFormat("fa-IR");
export const faDate = (iso: string) => new Date(iso).toLocaleDateString("fa-IR", { day: "numeric", month: "long", timeZone: "Asia/Tehran" });
export const faWhen = (iso: string) => new Date(iso).toLocaleString("fa-IR", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Tehran" });

export async function call<T = Record<string, unknown>>(path: string, body?: unknown): Promise<T & { ok?: boolean; error?: string }> {
  try {
    const r = await fetch(path, body === undefined ? { credentials: "same-origin" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    return { ...(await r.json().catch(() => ({}))), ...(r.ok ? {} : { ok: false }) } as T & { ok?: boolean; error?: string };
  } catch { return { ok: false, error: "network" } as T & { ok?: boolean; error?: string }; }
}

/* Half-written text is kept in this browser until it is sent. */
export const draft = {
  get(k: string) { try { return localStorage.getItem(k) ?? ""; } catch { return ""; } },
  set(k: string, v: string) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

const ICONS: Record<string, string> = {
  dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  projects: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  messages: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
  order: '<circle cx="12" cy="12" r="10"/><path d="M8 12h8M12 8v8"/>',
  notes: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
  account: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  clients: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  ig: '<rect width="18" height="18" x="3" y="3" rx="5"/><circle cx="12" cy="12" r="4"/><path d="M17.5 6.5h.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  packages: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5M12 22V12"/>',
  contact: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  audit: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
  security: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
};
export function Icon({ k, className = "h-5 w-5" }: { k: string; className?: string }) {
  return <span className="pn-ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ICONS[k] ?? ICONS.dash }} /></span>;
}
export const Badge = ({ n }: { n: number }) => (n ? <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-black leading-none text-midnight">{nf.format(n)}</span> : null);
export const Empty = ({ children }: { children: React.ReactNode }) => <p className="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-muted">{children}</p>;
export const Head = ({ title, sub }: { title: React.ReactNode; sub?: React.ReactNode }) => (<div className="mb-5"><h1 className="text-2xl font-black md:text-3xl">{title}</h1>{sub && <p className="mt-1 text-sm text-muted">{sub}</p>}</div>);
export const Bar = ({ pct }: { pct: number }) => (<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="pn-grow h-full rounded-full bg-gradient-to-l from-gold to-gold-light" style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} /></div>);
