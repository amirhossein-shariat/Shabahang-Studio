/**
 * CEO page manager («مدیریت صفحات»). Lists every page of the site; each page shows the content blocks it uses and lets the CEO
 * edit every text (fa + en), number and switch, add / remove / reorder list items (FAQ, packages rows, steps, ...) and
 * create draft pages. Content that appears on several pages is ONE source: change it anywhere and every page that uses it changes.
 *
 * The draft, saved versions and publishing are on the server (/api/content, CEO only). Soft delete everywhere.
 */
import { same } from "@/data/patch";
import type { ContentModel, Node as CNode, Source, PageDef, ListN, Item, Field } from "@/data/content-model";

type Custom = { page: PageDef; source: Source; removed?: boolean };
type Work = { sources: Record<string, Source>; custom: Custom[] };
type Version = { id: number; at: string; note: string; changes: number };
export type CmsState = { model: ContentModel; custom: Custom[]; draft: { sources: Record<string, Source>; custom: Custom[] } | null; versions: Version[]; release: { id: number; at: string } | null; live: number };
type Reply = Partial<CmsState> & { ok?: boolean; error?: string; data?: Work };
type POpts = { siteHref: (path: string) => string; state: CmsState; api: (body?: unknown, query?: string) => Promise<Reply> };

const cmEsc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const cmClone = <T,>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const cmFa = new Intl.NumberFormat("fa-IR");
const cmDigits = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/٫/g, ".");
const cmWhen = (at: string) => new Date(at).toLocaleString("fa-IR-u-ca-persian", { dateStyle: "medium", timeStyle: "short" });

type Entry = { node: CNode; src: string; parents: string[] };

export function mountPages(el: HTMLElement, o: POpts): () => void {
  /* ---------- state ---------- */
  const model = o.state.model;
  const base: Work = { sources: cmClone(model.sources), custom: cmClone(o.state.custom) };
  let work: Work = cmClone(base);
  let versions: Version[] = o.state.versions;
  let release = o.state.release;
  let pageId = "home";
  let query = "";
  let lang: "fa" | "en" = "fa"; // which language is being edited
  const closedSec = new Set<string>();
  const openItem = new Set<string>();
  const seenList = new Set<string>();
  const openShared = new Set<string>();
  let flash = "";
  let saveNote = "";
  let timer = 0;
  let pending = false;
  let alive = true;

  if (o.state.draft) { work = { sources: { ...work.sources, ...cmClone(o.state.draft.sources) }, custom: cmClone(o.state.draft.custom) }; saveNote = "پیش‌نویس قبلی بازیابی شد."; }

  /* ---------- helpers ---------- */
  const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s);
  const allPages = (): PageDef[] => [...model.pages, ...work.custom.filter((c) => !c.removed).map((c) => c.page)];
  const srcOf = (id: string): Source | undefined => work.sources[id] ?? work.custom.find((c) => c.source.id === id)?.source;
  const walk = (nodes: CNode[], src: string, parents: string[], fn: (e: Entry) => void) => {
    for (const n of nodes) {
      fn({ node: n, src, parents });
      if (n.t === "g") walk(n.nodes, src, parents, fn);
      if (n.t === "l") for (const it of n.items) walk(it.nodes, src, [...parents, `${n.id}#${it.key}`], fn);
    }
  };
  const everything = (w: Work): Entry[] => {
    const out: Entry[] = [];
    for (const s of [...Object.values(w.sources), ...w.custom.map((c) => c.source)]) walk(s.nodes, s.id, [], (e) => out.push(e));
    return out;
  };
  const baseVals = new Map<string, string>();
  const val = (n: CNode): string => (n.t === "f" ? `${n.fa}\u0001${n.en}` : n.t === "n" || n.t === "b" ? String(n.v) : n.t === "l" ? n.items.map((i) => `${i.key}${i.removed ? "x" : ""}`).join(",") : "");
  const resetBase = () => { baseVals.clear(); everything(base).forEach((e) => baseVals.set(e.node.id, val(e.node))); };
  resetBase();
  const usesOf = (sid: string): PageDef[] => allPages().filter((p) => p.sources.includes(sid));
  const changed = (n: CNode) => n.t !== "g" && baseVals.get(n.id) !== val(n);
  const changesIn = (sid: string) => { const s = srcOf(sid); if (!s) return 0; let c = 0; walk(s.nodes, sid, [], (e) => { if (changed(e.node)) c++; }); return c; };
  const pageChanges = (p: PageDef) => p.sources.reduce((n, s) => n + changesIn(s), 0);
  const totalChanges = () => { const seen = new Set<string>(); let c = 0; for (const s of [...Object.keys(work.sources), ...work.custom.filter((x) => !x.removed).map((x) => x.source.id)]) if (!seen.has(s)) { seen.add(s); c += changesIn(s); } return c; };
  const byId = (): Map<string, Entry> => { const m = new Map<string, Entry>(); everything(work).forEach((e) => m.set(e.node.id, e)); return m; };
  const toast = (t: string) => { const d = document.createElement("div"); d.className = "fixed bottom-6 left-1/2 z-[95] -translate-x-1/2 rounded-full border border-gold/40 bg-[#0b0e27] px-5 py-3 text-sm text-text shadow-lg"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); };

  /* ---------- persistence (autosave draft on the server, soft versions) ---------- */
  const changedSources = () => Object.fromEntries(Object.entries(work.sources).filter(([id]) => !same(work.sources[id], base.sources[id])));
  const persistDraft = async () => {
    clearTimeout(timer); pending = false;
    const r = await o.api({ draft: { sources: changedSources(), custom: work.custom } });
    saveNote = r.ok ? `ذخیره‌ی خودکار انجام شد · ${new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}` : "ذخیره نشد؛ اتصال را بررسی کنید.";
    if (alive) paintStatus();
    return !!r.ok;
  };
  const touch = () => { clearTimeout(timer); pending = true; saveNote = "در حال ذخیره…"; paintStatus(); timer = window.setTimeout(() => void persistDraft(), 1200); };

  /* ---------- rendering ---------- */
  const fieldCls = "min-w-0 w-full rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-gold";
  const btn = "rounded-full border border-gold/50 px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold hover:text-midnight";
  const btnGold = "rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-midnight";
  const mini = "rounded-full border border-white/15 px-2.5 py-1 text-xs text-muted transition hover:border-gold hover:text-gold";
  const link = (c = "h-3.5 w-3.5") => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="${c}" aria-hidden="true"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>`;

  function usesText(sid: string): string {
    const s = srcOf(sid); const u = usesOf(sid);
    if (s?.all) return "در همه‌ی صفحه‌ها دیده می‌شود";
    return u.length > 1 ? `مشترک بین ${cmFa.format(u.length)} صفحه: ${u.map((p) => p.title).join("، ")}` : "";
  }

  function nodeHtml(n: CNode, sid: string): string {
    const dot = changed(n) ? `<span class="flex items-center gap-1.5 text-[11px] text-gold" data-dot="${cmEsc(n.id)}"><i class="h-2 w-2 rounded-full bg-gold"></i>تغییر کرده<button data-act="reset" data-id="${cmEsc(n.id)}" class="${mini} !py-0.5">بازگردانی</button></span>` : `<span data-dot="${cmEsc(n.id)}"></span>`;
    const shared = usesText(sid);
    const sh = shared ? `<span class="inline-flex items-center gap-1 text-gold/80" title="${cmEsc(shared)}">${link()}</span>` : "";
    if (n.t === "f") {
      const tag = n.long ? "textarea" : "input";
      const one = (l: "fa" | "en", dir: string, ph: string) => {
        const v = cmEsc(l === "fa" ? n.fa : n.en);
        return n.long
          ? `<textarea data-in="${cmEsc(n.id)}" data-l="${l}" data-grow rows="3" dir="${dir}" placeholder="${ph}" class="${fieldCls} resize-none leading-7">${v}</textarea>`
          : `<input data-in="${cmEsc(n.id)}" data-l="${l}" dir="${dir}" placeholder="${ph}" value="${v}" class="${fieldCls}">`;
      };
      void tag;
      const ref = lang === "en" && n.fa ? `<p class="mt-1 truncate text-[11px] text-muted" title="${cmEsc(n.fa)}">متن فارسی: ${cmEsc(n.fa.length > 90 ? n.fa.slice(0, 90) + "…" : n.fa)}</p>` : "";
      const inputs = n.same
        ? `<div>${one("fa", "ltr", "")}</div>`
        : lang === "fa" ? `<div>${one("fa", "rtl", "متن فارسی")}</div>` : `<div>${one("en", "ltr", "English text")}${ref}</div>`;
      return `<div class="cm-f rounded-xl p-1" data-nid="${cmEsc(n.id)}"><div class="mb-1 flex flex-wrap items-center justify-between gap-2"><span class="flex items-center gap-2 text-xs font-bold text-muted">${cmEsc(n.label)}${sh}</span>${dot}</div>${inputs}</div>`;
    }
    if (n.t === "n") {
      return `<div class="cm-f rounded-xl p-1" data-nid="${cmEsc(n.id)}"><div class="mb-1 flex flex-wrap items-center justify-between gap-2"><span class="flex items-center gap-2 text-xs font-bold text-muted">${cmEsc(n.label)}${sh}</span>${dot}</div><div class="flex items-center gap-2"><input data-in="${cmEsc(n.id)}" data-l="v" dir="ltr" inputmode="decimal" value="${n.v}" class="${fieldCls} max-w-[10rem] text-end">${n.unit ? `<span class="text-xs text-muted">${cmEsc(n.unit)}</span>` : ""}</div></div>`;
    }
    if (n.t === "b") {
      return `<div class="cm-f rounded-xl p-1" data-nid="${cmEsc(n.id)}"><label class="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5 text-sm"><span class="flex items-center gap-2">${cmEsc(n.label)}${sh}</span><span class="flex items-center gap-3">${dot}<input type="checkbox" data-in="${cmEsc(n.id)}" data-l="b" ${n.v ? "checked" : ""} class="h-5 w-5 accent-[#e8c682]"></span></label></div>`;
    }
    if (n.t === "g") return `<div class="rounded-2xl border border-white/10 p-3"><h4 class="mb-2 text-sm font-black text-gold-light">${cmEsc(n.label)}</h4><div class="grid gap-3">${n.nodes.map((x) => nodeHtml(x, sid)).join("")}</div></div>`;
    return listHtml(n, sid);
  }

  function itemTitle(it: Item, l: ListN, i: number): string {
    const f = it.nodes.find((x) => x.t === "f") as Field | undefined;
    const t = (f?.fa || f?.en || "").trim();
    return t ? (t.length > 70 ? `${t.slice(0, 70)}…` : t) : `${l.itemLabel} ${cmFa.format(i + 1)} (بدون عنوان)`;
  }

  function listHtml(l: ListN, sid: string): string {
    if (!seenList.has(l.id)) { seenList.add(l.id); if (l.items.length <= 3) l.items.forEach((it) => openItem.add(`${l.id}#${it.key}`)); }
    const live = l.items.filter((x) => !x.removed);
    const gone = l.items.filter((x) => x.removed);
    const rows = live.map((it, i) => {
      const uid = `${l.id}#${it.key}`; const on = openItem.has(uid);
      return `<div class="rounded-2xl border ${on ? "border-gold/40" : "border-white/10"} bg-white/[0.03]" data-uid="${cmEsc(uid)}">
        <div class="flex items-center gap-2 p-2"><button data-act="item" data-id="${cmEsc(uid)}" aria-expanded="${on}" class="flex min-w-0 flex-1 items-center gap-2 rounded-xl px-2 py-1.5 text-start text-sm font-bold"><span class="text-gold transition-transform ${on ? "rotate-90" : ""}">›</span><span class="truncate">${cmEsc(itemTitle(it, l, i))}</span></button>
          <span class="flex shrink-0 gap-1"><button data-act="up" data-l="${cmEsc(l.id)}" data-k="${cmEsc(it.key)}" class="${mini}" aria-label="بالا" ${i === 0 ? "disabled" : ""}>↑</button><button data-act="down" data-l="${cmEsc(l.id)}" data-k="${cmEsc(it.key)}" class="${mini}" aria-label="پایین" ${i === live.length - 1 ? "disabled" : ""}>↓</button>${l.fixed ? "" : `<button data-act="del" data-l="${cmEsc(l.id)}" data-k="${cmEsc(it.key)}" class="${mini} hover:!border-red-400/60 hover:!text-red-300" aria-label="حذف">حذف</button>`}</span></div>
        ${on ? `<div class="grid gap-3 border-t border-white/10 p-3">${it.nodes.map((x) => nodeHtml(x, sid)).join("")}</div>` : ""}</div>`;
    }).join("");
    const back = gone.length ? `<div class="mt-2 rounded-xl border border-dashed border-white/15 p-3 text-xs text-muted"><p class="mb-2 font-bold">حذف‌شده‌ها (${cmFa.format(gone.length)}) — هنوز قابل بازگردانی‌اند</p>${gone.map((it) => `<span class="me-2 inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1">${cmEsc(itemTitle(it, l, 0))}<button data-act="restore" data-l="${cmEsc(l.id)}" data-k="${cmEsc(it.key)}" class="text-gold">بازگردانی</button></span>`).join("")}</div>` : "";
    const addBtn = l.fixed || !l.template.length ? "" : `<button data-act="add" data-l="${cmEsc(l.id)}" class="mt-2 w-full rounded-xl border border-dashed border-white/25 py-2.5 text-sm text-muted transition hover:border-gold hover:text-gold">+ افزودن ${cmEsc(l.itemLabel)} جدید</button>`;
    const dot = changed(l) ? `<span class="text-[11px] text-gold" data-dot="${cmEsc(l.id)}">● تعداد یا ترتیب تغییر کرده</span>` : `<span data-dot="${cmEsc(l.id)}"></span>`;
    return `<div data-nid="${cmEsc(l.id)}"><div class="mb-2 flex flex-wrap items-center justify-between gap-2"><h4 class="text-sm font-black">${cmEsc(l.label)} <span class="text-xs font-normal text-muted">(${cmFa.format(live.length)})</span></h4>${dot}</div><div class="grid gap-2">${rows || `<p class="rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-muted">موردی نیست.</p>`}</div>${addBtn}${back}</div>`;
  }

  function sectionHtml(s: Source, p: PageDef): string {
    const on = !closedSec.has(`${p.id}|${s.id}`);
    const u = usesOf(s.id); const sharedN = s.all ? 0 : u.length;
    const chip = s.all ? `<button data-act="shared" data-id="${cmEsc(s.id)}" class="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-bold text-gold">${link()}در همه‌ی صفحه‌ها</button>`
      : sharedN > 1 ? `<button data-act="shared" data-id="${cmEsc(s.id)}" class="inline-flex items-center gap-1.5 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-[11px] font-bold text-gold">${link()}مشترک · ${cmFa.format(sharedN)} صفحه</button>` : "";
    const ch = changesIn(s.id);
    const pop = openShared.has(s.id) && (s.all || sharedN > 1) ? `<div class="mt-3 rounded-xl border border-gold/30 bg-gold/5 p-3 text-xs leading-7"><p class="font-bold text-gold-light">${s.all ? "این بخش در همه‌ی صفحه‌ها نمایش داده می‌شود." : "با تغییر این بخش، صفحه‌های زیر هم تغییر می‌کنند:"}</p>${s.all ? "" : `<div class="mt-1 flex flex-wrap gap-2">${u.map((x) => `<button data-act="page" data-id="${cmEsc(x.id)}" class="rounded-full border border-white/20 px-3 py-1 ${x.id === p.id ? "border-gold text-gold" : "text-muted"}">${cmEsc(x.title)}${x.id === p.id ? " (همین صفحه)" : ""}</button>`).join("")}</div>`}</div>` : "";
    return `<section class="rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm" data-sec="${cmEsc(s.id)}">
      <div class="flex flex-wrap items-center gap-2 p-4"><button data-act="sec" data-id="${cmEsc(`${p.id}|${s.id}`)}" aria-expanded="${on}" class="flex min-w-0 flex-1 items-center gap-2 text-start font-black"><span class="text-gold transition-transform ${on ? "rotate-90" : ""}">›</span><span>${cmEsc(s.title)}</span></button>${chip}${ch ? `<span class="rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-black text-midnight">${cmFa.format(ch)} تغییر</span>` : ""}</div>
      ${s.hint && on ? `<p class="px-4 pb-2 text-xs text-muted">${cmEsc(s.hint)}</p>` : ""}${pop ? `<div class="px-4 pb-2">${pop}</div>` : ""}
      ${on ? `<div class="grid gap-4 border-t border-white/10 p-4">${s.nodes.map((n) => nodeHtml(n, s.id)).join("")}</div>` : ""}</section>`;
  }

  function editorHtml(): string {
    const p = allPages().find((x) => x.id === pageId) ?? allPages()[0];
    if (!p) return "";
    pageId = p.id;
    const href = p.custom ? "" : o.siteHref(p.path);
    const secs = p.sources.map((id) => srcOf(id)).filter((s): s is Source => !!s);
    return `<div class="grid gap-4"><div class="rounded-2xl border border-white/10 bg-white/[0.04] p-5"><div class="flex flex-wrap items-start justify-between gap-3"><div><h2 class="text-xl font-black">${cmEsc(p.title)}</h2><p class="mt-1 text-sm text-muted">${cmEsc(p.desc)}</p><p class="mt-2 text-xs text-muted" dir="ltr">${p.custom ? `/fa/p/${cmEsc(p.path)}` : `/${cmEsc(p.path)}`}</p></div>
      <span class="flex flex-wrap gap-2">${href ? `<a href="${cmEsc(href)}" target="_blank" rel="noopener" data-cm-view class="${btn}">مشاهده‌ی صفحه</a>` : ""}${p.custom ? `<button data-act="delpage" data-id="${cmEsc(p.id)}" class="${mini} hover:!border-red-400/60 hover:!text-red-300">حذف پیش‌نویس</button>` : ""}</span></div></div>
      ${secs.map((s) => sectionHtml(s, p)).join("")}</div>`;
  }

  function resultsHtml(): string {
    const t = cmDigits(query).toLowerCase().trim();
    const res: { e: Entry; txt: string }[] = [];
    for (const e of everything(work)) {
      const n = e.node;
      if (n.t !== "f" || e.parents.some((pid) => { const [lid, k] = pid.split("#"); const en = byIdList(lid); return !!en?.items.find((x) => x.key === k)?.removed; })) continue;
      const hay = `${n.label} ${n.fa} ${n.en}`.toLowerCase();
      if (hay.includes(t)) res.push({ e, txt: n.fa || n.en });
      if (res.length >= 40) break;
    }
    const rows = res.map(({ e, txt }) => {
      const n = e.node as Field; const pg = usesOf(e.src)[0];
      return `<button data-act="goto" data-nid="${cmEsc(n.id)}" class="flex w-full items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-start text-sm transition hover:border-gold/50"><span class="min-w-0"><b class="block text-xs text-gold-light">${cmEsc(n.label)}</b><span class="block truncate text-muted">${cmEsc(txt.length > 90 ? txt.slice(0, 90) + "…" : txt)}</span></span><span class="shrink-0 text-[11px] text-muted">${cmEsc(pg ? pg.title : "")}</span></button>`;
    }).join("");
    return `<div class="grid gap-2"><p class="text-sm text-muted">${cmFa.format(res.length)} نتیجه برای «${cmEsc(query)}»</p>${rows || `<p class="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-muted">چیزی پیدا نشد.</p>`}</div>`;
  }
  const byIdList = (id: string): ListN | undefined => { const e = byId().get(id); return e && e.node.t === "l" ? e.node : undefined; };

  function pagesHtml(): string {
    return allPages().map((p) => {
      const on = p.id === pageId && !query.trim(); const c = pageChanges(p);
      const shared = p.sources.filter((s) => { const x = srcOf(s); return x && !x.all && usesOf(s).length > 1; }).length;
      return `<button data-act="page" data-id="${cmEsc(p.id)}" aria-current="${on}" class="flex shrink-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-start text-sm transition @4xl:w-full ${on ? "border-gold/60 bg-gold/10" : "border-white/10 hover:border-gold/40"}"><span class="min-w-0"><b class="block ${on ? "text-gold-light" : ""}">${cmEsc(p.title)}</b><span class="block text-[11px] text-muted">${p.custom ? "پیش‌نویس" : shared ? `${cmFa.format(shared)} بخش مشترک` : p.path ? "" : ""}${p.custom || shared ? "" : "&nbsp;"}</span></span>${c ? `<span class="flex h-5 min-w-5 items-center justify-center rounded-full bg-gold px-1 text-[11px] font-black text-midnight">${cmFa.format(c)}</span>` : ""}</button>`;
    }).join("");
  }

  function shell() {
    el.innerHTML = `<div class="@container" data-cm>
      <div class="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h1 class="text-2xl font-black md:text-3xl">مدیریت صفحات</h1><p class="mt-1 text-sm text-muted" data-status></p></div>
        <div class="flex flex-wrap items-center gap-2"><div role="group" aria-label="زبان ویرایش" class="inline-flex rounded-full border border-white/15 bg-white/[0.03] p-1" data-langbar></div><button data-act="save" class="${btnGold}">ذخیره‌ی نسخه <span class="text-[10px] opacity-70">Ctrl+S</span></button><button data-act="versions" class="${btn}">نسخه‌ها</button><button data-act="export" class="${btn}">خروجی تغییرات</button><button data-act="publish" class="${btnGold}">انتشار روی سایت</button></div></div>
      <p class="mb-4 rounded-2xl border border-gold/30 bg-gold/5 px-4 py-3 text-xs leading-7 text-muted">تغییرها خودکار ذخیره می‌شوند ولی تا «انتشار روی سایت» را نزنید بازدیدکننده‌ها چیزی نمی‌بینند. هر متنی که در چند صفحه تکرار شده فقط یک‌بار اینجا ثبت می‌شود و با نماد <span class="inline-flex align-middle text-gold">${link()}</span> نشان داده می‌شود.</p>
      <div class="mb-4"><input data-search type="search" placeholder="جستجو در همه‌ی متن‌های سایت (فارسی یا انگلیسی)…" class="${fieldCls}"></div>
      <div class="grid grid-cols-[minmax(0,1fr)] items-start gap-5 @4xl:grid-cols-[17rem_minmax(0,1fr)]">
        <aside class="min-w-0 @4xl:sticky @4xl:top-4"><div class="flex gap-2 overflow-x-auto pb-1 @4xl:grid @4xl:max-h-[70vh] @4xl:overflow-y-auto" data-pages></div><button data-act="newpage" class="mt-2 w-full rounded-xl border border-dashed border-white/25 py-2.5 text-sm text-muted transition hover:border-gold hover:text-gold">+ صفحه‌ی جدید</button></aside>
        <section class="min-w-0" data-editor aria-live="polite"></section></div>
      <dialog data-dlg class="m-auto w-[min(34rem,92vw)] rounded-2xl border border-white/15 bg-[#0b0e27] p-5 text-text backdrop:bg-black/60 backdrop:backdrop-blur-sm"></dialog></div>`;
  }

  function paintStatus() {
    const s = q("[data-status]"); if (!s) return;
    const n = totalChanges();
    const rel = !release ? "" : release.id > o.state.live ? ` · انتشار شماره‌ی ${cmFa.format(release.id)} در حال رفتن روی سایت است (حدود ۱۵ دقیقه)` : ` · آخرین انتشار روی سایت است (${cmWhen(release.at)})`;
    s.textContent = `${n ? `${cmFa.format(n)} تغییر منتشرنشده` : "هیچ تغییر منتشرنشده‌ای نیست"}${saveNote ? ` · ${saveNote}` : ""}${rel}`;
  }
  function paintLang() {
    const b = q("[data-langbar]"); if (!b) return;
    b.innerHTML = (["fa", "en"] as const).map((l) => `<button data-act="lang" data-id="${l}" aria-pressed="${lang === l}" class="rounded-full px-4 py-1.5 text-xs font-bold transition ${lang === l ? "bg-gold text-midnight" : "text-muted hover:text-gold"}">${l === "fa" ? "فارسی" : "English"}</button>`).join("");
  }
  function paint(keepScroll = true) {
    paintLang();
    const y = window.scrollY;
    const pg = q("[data-pages]"); if (pg) pg.innerHTML = pagesHtml();
    const ed = q("[data-editor]"); if (ed) ed.innerHTML = query.trim() ? resultsHtml() : editorHtml();
    grow(); paintStatus();
    if (keepScroll) window.scrollTo(0, y);
    if (flash) { const t = q(`[data-nid="${CSS.escape(flash)}"]`); if (t) { t.scrollIntoView({ block: "center" }); t.classList.add("cm-flash"); setTimeout(() => t.classList.remove("cm-flash"), 1800); } flash = ""; }
  }
  function grow() { el.querySelectorAll<HTMLTextAreaElement>("textarea[data-grow]").forEach((t) => { t.style.height = "auto"; t.style.height = `${Math.min(t.scrollHeight + 2, 420)}px`; }); }
  const refreshDot = (id: string) => {
    const e = byId().get(id); if (!e) return;
    const d = q(`[data-dot="${CSS.escape(id)}"]`); if (d) d.outerHTML = (() => { const n = e.node; return changed(n) ? `<span class="flex items-center gap-1.5 text-[11px] text-gold" data-dot="${cmEsc(id)}"><i class="h-2 w-2 rounded-full bg-gold"></i>تغییر کرده<button data-act="reset" data-id="${cmEsc(id)}" class="${mini} !py-0.5">بازگردانی</button></span>` : `<span data-dot="${cmEsc(id)}"></span>`; })();
    const sec = q(`[data-sec="${CSS.escape(e.src)}"]`); void sec;
    const pg = q("[data-pages]"); if (pg) pg.innerHTML = pagesHtml();
  };

  /* ---------- dialogs ---------- */
  const dlg = () => q<HTMLDialogElement>("[data-dlg]")!;
  const closeBtn = `<button value="cancel" data-act="closedlg" class="${btn}">بستن</button>`;
  function openVersions() {
    const rows = versions.map((v) => `<div class="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 text-sm"><span class="min-w-0"><b class="block truncate">${cmEsc(v.note)}</b><span class="text-xs text-muted">${cmEsc(cmWhen(v.at))}${v.changes ? ` · ${cmFa.format(v.changes)} تغییر` : ""}</span></span><button data-act="vrestore" data-id="${v.id}" class="${btn}">بازگردانی</button></div>`).join("");
    dlg().innerHTML = `<div class="grid gap-3"><h2 class="text-lg font-black">نسخه‌های ذخیره‌شده</h2><p class="text-xs text-muted">هر بار «ذخیره‌ی نسخه» بزنید یک نسخه‌ی کامل نگه داشته می‌شود. بازگردانی، نسخه‌ی فعلی شما را هم قبلش نگه می‌دارد.</p>${rows || `<p class="rounded-xl border border-dashed border-white/15 p-4 text-center text-xs text-muted">هنوز نسخه‌ای ذخیره نشده است.</p>`}${closeBtn}</div>`;
    dlg().showModal();
  }
  function openExport() {
    const sources: Record<string, Source> = {};
    for (const [id, s] of Object.entries(work.sources)) if (changesIn(id)) sources[id] = s;
    const json = JSON.stringify({ exportedAt: new Date().toISOString(), note: "تغییرات صفحه‌ها نسبت به سایت فعلی", sources, newPages: work.custom.filter((c) => !c.removed) }, null, 1);
    dlg().innerHTML = `<div class="grid gap-3"><h2 class="text-lg font-black">خروجی تغییرات</h2><p class="text-xs leading-6 text-muted">فقط بخش‌هایی که تغییر کرده‌اند. برای نگه‌داشتن یک رونوشت بیرون از سایت.</p><textarea data-export readonly rows="10" dir="ltr" class="${fieldCls} font-mono text-xs">${cmEsc(json)}</textarea><div class="flex gap-2"><button data-act="copy" class="${btnGold}">کپی</button>${closeBtn}</div></div>`;
    dlg().showModal();
  }
  function openNewPage() {
    dlg().innerHTML = `<div class="grid gap-3"><h2 class="text-lg font-black">صفحه‌ی جدید</h2><p class="text-xs leading-6 text-muted">یک پیش‌نویس ساخته می‌شود تا متن‌ها و بخش‌هایش را بنویسید. با «انتشار روی سایت» در نشانی /fa/p/… ساخته می‌شود.</p><label class="block text-xs font-bold text-muted">نام صفحه<input data-np="t" class="${fieldCls} mt-1" placeholder="مثلاً: سوالات متداول عمومی"></label><label class="block text-xs font-bold text-muted">آدرس صفحه (انگلیسی)<input data-np="p" dir="ltr" class="${fieldCls} mt-1" placeholder="faq"></label><div class="flex gap-2"><button data-act="createpage" class="${btnGold}">ساخت پیش‌نویس</button>${closeBtn}</div></div>`;
    dlg().showModal();
  }

  /* ---------- actions ---------- */
  async function saveVersion(note?: string) {
    const r = await o.api({ version: { note: note ?? `نسخه‌ی ${cmFa.format(versions.length + 1)}`, changes: totalChanges(), data: work } });
    if (!r.ok) { toast("نسخه ذخیره نشد."); return false; }
    versions = r.versions ?? versions; await persistDraft(); toast("نسخه ذخیره شد."); return true;
  }
  async function publish() {
    const n = totalChanges();
    const sections = Object.entries(work.sources).filter(([id]) => changesIn(id)).map(([, x]) => x.title);
    const fresh = work.custom.filter((c) => !c.removed).map((c) => `صفحه‌ی «${c.page.title}»`);
    if (!confirm(`این تغییرها روی سایت منتشر شود؟\n${n ? `${cmFa.format(n)} تغییر در: ${sections.join("، ")}` : ""}${fresh.length ? `\nصفحه‌های ساخته‌شده: ${fresh.join("، ")}` : ""}\nاگر قیمت‌ها را عوض کرده‌اید، فایل PDF لیست قیمت اینستاگرام خودکار عوض نمی‌شود.`)) return;
    if (!(await persistDraft())) { toast("اول باید پیش‌نویس ذخیره شود."); return; }
    const r = await o.api({ publish: true });
    if (!r.ok) { toast(r.error && /[آ-ی]/.test(r.error) ? r.error : "منتشر نشد؛ دوباره امتحان کنید."); return; }
    const next = await o.api();
    if (next.ok && next.model) {
      base.sources = cmClone(next.model.sources); base.custom = cmClone(next.custom ?? []); work = cmClone(base);
      versions = next.versions ?? versions; release = next.release ?? null; saveNote = ""; resetBase(); paint(false);
    }
    toast("ثبت شد؛ حدود ۱۵ دقیقه‌ی دیگر روی سایت است.");
  }
  async function restore(id: number) {
    if (!confirm("نسخه‌ی فعلی هم نگه داشته می‌شود و این نسخه جایگزین می‌شود. ادامه می‌دهید؟")) return;
    const got = await o.api(undefined, `?version=${id}`);
    if (!got.ok || !got.data || !(await saveVersion("پیش از بازگردانی"))) { toast("بازگردانی انجام نشد."); return; }
    work = { sources: { ...cmClone(base.sources), ...got.data.sources }, custom: got.data.custom ?? [] };
    await persistDraft(); dlg().close(); paint(false); toast("نسخه بازگردانی شد؛ برای رفتن روی سایت «انتشار» را بزنید.");
  }
  const listBy = (id: string): ListN | undefined => byIdList(id);
  function mutate(fn: () => void) { fn(); touch(); paint(); }

  function onClick(e: Event) {
    const t = e.target as HTMLElement;
    const a = t.closest<HTMLElement>("[data-act]"); if (!a) return;
    const act = a.dataset.act, id = a.dataset.id ?? "";
    if (act === "lang") { if (id === "fa" || id === "en") { lang = id; paint(); } return; }
    if (act === "closedlg") { dlg().close(); return; }
    if (act === "page") { pageId = id; query = ""; const s = q<HTMLInputElement>("[data-search]"); if (s) s.value = ""; paint(false); window.scrollTo({ top: 0 }); return; }
    if (act === "sec") { if (closedSec.has(id)) closedSec.delete(id); else closedSec.add(id); return paint(); }
    if (act === "item") { if (openItem.has(id)) openItem.delete(id); else openItem.add(id); return paint(); }
    if (act === "shared") { if (openShared.has(id)) openShared.delete(id); else openShared.add(id); return paint(); }
    if (act === "reset") { const en = byId().get(id); const b = baseVals.get(id); if (en && b !== undefined) { const n = en.node; if (n.t === "f") { const [fa, e2] = b.split("\u0001"); n.fa = fa; n.en = e2 ?? ""; } else if (n.t === "n") n.v = Number(b); else if (n.t === "b") n.v = b === "true"; mutate(() => undefined); } return; }
    if (act === "up" || act === "down") { const l = listBy(a.dataset.l ?? ""); if (!l) return; const live = l.items.filter((x) => !x.removed); const i = live.findIndex((x) => x.key === a.dataset.k); const j = i + (act === "up" ? -1 : 1); if (i < 0 || j < 0 || j >= live.length) return; const ai = l.items.indexOf(live[i]), bi = l.items.indexOf(live[j]); mutate(() => { [l.items[ai], l.items[bi]] = [l.items[bi], l.items[ai]]; }); return; }
    if (act === "del") { const l = listBy(a.dataset.l ?? ""); const it = l?.items.find((x) => x.key === a.dataset.k); if (it) { mutate(() => { it.removed = true; }); } return; }
    if (act === "restore") { const l = listBy(a.dataset.l ?? ""); const it = l?.items.find((x) => x.key === a.dataset.k); if (it) mutate(() => { it.removed = false; }); return; }
    if (act === "add") {
      const l = listBy(a.dataset.l ?? ""); if (!l) return;
      const key = `n${Date.now().toString(36)}`; const uid = `${l.id}[${key}]`;
      const fix = (n: CNode): CNode => { const c = cmClone(n); const sub = (x: CNode): void => { (x as { id: string }).id = x.id.replace(/\[\{ID\}\]/g, `[${key}]`); if (x.t === "g") x.nodes.forEach(sub); if (x.t === "l") { x.items.forEach((it) => it.nodes.forEach(sub)); x.template.forEach(sub); } }; sub(c); return c; };
      void uid;
      const it: Item = { key, nodes: l.template.map(fix), extra: l.templateExtra ? cmClone(l.templateExtra) : undefined };
      mutate(() => { l.items.push(it); openItem.add(`${l.id}#${key}`); });
      setTimeout(() => q<HTMLElement>(`[data-uid="${CSS.escape(`${l.id}#${key}`)}"] input, [data-uid="${CSS.escape(`${l.id}#${key}`)}"] textarea`)?.focus(), 30);
      return;
    }
    if (act === "goto") {
      const en = byId().get(a.dataset.nid ?? ""); if (!en) return;
      const pg = usesOf(en.src)[0]; if (!pg) return;
      pageId = pg.id; query = ""; const s = q<HTMLInputElement>("[data-search]"); if (s) s.value = "";
      closedSec.delete(`${pg.id}|${en.src}`); en.parents.forEach((u) => openItem.add(u)); flash = en.node.id; paint(false); return;
    }
    if (act === "save") { void saveVersion(); return; }
    if (act === "publish") { void publish(); return; }
    if (act === "versions") return openVersions();
    if (act === "export") return openExport();
    if (act === "copy") { const ta = q<HTMLTextAreaElement>("[data-export]"); if (ta) { ta.select(); try { void navigator.clipboard.writeText(ta.value).then(() => toast("کپی شد."), () => toast("متن انتخاب شد؛ با Ctrl+C کپی کنید.")); } catch { toast("متن انتخاب شد؛ با Ctrl+C کپی کنید."); } } return; }
    if (act === "newpage") return openNewPage();
    if (act === "createpage") {
      const title = (q<HTMLInputElement>("[data-np=t]")?.value ?? "").trim(); const path = (q<HTMLInputElement>("[data-np=p]")?.value ?? "").trim().replace(/^\/+/, "").replace(/[^a-z0-9\-/]/gi, "-");
      if (!title) { toast("نام صفحه را بنویسید."); return; }
      const sid = `custom.c${Date.now().toString(36)}`;
      const blk = (n: string): CNode[] => [{ t: "f", id: `${n}.h`, label: "عنوان بخش", fa: "", en: "" }, { t: "f", id: `${n}.p`, label: "متن بخش", fa: "", en: "", long: true }];
      const source: Source = { id: sid, title: "محتوای صفحه", nodes: [
        { t: "f", id: `${sid}.title`, label: "عنوان صفحه", fa: title, en: "" },
        { t: "f", id: `${sid}.desc`, label: "توضیح کوتاه (برای گوگل)", fa: "", en: "", long: true },
        { t: "l", id: `${sid}.blocks`, label: "بخش‌های صفحه", itemLabel: "بخش", items: [{ key: "0", nodes: blk(`${sid}.blocks[0]`) }], template: blk(`${sid}.blocks[{ID}]`) },
      ] };
      const page: PageDef = { id: `c-${sid}`, title, path: path || "new-page", desc: "صفحه‌ی ساخته‌شده در پنل.", sources: [sid], custom: true };
      work.custom.push({ page, source }); pageId = page.id; dlg().close(); touch(); paint(false); toast("پیش‌نویس صفحه ساخته شد."); return;
    }
    if (act === "delpage") { const c = work.custom.find((x) => x.page.id === id); if (c) { c.removed = true; pageId = "home"; touch(); paint(false); toast("پیش‌نویس حذف شد."); } return; }
    if (act === "vrestore") void restore(Number(id));
  }
  function onInput(e: Event) {
    const t = e.target as HTMLInputElement;
    if (t.matches?.("[data-search]")) { query = t.value; paint(false); return; }
    const id = t.dataset?.in; if (!id) return;
    const en = byId().get(id); if (!en) return;
    const n = en.node;
    if (n.t === "f") { if (t.dataset.l === "en") n.en = t.value; else { n.fa = t.value; if (n.same) n.en = t.value; } if (t.tagName === "TEXTAREA") grow(); }
    else if (n.t === "n") { const v = parseFloat(cmDigits(t.value)); n.v = Number.isFinite(v) ? v : 0; }
    else if (n.t === "b") n.v = t.checked;
    refreshDot(id); touch();
    // item titles follow the first field
    if (n.t === "f" && en.parents.length) { const uid = en.parents[en.parents.length - 1]; const btnT = q(`[data-uid="${CSS.escape(uid)}"] [data-act=item] span:last-child`); const l = listBy(uid.split("#")[0]); const it = l?.items.find((x) => x.key === uid.split("#")[1]); if (btnT && l && it) btnT.textContent = itemTitle(it, l, l.items.indexOf(it)); }
  }
  function onKey(e: KeyboardEvent) { if (alive && el.isConnected && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void saveVersion(); } }

  shell(); paint(false);
  el.addEventListener("click", onClick); el.addEventListener("input", onInput); document.addEventListener("keydown", onKey);
  if (saveNote) toast(saveNote);
  return () => { alive = false; clearTimeout(timer); if (pending) void persistDraft(); el.removeEventListener("click", onClick); el.removeEventListener("input", onInput); document.removeEventListener("keydown", onKey); el.innerHTML = ""; };
}
