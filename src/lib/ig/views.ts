/* The Instagram screens (executor desk + customer section), as designed in the owner's demo (git e35cd54, spec §۱۷).
 * These functions only build markup from data; every action is a command checked on the server (actions.ts). */
import {
  type IgClient, type IgData, type IgItem, type IgFile, type IgKind, type IgStatus, type StratDoc, type StratSt, type StratSec, type Dec,
  toJalali, toGregorian, jMonthLen, weekCol, MONTHS, WEEKDAYS, nf, KIND, QUOTA_FA, PLAN_Q, PLAN_FA, ST_FA, ST_CLIENT, ST_CLS, ST_DOT, ST_CELL, ORDER, STAGE_FA, TAG_FA, FREE_REV,
  SG_HINT, SG_TITLE, SG_ST_FA, KIND_SHORT, keyOf, parseKey, dayName, showDate, topic, chks, live, visible, itemOf, used, workdaysLeft,
  unseenCal, unseenRep, unseenStrat, unseenRep2, staffBadges, awaiting, canReady, blank, secFilled, appr, pilSum, rhWarn,
} from "./model.ts";

export type IgState = { cid: string; tab: string; item: string; cy: number; cm: number; day: number; filter: string; ctab: string; reqFor: string; trash: boolean; ed?: boolean; pop: null | { t: string; link: string; dec: boolean } };
export type IgCtx = { D: IgData; role: "staff" | "client"; S: IgState };
const clientOf = (c: IgCtx): IgClient | undefined => (c.role === "client" ? c.D.clients[0] : c.D.clients.find((x) => x.id === c.S.cid));

/** Data is HTML-escaped once, for every string, when it arrives from the server (safe.ts). */
const esc = (s: unknown) => String(s ?? "");
const box = "rounded-2xl border border-white/[0.15] bg-[#161b4a]/35 p-5 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)] backdrop-blur-sm";
const btn = "rounded-full border border-gold/50 px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold hover:text-midnight";
const btnGold = "rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-midnight transition hover:bg-gold-light";
const mini = "rounded-full border border-white/15 px-3 py-1 text-xs text-muted transition hover:border-gold hover:text-gold";
const field = "w-full min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-gold";
const chip = (st: IgStatus, client: boolean) => `<span class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold ${ST_CLS[st]}">${(client ? ST_CLIENT : ST_FA)[st]}</span>`;
const tagChips = (it: IgItem) => it.tags.map((t) => `<span class="shrink-0 rounded-full border border-red-300/50 px-2.5 py-0.5 text-[10px] font-bold text-red-300">${TAG_FA[t]}</span>`).join("");
const head = (t: string, sub = "") => `<div class="mb-5"><h1 class="text-2xl font-black md:text-3xl">${t}</h1>${sub ? `<p class="mt-1 text-sm text-muted">${sub}</p>` : ""}</div>`;
const empty = (t: string) => `<p class="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-muted">${t}</p>`;
const bar = (pct: number) => `<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div class="pn-grow h-full rounded-full bg-gradient-to-l from-gold to-amber" style="width:${Math.min(100, Math.round(pct))}%"></div></div>`;
const back = (act: string, label: string) => `<button data-act="${act}" class="mb-4 inline-flex items-center gap-2 text-sm text-muted transition hover:text-gold">‹ ${label}</button>`;
/* ---------- shared widgets ---------- */
function quotaHtml(cl: IgClient, y: number, m: number, clientView: boolean): string {
  const rows = (Object.keys(QUOTA_FA) as (keyof typeof QUOTA_FA)[]).filter((q) => PLAN_Q[cl.plan][q] > 0 || used(cl, q, y, m, clientView) > 0).map((q) => {
    const cap = PLAN_Q[cl.plan][q], u = used(cl, q, y, m, clientView);
    return `<div><div class="flex items-center justify-between text-sm"><span>${QUOTA_FA[q]}</span><span class="text-xs ${u > cap ? "text-red-300" : "text-muted"}">${nf.format(u)} از ${nf.format(cap)}${u > cap ? " · خارج از سقف" : ""}</span></div>${bar(cap ? (u / cap) * 100 : 100)}</div>`;
  }).join("");
  return `<div class="${box}"><h2 class="font-black">سهمیه‌ی ${MONTHS[m - 1]}</h2><p class="mt-1 text-xs text-muted">${PLAN_FA[cl.plan]} · ${clientView ? "هر عدد یعنی چند مورد از سهمیه‌ی این ماه ثبت شده است" : "شامل پیش‌نویس‌ها"}</p><div class="mt-4 grid gap-3">${rows}</div></div>`;
}
const chev = (d: "l" | "r") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true"><path d="${d === "l" ? "m15 18-6-6 6-6" : "m9 18 6-6-6-6"}"/></svg>`;
function monthNav(c: IgCtx): string {
  const b = "flex h-9 w-9 items-center justify-center rounded-full border border-white/15 transition hover:border-gold hover:text-gold";
  return `<div class="flex items-center gap-2"><button data-act="igcal" data-d="-1" class="${b}" aria-label="ماه قبل">${chev("r")}</button><span class="min-w-28 text-center text-sm font-bold">${MONTHS[c.S.cm - 1]} ${nf.format(c.S.cy).replace(/٬/g, "")}</span><button data-act="igcal" data-d="1" class="${b}" aria-label="ماه بعد">${chev("l")}</button></div>`;
}
function calendar(c: IgCtx, cl: IgClient, staff: boolean): string {
  const { cy, cm, day } = c.S; const len = jMonthLen(cy, cm), off = weekCol(cy, cm, 1); const t = toJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  const cells: string[] = Array.from({ length: off }, () => "<i></i>");
  const src = staff ? live(cl) : visible(cl);
  for (let d = 1; d <= len; d++) {
    const its = src.filter((i) => i.date === keyOf(cy, cm, d));
    const sel = day === d, isT = t.jy === cy && t.jm === cm && t.jd === d;
    const dom = ORDER.find((s) => its.some((i) => i.st === s));
    const dots = its.slice(0, 5).map((i) => `<i class="h-1.5 w-1.5 rounded-full ${ST_DOT[i.st]} ${i.st === "review" && !staff ? "motion-safe:animate-pulse" : ""}"></i>`).join("");
    const names = its.slice(0, 2).map((i) => `<span class="hidden w-full items-center gap-1 text-start text-[11px] leading-4 text-text/85 sm:flex"><i class="h-1.5 w-1.5 shrink-0 rounded-full ${ST_DOT[i.st]}"></i>${KIND_SHORT[i.kind]}</span>`).join("");
    const more = its.length > 2 ? `<span class="hidden text-[10px] text-muted sm:block">+${nf.format(its.length - 2)} دیگر</span>` : "";
    const cls = dom ? ST_CELL[dom] : "border-white/5 bg-white/[0.02] hover:border-white/20";
    cells.push(`<button data-act="igday" data-d="${d}" aria-pressed="${sel}" class="relative flex min-h-14 flex-col items-center gap-1 overflow-hidden rounded-xl border p-1 text-xs transition duration-200 hover:scale-[1.03] sm:min-h-24 sm:items-start sm:p-2 ${cls} ${sel ? "ring-2 ring-gold" : ""}"><span class="flex w-full items-center justify-between"><span class="${isT ? "flex h-6 w-6 items-center justify-center rounded-full bg-gold font-black text-midnight" : "font-bold"}">${nf.format(d)}</span>${dom === "published" ? `<span class="hidden text-[11px] text-emerald-400 sm:block" aria-label="منتشر شد">✓</span>` : its.length ? `<span class="hidden rounded-full bg-black/30 px-1.5 text-[10px] text-muted sm:block">${nf.format(its.length)}</span>` : ""}</span><span class="mt-auto flex w-full flex-wrap items-end justify-center gap-0.5 pb-0.5 sm:hidden">${dots}</span>${names}${more}</button>`);
  }
  const its = day ? src.filter((i) => i.date === keyOf(cy, cm, day)) : [];
  const staffCard = (i: IgItem) => `<button data-act="igitem" data-id="${i.id}" class="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start text-sm transition hover:scale-[1.01] hover:border-gold/50"><span class="min-w-0"><span class="block text-[11px] text-gold" dir="ltr">${esc(i.code)} · ${KIND[i.kind].fa}</span><span class="block truncate font-bold">${esc(i.title)}</span></span><span class="flex shrink-0 flex-wrap items-center gap-1.5">${tagChips(i)}${chip(i.st, false)}</span></button>`;
  const addForm = staff && day ? `<div class="mt-3 rounded-xl border border-dashed border-white/20 p-3"><p class="mb-2 text-xs font-bold text-muted">افزودن محتوا به ${dayName(keyOf(cy, cm, day))}</p><div class="grid gap-2 sm:grid-cols-[9rem_1fr_auto]"><select data-ignew="kind" class="w-full rounded-xl border border-white/15 bg-midnight px-3 py-2.5 text-sm text-text">${(Object.keys(KIND) as IgKind[]).map((k) => `<option value="${k}">${KIND[k].fa}</option>`).join("")}</select><input data-ignew="title" placeholder="موضوع یا عنوان" class="${field}"><button data-act="igadd" class="${btnGold}">افزودن</button></div></div>` : "";
  const list = staff ? its.map(staffCard).join("") : its.map((i) => clientAcc(c, cl, i)).join("");
  const detail = day ? `<div class="mt-5 border-t border-white/10 pt-4"><h4 class="text-lg font-black text-gold-light">${dayName(keyOf(cy, cm, day))}</h4><div class="mt-3 grid gap-2">${list || empty("برای این روز محتوایی نیست.")}</div>${addForm}</div>` : `<p class="mt-4 text-center text-sm text-muted">روی یک روز بزنید تا محتواهای آن باز شود.</p>`;
  const legend = ([["review", staff ? "منتظر تأیید کارفرما" : "نوبت شما (منتظر نظر شما)"], ["approved", "در دست اجرا"], ["published", "منتشرشده"], ...(staff ? [["draft", "پیش‌نویس"]] : [])] as [IgStatus, string][]).map(([s, l]) => `<span class="inline-flex items-center gap-1.5"><i class="h-2 w-2 rounded-full ${ST_DOT[s]}"></i>${l}</span>`).join("");
  return `<div class="${box}"><div class="flex flex-wrap items-center justify-between gap-3"><h3 class="font-black">تقویم محتوایی</h3>${monthNav(c)}</div><div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">${legend}</div><div class="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] text-muted sm:gap-1.5">${WEEKDAYS.map((w) => `<div class="pb-1 font-bold">${w}</div>`).join("")}${cells.join("")}</div>${detail}</div>`;
}
const TAB_IC: Record<string, string> = {
  setup: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z",
  strategy: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20ZM12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 14a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z",
  cal: "M8 2v4M16 2v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  rep: "M3 3v18h18M7 14l4-4 3 3 5-6",
  pack: "m7.5 4.3 9 5.2M21 8v8a2 2 0 0 1-1 1.7l-7 4a2 2 0 0 1-2 0l-7-4A2 2 0 0 1 3 16V8a2 2 0 0 1 1-1.7l7-4a2 2 0 0 1 2 0l7 4A2 2 0 0 1 21 8ZM3.3 7 12 12l8.7-5M12 22V12",
};
function tabsBar(tabs: [string, string][], cur: string, act: string, badges: Record<string, number> = {}): string {
  return `<div class="mb-6 flex overflow-x-auto overflow-y-hidden border-b border-white/10 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-igtabs role="group" aria-label="بخش‌ها">${tabs.map(([k, tt]) => { const on = k === cur; return `<button aria-pressed="${on}" data-act="${act}" data-id="${k}" class="group relative flex shrink-0 items-center gap-2 whitespace-nowrap px-4 py-3.5 text-sm transition-colors ${on ? "font-black text-gold-light" : "text-muted hover:text-text"}">${TAB_IC[k] ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" class="h-[18px] w-[18px] ${on ? "text-gold" : ""}" aria-hidden="true"><path d="${TAB_IC[k]}"/></svg>` : ""}${tt}${badges[k] ? `<span class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-black leading-none text-midnight" aria-label="${nf.format(badges[k])} مورد جدید">${nf.format(badges[k])}</span>` : ""}<span aria-hidden="true" class="absolute inset-x-3 bottom-0 h-0.5 rounded-full transition-all duration-300 ${on ? "bg-gradient-to-l from-gold to-amber opacity-100 shadow-[0_0_12px_rgba(232,198,130,.7)]" : "bg-white/0 opacity-0 group-hover:bg-white/20 group-hover:opacity-100"}"></span></button>`; }).join("")}</div>`;
}
function histHtml(it: IgItem, clientView: boolean): string {
  const h = it.hist.filter((x) => !clientView || x.vis);
  return h.length ? `<ol class="grid gap-2 text-xs">${[...h].reverse().map((x) => `<li class="flex flex-wrap justify-between gap-2 rounded-lg border border-white/[0.12] bg-black/25 px-3 py-2"><span>${esc(x.act)}</span><span class="text-muted">${esc(x.who)} · ${esc(x.at)}</span></li>`).join("")}</ol>` : empty("تاریخچه‌ای نیست.");
}

/* ============================ STAFF VIEWS ============================ */
export function igStaffDash(c: IgCtx): string {
  const rows: string[] = [];
  const act = (cl: IgClient, i: IgItem, why: string) => `<button data-act="igopen" data-cid="${cl.id}" data-id="${i.id}" class="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start text-sm transition hover:border-gold/50"><span class="min-w-0"><span class="block text-[11px] text-gold" dir="ltr">${esc(i.code)} · ${esc(cl.name)}</span><span class="block truncate font-bold">${esc(i.title)}</span><span class="block text-xs text-muted">${why}</span></span>${chip(i.st, false)}</button>`;
  let rev = 0, wait = 0, ready = 0; const shoots: string[] = [];
  for (const cl of c.D.clients) {
    for (const i of live(cl)) {
      if (i.st === "revision") { rev++; rows.push(act(cl, i, `اصلاح ${STAGE_FA[i.stage]}${i.over ? " · خارج از سقف پکیج" : ""}: ${esc(i.reqNote)}`)); }
      if (i.st === "review") wait++;
      if (i.st === "ready") ready++;
    }
    for (const s of cl.shoots.filter((x) => !x.removed && !x.done)) shoots.push(`<button data-act="igopen" data-cid="${cl.id}" data-tab="shoot" class="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start text-sm transition hover:border-gold/50"><span><b>${esc(cl.name)}</b><span class="block text-xs text-muted">${dayName(s.date)} · ${esc(s.time)}</span></span><span class="text-gold">‹</span></button>`);
  }
  const tile = (n: number, l: string, tab: string) => `<button data-act="igopen" data-cid="${c.D.clients[0]?.id ?? ""}" data-tab="${tab}" class="${box} min-w-0 text-start transition hover:border-gold/50"><p data-count="${n}" class="text-3xl font-black text-gold-light">${nf.format(n)}</p><p class="mt-1 text-sm text-muted">${l}</p></button>`;
  return head("کارتابل", "کارهای امروز شما در یک نگاه.") + `<div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 lg:grid-cols-3">${tile(rev, "اصلاح درخواست‌شده", "list")}${tile(wait, "منتظر تأیید کارفرما", "list")}${tile(ready, "آماده‌ی انتشار", "list")}</div>
  <div class="mt-4 grid gap-5 md:grid-cols-2"><div class="${box}"><h2 class="font-black">نیاز به اقدام شما</h2><div class="mt-3 grid gap-2">${rows.length ? rows.join("") : empty("همه‌چیز مرتب است.")}</div></div>
  <div class="${box}"><h2 class="font-black">فیلم‌برداری‌های پیش رو</h2><div class="mt-3 grid gap-2">${shoots.length ? shoots.join("") : empty("جلسه‌ای برنامه‌ریزی نشده است.")}</div></div></div>`;
}

export function igClients(c: IgCtx): string {
  const cl = c.D.clients.find((x) => x.id === c.S.cid);
  if (!cl) {
    const cards = c.D.clients.map((x) => {
      const w = awaiting(x).length, r = live(x).filter((i) => i.st === "revision").length, left = workdaysLeft(x.ob), done = chks(x).filter((k) => k.done).length;
      return `<button data-act="igopen" data-cid="${x.id}" class="${box} flex flex-col gap-3 text-start transition hover:-translate-y-0.5 hover:border-gold/50"><div class="flex items-center justify-between gap-3"><h2 class="text-lg font-black">${esc(x.name)}</h2><span class="rounded-full border border-gold/50 px-3 py-1 text-[11px] font-bold text-gold">${PLAN_FA[x.plan]}</span></div>
        <div class="flex flex-wrap gap-2 text-xs"><span class="rounded-full bg-white/[0.06] px-3 py-1">${nf.format(w)} منتظر تأیید کارفرما</span><span class="rounded-full bg-white/[0.06] px-3 py-1 ${r ? "text-amber" : ""}">${nf.format(r)} اصلاح</span></div>
        ${x.ob.done ? "" : `<div><p class="text-xs text-muted">راه‌اندازی: ${nf.format(done)} از ${nf.format(chks(x).length)} · ${nf.format(left)} روز کاری مانده</p>${bar((done / Math.max(1, chks(x).length)) * 100)}</div>`}</button>`;
    }).join("");
    return head("کارفرمایان من", "کارفرما را انتخاب کنید تا میز کارش باز شود.") + `<div class="grid gap-5">${cards || empty("کارفرمایی به شما واگذار نشده است. مدیرعامل از تب «پکیج‌ها» پکیج کارفرما را فعال و مجری را تعیین می‌کند.")}</div>`;
  }
  const it = c.S.item ? itemOf(cl, c.S.item) : undefined;
  if (it) return igItemStaff(c, cl, it);
  const tabs: [string, string][] = [["sum", "خلاصه"], ["setup", "راه‌اندازی"], ["strategy", "استراتژی"], ["cal", "تقویم محتوایی"], ["list", "همه‌ی محتوا"], ["shoot", "فیلم‌برداری"], ["replies", "پاسخ‌های آماده"], ["report", "گزارش"]];
  const body = ({ sum: wsSummary, setup: wsSetup, replies: wsReplies, strategy: wsStrategy, cal: (cc: IgCtx, x: IgClient) => calendar(cc, x, true), list: wsList, shoot: wsShoot, report: wsReport } as Record<string, (cc: IgCtx, x: IgClient) => string>)[c.S.tab] ?? wsSummary;
  return back("igback", "کارفرمایان من") + head(esc(cl.name), `${PLAN_FA[cl.plan]} · ${nf.format(cl.months)} ماهه`) + tabsBar(tabs, c.S.tab, "igtab", staffBadges(cl)) + body(c, cl);
}

function wsSummary(c: IgCtx, cl: IgClient): string {
  const { cy, cm } = c.S; const its = live(cl);
  const need = its.filter((i) => i.st === "revision"), wait = its.filter((i) => i.st === "review"), ready = its.filter((i) => i.st === "ready");
  const list = (a: IgItem[], why: string) => a.length ? a.map((i) => `<button data-act="igitem" data-id="${i.id}" class="flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-2.5 text-start text-sm transition hover:border-gold/50"><span class="truncate"><span class="text-[11px] text-gold" dir="ltr">${esc(i.code)}</span> ${esc(i.title)}</span><span class="shrink-0 text-xs text-muted">${why}</span></button>`).join("") : empty("موردی نیست.");
  const sh = cl.shoots.filter((s) => !s.removed && !s.done)[0];
  return `<div class="grid gap-5 md:grid-cols-2">${quotaHtml(cl, cy, cm, false)}
    <div class="${box}"><h2 class="font-black">نیاز به اقدام شما</h2><div class="mt-3 grid gap-2">${list(need, "اصلاح")}</div></div>
    <div class="${box}"><h2 class="font-black">منتظر تأیید کارفرما</h2><div class="mt-3 grid gap-2">${list(wait, STAGE_FA.script)}</div></div>
    <div class="${box}"><h2 class="font-black">آماده‌ی انتشار</h2><div class="mt-3 grid gap-2">${list(ready, "")}</div></div>
    <div class="${box} md:col-span-2"><h2 class="font-black">فیلم‌برداری بعدی</h2>${sh ? `<p class="mt-2 text-sm">${dayName(sh.date)} · ${esc(sh.time)} · ${esc(sh.place)}</p>` : `<p class="mt-2 text-sm text-muted">جلسه‌ای برنامه‌ریزی نشده است.</p>`}</div></div>`;
}

function wsSetup(c: IgCtx, cl: IgClient): string {
  void c; const list = chks(cl); const done = list.filter((k) => k.done).length;
  const ic = (d: string) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true"><path d="${d}"/></svg>`;
  const mv = "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/15 text-muted transition hover:border-gold hover:text-gold disabled:opacity-30 disabled:hover:border-white/15 disabled:hover:text-muted";
  const rows = list.map((k, i) => `<div data-sortrow="${k.id}" class="flex flex-wrap items-center justify-end gap-2 rounded-xl border px-3 py-2 transition sm:flex-nowrap ${k.done ? "border-emerald-400/40 bg-emerald-400/5" : "border-white/10 bg-white/[0.03]"}"><span data-grip aria-label="کشیدن برای جابه‌جایی" title="بکشید و رها کنید" class="flex h-8 w-6 shrink-0 cursor-grab touch-none select-none items-center justify-center text-lg leading-none text-muted active:cursor-grabbing">⠿</span><input type="checkbox" data-igp="ck:${k.id}" ${k.done ? "checked" : ""} aria-label="انجام شد" class="h-5 w-5 shrink-0 accent-[#e8c682]"><input data-igp="ckt:${k.id}" value="${esc(k.t)}" aria-label="عنوان مورد" class="min-w-0 flex-1 basis-[65%] sm:basis-0 bg-transparent px-1 py-1.5 text-sm outline-none ${k.done ? "text-text" : "text-muted"}"><button data-act="igckmv" data-id="${k.id}" data-d="-1" ${i === 0 ? "disabled" : ""} class="${mv}" aria-label="بالا ببر">${ic("m18 15-6-6-6 6")}</button><button data-act="igckmv" data-id="${k.id}" data-d="1" ${i === list.length - 1 ? "disabled" : ""} class="${mv}" aria-label="پایین ببر">${ic("m6 9 6 6 6-6")}</button><button data-act="igckdel" data-id="${k.id}" class="${mv} hover:!border-red-400/60 hover:!text-red-300" aria-label="حذف">${ic("M18 6 6 18M6 6l12 12")}</button></div>`).join("");
  return `<div class="${box}"><div class="flex flex-wrap items-center justify-between gap-3"><h2 class="font-black">چک‌لیست راه‌اندازی</h2><label class="flex cursor-pointer items-center gap-2 text-xs"><input type="checkbox" data-igp="obon" ${cl.ob.enabled ? "checked" : ""} class="h-4 w-4 accent-[#e8c682]">نمایش راه‌اندازی به کارفرما</label><span class="text-xs text-muted">${cl.ob.done ? "تمام شد ✓" : `${nf.format(workdaysLeft(cl.ob))} روز کاری مانده`}</span></div><p class="mt-1 text-xs text-muted">${nf.format(done)} از ${nf.format(list.length)} انجام شد. کارفرما این پیشرفت را می‌بیند. موردها را ویرایش و حذف کنید؛ با کشیدن ⠿ یا فلش‌ها جابه‌جا کنید.</p>${bar((done / Math.max(1, list.length)) * 100)}<div data-sortlist class="mt-4 grid gap-2">${rows || empty("موردی نیست.")}</div><button data-act="igckdrop" data-id="" data-to="0" data-dropbtn hidden aria-hidden="true" tabindex="-1"></button><div class="mt-3 flex gap-2"><input data-ignew="ck" placeholder="مورد جدید…" class="${field}"><button data-act="igckadd" class="${btnGold} shrink-0">افزودن</button></div></div>`;
}

function wsReplies(c: IgCtx, cl: IgClient): string {
  void c;
  const cap = cl.plan === "bronze" ? "پکیج برنزی پاسخ آماده ندارد." : cl.plan === "silver" ? "نقره‌ای: تا ۱۵ پاسخ (یک‌بار در شروع)." : "طلایی: تا ۲۵ پاسخ + به‌روزرسانی ماهانه.";
  if (cl.plan === "bronze") return `<div class="${box} text-center"><h2 class="font-black">پاسخ‌های آماده</h2><p class="mt-1 text-sm text-muted">${cap}</p></div>`;
  const live = cl.ob.replies.map((r, i) => ({ r, i })).filter((x) => !x.r.removed);
  const reps = live.map(({ r, i }, n) => { const st: Dec | "filled" | "empty" = r.st && r.st !== "idle" ? r.st : !blank(r.q) && !blank(r.a) ? "filled" : "empty"; return `<div class="${box}"><div class="flex items-center justify-between gap-2"><span class="flex items-center gap-3"><span class="flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-black transition-colors ${circ(st)}">${sgNum(n + 1)}</span><span class="text-xs font-bold text-muted">پاسخ آماده ${sgNum(n + 1)}</span></span><button data-act="igrepdel" data-id="${i}" class="${mini}">حذف</button></div><input data-igp="rp:${i}:q" value="${esc(r.q)}" placeholder="سؤال پرتکرار" class="${field} mt-3 font-bold"><textarea data-igp="rp:${i}:a" rows="3" placeholder="پاسخ" class="${field} mt-2 resize-none">${esc(r.a)}</textarea><div class="mt-3">${decStaff(r)}</div></div>`; }).join("");
  const pend = live.some(({ r }) => r.st === "review");
  const lg = ([["empty", "خالی"], ["filled", "پر شده"], ["review", "منتظر کارفرما"], ["approved", "تأیید کارفرما"], ["rejected", "رد شده"]] as const).map(([k, l]) => `<span class="inline-flex items-center gap-1.5"><i class="h-3 w-3 rounded-full border-2 ${circ(k)}"></i>${l}</span>`).join("");
  return `<div class="grid gap-5"><div class="${box}"><div class="flex flex-wrap items-center justify-between gap-3"><div><h2 class="font-black">پاسخ‌های آماده (سؤالات پرتکرار)</h2><p class="mt-1 text-xs text-muted">${cap} · ${sgNum(appr(live.map((x) => x.r)))} از ${sgNum(live.length)} تأیید شده</p></div>${pend ? `<span class="text-xs text-muted">منتظر تصمیم کارفرما</span>` : `<button data-act="igrepsend" class="${btnGold}">ارسال برای تأیید کارفرما</button>`}</div><div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">${lg}</div></div>${reps}<button data-act="igrepadd" class="${btn} w-fit">+ پاسخ جدید</button></div>`;
}

/* ---------- strategy (shared by executor and customer) ---------- */
const sgNum = (n: number) => nf.format(n);
const SG_CLS: Record<StratSt, string> = { draft: ST_CLS.draft, review: ST_CLS.review, revision: ST_CLS.revision, approved: ST_CLS.approved };
const sgChip = (st: StratSt, client: boolean) => `<span class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold ${SG_CLS[st]}">${client && st === "review" ? "منتظر تأیید شما" : client && st === "revision" ? "در حال اصلاح" : SG_ST_FA[st]}</span>`;
const RH_FA = { reel: "ریلز", post: "پست / کروسل", story: "استوری", motion: "استوری موشن" };
const rowDel = (k: string, i: number) => `<button data-act="igsgdel" data-k="${k}" data-i="${i}" class="${mini} shrink-0 hover:!border-red-400/60 hover:!text-red-300" aria-label="حذف">✕</button>`;
const lbl = (t: string, inner: string) => `<label class="block text-xs font-bold text-muted">${t}${inner}</label>`;
const ta = (p: string, v: string, rows = 3, ph = "") => `<textarea data-igp="${p}" rows="${rows}" placeholder="${esc(ph)}" class="${field} mt-1 resize-none">${esc(v)}</textarea>`;
const inp = (p: string, v: string, ph = "", extra = "") => `<input data-igp="${p}" value="${esc(v)}" placeholder="${esc(ph)}" class="${field} ${extra}">`;

function sgEdit(cl: IgClient, d: StratDoc, i: number): string {
  switch (i) {
    case 0: return ta("sg:goal", d.goal, 3, SG_HINT[0]);
    case 1: return `<div class="grid gap-3">${d.goals.map((g, n) => `<div class="grid gap-2 rounded-xl border border-white/10 bg-black/20 p-3 sm:grid-cols-[1fr_1fr_8rem_auto] sm:items-end">${lbl("عنوان هدف", inp(`sg:goals:${n}:t`, g.t, "", "mt-1"))}${lbl("معیار", inp(`sg:goals:${n}:m`, g.m, "", "mt-1"))}${lbl("عدد هدف", inp(`sg:goals:${n}:n`, g.n, "", "mt-1"))}${rowDel("goals", n)}</div>`).join("")}<button data-act="igsgadd" data-k="goals" class="${mini} w-fit">+ هدف</button></div>`;
    case 2: return `<div class="grid gap-3">${d.personas.map((p, n) => `<div class="rounded-xl border border-white/10 bg-black/20 p-3"><div class="flex items-center justify-between gap-2"><span class="text-xs font-bold text-gold">پرسونا ${sgNum(n + 1)}</span>${d.personas.length > 1 ? rowDel("pers", n) : ""}</div><div class="mt-2 grid gap-3 md:grid-cols-2">${lbl("توصیف", ta(`sg:pers:${n}:d`, p.d, 3))}${lbl("سؤال‌های پرتکرار", ta(`sg:pers:${n}:q`, p.q, 3))}</div></div>`).join("")}${d.personas.length < 2 ? `<button data-act="igsgadd" data-k="pers" class="${mini} w-fit">+ پرسونا</button>` : ""}</div>`;
    case 3: return ta("sg:diff", d.diff, 3, SG_HINT[3]);
    case 4: { const s = pilSum(d); return `<div class="grid gap-3">${d.pillars.map((p, n) => `<div class="grid gap-2 rounded-xl border border-white/10 bg-black/20 p-3 sm:grid-cols-[10rem_1fr_6rem_auto] sm:items-end">${lbl("نام ستون", inp(`sg:pil:${n}:n`, p.n, "", "mt-1"))}${lbl("توضیح", inp(`sg:pil:${n}:d`, p.d, "", "mt-1"))}${lbl("درصد سهم", `<input data-igp="sg:pil:${n}:p" inputmode="numeric" dir="ltr" value="${p.p}" class="${field} mt-1 text-end">`)}${d.pillars.length > 3 ? rowDel("pil", n) : "<span></span>"}</div>`).join("")}${d.pillars.length < 5 ? `<button data-act="igsgadd" data-k="pil" class="${mini} w-fit">+ ستون</button>` : ""}<p class="rounded-lg border px-3 py-2 text-xs font-bold ${s === 100 ? "border-emerald-400/40 text-emerald-400" : "border-red-300/50 text-red-300"}">جمع سهم‌ها: ${sgNum(s)}٪ ${s === 100 ? "✓" : `— باید ۱۰۰ باشد (${s > 100 ? sgNum(s - 100) + " اضافه" : sgNum(100 - s) + " کم"})`}</p></div>`; }
    case 5: return ta("sg:tone", d.tone, 3, SG_HINT[5]);
    case 6: return `<div class="grid gap-3">${lbl("کلمات کلیدی (با شهر)", ta("sg:kw", d.kw, 2, SG_HINT[6]))}<div class="grid gap-3 md:grid-cols-2">${lbl("نام نمایشی", inp("sg:pname", d.pname, "", "mt-1"))}${lbl("بیو", ta("sg:bio", d.bio, 2))}</div></div>`;
    case 7: { const w = rhWarn(cl, d); return `<div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:grid-cols-4">${(["reel", "post", "story", "motion"] as const).map((k) => lbl(`${RH_FA[k]} در هفته`, `<input data-igp="sg:rh:${k}" inputmode="numeric" dir="ltr" value="${d.rhythm[k]}" class="${field} mt-1 text-end">`)).join("")}</div>${w.length ? `<p class="rounded-lg border border-red-300/50 px-3 py-2 text-xs font-bold text-red-300">بیشتر از سقف ${PLAN_FA[cl.plan]}: ${w.map((k) => `${RH_FA[k]} (سقف ماهانه ${sgNum(PLAN_Q[cl.plan][k])})`).join("، ")}</p>` : `<p class="text-xs text-muted">ریتم در سقف ${PLAN_FA[cl.plan]} است.</p>`}`; }
    case 8: return ta("sg:red", d.red, 3, SG_HINT[8]);
  }
  return "";
}
function sgRead(d: StratDoc, i: number): string {
  const p = (v: string) => `<p class="whitespace-pre-wrap text-sm leading-7">${esc(v) || '<span class="text-muted">—</span>'}</p>`;
  const sub = (t: string, v: string) => `<div><p class="text-xs font-bold text-muted">${t}</p>${p(v)}</div>`;
  switch (i) {
    case 0: return p(d.goal);
    case 1: return `<div class="grid gap-2">${d.goals.map((g) => `<div class="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/[0.12] bg-black/25 px-4 py-3 text-sm"><b>${esc(g.t)}</b><span class="text-xs text-muted">${esc(g.m)}</span><b class="text-gold-light">${esc(g.n)}</b></div>`).join("")}</div>`;
    case 2: return `<div class="grid gap-3 md:grid-cols-2">${d.personas.map((x, n) => `<div class="rounded-xl border border-white/[0.12] bg-black/25 p-4">${sub(`پرسونا ${sgNum(n + 1)}`, x.d)}<div class="mt-3">${sub("سؤال‌های پرتکرار", x.q)}</div></div>`).join("")}</div>`;
    case 3: return p(d.diff);
    case 4: return `<div class="grid gap-2">${d.pillars.map((x) => `<div class="rounded-xl border border-white/[0.12] bg-black/25 px-4 py-3 text-sm"><div class="flex items-center justify-between gap-2"><b>${esc(x.n)}</b><b class="text-gold-light">${sgNum(x.p)}٪</b></div><p class="mt-1 text-xs text-muted">${esc(x.d)}</p>${bar(x.p)}</div>`).join("")}</div>`;
    case 5: return p(d.tone);
    case 6: return `<div class="grid gap-3">${sub("کلمات کلیدی", d.kw)}${sub("نام نمایشی", d.pname)}${sub("بیو", d.bio)}</div>`;
    case 7: return `<div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 text-center sm:grid-cols-4">${(["reel", "post", "story", "motion"] as const).map((k) => `<span class="rounded-lg border border-white/[0.12] bg-black/25 p-3"><b class="block text-xl text-gold-light">${sgNum(d.rhythm[k])}</b><span class="text-[11px] text-muted">${RH_FA[k]} در هفته</span></span>`).join("")}</div>`;
    case 8: return p(d.red);
  }
  return "";
}
/** colour of the number circle: empty / filled / waiting for the customer / approved (green) / rejected (red) */
const circ = (state: Dec | "filled" | "empty") => ({
  approved: "border-emerald-400 bg-emerald-400/20 text-emerald-300", rejected: "border-red-400 bg-red-400/15 text-red-300", review: "border-[#a89bff] bg-[#a89bff]/15 text-[#c9c1ff]",
  filled: "border-gold/70 bg-gold/15 text-gold", empty: "border-white/20 bg-transparent text-muted", idle: "border-white/20 bg-transparent text-muted",
})[state];
const decStaff = (s: { st?: Dec; fb?: string }) => s.st === "approved" ? `<p class="rounded-xl border border-emerald-400/40 bg-emerald-400/5 px-4 py-3 text-sm"><b class="text-emerald-400">کارفرما تأیید کرد ✓</b>${s.fb ? `<span class="mt-1 block text-muted">بازخورد: ${esc(s.fb)}</span>` : ""}</p>` : s.st === "rejected" ? `<p class="rounded-xl border border-red-300/50 bg-red-300/5 px-4 py-3 text-sm"><b class="text-red-300">کارفرما رد کرد</b><span class="mt-1 block">دلیل: ${esc(s.fb ?? "")}</span></p>` : s.st === "review" ? `<p class="rounded-xl border border-[#a89bff]/40 bg-[#a89bff]/10 px-4 py-2.5 text-xs text-[#d5cfff]">منتظر تصمیم کارفرما</p>` : "";
const decClient = (s: { st?: Dec; fb?: string }, key: string, ok: string, no: string, rej = false) => s.st === "review" ? (rej ? `<div class="rounded-xl border border-red-300/50 bg-red-300/5 p-4"><textarea data-igfb="${key}" rows="3" class="${field} resize-none" placeholder="دلیل رد (الزامی)" autofocus></textarea><div class="mt-3 flex flex-wrap gap-2"><button data-act="${no}" data-i="${key.split(":")[1]}" class="rounded-full bg-red-300 px-5 py-2.5 text-xs font-bold text-midnight transition hover:bg-red-200">ارسال درخواست اصلاح</button><button data-act="igreqcancel" class="${btn}">انصراف</button></div></div>` : `<div class="flex flex-wrap gap-2"><button data-act="${ok}" data-i="${key.split(":")[1]}" class="${btnGold}">تأیید</button><button data-act="${no}" data-i="${key.split(":")[1]}" class="${btn} hover:!border-red-300 hover:!bg-red-300 hover:!text-midnight">رد کردن</button></div>`) : s.st === "approved" ? `<p class="rounded-xl border border-emerald-400/40 bg-emerald-400/5 px-4 py-3 text-sm"><b class="text-emerald-400">تأیید کردید ✓</b>${s.fb ? `<span class="mt-1 block text-muted">بازخورد شما: ${esc(s.fb)}</span>` : ""}<button data-act="${ok.replace("ok", "chg")}" data-i="${key.split(":")[1]}" class="${mini} mt-3">تغییر تصمیم</button></p>` : s.st === "rejected" ? `<p class="rounded-xl border border-red-300/50 bg-red-300/5 px-4 py-3 text-sm"><b class="text-red-300">رد کردید</b><span class="mt-1 block">دلیل: ${esc(s.fb ?? "")}</span><span class="mt-1 block text-xs text-muted">مجری در حال اصلاح است.</span><button data-act="${ok.replace("ok", "chg")}" data-i="${key.split(":")[1]}" class="${mini} mt-3">تغییر تصمیم</button></p>` : "";

/** Nine collapsed cards + the free note; the same shell for executor (edit) and customer (read + decide) */
function sgCards(c: IgCtx, cl: IgClient, d: StratDoc, staff: boolean, pre: string, sec: StratSec[]): string {
  const card = (id: string, n: string, title: string, hint: string, body: string, state: Dec | "filled" | "empty", w: boolean) => { const open = c.S.item === id; return `<div class="rounded-2xl border bg-white/[0.04] transition-colors duration-300 ${open ? "border-gold/50" : state === "approved" ? "border-emerald-400/40" : state === "rejected" ? "border-red-300/40" : "border-white/10 hover:border-gold/30"}">${accBtn(id, open, `<span class="flex min-w-0 items-center gap-3"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black transition-colors ${circ(state)}">${n}</span><span class="min-w-0"><span class="flex items-center gap-2 font-bold">${title}${w ? `<i class="h-2 w-2 rounded-full bg-red-400" aria-label="هشدار"></i>` : ""}</span>${staff && hint ? `<span class="block truncate text-[11px] font-normal text-muted">${hint}</span>` : ""}</span></span>`)}${accPanel(id, open, body)}</div>`; };
  const out = SG_TITLE.map((t, i) => {
    const s = sec[i] ?? { st: "idle" as Dec, fb: "" };
    const state: Dec | "filled" | "empty" = s.st !== "idle" ? s.st : staff ? (secFilled(d, i) ? "filled" : "empty") : "idle";
    const w = staff && ((i === 4 && pilSum(d) !== 100) || (i === 7 && rhWarn(cl, d).length > 0));
    const body = staff ? `${decStaff(s)}${sgEdit(cl, d, i)}` : `${sgRead(d, i)}${decClient(s, `sg:${i}`, "igsgok", "igsgno", c.S.reqFor === `sg:${i}`)}`;
    return card(`${pre}${i + 1}`, sgNum(i + 1), t, SG_HINT[i], body, state, w);
  });
  if (staff || d.note.trim()) out.push(card(`${pre}n`, "✎", "یادداشت", staff ? "اگر موردی اضافه‌تر بود اینجا بنویسید." : "", staff ? ta("sg:note", d.note, 4, "یادداشت اضافه برای کارفرما…") : `<p class="whitespace-pre-wrap text-sm leading-7">${esc(d.note)}</p>`, "idle", false));
  return `<div class="grid gap-3">${out.join("")}</div>`;
}
function sgVersions(cl: IgClient, c: IgCtx, staff: boolean): string {
  if (!cl.strat.versions.length) return "";
  const rows = cl.strat.versions.slice().reverse().map((v) => `<details class="rounded-2xl border border-white/10 bg-white/[0.03] p-4"><summary class="cursor-pointer text-sm font-bold">نسخه ${sgNum(v.n)} · ${esc(v.at)} <span class="font-normal text-muted">· ${esc(v.st)}</span></summary><div class="mt-3 grid gap-3">${SG_TITLE.map((t, i) => `<div><h4 class="mb-1 text-xs font-bold text-gold">${sgNum(i + 1)}. ${t}</h4>${sgRead(v.doc, i)}</div>`).join("")}${v.doc.note.trim() ? `<div><h4 class="mb-1 text-xs font-bold text-gold">یادداشت</h4><p class="whitespace-pre-wrap text-sm leading-7">${esc(v.doc.note)}</p></div>` : ""}</div></details>`).join("");
  void c; void staff; return `<div class="${box}"><h3 class="font-black">نسخه‌های ارسال‌شده</h3><p class="mt-1 text-xs text-muted">هر ارسال یک نسخه ثبت می‌شود و نسخه‌های قبلی همیشه قابل دیدن است.</p><div class="mt-3 grid gap-2">${rows}</div></div>`;
}

function wsStrategy(c: IgCtx, cl: IgClient): string {
  const s = cl.strat; const left = Math.max(0, FREE_REV - s.rev);
  const info = s.sent ? `نسخه‌ی ${sgNum(s.sent.n)} · ارسال‌شده در ${esc(s.sent.at)}` : "هنوز برای کارفرما ارسال نشده است.";
  const rej = s.sec.filter((x) => x.st === "rejected").length;
  const send = s.st === "review" ? `<span class="text-xs text-muted">منتظر تصمیم کارفرما</span>` : `<button data-act="igstratsend" class="${btnGold}">${s.st === "revision" ? "ارسال دوباره‌ی بخش‌های اصلاح‌شده" : s.st === "approved" ? "ارسال نسخه‌ی جدید برای تأیید" : "ارسال برای تأیید کارفرما"}</button>`;
  const lg = ([["empty", "خالی"], ["filled", "پر شده"], ["review", "منتظر کارفرما"], ["approved", "تأیید کارفرما"], ["rejected", "رد شده"]] as const).map(([k, l]) => `<span class="inline-flex items-center gap-1.5"><i class="h-3 w-3 rounded-full border-2 ${circ(k)}"></i>${l}</span>`).join("");
  return `<div class="grid gap-5"><div class="${box}"><div class="flex flex-wrap items-start justify-between gap-3"><div><div class="flex flex-wrap items-center gap-2"><h2 class="font-black">استراتژی محتوایی</h2>${sgChip(s.st, false)}</div><p class="mt-1 text-xs text-muted">${info} · ${sgNum(appr(s.sec))} از ۹ بخش تأیید شده · دور اصلاح: ${sgNum(s.rev)} از ${sgNum(FREE_REV)}${left ? "" : " (سقف رایگان تمام شد)"} · پیش‌نویس خودکار ذخیره می‌شود.</p></div>${send}</div>${rej ? `<p class="mt-3 rounded-xl border border-red-300/50 bg-red-300/5 px-4 py-2.5 text-sm text-red-300">${sgNum(rej)} بخش را کارفرما رد کرده؛ دلیل هر کدام داخل همان بخش است.</p>` : ""}${s.over ? `<p class="mt-2 text-xs font-bold text-red-300">خارج از سقف پکیج؛ مدیر اکانت هماهنگ می‌کند.</p>` : ""}<div class="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">${lg}</div></div>${sgCards(c, cl, s.doc, true, "sg", s.sec)}${sgVersions(cl, c, true)}</div>`;
}

const dayNum = (k: string) => { const { y, m, d } = parseKey(k); const g = toGregorian(y, m, d); return Math.round(new Date(g.gy, g.gm - 1, g.gd).getTime() / 86400000); };
function wsList(c: IgCtx, cl: IgClient): string {
  const fl = c.S.filter; const all = live(cl).filter((i) => fl === "all" || i.st === fl);
  const trash = cl.items.filter((i) => i.removed);
  const n = new Date(), j = toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate()), tn = dayNum(keyOf(j.jy, j.jm, j.jd));
  const groups: [string, string, IgItem[]][] = [["late", "عقب‌افتاده", []], ["today", "امروز", []], ["week", "تا ۷ روز آینده", []], ["later", "بعدتر", []]];
  const pubd = all.filter((i) => i.st === "published").sort((x, y) => dayNum(y.date) - dayNum(x.date));
  for (const i of all) { if (i.st === "published") continue; const d = dayNum(i.date) - tn; groups[d < 0 ? 0 : d === 0 ? 1 : d <= 7 ? 2 : 3][2].push(i); }
  groups.forEach(([, , a]) => a.sort((x, y) => dayNum(x.date) - dayNum(y.date)));
  const chips = (["all", "draft", "review", "revision", "approved", "ready", "published"] as const).map((k) => `<button data-act="igfilter" data-id="${k}" class="shrink-0 rounded-full border px-3 py-1.5 text-xs transition ${fl === k ? "border-gold bg-gold/15 font-bold text-gold-light" : "border-white/15 text-muted hover:border-gold/50"}">${k === "all" ? "همه" : ST_FA[k]}</button>`).join("");
  const row = (i: IgItem, late: boolean) => `<button data-act="igitem" data-id="${i.id}" class="flex w-full items-center justify-between gap-3 rounded-xl border ${late ? "border-red-300/40 bg-white/[0.03]" : i.st === "approved" ? "border-emerald-400/50 bg-emerald-400/10" : "border-white/10 bg-white/[0.03]"} px-4 py-3 text-start text-sm transition hover:border-gold/50"><span class="min-w-0"><span class="block text-[11px] text-gold" dir="ltr">${esc(i.code)} · ${KIND[i.kind].fa} · ${dayName(i.date)}</span><span class="block truncate font-bold">${esc(i.title)}</span></span><span class="flex shrink-0 flex-wrap items-center gap-1.5">${i.extra ? `<span class="rounded-full border border-red-300/50 px-2 py-0.5 text-[10px] text-red-300">خارج از سقف</span>` : ""}${tagChips(i)}${i.st === "approved" ? `<span class="shrink-0 rounded-full border border-emerald-400/60 bg-emerald-400/10 px-3 py-1 text-[11px] font-bold text-emerald-300">${ST_FA.approved}</span>` : chip(i.st, false)}</span></button>`;
  const sections = groups.filter(([, , a]) => a.length).map(([k, t, a]) => `<div><h3 class="mb-2 flex items-center gap-2 text-sm font-black ${k === "late" ? "text-red-300" : k === "today" ? "text-gold-light" : "text-muted"}">${t}<span class="rounded-full bg-white/[0.08] px-2 text-[11px] font-normal text-muted">${nf.format(a.length)}</span></h3><div class="grid gap-2">${a.map((i) => row(i, k === "late")).join("")}</div></div>`).join("");
  return `<div class="${box}"><div class="chip-row mb-4 flex gap-2 overflow-x-auto pb-1">${chips}</div><div class="grid gap-5">${sections || (pubd.length ? "" : empty("موردی با این وضعیت نیست."))}</div>
    ${trash.length ? `<button data-act="igtrash" class="${mini} mt-4">حذف‌شده‌ها (${nf.format(trash.length)})</button>` : ""}${c.S.trash ? `<div class="mt-3 grid gap-2">${trash.map((i) => `<div class="flex items-center justify-between gap-3 rounded-xl border border-dashed border-white/15 px-4 py-2 text-sm"><span class="truncate text-muted">${esc(i.code)} ${esc(i.title)}</span><button data-act="igrestore" data-id="${i.id}" class="${mini}">بازگردانی</button></div>`).join("")}</div>` : ""}</div>${pubd.length ? `<div class="${box} mt-5 border-emerald-400/30"><h3 class="mb-3 flex items-center gap-2 text-sm font-black text-emerald-400">منتشرشده<span class="rounded-full bg-white/[0.08] px-2 text-[11px] font-normal text-muted">${nf.format(pubd.length)}</span></h3><div class="grid gap-2">${pubd.map((i) => row(i, false)).join("")}</div></div>` : ""}`;
}

function wsShoot(c: IgCtx, cl: IgClient): string {
  void c;
  const cards = cl.shoots.filter((s) => !s.removed).map((s) => `<div class="${box}"><div class="flex flex-wrap items-center justify-between gap-2"><h3 class="font-black">${dayName(s.date)} · ${esc(s.time)}</h3><span class="flex gap-2"><label class="flex cursor-pointer items-center gap-2 text-xs"><input type="checkbox" data-igp="sh:${s.id}:shown" ${s.shown ? "checked" : ""} class="h-4 w-4 accent-[#e8c682]">نمایش به کارفرما</label><label class="flex cursor-pointer items-center gap-2 text-xs"><input type="checkbox" data-igp="sh:${s.id}:done" ${s.done ? "checked" : ""} class="h-4 w-4 accent-[#e8c682]">انجام شد</label><button data-act="igshdel" data-id="${s.id}" class="${mini}">حذف</button></span></div>
    <div class="mt-3 grid gap-3 sm:grid-cols-3"><label class="block text-xs font-bold text-muted">تاریخ (شمسی)<input data-igp="sh:${s.id}:date" value="${showDate(s.date)}" dir="ltr" class="${field} mt-1 text-end"></label><label class="block text-xs font-bold text-muted">ساعت<input data-igp="sh:${s.id}:time" value="${esc(s.time)}" class="${field} mt-1"></label><label class="block text-xs font-bold text-muted">مکان (فقط برای مجری‌ها)<input data-igp="sh:${s.id}:place" value="${esc(s.place)}" class="${field} mt-1"></label></div>
    <label class="mt-3 block text-xs font-bold text-muted">آمادگی لازم (کارفرما می‌بیند)<textarea data-igp="sh:${s.id}:prep" rows="2" class="${field} mt-1 resize-none">${esc(s.prep)}</textarea></label>
    <label class="mt-3 block text-xs font-bold text-muted">فهرست شات‌ها (فقط مجری‌ها)<textarea data-igp="sh:${s.id}:shots" rows="3" class="${field} mt-1 resize-none">${esc(s.shots)}</textarea></label></div>`).join("");
  return `<div class="grid gap-5">${cards || empty("جلسه‌ای ثبت نشده است.")}<button data-act="igshadd" class="${btn} w-fit">+ جلسه‌ی فیلم‌برداری جدید</button></div>`;
}

function wsReport(c: IgCtx, cl: IgClient): string {
  void c;
  const cards = cl.reports.filter((r) => !r.removed).map((r) => `<div class="${box}"><div class="flex flex-wrap items-center justify-between gap-2"><div class="flex flex-wrap gap-2"><input data-igp="rpt:${r.id}:period" value="${esc(r.period)}" aria-label="عنوان گزارش" class="${field} max-w-[14rem] font-bold"><input data-igp="rpt:${r.id}:date" value="${esc(r.date)}" aria-label="تاریخ گزارش" class="${field} max-w-[10rem]"></div><span class="flex items-center gap-2"><span class="text-xs ${r.sent ? "text-emerald-400" : "text-muted"}">${r.sent ? "برای کارفرما ارسال شده" : "پیش‌نویس"}</span><button data-act="igrptsend" data-id="${r.id}" class="${btnGold}">${r.sent ? "پس‌گرفتن" : "ارسال برای کارفرما"}</button><button data-act="igrptdel" data-id="${r.id}" class="${mini}">حذف</button></span></div>
    <div class="mt-3 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 sm:grid-cols-4">${(["views", "saves", "shares", "follows"] as const).map((k) => `<label class="block text-xs font-bold text-muted">${({ views: "بازدید", saves: "ذخیره", shares: "ارسال", follows: "فالو" })[k]}<input data-igp="rpt:${r.id}:${k}" inputmode="numeric" value="${r[k]}" dir="ltr" class="${field} mt-1 text-end"></label>`).join("")}</div>
    <label class="mt-3 block text-xs font-bold text-muted">متن گزارش (کارفرما می‌بیند)<textarea data-igp="rpt:${r.id}:note" rows="3" class="${field} mt-1 resize-none">${esc(r.note)}</textarea></label></div>`).join("");
  return `<div class="grid gap-5"><p class="text-xs text-muted">${cl.plan === "gold" ? "طلایی: گزارش هر ۲ هفته + جلسه‌ی ماهانه." : cl.plan === "silver" ? "نقره‌ای: گزارش ماهانه + جلسه‌ی ۳۰ دقیقه‌ای." : "برنزی: گزارش ماهانه (مکتوب)."} معیارها را دستی وارد کنید.</p>${cards || empty("گزارشی نیست.")}<button data-act="igrptadd" class="${btn} w-fit">+ گزارش جدید</button></div>`;
}

/* ---------- staff: single content ---------- */
function igItemStaff(c: IgCtx, cl: IgClient, it: IgItem): string {
  const link = (f: IgFile) => (f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="truncate text-gold underline">📄 ${esc(f.name)}</a>` : `<span class="truncate">📄 ${esc(f.name)}</span>`);
  const files = it.files.filter((f) => !f.removed).map((f) => { const idx = it.files.indexOf(f); return `<div class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">${link(f)}<span class="flex shrink-0 items-center gap-2"><label class="flex cursor-pointer items-center gap-1 text-xs"><input type="checkbox" data-igp="fl:${it.id}:${idx}" ${f.final ? "checked" : ""} class="h-4 w-4 accent-[#e8c682]">نهایی</label><button data-act="igfldel" data-id="${it.id}" data-i="${idx}" class="${mini}">حذف</button></span></div>`; }).join("");
  const shots = it.shots.map((s, i) => `<div class="flex gap-2"><input data-igp="shot:${it.id}:${i}" value="${esc(s)}" class="${field}"><button data-act="igshotdel" data-id="${it.id}" data-i="${i}" class="${mini}" aria-label="حذف شات">✕</button></div>`).join("");
  const T = (k: "special" | "offer") => `<button data-act="igtag" data-id="${it.id}" data-k="${k}" aria-pressed="${it.tags.includes(k)}" class="rounded-full border px-3 py-1.5 text-xs transition ${it.tags.includes(k) ? "border-red-300/70 bg-red-300/10 font-bold text-red-300" : "border-white/15 text-muted hover:border-gold/50"}">${TAG_FA[k]}</button>`;
  const flow: string[] = [];
  if (it.st === "draft" || it.st === "revision") flow.push(`<button data-act="igsendreview" data-id="${it.id}" class="${btnGold}">${it.st === "revision" ? "ارسال دوباره" : "ارسال"} ${STAGE_FA[it.stage]} برای تأیید</button>`);
  if (it.st === "approved" && it.stage === "script") flow.push(`<button data-act="igsendfinal" data-id="${it.id}" class="${btnGold}">ارسال نسخه‌ی نهایی برای تأیید</button>`);
  if (it.st === "review") flow.push(`<button data-act="igwithdraw" data-id="${it.id}" class="${btn}">پس‌گرفتن از کارفرما</button>`);
  if ((it.st === "draft" || it.st === "approved") && canReady(it)) flow.push(`<button data-act="igready" data-id="${it.id}" class="${btn}">آماده‌ی انتشار${it.tags.length ? "" : " (بدون تأیید کارفرما)"}</button>`);
  const gate = it.tags.length && !canReady(it) && it.st !== "ready" && it.st !== "published" ? `<p class="mt-2 text-xs text-red-300">این محتوا برچسب «${it.tags.map((t) => TAG_FA[t]).join("، ")}» دارد و بدون تأیید کارفرما روی نسخه‌ی نهایی به «آماده‌ی انتشار» نمی‌رود.</p>` : "";
  const pub = it.st === "ready" ? `<div class="mt-3 flex flex-wrap gap-2"><input data-ignew="url" dir="ltr" placeholder="لینک پست منتشرشده" class="${field} max-w-md"><button data-act="igpublish" data-id="${it.id}" class="${btnGold}">علامت «منتشر شد»</button></div>` : "";
  const st48 = (k: "s48" | "s7", l: string) => it.pub ? `<div class="mt-3"><p class="text-xs font-bold text-muted">${l}</p><div class="mt-1 grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 sm:grid-cols-4">${(["views", "saves", "shares", "follows"] as const).map((m) => `<label class="block text-[11px] text-muted">${({ views: "بازدید", saves: "ذخیره", shares: "ارسال", follows: "فالو" })[m]}<input data-igp="ps:${it.id}:${k}:${m}" inputmode="numeric" dir="ltr" value="${it.pub![k][m]}" class="${field} mt-1 text-end"></label>`).join("")}</div></div>` : "";
  const notes = it.notes.filter((n) => !n.removed).map((n) => `<div class="flex items-start justify-between gap-3 rounded-lg border border-white/[0.12] bg-black/25 px-3 py-2 text-sm"><div><p class="whitespace-pre-wrap">${esc(n.t)}</p><p class="text-[11px] text-muted">${esc(n.who)} · ${esc(n.at)}</p></div><button data-act="ignotedel" data-id="${it.id}" data-nid="${n.id}" class="${mini}">حذف</button></div>`).join("");
  const ed = !!c.S.ed;
  const sec = (t: string, b: string, extra = "") => `<section class="${box} ${extra}"><h3 class="mb-3 font-black">${t}</h3>${b}</section>`;
  const ro = (l: string, v: string) => `<div><p class="text-xs font-bold text-muted">${l}</p><p class="mt-1 whitespace-pre-wrap text-sm leading-7">${v.trim() ? esc(v) : '<span class="text-muted">—</span>'}</p></div>`;
  const V: Record<string, string> = {
    "اطلاعات": `<div class="grid gap-3 sm:grid-cols-2">${ro("عنوان", it.title)}${ro("تاریخ انتشار", dayName(it.date))}</div><div class="mt-3 flex flex-wrap items-center gap-2"><span class="text-xs text-muted">برچسب:</span>${it.tags.length ? tagChips(it) : '<span class="text-xs text-muted">بدون برچسب</span>'}</div>`,
    "محتوا": `<div class="grid gap-4">${ro("سناریو", it.script)}${ro("شات‌لیست", it.shots.filter((s) => s.trim()).map((s, i) => `${nf.format(i + 1)}. ${s}`).join("\n"))}${ro("متن روی تصویر", it.overlay)}${ro("کپشن", it.caption)}${ro("هشتگ‌ها", it.hashtags)}</div>`,
    "فایل‌ها و نسخه‌های کاری": `<div class="grid gap-2">${it.files.filter((f) => !f.removed).map((f) => `<p class="flex gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">${link(f)}${f.final ? ' <span class="text-[11px] text-gold">نهایی</span>' : ""}</p>`).join("") || empty("فایلی نیست.")}</div><p class="mb-1 mt-4 text-xs font-bold text-muted">نسخه‌های کاری</p><div class="grid gap-1 text-xs">${it.versions.map((v) => `<p class="rounded-lg border border-white/[0.12] bg-black/25 px-3 py-1.5">نسخه ${nf.format(v.n)} · ${esc(v.at)} · ${esc(v.note)}</p>`).join("")}</div>`,
    "انتشار و آمار": it.pub ? `<div class="grid gap-3">${ro("لینک پست", it.pub.url)}<div class="grid grid-cols-2 gap-2 text-center text-sm"><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۴۸ ساعت</p><p>${nf.format(it.pub.s48.views)} بازدید · ${nf.format(it.pub.s48.saves)} ذخیره</p></div><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۷ روز</p><p>${nf.format(it.pub.s7.views)} بازدید · ${nf.format(it.pub.s7.saves)} ذخیره</p></div></div></div>` : "",
  };
  const secE = (t: string, b: string, extra = "") => (ed ? sec(t, b, extra) : sec(t, V[t] ?? b, extra));
  return back("igitemback", "بازگشت") + `<div class="mb-5 flex flex-wrap items-start justify-between gap-3"><div><p class="text-sm text-gold" dir="ltr">${esc(it.code)} · ${KIND[it.kind].fa}</p><h1 class="mt-1 text-2xl font-black md:text-3xl">${esc(it.title)}</h1><p class="mt-1 text-xs text-muted">${esc(cl.name)} · مرحله‌ی تأیید: ${STAGE_FA[it.stage]} · اصلاح‌ها: سناریو ${nf.format(it.rev.script)} از ${nf.format(FREE_REV)} · نهایی ${nf.format(it.rev.final)} از ${nf.format(FREE_REV)}${it.extra ? " · خارج از سقف سهمیه‌ی پکیج" : ""}</p></div><div class="flex flex-wrap items-center gap-2">${tagChips(it)}${chip(it.st, false)}<button data-act="igedit" class="${ed ? btnGold : btn}">${ed ? "پایان ویرایش" : "ویرایش"}</button><button data-act="igitemdel" data-id="${it.id}" class="${mini} hover:!border-red-400/60 hover:!text-red-300">حذف</button></div></div>
  ${it.st === "revision" ? `<p class="mb-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm">درخواست اصلاح کارفرما: ${esc(it.reqNote)}${it.over ? `<b class="mt-1 block text-red-300">خارج از سقف پکیج؛ مدیر اکانت هماهنگ می‌کند.</b>` : ""}</p>` : ""}
  <div class="grid gap-5 lg:grid-cols-2">
  ${secE("اطلاعات", `<div class="grid gap-3 sm:grid-cols-2"><label class="block text-xs font-bold text-muted">عنوان<input data-igp="it:${it.id}:title" value="${esc(it.title)}" class="${field} mt-1"></label><label class="block text-xs font-bold text-muted">تاریخ انتشار (شمسی)<input data-igp="date:${it.id}" value="${showDate(it.date)}" dir="ltr" class="${field} mt-1 text-end"></label></div><div class="mt-3 flex flex-wrap items-center gap-2"><span class="text-xs text-muted">برچسب:</span>${T("special")}${T("offer")}</div>`)}
  ${sec("گردش‌کار", `<div class="flex flex-wrap gap-2">${flow.join("") || `<span class="text-sm text-muted">${it.st === "review" ? "منتظر پاسخ کارفرما." : it.st === "ready" ? "آماده است؛ بعد از انتشار لینک را ثبت کنید." : it.st === "published" ? "منتشر شده است." : "—"}</span>`}</div>${gate}${pub}`)}
  ${secE("محتوا", `<label class="block text-xs font-bold text-muted">سناریو<textarea data-igp="it:${it.id}:script" rows="6" class="${field} mt-1 resize-none">${esc(it.script)}</textarea></label><p class="mb-1 mt-3 text-xs font-bold text-muted">شات‌لیست</p><div class="grid gap-2">${shots}</div><button data-act="igshotadd" data-id="${it.id}" class="${mini} mt-2">+ شات</button><label class="mt-3 block text-xs font-bold text-muted">متن روی تصویر<textarea data-igp="it:${it.id}:overlay" rows="2" class="${field} mt-1 resize-none">${esc(it.overlay)}</textarea></label><label class="mt-3 block text-xs font-bold text-muted">کپشن<textarea data-igp="it:${it.id}:caption" rows="4" class="${field} mt-1 resize-none">${esc(it.caption)}</textarea></label><label class="mt-3 block text-xs font-bold text-muted">هشتگ‌ها<textarea data-igp="it:${it.id}:hashtags" rows="2" dir="ltr" class="${field} mt-1 resize-none">${esc(it.hashtags)}</textarea></label>`, "lg:row-span-2")}
  ${secE("فایل‌ها و نسخه‌های کاری", `<div class="grid gap-2">${files || empty("فایلی نیست.")}</div><div class="mt-3 grid gap-2 sm:grid-cols-[1fr_1.4fr_auto]"><input data-ignew="flname" placeholder="نام فایل (مثلاً ریلز نهایی)" class="${field}"><input data-ignew="flurl" dir="ltr" placeholder="https://… لینک فایل" class="${field}"><button data-act="igfladd" data-id="${it.id}" class="${btn}">افزودن</button></div><p class="mt-1 text-[11px] text-muted">فعلاً لینک فایل (مثلاً Google Drive) بگذارید؛ آپلود مستقیم در مرحله‌ی «پیام‌ها و فایل‌ها» اضافه می‌شود.</p><p class="mb-1 mt-4 text-xs font-bold text-muted">نسخه‌های کاری (تدوین و طراحی)</p><div class="grid gap-1 text-xs">${it.versions.map((v) => `<p class="rounded-lg border border-white/[0.12] bg-black/25 px-3 py-1.5">نسخه ${nf.format(v.n)} · ${esc(v.at)} · ${esc(v.note)}</p>`).join("")}</div><div class="mt-2 flex gap-2"><input data-ignew="ver" placeholder="توضیح نسخه‌ی جدید" class="${field}"><button data-act="igveradd" data-id="${it.id}" class="${btn}">ثبت</button></div>`)}
  ${it.st === "ready" || it.st === "published" ? secE("انتشار و آمار", `${it.pub ? `<label class="block text-xs font-bold text-muted">لینک پست<input data-igp="pu:${it.id}" dir="ltr" value="${esc(it.pub.url)}" class="${field} mt-1"></label>${st48("s48", "آمار ۴۸ ساعت (ورود دستی)")}${st48("s7", "آمار ۷ روز (ورود دستی)")}` : `<p class="text-sm text-muted">بعد از انتشار، لینک و آمار اینجا ثبت می‌شود.</p>`}`) : ""}
  ${sec("یادداشت داخلی 🔒", `<div class="grid gap-2">${notes || empty("یادداشتی نیست.")}</div><div class="mt-3 flex gap-2"><textarea data-ignote="${it.id}" rows="2" class="${field} resize-none" placeholder="یادداشت داخلی (کارفرما هرگز نمی‌بیند)"></textarea><button data-act="ignoteadd" data-id="${it.id}" class="${btnGold} self-start">افزودن</button></div>`)}
  ${sec("تاریخچه", histHtml(it, false))}
  </div>`;
}

/* ============================ CLIENT VIEWS ============================ */
export function igAwaitCard(c: IgCtx): string {
  const cl = clientOf(c); if (!cl) return "";
  const a = awaiting(cl); if (!a.length) return "";
  return `<div class="${box} mb-4 border-violet/40"><div class="flex items-center justify-between gap-3"><h2 class="font-black">منتظر تأیید شما</h2><span class="rounded-full bg-gold px-3 py-0.5 text-xs font-black text-midnight">${nf.format(a.length)}</span></div><div class="mt-3 grid gap-2">${a.map((i) => `<button data-act="igcopen" data-id="${i.id}" class="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start text-sm transition hover:border-gold/50"><span class="min-w-0"><span class="block text-[11px] text-gold" dir="ltr">${esc(i.code)} · ${KIND[i.kind].fa} · ${STAGE_FA[i.stage]}</span><span class="block truncate font-bold">${esc(i.title)}</span></span><span class="text-gold">‹</span></button>`).join("")}</div></div>`;
}
export function igNavBadge(c: IgCtx, k: string): number {
  if (c.role === "staff") { if (k !== "clients") return 0; return c.D.clients.reduce((n, cl) => { const b = staffBadges(cl); return n + b.strategy + b.replies + b.list; }, 0); }
  const cl = clientOf(c); if (!cl || k !== "ig") return 0; return unseenCal(cl) + unseenRep(cl) + unseenStrat(cl) + unseenRep2(cl);
}

const accBtn = (id: string, open: boolean, inner: string) => `<button data-act="igacc" data-id="${esc(id)}" aria-expanded="${open}" aria-controls="acc-${esc(id)}" class="flex w-full items-center justify-between gap-3 rounded-xl px-4 py-3 text-start text-sm">${inner}<span aria-hidden="true" class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold/40 text-gold transition-transform duration-300 ${open ? "rotate-45" : ""}">+</span></button>`;
const accPanel = (id: string, open: boolean, body: string) => `<div id="acc-${esc(id)}" class="acc-panel" ${open ? "data-open" : "inert"}><div><div class="grid gap-5 border-t border-white/10 p-4">${body}</div></div></div>`;

/** One content as a shutter (accordion) row in the customer's calendar */
function clientAcc(c: IgCtx, cl: IgClient, it: IgItem): string {
  const open = c.S.item === it.id;
  const head = `<span class="min-w-0"><span class="block text-[11px] text-muted">${KIND[it.kind].fa} · ${dayName(it.date)}</span><span class="block truncate font-bold">${esc(topic(it))}</span></span><span class="flex shrink-0 flex-wrap items-center gap-1.5">${tagChips(it)}${chip(it.st, true)}</span>`;
  return `<div data-igrow="${it.id}" class="rounded-2xl border bg-white/[0.03] transition-colors duration-300 ${open ? "border-gold/50" : "border-white/10 hover:border-gold/30"}">${accBtn(it.id, open, head)}${accPanel(it.id, open, itemBodyClient(c, cl, it))}</div>`;
}

function itemBodyClient(c: IgCtx, cl: IgClient, it: IgItem): string {
  void cl; const s = it.sent!; const left = Math.max(0, FREE_REV - it.rev[s.stage]);
  const line = (t: string, v: string) => v ? `<div><p class="text-xs font-bold text-muted">${t}</p><p class="mt-1 whitespace-pre-wrap text-sm leading-7">${esc(v)}</p></div>` : "";
  const files = s.files.filter((f) => !f.removed);
  const ask = c.S.reqFor === it.id ? `<div class="mt-3 grid gap-2"><textarea data-igreq class="${field} resize-none" rows="3" placeholder="توضیح اصلاح (الزامی)"></textarea><div class="flex gap-2"><button data-act="igreqsend" data-id="${it.id}" class="${btnGold}">ارسال درخواست اصلاح</button><button data-act="igreqcancel" class="${btn}">انصراف</button></div></div>` : "";
  const decide = it.st === "review" ? `<div class="rounded-xl border border-gold/40 bg-gold/5 p-4"><h3 class="font-black">نظر شما درباره‌ی ${STAGE_FA[s.stage]}</h3><div class="mt-3 flex flex-wrap items-center gap-2"><button data-act="igapprove" data-id="${it.id}" class="${btnGold}">تأیید</button><button data-act="igreq" data-id="${it.id}" class="${btn}">درخواست اصلاح</button><span class="text-xs ${left ? "text-muted" : "text-red-300"}">${left ? `${nf.format(left)} نوبت اصلاح باقی مانده` : "نوبت‌های رایگان اصلاح تمام شده؛ اصلاح بعدی خارج از سقف پکیج است."}</span></div>${ask}${it.tags.length ? `<p class="mt-3 text-xs text-muted">این محتوا بدون تأیید شما منتشر نمی‌شود.</p>` : ""}</div>` : "";
  const rev = it.st === "revision" ? `<p class="rounded-xl border border-[#b8aeff]/40 bg-[#b8aeff]/10 px-4 py-3 text-sm">درخواست اصلاح شما ثبت شده و مجری در حال اصلاح است.${it.over ? ` <b class="text-red-300">خارج از سقف پکیج؛ مدیر اکانت هماهنگ می‌کند.</b>` : ""}</p>` : "";
  const pub = it.pub ? `<div class="rounded-xl bg-emerald-400/5 p-4"><h3 class="font-black text-emerald-400">منتشر شد</h3><p class="mt-2 break-all text-sm">${it.pub.url ? `<a class="text-gold underline" href="${esc(it.pub.url)}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(it.pub.url)}</a>` : "—"}</p><div class="mt-3 grid grid-cols-2 gap-2 text-center text-sm"><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۴۸ ساعت</p><p>${nf.format(it.pub.s48.views)} بازدید · ${nf.format(it.pub.s48.saves)} ذخیره</p></div><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۷ روز</p><p>${nf.format(it.pub.s7.views)} بازدید · ${nf.format(it.pub.s7.saves)} ذخیره</p></div></div></div>` : "";
  return `${rev}${decide}<div class="grid gap-5"><p class="text-xs font-bold text-gold">${STAGE_FA[s.stage]} (نسخه‌ی ارسال‌شده)</p>${line("سناریو", s.script)}${line("متن روی تصویر", s.overlay)}${line("کپشن", s.caption)}${line("هشتگ‌ها", s.hashtags)}${files.length ? `<div><p class="text-xs font-bold text-muted">فایل‌ها</p><div class="mt-1 grid gap-1">${files.map((f) => `<p class="rounded-lg border border-white/[0.12] bg-black/25 px-3 py-2 text-sm">${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer" class="text-gold underline">📄 ${esc(f.name)}</a>` : `📄 ${esc(f.name)}`}${f.final ? ' <span class="text-[11px] text-gold">نهایی</span>' : ""}</p>`).join("")}</div></div>` : ""}</div>${pub}<div><p class="mb-2 text-xs font-bold text-muted">روند این محتوا</p>${histHtml(it, true)}</div>`;
}

const PLAN_INFO: Record<IgClient["plan"], [string, string][]> = {
  bronze: [["استراتژی و تقویم محتوایی", "تقویم ماهانه"], ["فیلم‌برداری", "ندارد (راهنمای فیلم‌برداری با موبایل)"], ["هایلایت و کاور", "۵ هایلایت (یک‌بار در شروع)"], ["پاسخ‌های آماده", "ندارد"], ["گزارش", "ماهانه (مکتوب)"]],
  silver: [["استراتژی و تقویم محتوایی", "ماهانه + بازبینی هفتگی"], ["فیلم‌برداری", "۱ جلسه (تا ۴ ساعت) در محل کسب‌وکار شما"], ["هایلایت و کاور", "۵ هایلایت (بازبینی ماهانه)"], ["پاسخ‌های آماده", "تا ۱۵ پاسخ (یک‌بار در شروع)"], ["گزارش", "ماهانه + جلسه‌ی ۳۰ دقیقه‌ای"]],
  gold: [["استراتژی و تقویم محتوایی", "ماهانه + تحلیل رقبا و ترند هفتگی"], ["فیلم‌برداری", "۲ جلسه (هر کدام تا ۴ ساعت) در محل کسب‌وکار شما"], ["هایلایت و کاور", "۸ هایلایت (به‌روزرسانی ماهانه)"], ["پاسخ‌های آماده", "تا ۲۵ پاسخ + به‌روزرسانی ماهانه"], ["گزارش", "هر ۲ هفته + جلسه‌ی ماهانه"]],
};
/** «جزئیات پکیج»: contract period, monthly quota and the rules that matter (revisions, extras, renewal) */
function packTime(cl: IgClient) {
  const s = parseKey(cl.startDate);
  let em = s.m + cl.months, ey = s.y; while (em > 12) { em -= 12; ey++; }
  const ed = Math.min(s.d, jMonthLen(ey, em)); const g1 = toGregorian(s.y, s.m, s.d), g2 = toGregorian(ey, em, ed);
  const t0 = new Date(g1.gy, g1.gm - 1, g1.gd).getTime(), t1 = new Date(g2.gy, g2.gm - 1, g2.gd).getTime();
  const total = Math.max(1, Math.round((t1 - t0) / 86400000)), left = Math.max(0, Math.ceil((t1 - Date.now()) / 86400000));
  return { em, ey, ed, total, left, pct: Math.min(100, Math.max(0, ((total - left) / total) * 100)) };
}
/** For the dashboard: remaining time of the Instagram package */
export function igPack(c: IgCtx): { title: string; left: number; total: number } | null {
  const cl = clientOf(c); if (!cl) return null; const x = packTime(cl); return { title: `${PLAN_FA[cl.plan]} اینستاگرام (${nf.format(cl.months)} ماهه)`, left: x.left, total: x.total };
}
function packTab(c: IgCtx, cl: IgClient): string {
  const { cy, cm } = c.S; const { em, ey, ed, total, left, pct } = packTime(cl); void total;
  const rows = (Object.keys(QUOTA_FA) as (keyof typeof QUOTA_FA)[]).filter((k) => PLAN_Q[cl.plan][k] > 0).map((k) => {
    const cap = PLAN_Q[cl.plan][k], u = used(cl, k, cy, cm, true), p = Math.min(100, (u / cap) * 100);
    return `<div class="rounded-xl border border-white/10 bg-white/[0.03] p-4"><div class="flex items-baseline justify-between gap-2"><span class="text-sm font-bold">${QUOTA_FA[k]}</span><span class="text-xs ${u > cap ? "text-red-300" : "text-muted"}"><b class="text-lg text-gold-light">${nf.format(u)}</b> از ${nf.format(cap)}</span></div>${bar(p)}<p class="mt-2 text-[11px] text-muted">${u >= cap ? (u > cap ? "از سقف گذشته؛ مورد اضافه جداگانه محاسبه می‌شود." : "سهمیه‌ی این ماه کامل شد.") : `${nf.format(cap - u)} مورد باقی مانده`}</p></div>`;
  }).join("");
  const sh = cl.shoots.filter((x) => !x.removed && x.shown && !x.done)[0];
  const shoot = sh ? `<div class="${box} border-gold/30 bg-gold/5"><h3 class="font-black">فیلم‌برداری بعدی</h3><p class="mt-2 font-bold">${dayName(sh.date)} · ساعت ${esc(sh.time)}</p><p class="mt-1 text-sm text-muted">آمادگی لازم: ${esc(sh.prep)}</p></div>` : "";
  const mine = visible(cl); const used1 = mine.reduce((n, i) => n + i.rev.script + i.rev.final, 0), over = mine.filter((i) => i.over).length;
  const info = PLAN_INFO[cl.plan].map(([k, v]) => `<div class="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm"><span class="mt-0.5 text-emerald-400">✓</span><span><b class="block text-xs text-muted">${k}</b>${v}</span></div>`).join("");
  const rule = (ic: string, tt: string, tx: string) => `<div class="flex gap-3 rounded-xl border border-white/[0.12] bg-black/25 p-4 text-sm"><span class="text-lg">${ic}</span><span><b class="block">${tt}</b><span class="text-muted">${tx}</span></span></div>`;
  return `<div class="grid gap-5">
    <div class="${box} bg-gradient-to-l from-gold/10 to-transparent"><div class="flex flex-wrap items-start justify-between gap-3"><div><p class="text-xs font-bold tracking-normal text-gold">پکیج شما</p><h2 class="mt-1 text-2xl font-black">${PLAN_FA[cl.plan]} <span class="text-base font-normal text-muted">· ${nf.format(cl.months)} ماهه</span></h2></div><div class="text-end"><p class="text-3xl font-black text-gold-light">${nf.format(left)}</p><p class="text-xs text-muted">روز تا پایان قرارداد</p></div></div>${bar(pct)}<div class="mt-2 flex justify-between text-[11px] text-muted"><span>شروع: ${dayName(cl.startDate)}</span><span>پایان: ${nf.format(ed)} ${MONTHS[em - 1]} ${nf.format(ey).replace(/٬/g, "")}</span></div></div>
    <div class="${box}"><h3 class="font-black">سهمیه‌ی ${MONTHS[cm - 1]}</h3><p class="mt-1 text-xs text-muted">هر عدد یعنی چند مورد از سهمیه‌ی این ماه برایتان ثبت شده است.</p><div class="mt-4 grid gap-3 sm:grid-cols-2">${rows}</div></div>
    ${shoot}
    <div class="${box}"><h3 class="font-black">اصلاحات</h3><div class="mt-3 grid gap-3 sm:grid-cols-3"><div class="rounded-xl border border-white/[0.12] bg-black/25 p-4 text-center"><b class="text-2xl text-gold-light">${nf.format(FREE_REV)}</b><p class="mt-1 text-xs text-muted">نوبت رایگان برای هر مرحله (سناریو و نسخه‌ی نهایی)</p></div><div class="rounded-xl border border-white/[0.12] bg-black/25 p-4 text-center"><b class="text-2xl text-gold-light">${nf.format(used1)}</b><p class="mt-1 text-xs text-muted">نوبت اصلاحی که تاکنون خواسته‌اید</p></div><div class="rounded-xl border border-white/[0.12] bg-black/25 p-4 text-center"><b class="text-2xl ${over ? "text-red-300" : "text-gold-light"}">${nf.format(over)}</b><p class="mt-1 text-xs text-muted">محتوا با اصلاح خارج از سقف</p></div></div></div>
    <div class="${box}"><h3 class="font-black">امکانات پکیج</h3><div class="mt-3 grid gap-2 sm:grid-cols-2">${info}</div></div>
    <div class="${box}"><h3 class="font-black">نکته‌های مهم</h3><div class="mt-3 grid gap-2">${rule("🔁", "اصلاح محتوا", "برای هر محتوا و هر مرحله ۲ نوبت اصلاح رایگان است؛ نوبت سوم «خارج از سقف پکیج» ثبت می‌شود و مدیر اکانت هماهنگ می‌کند.")}${rule("➕", "محتوای بیشتر از سقف", "محتوای بیش از سقف پکیج، بودجه‌ی تبلیغات و فیلم‌برداری خارج از شهر جداگانه محاسبه می‌شود. هر کروسل ۳ تا ۶ اسلاید یک پست حساب می‌شود.")}${rule("💬", "کامنت و دایرکت", "پاسخ‌گویی به کامنت و دایرکت با خود کسب‌وکار است و جزو پکیج‌ها نیست؛ در نقره‌ای و طلایی پاسخ‌های آماده برای سؤالات پرتکرار تهیه می‌شود.")}${rule("✅", "محتوای حساس", "محتوای تخصصی یا دارای قیمت و پیشنهاد، بدون تأیید شما منتشر نمی‌شود.")}${rule("📅", "تمدید و لغو", "تمدید خودکار نیست؛ ۷ روز قبل از پایان دوره شرایط تمدید اعلام می‌شود. در قراردادهای ۳ و ۶ ماهه لغو با اطلاع کتبی ۳۰ روزه ممکن است.")}${rule("🏷️", "اعتبار قیمت", "قیمت‌ها تا پایان سال ۱۴۰۵ معتبر است.")}</div></div></div>`;
}

export function igClientView(c: IgCtx): string {
  const cl = clientOf(c);
  if (!cl) return head("اینستاگرام") + empty("پکیج اینستاگرام فعال ندارید.");
  const tabs: [string, string][] = [...(cl.ob.enabled ? [["setup", "راه‌اندازی"] as [string, string]] : []), ["strategy", "استراتژی"], ["cal", "تقویم محتوایی"], ["rep", "گزارش‌ها"], ["reply", "پاسخ‌های آماده"], ["pack", "جزئیات پکیج"]];
  const cur = tabs.some(([k]) => k === c.S.ctab) ? c.S.ctab : tabs[0][0];
  let body = "";
  if (cur === "setup") {
    const done = chks(cl).filter((k) => k.done).length;
    body = `<div class="grid gap-5 "><div class="${box}"><div class="flex items-center justify-between gap-2"><h2 class="font-black">چک‌لیست راه‌اندازی</h2><span class="text-xs text-muted">${nf.format(done)} از ${nf.format(chks(cl).length)} · ${nf.format(workdaysLeft(cl.ob))} روز کاری مانده</span></div>${bar((done / Math.max(1, chks(cl).length)) * 100)}<div class="mt-3 grid gap-2">${chks(cl).map((k) => `<p class="flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${k.done ? "border-emerald-400/40 bg-emerald-400/5" : "border-white/10"}"><span class="${k.done ? "text-emerald-400" : "text-muted"}">${k.done ? "✓" : "○"}</span>${esc(k.t)}</p>`).join("")}</div></div>
    `;
  } else if (cur === "strategy") {
    const s = cl.strat;
    if (!s.sent) body = empty("استراتژی محتوایی شما در حال تدوین است؛ بعد از آماده شدن همین‌جا می‌آید.");
    else body = `<div class="grid gap-5"><div class="${box}"><div class="flex flex-wrap items-center justify-between gap-2"><div class="flex flex-wrap items-center gap-2"><h2 class="font-black">استراتژی محتوایی شما</h2>${sgChip(s.st, true)}</div><span class="text-xs text-muted">نسخه‌ی ${nf.format(s.sent.n)} · ${esc(s.sent.at)} · ${nf.format(appr(s.sec))} از ۹ بخش تأیید شده</span></div><p class="mt-2 text-xs text-muted">هر بخش را جداگانه باز کنید و تأیید کنید یا با ذکر دلیل رد کنید.</p></div>${sgCards(c, cl, s.sent.doc, false, "sg", s.sec)}${sgVersions(cl, c, false)}</div>`;
  } else if (cur === "cal") {
    body = `${calendar(c, cl, false)}`;
  } else if (cur === "reply") {
    const sent = cl.ob.replies.map((r, i) => ({ r, i })).filter((x) => !x.r.removed && x.r.sq !== undefined && x.r.sq.trim());
    const rows = sent.map(({ r, i }, n) => { const open = c.S.item === `rp${i}`; const st = (r.st ?? "idle") as Dec; return `<div class="rounded-2xl border bg-white/[0.04] transition-colors duration-300 ${open ? "border-gold/50" : st === "approved" ? "border-emerald-400/40" : st === "rejected" ? "border-red-300/40" : "border-white/10 hover:border-gold/30"}">${accBtn(`rp${i}`, open, `<span class="flex min-w-0 items-center gap-3"><span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-black ${circ(st)}">${nf.format(n + 1)}</span><span class="truncate font-bold">${esc(r.sq ?? "")}</span></span>`)}${accPanel(`rp${i}`, open, `<p class="whitespace-pre-wrap text-sm leading-7 text-muted">${esc(r.sa ?? "")}</p>${decClient(r, `rp:${i}`, "igrepok", "igrepno", c.S.reqFor === `rp:${i}`)}`)}</div>`; }).join("");
    body = cl.plan === "bronze" ? `<div class="${box} text-center"><p class="text-3xl">🚫</p><h2 class="mt-2 font-black">پاسخ‌های آماده در پکیج برنزی شامل نمی‌شود</h2><p class="mt-1 text-sm text-muted">این امکان در پکیج‌های نقره‌ای (تا ۱۵ پاسخ) و طلایی (تا ۲۵ پاسخ + به‌روزرسانی ماهانه) هست.</p></div>` : `<div class="grid gap-5"><div class="${box}"><h2 class="font-black">پاسخ‌های آماده‌ی پیج شما</h2><p class="mt-1 text-xs text-muted">هر پاسخ را جداگانه تأیید کنید یا با ذکر دلیل رد کنید؛ پاسخ‌گویی به کامنت و دایرکت با خود کسب‌وکار است.</p></div><div class="grid gap-3">${rows || empty("پاسخ‌های آماده در حال تهیه است؛ بعد از ارسال همین‌جا می‌آید.")}</div></div>`;
  } else if (cur === "pack") body = packTab(c, cl);
  else {
    const reps = cl.reports.filter((r) => !r.removed && r.sent);
    body = `<div class="grid gap-3">${reps.length ? reps.map((r) => { const open = c.S.item === `r:${r.id}`; return `<div class="rounded-2xl border bg-white/[0.04] transition-colors duration-300 ${open ? "border-gold/50" : "border-white/10 hover:border-gold/30"}">${accBtn(`r:${r.id}`, open, `<span><span class="block font-bold">${esc(r.period)}</span><span class="block text-[11px] text-muted">تاریخ گزارش: ${esc(r.date)}</span></span>`)}${accPanel(`r:${r.id}`, open, `<div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-2 text-center sm:grid-cols-4">${(["views", "saves", "shares", "follows"] as const).map((k) => `<span class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><b class="block text-lg text-gold-light">${nf.format(r[k])}</b><span class="text-[11px] text-muted">${({ views: "بازدید", saves: "ذخیره", shares: "ارسال", follows: "فالو" })[k]}</span></span>`).join("")}</div>${r.note ? `<p class="whitespace-pre-wrap text-sm leading-7">${esc(r.note)}</p>` : ""}`)}</div>`; }).join("") : empty("هنوز گزارشی برای شما ارسال نشده است.")}</div>`;
  }
  const badges = { cal: unseenCal(cl), rep: unseenRep(cl), strategy: unseenStrat(cl), reply: unseenRep2(cl) };
  return head("اینستاگرام", `${PLAN_FA[cl.plan]} · ${nf.format(cl.months)} ماهه`) + tabsBar(tabs, cur, "igctab", badges) + body;
}

export function igPopup(c: IgCtx): string {
  const p = c.S.pop; if (c.role !== "staff" || !p) return "";
  return `<div class="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="اعلان برای کارفرما"><div class="${box} w-full max-w-md !bg-[#12163f] !p-6"><h2 class="text-lg font-black">اعلان برای کارفرما</h2><p class="mt-2 text-sm leading-7">${esc(p.t)}</p><p class="mt-1 text-xs text-muted">برای کارفرما اعلان فرستاده شود؟ اگر بله، با کلیک روی اعلان مستقیم به همین مورد می‌رود.</p>${p.dec ? `<fieldset class="mt-4 grid gap-2 text-sm"><legend class="mb-1 text-xs font-bold text-muted">نوع اعلان</legend><label class="flex cursor-pointer items-start gap-2 rounded-xl border border-white/15 p-3 has-[:checked]:border-gold has-[:checked]:bg-gold/10"><input type="radio" name="igpopk" value="normal" checked class="mt-1 accent-[#e8c682]"><span><b>اعلان معمولی</b><span class="block text-xs text-muted">فقط کارفرما را به همان مورد هدایت می‌کند و با دیدن یا باز کردنش می‌رود.</span></span></label><label class="flex cursor-pointer items-start gap-2 rounded-xl border border-white/15 p-3 has-[:checked]:border-gold has-[:checked]:bg-gold/10"><input type="radio" name="igpopk" value="sticky" class="mt-1 accent-[#e8c682]"><span><b>اعلان ماندگار</b><span class="block text-xs text-muted">تا کارفرما تعیین تکلیف نکند (تأیید یا رد) از منو و اعلان‌ها نمی‌رود.</span></span></label></fieldset>` : ""}<label class="mt-4 block text-xs font-bold text-muted">یادداشت (اختیاری؛ همراه اعلان دیده می‌شود)<textarea data-igpopnote rows="3" class="${field} mt-1 resize-none" placeholder="در صورت لزوم بنویسید…"></textarea></label><div class="mt-5 flex flex-wrap gap-2"><button data-act="igpopsend" class="${btnGold}">ارسال اعلان</button><button data-act="igpopskip" class="${btn}">بدون اعلان</button></div></div></div>`;
}
/** Phones: fade the edge of the tab bar that still has hidden tabs, so it is clear the bar can be dragged. */
export function igBindTabs(scope: HTMLElement): void {
  scope.querySelectorAll<HTMLElement>("[data-sortlist]").forEach((list) => {
    const btn = list.parentElement?.querySelector<HTMLButtonElement>("[data-dropbtn]");
    list.querySelectorAll<HTMLElement>("[data-grip]").forEach((grip) => {
      grip.addEventListener("pointerdown", (e) => {
        const row = grip.closest<HTMLElement>("[data-sortrow]"); if (!row || !btn) return; e.preventDefault();
        const rows = () => [...list.querySelectorAll<HTMLElement>("[data-sortrow]")]; const from = rows().indexOf(row); let to = from;
        grip.setPointerCapture(e.pointerId); row.classList.add("z-10", "scale-[1.02]", "!border-gold", "shadow-lg", "opacity-90");
        const mark = () => rows().forEach((r, i) => { r.style.transform = r === row ? r.style.transform : i > from && i <= to ? "translateY(-100%)" : i < from && i >= to ? "translateY(100%)" : ""; });
        const move = (ev: PointerEvent) => {
          const rs = rows(); const y = ev.clientY; to = rs.length - 1;
          for (let i = 0; i < rs.length; i++) { if (rs[i] === row) continue; const b = rs[i].getBoundingClientRect(); if (y < b.top + b.height / 2) { to = i < from ? i : i - 1; break; } }
          const rb = rs[from].getBoundingClientRect(); const dy = y - (rb.top + rb.height / 2) + Number(row.dataset.dy ?? 0); void dy;
          row.style.transform = `translateY(${y - (row.dataset.y0 ? Number(row.dataset.y0) : (row.dataset.y0 = String(e.clientY), e.clientY))}px)`; mark();
        };
        const up = () => { grip.removeEventListener("pointermove", move); grip.removeEventListener("pointerup", up); grip.removeEventListener("pointercancel", up);
          rows().forEach((r) => { r.style.transform = ""; }); row.classList.remove("z-10", "scale-[1.02]", "!border-gold", "shadow-lg", "opacity-90"); delete row.dataset.y0;
          if (to !== from) { btn.dataset.id = row.dataset.sortrow ?? ""; btn.dataset.to = String(to); btn.click(); } };
        grip.addEventListener("pointermove", move); grip.addEventListener("pointerup", up); grip.addEventListener("pointercancel", up);
      });
    });
  });
  scope.querySelectorAll<HTMLElement>("[data-igtabs]").forEach((el) => {
    const upd = () => { const max = el.scrollWidth - el.clientWidth, x = Math.abs(el.scrollLeft); el.dataset.fadeEnd = max > 2 && x < max - 2 ? "1" : "0"; el.dataset.fadeStart = x > 2 ? "1" : "0"; };
    el.addEventListener("scroll", upd, { passive: true }); upd();
    const on = el.querySelector<HTMLElement>("[aria-pressed=true]"); if (on && el.scrollWidth > el.clientWidth) {
      on.scrollIntoView({ inline: "nearest", block: "nearest" });
      const max = el.scrollWidth - el.clientWidth;
      if (Math.abs(el.scrollLeft) < max - 2) el.scrollLeft += (getComputedStyle(el).direction === "rtl" ? -1 : 1) * 56; // let the next tab peek out half-way
      upd();
    }
  });
}

/** Dashboard boxes that exist only while an Instagram package is active: today in the calendar, last report, link to the package details */
export function igDashBoxes(c: IgCtx): string {
  const cl = clientOf(c); if (!cl) return "";
  const n = new Date(), j = toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate()), today = keyOf(j.jy, j.jm, j.jd);
  const vis = visible(cl); const now = vis.filter((i) => i.date === today);
  const nextUp = vis.slice().sort((a, b) => { const x = parseKey(a.date), y = parseKey(b.date); return x.y - y.y || x.m - y.m || x.d - y.d; }).filter((i) => { const x = parseKey(i.date); return x.y > j.jy || x.m > j.jm || (x.m === j.jm && x.d > j.jd); })[0];
  const row = (i: IgItem) => `<p class="flex items-center justify-between gap-3 rounded-xl border border-white/[0.12] bg-black/25 px-3 py-2.5 text-sm"><span class="flex min-w-0 items-center gap-2"><i class="h-2 w-2 shrink-0 rounded-full ${ST_DOT[i.st]}"></i><span class="truncate"><b>${KIND[i.kind].fa}</b> · ${esc(topic(i))}</span></span>${chip(i.st, true)}</p>`;
  const todayBox = `<button data-act="igjump" data-tab="cal" class="${box} block w-full text-start transition hover:border-gold/50"><div class="flex items-center justify-between gap-2"><h3 class="font-black">امروز در تقویم محتوایی</h3><span class="text-xs text-muted">${dayName(today)}</span></div><div class="mt-3 grid gap-2">${now.length ? now.slice(0, 3).map(row).join("") : `<p class="rounded-xl border border-white/[0.12] bg-black/25 px-3 py-3 text-sm text-muted">برای امروز محتوایی برنامه‌ریزی نشده است.</p>`}</div>${!now.length && nextUp ? `<p class="mt-3 text-xs text-muted">محتوای بعدی: <b class="text-text">${KIND[nextUp.kind].fa} · ${esc(topic(nextUp))}</b> (${dayName(nextUp.date)})</p>` : ""}<p class="mt-3 text-xs font-bold text-gold">باز کردن تقویم ‹</p></button>`;
  const rep = cl.reports.filter((r) => !r.removed && r.sent).slice(-1)[0];
  const repBox = `<button data-act="igjump" data-tab="rep" class="${box} block w-full text-start transition hover:border-gold/50"><div class="flex items-center justify-between gap-2"><h3 class="font-black">آخرین گزارش</h3>${rep ? `<span class="text-xs text-muted">${esc(rep.date)}</span>` : ""}</div>${rep ? `<p class="mt-2 text-sm font-bold">${esc(rep.period)}</p><div class="mt-3 grid grid-cols-[repeat(4,minmax(0,1fr))] gap-2 text-center">${(["views", "saves", "shares", "follows"] as const).map((k) => `<span class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><b class="block text-base text-gold-light">${nf.format(rep[k])}</b><span class="text-[10px] text-muted">${({ views: "بازدید", saves: "ذخیره", shares: "ارسال", follows: "فالو" })[k]}</span></span>`).join("")}</div>` : `<p class="mt-3 rounded-xl border border-white/[0.12] bg-black/25 px-3 py-3 text-sm text-muted">هنوز گزارشی برای شما ارسال نشده است.</p>`}<p class="mt-3 text-xs font-bold text-gold">همه‌ی گزارش‌ها ‹</p></button>`;
  const more = `<button data-act="igjump" data-tab="pack" class="flex w-full items-center justify-between gap-5 rounded-2xl border border-gold/40 bg-gradient-to-l from-gold/15 to-transparent px-5 py-4 text-start transition hover:border-gold hover:from-gold/25"><span><b class="block text-gold-light">جزئیات بیشتر پکیج</b><span class="text-xs text-muted">سهمیه‌ی ماه، اصلاحات، فیلم‌برداری بعدی و قوانین پکیج را ببینید</span></span><span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/50 text-gold">${chev("l")}</span></button>`;
  return `<div class="grid gap-5 md:grid-cols-2">${todayBox}${repBox}</div><div class="mt-5">${more}</div>`;
}

