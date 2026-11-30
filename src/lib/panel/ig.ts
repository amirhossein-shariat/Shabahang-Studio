/**
 * Instagram (social media) workflow for the demo panels: the executor's workspace (staff) and the Instagram section of the
 * customer panel. DEMO ONLY: sample data in the browser, no server. Decisions: docs/shabahang-panels-spec.md §۱۷.
 *
 * Content status flow: پیش‌نویس → ارسال برای تأیید → (اصلاح درخواست‌شده ↺) → تأییدشده → آماده‌ی انتشار → منتشرشده.
 * Two approval stages per content: «سناریو» then «نسخه‌ی نهایی»; each stage has 2 free revision rounds, the 3rd is recorded
 * as «خارج از سقف پکیج». Special («تخصصی») and offer («قیمت/پیشنهاد») content can never become ready without the customer's
 * approval of the final version. Everything is soft-deleted and logged (history of the content + the panel audit log).
 */
import { toJalali, toGregorian, jMonthLen, weekCol, MONTHS, WEEKDAYS } from "./jalali";

/* ---------- types ---------- */
export type IgStatus = "draft" | "review" | "revision" | "approved" | "ready" | "published";
export type IgKind = "reel" | "post" | "carousel" | "story" | "motion";
export type IgStage = "script" | "final";
export type IgMsg = { from: "client" | "staff"; who: string; t: string; at: string; file?: string; seen?: boolean };
type Hist = { at: string; who: string; act: string; vis: boolean };
type Stats = { views: number; saves: number; shares: number; follows: number };
type IgFile = { name: string; final: boolean; removed?: boolean };
export type IgItem = {
  id: string; seq: number; code: string; kind: IgKind; title: string; date: string; st: IgStatus; stage: IgStage; tags: ("special" | "offer")[];
  script: string; shots: string[]; overlay: string; caption: string; hashtags: string;
  files: IgFile[]; versions: { n: number; at: string; note: string }[];
  sent: null | { stage: IgStage; at: string; script: string; overlay: string; caption: string; hashtags: string; files: IgFile[] };
  rev: Record<IgStage, number>; seen?: boolean; ss?: boolean; stk?: boolean; over: boolean; extra: boolean; reqNote: string;
  thread: IgMsg[]; notes: { id: string; t: string; at: string; who: string; removed?: boolean }[]; hist: Hist[];
  pub: null | { url: string; at: string; s48: Stats; s7: Stats };
  removed?: boolean;
};
export type StratDoc = {
  goal: string; goals: { t: string; m: string; n: string }[]; personas: { d: string; q: string }[]; diff: string;
  pillars: { n: string; d: string; p: number }[]; tone: string; kw: string; pname: string; bio: string;
  rhythm: { reel: number; post: number; story: number; motion: number }; red: string; note: string;
};
type StratSt = "draft" | "review" | "revision" | "approved";
type Dec = "idle" | "review" | "approved" | "rejected";
type StratSec = { st: Dec; fb: string; ss?: boolean };
type Strat = { stk?: boolean; sec: StratSec[]; doc: StratDoc; st: StratSt; rev: number; over: boolean; reqNote: string; seen?: boolean; sent: null | { n: number; at: string; doc: StratDoc }; versions: { n: number; at: string; doc: StratDoc; st: string }[] };
type Shoot = { id: string; date: string; time: string; place: string; prep: string; shots: string; shown: boolean; done: boolean; removed?: boolean };
type Report = { id: string; seen?: boolean; period: string; date: string; views: number; saves: number; shares: number; follows: number; note: string; sent: boolean; removed?: boolean };
export type IgClient = {
  id: string; userId: string; name: string; plan: "bronze" | "silver" | "gold"; months: number; startDate: string;
  ob: { startedAt: number; done: boolean; enabled: boolean; answers: { q: string; a: string }[]; check: { id: string; t: string; done: boolean; removed?: boolean }[]; replies: { q: string; a: string; removed?: boolean; st?: Dec; fb?: string; sq?: string; sa?: string; ss?: boolean }[]; repliesFinal: boolean; repSeen?: boolean; repStk?: boolean };
  strat: Strat;
  items: IgItem[]; shoots: Shoot[]; reports: Report[];
  notes: { id: string; t: string; at: string; who: string; removed?: boolean }[];
  internal: IgMsg[];
};
export type IgData = { clients: IgClient[] };
export type IgState = { cid: string; tab: string; item: string; cy: number; cm: number; day: number; filter: string; chat: "client" | "internal"; trash: boolean; reqFor: string; ctab: string; ed?: boolean; pop: null | { t: string; link: string; dec: boolean } };
export type IgCtx = {
  D: IgData; drafts: Record<string, string>; role: "staff" | "client"; name: string; userId: string; S: IgState; root: HTMLElement;
  /** The main customer↔executor conversation lives in the panel's «پیام‌ها»; Instagram reuses it. */
  main: { msgs: () => { from: string; t: string; at: string; file?: string; seen?: boolean }[]; send: (text: string, file?: string) => void; unread: () => number; read: () => void };
  save: () => void; audit: (act: string, target: string) => void; notify: (to: "client" | "ceo" | "staff", t: string, link?: string, sticky?: boolean) => void;
  toast: (t: string) => void; render: () => void; go: (v: string) => void;
};

/* ---------- strategy model ---------- */
export function newStratDoc(plan: IgClient["plan"]): StratDoc {
  const q = PLAN_Q[plan];
  return {
    goal: "[هدف کسب‌وکار از اینستاگرام]", goals: [{ t: "[هدف ۱]", m: "[معیار]", n: "[عدد هدف]" }], personas: [{ d: "[توصیف پرسونا]", q: "[سؤال‌های پرتکرار]" }], diff: "[تمایز]",
    pillars: [{ n: "آموزشی", d: "[توضیح]", p: 40 }, { n: "اعتمادساز", d: "[توضیح]", p: 30 }, { n: "سرگرمی", d: "[توضیح]", p: 20 }, { n: "پیشنهاد", d: "[توضیح]", p: 10 }],
    tone: "[لحن و هویت بصری]", kw: "[کلمات کلیدی]", pname: "[نام نمایشی]", bio: "[بیو]",
    rhythm: { reel: Math.floor(q.reel / 4), post: Math.floor(q.post / 4), story: Math.floor(q.story / 4), motion: Math.floor(q.motion / 4) }, red: "[خطوط قرمز]", note: "",
  };
}
/** Brings data saved by an older build up to the current shape (nothing is lost). */
export function igMigrate(D: IgData): IgData {
  for (const cl of D.clients) {
    const s = cl.strat as unknown as Record<string, unknown>;
    if (!s || !("doc" in s)) cl.strat = { sec: [], doc: newStratDoc(cl.plan), st: "draft", rev: 0, over: false, reqNote: "", sent: null, versions: [] };
    if (!Array.isArray(cl.strat.sec) || cl.strat.sec.length !== 9) cl.strat.sec = Array.from({ length: 9 }, () => ({ st: (cl.strat.st === "approved" ? "approved" : cl.strat.st === "review" ? "review" : "idle") as Dec, fb: "" }));
    cl.ob.replies.forEach((r) => { if (!r.st) { if (cl.ob.repliesFinal && !r.removed) { r.st = "approved"; r.sq = r.q; r.sa = r.a; } else r.st = "idle"; r.fb = r.fb ?? ""; } });
    cl.ob.check.forEach((k) => { if (k.removed === undefined) k.removed = false; });
  }
  return D;
}

/* ---------- constants ---------- */
const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
const box = "rounded-2xl border border-white/[0.15] bg-[#161b4a]/35 p-5 shadow-[0_10px_28px_-16px_rgba(0,0,0,0.7)] backdrop-blur-sm";
const btn = "rounded-full border border-gold/50 px-4 py-2 text-xs font-bold text-gold transition hover:bg-gold hover:text-midnight";
const btnGold = "rounded-full bg-gold px-5 py-2.5 text-xs font-bold text-midnight transition hover:bg-gold-light";
const mini = "rounded-full border border-white/15 px-3 py-1 text-xs text-muted transition hover:border-gold hover:text-gold";
const field = "w-full min-w-0 rounded-xl border border-white/15 bg-white/[0.04] px-3 py-2.5 text-sm text-text placeholder:text-muted focus:border-gold";
const KIND: Record<IgKind, { fa: string; ch: string; q: "reel" | "post" | "story" | "motion" }> = {
  reel: { fa: "ریلز", ch: "R", q: "reel" }, post: { fa: "پست ثابت", ch: "P", q: "post" }, carousel: { fa: "کروسل", ch: "C", q: "post" },
  story: { fa: "استوری", ch: "S", q: "story" }, motion: { fa: "استوری موشن", ch: "M", q: "motion" },
};
const QUOTA_FA = { reel: "ریلز", post: "پست / کروسل", story: "استوری", motion: "استوری موشن", shoot: "جلسه‌ی فیلم‌برداری" };
const PLAN_Q: Record<IgClient["plan"], Record<keyof typeof QUOTA_FA, number>> = {
  bronze: { reel: 4, post: 4, story: 8, motion: 0, shoot: 0 },
  silver: { reel: 6, post: 6, story: 15, motion: 2, shoot: 1 },
  gold: { reel: 10, post: 8, story: 25, motion: 4, shoot: 2 },
};
const PLAN_FA = { bronze: "بسته برنزی", silver: "بسته نقره‌ای", gold: "بسته طلایی" };
const ST_FA: Record<IgStatus, string> = { draft: "پیش‌نویس", review: "منتظر تأیید", revision: "اصلاح درخواست‌شده", approved: "تأییدشده", ready: "آماده‌ی انتشار", published: "منتشرشده" };
const ST_CLIENT: Record<IgStatus, string> = { ...ST_FA, review: "منتظر تأیید شما", revision: "در حال اصلاح" };
const ST_CLS: Record<IgStatus, string> = {
  draft: "border-white/25 text-muted", review: "border-gold/60 text-gold", revision: "border-[#a89bff]/55 text-[#b8aeff]",
  approved: "border-[#a89bff]/55 text-[#b8aeff]", ready: "border-[#a89bff]/55 text-[#b8aeff]", published: "border-emerald-400/55 text-emerald-400",
};
/** Calendar colours (3 on purpose, from the customer's point of view): gold = your turn, violet = in our hands, green = done. */
const ST_DOT: Record<IgStatus, string> = { draft: "bg-white/35", review: "bg-gold", revision: "bg-[#a89bff]", approved: "bg-[#a89bff]", ready: "bg-[#a89bff]", published: "bg-emerald-400" };
const ST_CELL: Record<IgStatus, string> = {
  draft: "border-dashed border-white/20 bg-white/[0.03]", review: "border-gold/45 bg-gold/[0.09]", revision: "border-[#a89bff]/35 bg-[#a89bff]/[0.08]",
  approved: "border-[#a89bff]/35 bg-[#a89bff]/[0.08]", ready: "border-[#a89bff]/35 bg-[#a89bff]/[0.08]", published: "border-emerald-400/35 bg-emerald-400/[0.08]",
};
const ORDER: IgStatus[] = ["review", "revision", "approved", "ready", "published", "draft"];

const STAGE_FA: Record<IgStage, string> = { script: "سناریو", final: "نسخه‌ی نهایی" };
const TAG_FA = { special: "تخصصی", offer: "قیمت/پیشنهاد" };
const FREE_REV = 2;
const PREP_Q = ["نام کسب‌وکار و حوزه‌ی فعالیت", "مخاطب هدف", "آدرس پیج فعلی (در صورت وجود)", "رقبای اصلی", "لحن دلخواه پیج", "هدف اصلی از اینستاگرام", "محتوای ممنوع یا حساس", "اطلاعات تماس و ساعت کاری برای بیو"];
const SG_HINT = ["مثلاً جذب مشتری جدید، اعتمادسازی، رزرو.", "با معیار قابل اندازه‌گیری: بازدید غیرفالوور، ذخیره، ارسال، فالو، تماس.", "۱ یا ۲ پرسونا، به‌همراه سؤال‌هایی که واقعاً می‌پرسند.", "چرا این کسب‌وکار و نه رقبا، در یک یا دو جمله.", "۳ تا ۵ ستون، هر کدام به سهم درصدی (پیش‌فرض: آموزشی ۴۰، اعتمادساز ۳۰، سرگرمی ۲۰، پیشنهاد ۱۰).", "خلاصه‌ی کوتاه.", "عبارت‌های جست‌وجو همراه با شهر.", "چند ریلز، پست و استوری در هفته و در چه روزهایی، طبق پکیج.", "موضوعات ممنوع، و محتوایی که تأیید کارشناس می‌خواهد."];
const SG_TITLE = ["هدف کسب‌وکار از اینستاگرام", "اهداف ۳ ماهه", "مخاطب", "تمایز", "ستون‌های محتوایی", "لحن و هویت بصری", "کلمات کلیدی، نام نمایشی و بیو", "ریتم انتشار", "خطوط قرمز"];
const SG_ST_FA: Record<StratSt, string> = { draft: "پیش‌نویس", review: "منتظر تأیید", revision: "اصلاح درخواست‌شده", approved: "تأییدشده" };
const CHECK = ["بررسی کسب‌وکار و رقبای اصلی", "تنظیم پروفایل پیج (نام، بیو، لینک و دکمه‌های تماس)", "طراحی قالب‌های اختصاصی پست، استوری و کاور ریلز", "طراحی کاور هایلایت‌ها", "تعیین ستون‌های محتوایی و لحن پیج", "نوشتن پاسخ‌های آماده (نقره‌ای و طلایی)"];

/* ---------- small helpers ---------- */
const keyOf = (y: number, m: number, d: number) => `${y}-${m}-${d}`;
const parseKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return { y, m, d }; };
const dayName = (k: string) => { const { y, m, d } = parseKey(k); return `${WEEKDAYS[weekCol(y, m, d)]} ${nf.format(d)} ${MONTHS[m - 1]}`; };
const faD = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
const pad2 = (n: number) => String(n).padStart(2, "0");
const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const stamp = () => { const t = toJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()); return `${nf.format(t.jd)} ${MONTHS[t.jm - 1]} ${new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" })}`; };
const nowT = () => new Date().toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
const parseDate = (s: string): string | null => {
  const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(faD(s.trim())); if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > jMonthLen(y, mo)) return null;
  return keyOf(y, mo, d);
};
const showDate = (k: string) => { const { y, m, d } = parseKey(k); return `${nf.format(y).replace(/٬/g, "")}/${pad2(m).replace(/\d/g, (x) => "۰۱۲۳۴۵۶۷۸۹"[+x])}/${pad2(d).replace(/\d/g, (x) => "۰۱۲۳۴۵۶۷۸۹"[+x])}`; };
const mkCode = (kind: IgKind, date: string, seq: number) => { const { m, d } = parseKey(date); return `${KIND[kind].ch}${pad2(m)}${pad2(d)}-${pad2(seq)}`; };
const chip = (st: IgStatus, client: boolean) => `<span class="shrink-0 rounded-full border px-3 py-1 text-[11px] font-bold ${ST_CLS[st]}">${(client ? ST_CLIENT : ST_FA)[st]}</span>`;
const tagChips = (it: IgItem) => it.tags.map((t) => `<span class="shrink-0 rounded-full border border-red-300/50 px-2.5 py-0.5 text-[10px] font-bold text-red-300">${TAG_FA[t]}</span>`).join("");
const head = (t: string, sub = "") => `<div class="mb-5"><h1 class="text-2xl font-black md:text-3xl">${t}</h1>${sub ? `<p class="mt-1 text-sm text-muted">${sub}</p>` : ""}</div>`;
const empty = (t: string) => `<p class="rounded-xl border border-dashed border-white/15 p-5 text-center text-sm text-muted">${t}</p>`;
const bar = (pct: number) => `<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div class="pn-grow h-full rounded-full bg-gradient-to-l from-gold to-amber" style="width:${Math.min(100, Math.round(pct))}%"></div></div>`;
const back = (act: string, label: string) => `<button data-act="${act}" class="mb-4 inline-flex items-center gap-2 text-sm text-muted transition hover:text-gold">‹ ${label}</button>`;
const topic = (it: IgItem) => { const m = it.title.split(/\s[—–-]\s/); const s = (m.length > 1 ? m.slice(1).join(" — ") : it.title).trim(); return s; };
const KIND_SHORT: Record<IgKind, string> = { reel: "ریلز", post: "پست", carousel: "کروسل", story: "استوری", motion: "موشن" };
/** One grey tick = sent, two green ticks = seen */
const stats0 = (): Stats => ({ views: 0, saves: 0, shares: 0, follows: 0 });

/* ---------- demo data ---------- */
export function igSeed(): IgData {
  const n = new Date(); const t = toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate());
  const at = (delta: number) => { const g = new Date(n.getFullYear(), n.getMonth(), n.getDate() + delta); const j = toJalali(g.getFullYear(), g.getMonth() + 1, g.getDate()); return keyOf(j.jy, j.jm, j.jd); };
  let seq = 0;
  const mk = (kind: IgKind, title: string, delta: number, st: IgStatus, stage: IgStage, extra: Partial<IgItem> = {}): IgItem => {
    seq++; const date = at(delta);
    const base: IgItem = {
      id: `i${seq}`, seq, code: mkCode(kind, date, seq), kind, title, date, st, stage, tags: [], script: "[متن سناریو]", shots: ["[شات ۱]", "[شات ۲]"], overlay: "[متن روی تصویر]",
      caption: "[کپشن]", hashtags: "[هشتگ‌ها]", files: [], versions: [{ n: 1, at: "هفته‌ی قبل", note: "نسخه‌ی اول" }], sent: null, rev: { script: 0, final: 0 }, over: false, extra: false, reqNote: "",
      thread: [], notes: [], hist: [{ at: "هفته‌ی قبل", who: "مجری", act: "ساخت محتوا", vis: false }], pub: null,
    };
    const it = { ...base, ...extra };
    if (st === "review") it.seen = false;
    if (st !== "draft" && !it.sent) it.sent = { stage, at: "هفته‌ی قبل", script: it.script, overlay: it.overlay, caption: it.caption, hashtags: it.hashtags, files: it.files.filter((f) => !f.removed) };
    return it;
  };
  const items: IgItem[] = [
    mk("reel", "ریلز ۱ — معرفی [کسب‌وکار]", -8, "published", "final", { files: [{ name: "reel-1-final.mp4", final: true }], pub: { url: "https://instagram.com/[لینک-پست]", at: "هفته‌ی قبل", s48: { views: 1200, saves: 34, shares: 18, follows: 9 }, s7: { views: 3100, saves: 72, shares: 40, follows: 21 } }, hist: [{ at: "هفته‌ی قبل", who: "مجری", act: "ارسال سناریو برای تأیید", vis: true }, { at: "هفته‌ی قبل", who: "کارفرما", act: "تأیید سناریو", vis: true }, { at: "هفته‌ی قبل", who: "مجری", act: "منتشر شد", vis: true }] }),
    mk("post", "پست ثابت ۱ — معرفی خدمات", -5, "published", "final", { files: [{ name: "post-1.png", final: true }], pub: { url: "https://instagram.com/[لینک-پست]", at: "چند روز قبل", s48: { views: 640, saves: 12, shares: 5, follows: 3 }, s7: stats0() }, hist: [{ at: "چند روز قبل", who: "مجری", act: "منتشر شد", vis: true }] }),
    mk("reel", "ریلز ۲ — پشت صحنه", 1, "ready", "final", { files: [{ name: "reel-2-final.mp4", final: true }], hist: [{ at: "دیروز", who: "کارفرما", act: "تأیید نسخه‌ی نهایی", vis: true }, { at: "دیروز", who: "مجری", act: "آماده‌ی انتشار", vis: true }], rev: { script: 0, final: 1 } }),
    mk("reel", "ریلز ۳ — [موضوع]", 2, "review", "final", { files: [{ name: "reel-3-v2.mp4", final: true }], rev: { script: 0, final: 0 }, hist: [{ at: "امروز", who: "مجری", act: "ارسال نسخه‌ی نهایی برای تأیید", vis: true }] }),
    mk("carousel", "کروسل ۱ — [۵ نکته‌ی تخصصی]", 3, "review", "script", { tags: ["special"], hist: [{ at: "امروز", who: "مجری", act: "ارسال سناریو برای تأیید", vis: true }] }),
    mk("story", "ست استوری ۱ — [موضوع]", 4, "revision", "script", { ss: false, rev: { script: 1, final: 0 }, reqNote: "[متن درخواست اصلاح کارفرما]", thread: [{ from: "client", who: "کارفرما", t: "[متن درخواست اصلاح کارفرما]", at: "امروز" }], hist: [{ at: "امروز", who: "کارفرما", act: "درخواست اصلاح سناریو (نوبت ۱)", vis: true }] }),
    mk("motion", "استوری موشن ۱", 6, "approved", "script", { hist: [{ at: "دیروز", who: "کارفرما", act: "تأیید سناریو", vis: true }] }),
    mk("reel", "ریلز ۴ — [پیشنهاد ویژه]", 9, "draft", "script", { tags: ["offer"] }),
    mk("post", "پست ثابت ۲ — [موضوع]", 11, "draft", "script"),
  ];
  const client: IgClient = {
    id: "c1", userId: "2222", name: "کارفرما نمونه", plan: "silver", months: 3, startDate: at(-12),
    ob: {
      startedAt: Date.now() - 3 * 86400000, done: false, enabled: true,
      answers: PREP_Q.map((q, i) => ({ q, a: i < 4 ? "[پاسخ کارفرما]" : "" })),
      check: CHECK.map((tt, i) => ({ id: `k${i}`, t: tt, done: i < 3 })),
      replies: [{ q: "[سؤال پرتکرار ۱]", a: "[پاسخ آماده ۱]" }, { q: "[سؤال پرتکرار ۲]", a: "[پاسخ آماده ۲]" }], repliesFinal: false,
    },
    strat: (() => { const d = newStratDoc("silver"); return { sec: Array.from({ length: 9 }, () => ({ st: "review" as Dec, fb: "" })), doc: d, st: "review" as StratSt, rev: 0, over: false, reqNote: "", seen: false, sent: { n: 1, at: "هفته‌ی قبل", doc: structuredClone(d) }, versions: [{ n: 1, at: "هفته‌ی قبل", doc: structuredClone(d), st: "ارسال برای تأیید" }] }; })(),
    items,
    shoots: [{ id: "s1", date: at(5), time: "۱۰:۰۰", place: "[محل کسب‌وکار کارفرما]", prep: "[آمادگی لازم: لباس، فضا، افراد]", shots: "[فهرست شات‌ها]", shown: true, done: false }],
    reports: [{ id: "r1", date: "هفته‌ی قبل", period: `${MONTHS[(t.jm + 10) % 12]} ${t.jm === 1 ? t.jy - 1 : t.jy}`, views: 4300, saves: 106, shares: 58, follows: 30, note: "[توضیح گزارش]", sent: true }],
    notes: [{ id: "n1", t: "[یادداشت داخلی روی کارفرما]", at: "هفته‌ی قبل", who: "مجری" }],
    internal: [{ from: "staff", who: "مجری دوم (فیلم‌بردار)", t: "[یادداشت داخلی بین مجری‌ها: هماهنگی جلسه‌ی فیلم‌برداری]", at: "دیروز" }],
  };
  items[2].thread.push({ from: "staff", who: "مجری", t: "نسخه‌ی نهایی آماده‌ی انتشار است.", at: "دیروز" });
  return { clients: [client] };
}
export const igSeedStaffNotes = () => [{ id: "sn1", t: "«ریلز ۳» برای تأیید کارفرما ارسال شد؛ منتظر پاسخ.", d: "امروز", read: false }, { id: "sn2", t: "کارفرما برای «ست استوری ۱» اصلاح خواست.", d: "امروز", read: false }];

/* ---------- queries ---------- */
const chks = (cl: IgClient) => cl.ob.check.filter((k) => !k.removed);
const live = (cl: IgClient) => cl.items.filter((i) => !i.removed);
const visible = (cl: IgClient) => live(cl).filter((i) => i.st !== "draft" && i.sent);
const clientOf = (c: IgCtx): IgClient | undefined => (c.role === "client" ? c.D.clients.find((x) => x.userId === c.userId) : c.D.clients.find((x) => x.id === c.S.cid));
const itemOf = (cl: IgClient | undefined, id: string) => cl?.items.find((i) => i.id === id && !i.removed);
const inMonth = (it: IgItem, y: number, m: number) => it.date.startsWith(`${y}-${m}-`);
function used(cl: IgClient, q: keyof typeof QUOTA_FA, y: number, m: number, clientView: boolean): number {
  if (q === "shoot") return cl.shoots.filter((s) => !s.removed && s.date.startsWith(`${y}-${m}-`) && (!clientView || s.shown)).length;
  return (clientView ? visible(cl) : live(cl)).filter((i) => KIND[i.kind].q === q && inMonth(i, y, m)).length;
}
function workdaysLeft(ob: IgClient["ob"]): number {
  if (ob.done) return 0;
  let passed = 0; const s = new Date(ob.startedAt); s.setHours(0, 0, 0, 0);
  for (let d = new Date(s.getTime() + 86400000); d.getTime() <= Date.now(); d = new Date(d.getTime() + 86400000)) if (d.getDay() !== 5) passed++;
  return Math.max(0, 5 - passed);
}
const unseenCal = (cl: IgClient) => awaiting(cl).filter((i) => i.seen === false || i.stk).length;
const unseenRep = (cl: IgClient) => cl.reports.filter((r) => !r.removed && r.sent && r.seen === false).length;
const unseenStrat = (cl: IgClient) => (cl.strat.st === "review" && (cl.strat.seen === false || cl.strat.stk) ? 1 : 0);
const unseenRep2 = (cl: IgClient) => (cl.ob.replies.some((r) => !r.removed && r.st === "review") && (cl.ob.repSeen === false || cl.ob.repStk) ? 1 : 0);
const staffBadges = (cl: IgClient) => { const rev = live(cl).filter((i) => i.st === "revision" && i.ss === false).length; return { strategy: cl.strat.sec.filter((x) => x.st === "rejected" && x.ss === false).length, replies: cl.ob.replies.filter((r) => !r.removed && r.st === "rejected" && r.ss === false).length, list: rev, cal: rev }; };
const markSeenS = (cl: IgClient, tab: string) => { if (tab === "strategy") cl.strat.sec.forEach((x) => { x.ss = true; }); if (tab === "replies") cl.ob.replies.forEach((r) => { r.ss = true; }); if (tab === "list" || tab === "cal") live(cl).forEach((i) => { if (i.st === "revision") i.ss = true; }); };
const markSeen = (cl: IgClient, tab: string) => { if (tab === "strategy") cl.strat.seen = true; if (tab === "reply") cl.ob.repSeen = true; if (tab === "cal") awaiting(cl).forEach((i) => { i.seen = true; }); if (tab === "rep") cl.reports.forEach((r) => { if (r.sent) r.seen = true; }); };
const awaiting = (cl: IgClient) => visible(cl).filter((i) => i.st === "review");
const canReady = (it: IgItem) => it.tags.length === 0 ? (it.st === "draft" || it.st === "approved") : (it.st === "approved" && it.stage === "final");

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
  let rev = 0, wait = 0, ready = 0, msgs = 0; const shoots: string[] = [];
  for (const cl of c.D.clients) {
    msgs += c.main.unread();
    for (const i of live(cl)) {
      if (i.st === "revision") { rev++; rows.push(act(cl, i, `اصلاح ${STAGE_FA[i.stage]}${i.over ? " · خارج از سقف پکیج" : ""}: ${esc(i.reqNote)}`)); }
      if (i.st === "review") wait++;
      if (i.st === "ready") ready++;
    }
    for (const s of cl.shoots.filter((x) => !x.removed && !x.done)) shoots.push(`<button data-act="igopen" data-cid="${cl.id}" data-tab="shoot" class="flex w-full items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-start text-sm transition hover:border-gold/50"><span><b>${esc(cl.name)}</b><span class="block text-xs text-muted">${dayName(s.date)} · ${esc(s.time)}</span></span><span class="text-gold">‹</span></button>`);
  }
  const tile = (n: number, l: string, tab = "") => `<button data-act="${tab === "chat" ? "igmsgs" : "igopen"}" ${tab && tab !== "chat" ? `data-tab="${tab}"` : ""} data-first="1" class="${box} min-w-0 text-start transition hover:border-gold/50"><p data-count="${n}" class="text-3xl font-black text-gold-light">${nf.format(n)}</p><p class="mt-1 text-sm text-muted">${l}</p></button>`;
  return head("کارتابل", "کارهای امروز شما در یک نگاه.") + `<div class="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-5 lg:grid-cols-4">${tile(rev, "اصلاح درخواست‌شده", "list")}${tile(wait, "منتظر تأیید کارفرما", "list")}${tile(ready, "آماده‌ی انتشار", "list")}${tile(msgs, "پیام خوانده‌نشده‌ی کارفرما", "chat")}</div>
  <div class="mt-4 grid gap-5 md:grid-cols-2"><div class="${box}"><h2 class="font-black">نیاز به اقدام شما</h2><div class="mt-3 grid gap-2">${rows.length ? rows.join("") : empty("همه‌چیز مرتب است.")}</div></div>
  <div class="${box}"><h2 class="font-black">فیلم‌برداری‌های پیش رو</h2><div class="mt-3 grid gap-2">${shoots.length ? shoots.join("") : empty("جلسه‌ای برنامه‌ریزی نشده است.")}</div></div></div>`;
}

export function igClients(c: IgCtx): string {
  const cl = c.D.clients.find((x) => x.id === c.S.cid);
  if (!cl) {
    const cards = c.D.clients.map((x) => {
      const w = awaiting(x).length, r = live(x).filter((i) => i.st === "revision").length, left = workdaysLeft(x.ob), done = chks(x).filter((k) => k.done).length;
      return `<button data-act="igopen" data-cid="${x.id}" class="${box} flex flex-col gap-3 text-start transition hover:-translate-y-0.5 hover:border-gold/50"><div class="flex items-center justify-between gap-3"><h2 class="text-lg font-black">${esc(x.name)}</h2><span class="rounded-full border border-gold/50 px-3 py-1 text-[11px] font-bold text-gold">${PLAN_FA[x.plan]}</span></div>
        <div class="flex flex-wrap gap-2 text-xs"><span class="rounded-full bg-white/[0.06] px-3 py-1">${nf.format(w)} منتظر تأیید کارفرما</span><span class="rounded-full bg-white/[0.06] px-3 py-1 ${r ? "text-amber" : ""}">${nf.format(r)} اصلاح</span>${c.main.unread() ? `<span class="rounded-full bg-gold px-3 py-1 font-bold text-midnight">${nf.format(c.main.unread())} پیام جدید</span>` : ""}</div>
        ${x.ob.done ? "" : `<div><p class="text-xs text-muted">راه‌اندازی: ${nf.format(done)} از ${nf.format(chks(x).length)} · ${nf.format(left)} روز کاری مانده</p>${bar((done / Math.max(1, chks(x).length)) * 100)}</div>`}</button>`;
    }).join("");
    return head("کارفرمایان من", "کارفرما را انتخاب کنید تا میز کارش باز شود.") + `<div class="grid gap-5">${cards || empty("کارفرمایی به شما واگذار نشده است.")}</div>`;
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
  const rows = list.map((k, i) => `<div data-sortrow="${k.id}" class="flex items-center gap-2 rounded-xl border px-3 py-2 transition ${k.done ? "border-emerald-400/40 bg-emerald-400/5" : "border-white/10 bg-white/[0.03]"}"><span data-grip aria-label="کشیدن برای جابه‌جایی" title="بکشید و رها کنید" class="flex h-8 w-6 shrink-0 cursor-grab touch-none select-none items-center justify-center text-lg leading-none text-muted active:cursor-grabbing">⠿</span><input type="checkbox" data-igp="ck:${k.id}" ${k.done ? "checked" : ""} aria-label="انجام شد" class="h-5 w-5 shrink-0 accent-[#e8c682]"><input data-igp="ckt:${k.id}" value="${esc(k.t)}" aria-label="عنوان مورد" class="min-w-0 flex-1 bg-transparent px-1 py-1.5 text-sm outline-none ${k.done ? "text-text" : "text-muted"}"><button data-act="igckmv" data-id="${k.id}" data-d="-1" ${i === 0 ? "disabled" : ""} class="${mv}" aria-label="بالا ببر">${ic("m18 15-6-6-6 6")}</button><button data-act="igckmv" data-id="${k.id}" data-d="1" ${i === list.length - 1 ? "disabled" : ""} class="${mv}" aria-label="پایین ببر">${ic("m6 9 6 6 6-6")}</button><button data-act="igckdel" data-id="${k.id}" class="${mv} hover:!border-red-400/60 hover:!text-red-300" aria-label="حذف">${ic("M18 6 6 18M6 6l12 12")}</button></div>`).join("");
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
const pilSum = (d: StratDoc) => d.pillars.reduce((n, p) => n + (Number(p.p) || 0), 0);
const rhWarn = (cl: IgClient, d: StratDoc) => (["reel", "post", "story", "motion"] as const).filter((k) => d.rhythm[k] * 4 > PLAN_Q[cl.plan][k]);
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
const blank = (s: string) => !s.trim() || /^\[[^\]]*\]$/.test(s.trim());
function secFilled(d: StratDoc, i: number): boolean {
  switch (i) {
    case 0: return !blank(d.goal);
    case 1: return d.goals.length > 0 && d.goals.every((g) => !blank(g.t));
    case 2: return d.personas.length > 0 && !blank(d.personas[0].d);
    case 3: return !blank(d.diff);
    case 4: return d.pillars.every((p) => !blank(p.n));
    case 5: return !blank(d.tone);
    case 6: return !blank(d.kw) && !blank(d.pname) && !blank(d.bio);
    case 7: return d.rhythm.reel + d.rhythm.post + d.rhythm.story + d.rhythm.motion > 0;
    case 8: return !blank(d.red);
  }
  return false;
}
const secVal = (d: StratDoc, i: number) => JSON.stringify([[d.goal], [d.goals], [d.personas], [d.diff], [d.pillars], [d.tone], [d.kw, d.pname, d.bio], [d.rhythm], [d.red]][i]);
/** colour of the number circle: empty / filled / waiting for the customer / approved (green) / rejected (red) */
const circ = (state: Dec | "filled" | "empty") => ({
  approved: "border-emerald-400 bg-emerald-400/20 text-emerald-300", rejected: "border-red-400 bg-red-400/15 text-red-300", review: "border-[#a89bff] bg-[#a89bff]/15 text-[#c9c1ff]",
  filled: "border-gold/70 bg-gold/15 text-gold", empty: "border-white/20 bg-transparent text-muted", idle: "border-white/20 bg-transparent text-muted",
})[state];
const decStaff = (s: { st?: Dec; fb?: string }) => s.st === "approved" ? `<p class="rounded-xl border border-emerald-400/40 bg-emerald-400/5 px-4 py-3 text-sm"><b class="text-emerald-400">کارفرما تأیید کرد ✓</b>${s.fb ? `<span class="mt-1 block text-muted">بازخورد: ${esc(s.fb)}</span>` : ""}</p>` : s.st === "rejected" ? `<p class="rounded-xl border border-red-300/50 bg-red-300/5 px-4 py-3 text-sm"><b class="text-red-300">کارفرما رد کرد</b><span class="mt-1 block">دلیل: ${esc(s.fb ?? "")}</span></p>` : s.st === "review" ? `<p class="rounded-xl border border-[#a89bff]/40 bg-[#a89bff]/10 px-4 py-2.5 text-xs text-[#d5cfff]">منتظر تصمیم کارفرما</p>` : "";
const decClient = (s: { st?: Dec; fb?: string }, key: string, ok: string, no: string, rej = false) => s.st === "review" ? (rej ? `<div class="rounded-xl border border-red-300/50 bg-red-300/5 p-4"><textarea data-igfb="${key}" rows="3" class="${field} resize-none" placeholder="دلیل رد (الزامی)" autofocus></textarea><div class="mt-3 flex flex-wrap gap-2"><button data-act="${no}" data-i="${key.split(":")[1]}" class="rounded-full bg-red-300 px-5 py-2.5 text-xs font-bold text-midnight transition hover:bg-red-200">ارسال درخواست اصلاح</button><button data-act="igreqcancel" class="${btn}">انصراف</button></div></div>` : `<div class="flex flex-wrap gap-2"><button data-act="${ok}" data-i="${key.split(":")[1]}" class="${btnGold}">تأیید</button><button data-act="${no}" data-i="${key.split(":")[1]}" class="${btn} hover:!border-red-300 hover:!bg-red-300 hover:!text-midnight">رد کردن</button></div>`) : s.st === "approved" ? `<p class="rounded-xl border border-emerald-400/40 bg-emerald-400/5 px-4 py-3 text-sm"><b class="text-emerald-400">تأیید کردید ✓</b>${s.fb ? `<span class="mt-1 block text-muted">بازخورد شما: ${esc(s.fb)}</span>` : ""}<button data-act="${ok.replace("ok", "chg")}" data-i="${key.split(":")[1]}" class="${mini} mt-3">تغییر تصمیم</button></p>` : s.st === "rejected" ? `<p class="rounded-xl border border-red-300/50 bg-red-300/5 px-4 py-3 text-sm"><b class="text-red-300">رد کردید</b><span class="mt-1 block">دلیل: ${esc(s.fb ?? "")}</span><span class="mt-1 block text-xs text-muted">مجری در حال اصلاح است.</span><button data-act="${ok.replace("ok", "chg")}" data-i="${key.split(":")[1]}" class="${mini} mt-3">تغییر تصمیم</button></p>` : "";
const appr = (a: { st?: Dec }[]) => a.filter((x) => x.st === "approved").length;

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
  const files = it.files.filter((f) => !f.removed).map((f) => { const idx = it.files.indexOf(f); return `<div class="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm"><span class="truncate">📄 ${esc(f.name)}</span><span class="flex shrink-0 items-center gap-2"><label class="flex cursor-pointer items-center gap-1 text-xs"><input type="checkbox" data-igp="fl:${it.id}:${idx}" ${f.final ? "checked" : ""} class="h-4 w-4 accent-[#e8c682]">نهایی</label><button data-act="igfldel" data-id="${it.id}" data-i="${idx}" class="${mini}">حذف</button></span></div>`; }).join("");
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
    "فایل‌ها و نسخه‌های کاری": `<div class="grid gap-2">${it.files.filter((f) => !f.removed).map((f) => `<p class="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-sm">📄 ${esc(f.name)}${f.final ? ' <span class="text-[11px] text-gold">نهایی</span>' : ""}</p>`).join("") || empty("فایلی نیست.")}</div><p class="mb-1 mt-4 text-xs font-bold text-muted">نسخه‌های کاری</p><div class="grid gap-1 text-xs">${it.versions.map((v) => `<p class="rounded-lg border border-white/[0.12] bg-black/25 px-3 py-1.5">نسخه ${nf.format(v.n)} · ${esc(v.at)} · ${esc(v.note)}</p>`).join("")}</div>`,
    "انتشار و آمار": it.pub ? `<div class="grid gap-3">${ro("لینک پست", it.pub.url)}<div class="grid grid-cols-2 gap-2 text-center text-sm"><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۴۸ ساعت</p><p>${nf.format(it.pub.s48.views)} بازدید · ${nf.format(it.pub.s48.saves)} ذخیره</p></div><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۷ روز</p><p>${nf.format(it.pub.s7.views)} بازدید · ${nf.format(it.pub.s7.saves)} ذخیره</p></div></div></div>` : "",
  };
  const secE = (t: string, b: string, extra = "") => (ed ? sec(t, b, extra) : sec(t, V[t] ?? b, extra));
  return back("igitemback", "بازگشت") + `<div class="mb-5 flex flex-wrap items-start justify-between gap-3"><div><p class="text-sm text-gold" dir="ltr">${esc(it.code)} · ${KIND[it.kind].fa}</p><h1 class="mt-1 text-2xl font-black md:text-3xl">${esc(it.title)}</h1><p class="mt-1 text-xs text-muted">${esc(cl.name)} · مرحله‌ی تأیید: ${STAGE_FA[it.stage]} · اصلاح‌ها: سناریو ${nf.format(it.rev.script)} از ${nf.format(FREE_REV)} · نهایی ${nf.format(it.rev.final)} از ${nf.format(FREE_REV)}${it.extra ? " · خارج از سقف سهمیه‌ی پکیج" : ""}</p></div><div class="flex flex-wrap items-center gap-2">${tagChips(it)}${chip(it.st, false)}<button data-act="igedit" class="${ed ? btnGold : btn}">${ed ? "پایان ویرایش" : "ویرایش"}</button><button data-act="igitemdel" data-id="${it.id}" class="${mini} hover:!border-red-400/60 hover:!text-red-300">حذف</button></div></div>
  ${it.st === "revision" ? `<p class="mb-4 rounded-xl border border-amber/40 bg-amber/10 px-4 py-3 text-sm">درخواست اصلاح کارفرما: ${esc(it.reqNote)}${it.over ? `<b class="mt-1 block text-red-300">خارج از سقف پکیج؛ مدیر اکانت هماهنگ می‌کند.</b>` : ""}</p>` : ""}
  <div class="grid gap-5 lg:grid-cols-2">
  ${secE("اطلاعات", `<div class="grid gap-3 sm:grid-cols-2"><label class="block text-xs font-bold text-muted">عنوان<input data-igp="it:${it.id}:title" value="${esc(it.title)}" class="${field} mt-1"></label><label class="block text-xs font-bold text-muted">تاریخ انتشار (شمسی)<input data-igp="date:${it.id}" value="${showDate(it.date)}" dir="ltr" class="${field} mt-1 text-end"></label></div><div class="mt-3 flex flex-wrap items-center gap-2"><span class="text-xs text-muted">برچسب:</span>${T("special")}${T("offer")}</div>`)}
  ${sec("گردش‌کار", `<div class="flex flex-wrap gap-2">${flow.join("") || `<span class="text-sm text-muted">${it.st === "review" ? "منتظر پاسخ کارفرما." : it.st === "ready" ? "آماده است؛ بعد از انتشار لینک را ثبت کنید." : it.st === "published" ? "منتشر شده است." : "—"}</span>`}</div>${gate}${pub}`)}
  ${secE("محتوا", `<label class="block text-xs font-bold text-muted">سناریو<textarea data-igp="it:${it.id}:script" rows="6" class="${field} mt-1 resize-none">${esc(it.script)}</textarea></label><p class="mb-1 mt-3 text-xs font-bold text-muted">شات‌لیست</p><div class="grid gap-2">${shots}</div><button data-act="igshotadd" data-id="${it.id}" class="${mini} mt-2">+ شات</button><label class="mt-3 block text-xs font-bold text-muted">متن روی تصویر<textarea data-igp="it:${it.id}:overlay" rows="2" class="${field} mt-1 resize-none">${esc(it.overlay)}</textarea></label><label class="mt-3 block text-xs font-bold text-muted">کپشن<textarea data-igp="it:${it.id}:caption" rows="4" class="${field} mt-1 resize-none">${esc(it.caption)}</textarea></label><label class="mt-3 block text-xs font-bold text-muted">هشتگ‌ها<textarea data-igp="it:${it.id}:hashtags" rows="2" dir="ltr" class="${field} mt-1 resize-none">${esc(it.hashtags)}</textarea></label>`, "lg:row-span-2")}
  ${secE("فایل‌ها و نسخه‌های کاری", `<div class="grid gap-2">${files || empty("فایلی نیست.")}</div><label class="${mini} mt-3 inline-block cursor-pointer">+ افزودن فایل (تا ۳ مگابایت)<input data-igfile="${it.id}" type="file" class="hidden"></label><p class="mb-1 mt-4 text-xs font-bold text-muted">نسخه‌های کاری (تدوین و طراحی)</p><div class="grid gap-1 text-xs">${it.versions.map((v) => `<p class="rounded-lg border border-white/[0.12] bg-black/25 px-3 py-1.5">نسخه ${nf.format(v.n)} · ${esc(v.at)} · ${esc(v.note)}</p>`).join("")}</div><div class="mt-2 flex gap-2"><input data-ignew="ver" placeholder="توضیح نسخه‌ی جدید" class="${field}"><button data-act="igveradd" data-id="${it.id}" class="${btn}">ثبت</button></div>`)}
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
  const pub = it.pub ? `<div class="rounded-xl bg-emerald-400/5 p-4"><h3 class="font-black text-emerald-400">منتشر شد</h3><p class="mt-2 break-all text-sm"><a class="text-gold underline" href="${esc(it.pub.url)}" target="_blank" rel="noopener noreferrer" dir="ltr">${esc(it.pub.url)}</a></p><div class="mt-3 grid grid-cols-2 gap-2 text-center text-sm"><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۴۸ ساعت</p><p>${nf.format(it.pub.s48.views)} بازدید · ${nf.format(it.pub.s48.saves)} ذخیره</p></div><div class="rounded-lg border border-white/[0.12] bg-black/25 p-2"><p class="text-[11px] text-muted">۷ روز</p><p>${nf.format(it.pub.s7.views)} بازدید · ${nf.format(it.pub.s7.saves)} ذخیره</p></div></div></div>` : "";
  return `${rev}${decide}<div class="grid gap-5"><p class="text-xs font-bold text-gold">${STAGE_FA[s.stage]} (نسخه‌ی ارسال‌شده)</p>${line("سناریو", s.script)}${line("متن روی تصویر", s.overlay)}${line("کپشن", s.caption)}${line("هشتگ‌ها", s.hashtags)}${files.length ? `<div><p class="text-xs font-bold text-muted">فایل‌ها</p><div class="mt-1 grid gap-1">${files.map((f) => `<p class="rounded-lg border border-white/[0.12] bg-black/25 px-3 py-2 text-sm">📄 ${esc(f.name)}${f.final ? ' <span class="text-[11px] text-gold">نهایی</span>' : ""}</p>`).join("")}</div></div>` : ""}</div>${pub}<div><p class="mb-2 text-xs font-bold text-muted">روند این محتوا</p>${histHtml(it, true)}</div>`;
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
  if (!cl) return head("اینستاگرام") + empty("پکیج اینستاگرام فعال ندارید.") + `<button data-act="order" data-id="پکیج اینستاگرام" class="${btn} mt-4">سفارش پکیج اینستاگرام</button>`;
  const tabs: [string, string][] = [...(cl.ob.enabled ? [["setup", "راه‌اندازی"] as [string, string]] : []), ["strategy", "استراتژی"], ["cal", "تقویم محتوایی"], ["rep", "گزارش‌ها"], ["reply", "پاسخ‌های آماده"], ["pack", "جزئیات پکیج"]];
  const cur = tabs.some(([k]) => k === c.S.ctab) ? c.S.ctab : tabs[0][0];
  let body = "";
  if (cur === "setup") {
    const done = chks(cl).filter((k) => k.done).length;
    body = `<div class="grid gap-5 "><div class="${box}"><div class="flex items-center justify-between gap-2"><h2 class="font-black">چک‌لیست راه‌اندازی</h2><span class="text-xs text-muted">${nf.format(done)} از ${nf.format(chks(cl).length)} · ${nf.format(workdaysLeft(cl.ob))} روز کاری مانده</span></div>${bar((done / chks(cl).length) * 100)}<div class="mt-3 grid gap-2">${chks(cl).map((k) => `<p class="flex items-center gap-3 rounded-xl border px-4 py-3 text-sm ${k.done ? "border-emerald-400/40 bg-emerald-400/5" : "border-white/10"}"><span class="${k.done ? "text-emerald-400" : "text-muted"}">${k.done ? "✓" : "○"}</span>${esc(k.t)}</p>`).join("")}</div></div>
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
  if (cur === "cal" || cur === "rep" || cur === "strategy" || cur === "reply") { markSeen(cl, cur); c.save(); }
  const badges = { cal: unseenCal(cl), rep: unseenRep(cl), strategy: unseenStrat(cl), reply: unseenRep2(cl) };
  return head("اینستاگرام", `${PLAN_FA[cl.plan]} · ${nf.format(cl.months)} ماهه`) + tabsBar(tabs, cur, "igctab", badges) + body;
}

/* ============================ ACTIONS ============================ */
/** After a change the executor decides: notify the customer or not, with an optional note. */
function ask(c: IgCtx, text: string, link: string) { c.S.pop = { t: text, link, dec: /^(strategy|reply)\|$|^cal\|.+/.test(link) }; }
/** Is the thing a notification points to still waiting for the customer's decision? */
export function igPending(c: IgCtx, link: string): boolean {
  const cl = clientOf(c); if (!cl) return false; const [tab, item = ""] = link.split("|");
  if (tab === "strategy") return cl.strat.sec.some((x) => x.st === "review");
  if (tab === "reply") return cl.ob.replies.some((r) => !r.removed && r.st === "review");
  if (tab === "cal" && item) return itemOf(cl, item)?.st === "review";
  return false;
}
export function igPopup(c: IgCtx): string {
  const p = c.S.pop; if (c.role !== "staff" || !p) return "";
  return `<div class="fixed inset-0 z-[80] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="اعلان برای کارفرما"><div class="${box} w-full max-w-md !bg-[#12163f] !p-6"><h2 class="text-lg font-black">اعلان برای کارفرما</h2><p class="mt-2 text-sm leading-7">${esc(p.t)}</p><p class="mt-1 text-xs text-muted">برای کارفرما اعلان فرستاده شود؟ اگر بله، با کلیک روی اعلان مستقیم به همین مورد می‌رود.</p>${p.dec ? `<fieldset class="mt-4 grid gap-2 text-sm"><legend class="mb-1 text-xs font-bold text-muted">نوع اعلان</legend><label class="flex cursor-pointer items-start gap-2 rounded-xl border border-white/15 p-3 has-[:checked]:border-gold has-[:checked]:bg-gold/10"><input type="radio" name="igpopk" value="normal" checked class="mt-1 accent-[#e8c682]"><span><b>اعلان معمولی</b><span class="block text-xs text-muted">فقط کارفرما را به همان مورد هدایت می‌کند و با دیدن یا باز کردنش می‌رود.</span></span></label><label class="flex cursor-pointer items-start gap-2 rounded-xl border border-white/15 p-3 has-[:checked]:border-gold has-[:checked]:bg-gold/10"><input type="radio" name="igpopk" value="sticky" class="mt-1 accent-[#e8c682]"><span><b>اعلان ماندگار</b><span class="block text-xs text-muted">تا کارفرما تعیین تکلیف نکند (تأیید یا رد) از منو و اعلان‌ها نمی‌رود.</span></span></label></fieldset>` : ""}<label class="mt-4 block text-xs font-bold text-muted">یادداشت (اختیاری؛ همراه اعلان دیده می‌شود)<textarea data-igpopnote rows="3" class="${field} mt-1 resize-none" placeholder="در صورت لزوم بنویسید…"></textarea></label><div class="mt-5 flex flex-wrap gap-2"><button data-act="igpopsend" class="${btnGold}">ارسال اعلان</button><button data-act="igpopskip" class="${btn}">بدون اعلان</button></div></div></div>`;
}
/** Jump to the place a notification points to ("tab|item"). */
export function igLink(c: IgCtx, link: string): void {
  const [tab, item = ""] = link.split("|"); const S = c.S; S.item = item; S.day = 0; S.reqFor = "";
  if (c.role === "staff") { S.cid = c.D.clients[0]?.id ?? ""; S.tab = tab; if (c.D.clients[0]) markSeenS(c.D.clients[0], tab); const xi = c.D.clients[0] && itemOf(c.D.clients[0], item); if (xi) xi.ss = true; c.save(); c.go("clients"); return; }
  S.ctab = tab; const cl = clientOf(c);
  if (tab === "cal" && cl) { const x = itemOf(cl, item); if (x) { const d = parseKey(x.date); S.cy = d.y; S.cm = d.m; S.day = d.d; } }
  if (cl) markSeen(cl, tab); c.go("ig");
}
function addHist(c: IgCtx, it: IgItem, act: string, vis = true) { it.hist.push({ at: stamp(), who: c.role === "staff" ? "مجری" : "کارفرما", act, vis }); c.audit(act, it.code); }
function sendMsg(c: IgCtx, cl: IgClient, key: string, text: string, file?: string) {
  const [kind, cid, iid] = key.split(":"); void cid;
  const m: IgMsg = { from: c.role, who: c.role === "staff" ? c.name : "کارفرما", t: text, at: nowT(), file };
  if (kind === "int") { cl.internal.push({ ...m, from: "staff" }); c.audit("پیام داخلی مجری‌ها", cl.name); }
  else if (kind === "cli") { c.main.send(text, file); c.notify(c.role === "staff" ? "client" : "staff", c.role === "staff" ? "پیام جدید از مجری" : `پیام جدید از ${cl.name}`); }
  else if (kind === "it") { const it = cl.items.find((x) => x.id === iid); if (!it) return; it.thread.push(m); c.notify(c.role === "staff" ? "client" : "staff", `پیام جدید روی «${it.code}»`); }
  c.drafts[key] = ""; c.save();
}
function fly(c: IgCtx, src: DOMRect | undefined) {
  const boxEl = c.root.querySelector<HTMLElement>("[data-igmsgs]"); if (boxEl) boxEl.scrollTop = boxEl.scrollHeight;
  const bubble = boxEl?.lastElementChild?.firstElementChild as HTMLElement | null | undefined;
  if (!src || !bubble || window.matchMedia("(prefers-reduced-motion: reduce)").matches || typeof bubble.animate !== "function") return;
  const to = bubble.getBoundingClientRect(); const dx = src.right - to.right, dy = src.bottom - to.bottom;
  const g = bubble.cloneNode(true) as HTMLElement;
  Object.assign(g.style, { position: "fixed", left: `${to.left}px`, top: `${to.top}px`, width: `${to.width}px`, height: `${to.height}px`, margin: "0", zIndex: "90", pointerEvents: "none", maxWidth: "none", transformOrigin: "100% 100%" });
  document.body.appendChild(g); bubble.style.opacity = "0";
  const a = g.animate([{ transform: `translate(${dx}px, ${dy}px) scale(0.86)`, opacity: 0 }, { transform: "translate(0,0) scale(1.02)", opacity: 1, offset: 0.72 }, { transform: "translate(0,0) scale(1)", opacity: 1 }], { duration: 440, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  const done = () => { bubble.style.opacity = ""; g.remove(); }; a.onfinish = done; a.oncancel = done;
}
const val = (c: IgCtx, sel: string) => (c.root.querySelector(sel) as HTMLInputElement | HTMLTextAreaElement | null)?.value.trim() ?? "";
const MAX = 3 * 1024 * 1024;

/** Click handler. Returns true when the click was an Instagram action. */
export function igClick(c: IgCtx, el: HTMLElement): boolean {
  const a = el.dataset.act ?? ""; if (!a.startsWith("ig")) return false;
  const id = el.dataset.id ?? ""; const S = c.S;
  const cl = clientOf(c); const it = cl ? itemOf(cl, id || S.item) : undefined;
  const done = (save = true) => { if (save) c.save(); c.render(); };
  switch (a) {
    case "igopen": { // staff deep link: client (+item or tab)
      S.ed = false; S.cid = el.dataset.cid ?? c.D.clients[0]?.id ?? ""; S.item = el.dataset.id ?? ""; S.tab = el.dataset.tab ?? "sum"; { const x = c.D.clients.find((y) => y.id === S.cid); if (x) { markSeenS(x, S.tab); const i = itemOf(x, S.item); if (i) i.ss = true; } } c.save(); c.go("clients"); return true; }
    case "igback": S.cid = ""; S.item = ""; done(false); return true;
    case "igtab": S.tab = id; S.item = ""; S.day = 0; if (cl && c.role === "staff") markSeenS(cl, id); done(c.role === "staff"); return true;
    case "igmsgs": c.go("messages"); return true;
    case "igctab": S.ctab = id; S.item = ""; S.day = 0; if (cl) markSeen(cl, id); done(); return true;
    case "igcal": { let m = S.cm + Number(el.dataset.d), y = S.cy; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; } S.cm = m; S.cy = y; S.day = 0; S.item = ""; done(false); return true; }
    case "igday": S.day = S.day === Number(el.dataset.d) ? 0 : Number(el.dataset.d); S.item = ""; S.reqFor = ""; done(false); return true;
    case "igedit": S.ed = !S.ed; done(false); return true;
    case "igitem": S.ed = false; S.item = id; if (it && c.role === "staff") { it.ss = true; c.save(); } window.scrollTo(0, 0); done(false); return true;
    case "igcopen": { const x = itemOf(cl, id); if (x) { const p = parseKey(x.date); S.cy = p.y; S.cm = p.m; S.day = p.d; } S.item = id; S.ctab = "cal"; if (cl) markSeen(cl, "cal"); c.go("ig"); return true; }
    case "igacc": { // shutter: one open at a time, glides open/closed without re-rendering
      const open = S.item !== id; S.item = open ? id : ""; if (!open) S.reqFor = "";
      c.root.querySelectorAll<HTMLElement>("[data-act=igacc]").forEach((b) => { const on = open && b.dataset.id === id; b.setAttribute("aria-expanded", String(on)); const pn = c.root.querySelector<HTMLElement>(`#acc-${CSS.escape(b.dataset.id ?? "")}`); pn?.toggleAttribute("data-open", on); pn?.toggleAttribute("inert", !on); b.lastElementChild?.classList.toggle("rotate-45", on); b.parentElement?.classList.toggle("border-gold/50", on); b.parentElement?.classList.toggle("border-white/10", !on); });
      return true; }
    case "igjump": { // dashboard → a tab of the Instagram section
      S.ctab = el.dataset.tab ?? "strategy"; S.item = "";
      if (S.ctab === "cal") { const n = new Date(), j = toJalali(n.getFullYear(), n.getMonth() + 1, n.getDate()); S.cy = j.jy; S.cm = j.jm; S.day = j.jd; }
      if (cl) markSeen(cl, S.ctab); c.go("ig"); return true; }
    case "igitemback": S.ed = false; S.item = ""; S.reqFor = ""; done(false); return true;
    case "igfilter": S.filter = id; done(false); return true;
    case "igtrash": S.trash = !S.trash; done(false); return true;
      }
  if (!cl) return true;
  if (c.role === "staff") {
    switch (a) {
      case "igadd": {
        if (!S.day) return true; const kind = (val(c, "[data-ignew=kind]") || "reel") as IgKind; const title = val(c, "[data-ignew=title]");
        if (!title) { c.toast("موضوع محتوا را بنویسید."); return true; }
        const date = keyOf(S.cy, S.cm, S.day); const seq = Math.max(0, ...cl.items.map((i) => i.seq)) + 1; const q = KIND[kind].q;
        const extra = used(cl, q, S.cy, S.cm, false) >= PLAN_Q[cl.plan][q];
        const n: IgItem = { id: uid("i"), seq, code: mkCode(kind, date, seq), kind, title, date, st: "draft", stage: "script", tags: [], script: "", shots: [], overlay: "", caption: "", hashtags: "", files: [], versions: [{ n: 1, at: stamp(), note: "نسخه‌ی اول" }], sent: null, rev: { script: 0, final: 0 }, seen: true, over: false, extra, reqNote: "", thread: [], notes: [], hist: [], pub: null };
        addHist(c, n, "ساخت محتوا", false); cl.items.push(n); S.item = n.id; S.ed = true; c.toast(extra ? "افزوده شد؛ این مورد خارج از سقف پکیج است." : "محتوا افزوده شد."); done(); return true; }
      case "igsendreview": case "igsendfinal": {
        if (!it) return true; const stage: IgStage = a === "igsendfinal" ? "final" : it.stage;
        it.stage = stage; it.st = "review"; it.seen = false; it.sent = { stage, at: stamp(), script: it.script, overlay: it.overlay, caption: it.caption, hashtags: it.hashtags, files: cl.items.find((x) => x.id === it.id)!.files.filter((f) => !f.removed).map((f) => ({ ...f })) };
        addHist(c, it, `ارسال ${STAGE_FA[stage]} برای تأیید`); ask(c, `«${it.code}» برای تأیید کارفرما ارسال شد (${STAGE_FA[stage]}).`, `cal|${it.id}`); c.toast("برای کارفرما ارسال شد."); done(); return true; }
      case "igwithdraw": if (it) { it.st = "draft"; addHist(c, it, "پس‌گرفتن از کارفرما", false); ask(c, `«${it.code}» از کارفرما پس گرفته شد.`, "cal|"); done(); } return true;
      case "igready": if (it) { if (!canReady(it)) { c.toast("این محتوا برچسب دارد و باید نسخه‌ی نهایی‌اش را کارفرما تأیید کند."); return true; } it.st = "ready"; addHist(c, it, "آماده‌ی انتشار"); ask(c, `«${it.code}» آماده‌ی انتشار شد.`, `cal|${it.id}`); done(); } return true;
      case "igpublish": if (it) { it.st = "published"; it.pub = { url: val(c, "[data-ignew=url]") || "[لینک پست]", at: stamp(), s48: stats0(), s7: stats0() }; addHist(c, it, "منتشر شد"); ask(c, `«${it.code}» منتشر شد.`, `cal|${it.id}`); done(); } return true;
      case "igtag": if (it) { const k = el.dataset.k as "special" | "offer"; it.tags = it.tags.includes(k) ? it.tags.filter((t) => t !== k) : [...it.tags, k]; addHist(c, it, `برچسب «${TAG_FA[k]}» ${it.tags.includes(k) ? "افزوده شد" : "برداشته شد"}`, false); done(); } return true;
      case "igshotadd": if (it) { it.shots.push(""); done(); } return true;
      case "igshotdel": if (it) { it.shots.splice(Number(el.dataset.i), 1); done(); } return true;
      case "igfldel": if (it) { const f = it.files[Number(el.dataset.i)]; if (f) { f.removed = true; addHist(c, it, `حذف نرم فایل «${f.name}»`, false); done(); } } return true;
      case "igveradd": if (it) { it.versions.push({ n: it.versions.length + 1, at: stamp(), note: val(c, "[data-ignew=ver]") || "نسخه‌ی جدید" }); addHist(c, it, "ثبت نسخه‌ی کاری", false); done(); } return true;
      case "igitemdel": if (it) { it.removed = true; S.item = ""; addHist(c, it, "حذف نرم محتوا", false); c.toast("حذف شد؛ از «حذف‌شده‌ها» قابل بازگردانی است."); if (it.sent) ask(c, `«${it.code}» از تقویم حذف شد.`, "cal|"); done(); } return true;
      case "igrestore": { const x = cl.items.find((i) => i.id === id); if (x) { x.removed = false; addHist(c, x, "بازگردانی محتوا", false); done(); } return true; }
      case "ignoteadd": if (it) { const t = val(c, `[data-ignote="${it.id}"]`); if (!t) return true; it.notes.push({ id: uid("n"), t, at: stamp(), who: c.name }); c.audit("یادداشت داخلی روی محتوا", it.code); done(); } return true;
      case "ignotedel": if (it) { const n = it.notes.find((x) => x.id === el.dataset.nid); if (n) { n.removed = true; done(); } } return true;
      case "igrepadd": cl.ob.replies.push({ q: "", a: "" }); done(); return true;
      case "igrepdel": { const r = cl.ob.replies[Number(id)]; if (r) { r.removed = true; c.audit("حذف نرم پاسخ آماده", cl.name); done(); } return true; }
      case "igpopsend": { const p = S.pop; if (p) { const note = val(c, "[data-igpopnote]"); const stk = p.dec && c.root.querySelector<HTMLInputElement>("[name=igpopk]:checked")?.value === "sticky";
        if (stk) { const [tb, ti = ""] = p.link.split("|"); if (tb === "strategy") cl.strat.stk = true; else if (tb === "reply") cl.ob.repStk = true; else { const x = itemOf(cl, ti); if (x) x.stk = true; } }
        c.notify("client", note ? `${p.t} — یادداشت مجری: ${note}` : p.t, p.link, stk); c.toast(stk ? "اعلان ماندگار ارسال شد." : "اعلان برای کارفرما ارسال شد."); } S.pop = null; done(); return true; }
      case "igpopskip": S.pop = null; c.toast("اعلانی ارسال نشد."); done(false); return true;
      case "igstratsend": {
        const s = cl.strat; const prev = s.sent?.doc; let n = 0;
        for (let i = 0; i < 9; i++) { if (s.sec[i].st === "approved" && prev && secVal(prev, i) === secVal(s.doc, i)) continue; s.sec[i] = { st: "review", fb: "" }; n++; }
        if (!n) { c.toast("تغییری نسبت به نسخه‌ی تأییدشده نیست."); return true; }
        const v = s.versions.length + 1; if (s.st === "approved") s.rev = 0;
        s.sent = { n: v, at: stamp(), doc: structuredClone(s.doc) }; s.versions.push({ n: v, at: s.sent.at, doc: structuredClone(s.doc), st: `ارسال برای تأیید (${nf.format(n)} بخش)` }); s.st = "review"; s.seen = false; s.over = false;
        c.audit(`ارسال استراتژی (نسخه ${v}) برای کارفرما`, cl.name); ask(c, `استراتژی محتوایی (نسخه ${nf.format(v)}، ${nf.format(n)} بخش) برای تأیید کارفرما ارسال شد.`, "strategy|"); done(); return true; }
      case "igrepsend": {
        let n = 0; cl.ob.replies.forEach((r) => { if (r.removed || blank(r.q) || blank(r.a)) return; if (r.st === "approved" && r.sq === r.q && r.sa === r.a) return; r.st = "review"; r.sq = r.q; r.sa = r.a; r.fb = ""; n++; });
        if (!n) { c.toast("پاسخ تازه‌ای برای ارسال نیست (پاسخ‌ها باید سؤال و جواب واقعی داشته باشند)."); return true; }
        cl.ob.repSeen = false; c.audit(`ارسال ${n} پاسخ آماده برای کارفرما`, cl.name); ask(c, `${nf.format(n)} پاسخ آماده برای تأیید کارفرما ارسال شد.`, "reply|"); done(); return true; }
      case "igckdrop": { const l = chks(cl); const i = l.findIndex((x) => x.id === id), j = Number(el.dataset.to); if (i < 0 || j < 0 || j >= l.length || i === j) return true; const [m] = l.splice(i, 1); l.splice(j, 0, m); cl.ob.check = [...l, ...cl.ob.check.filter((x) => x.removed)]; c.audit("تغییر ترتیب چک‌لیست راه‌اندازی", cl.name); ask(c, "ترتیب چک‌لیست راه‌اندازی تغییر کرد.", "setup|"); done(); return true; }
      case "igsgadd": { const d = cl.strat.doc, k = el.dataset.k; if (k === "goals") d.goals.push({ t: "", m: "", n: "" }); else if (k === "pers" && d.personas.length < 2) d.personas.push({ d: "", q: "" }); else if (k === "pil" && d.pillars.length < 5) d.pillars.push({ n: "", d: "", p: 0 }); done(); return true; }
      case "igsgdel": { const d = cl.strat.doc, k = el.dataset.k, i = Number(el.dataset.i); if (k === "goals") d.goals.splice(i, 1); else if (k === "pers" && d.personas.length > 1) d.personas.splice(i, 1); else if (k === "pil" && d.pillars.length > 3) d.pillars.splice(i, 1); done(); return true; }
      case "igckadd": { const tt = val(c, "[data-ignew=ck]"); if (!tt) { c.toast("عنوان مورد را بنویسید."); return true; } cl.ob.check.push({ id: uid("k"), t: tt, done: false, removed: false }); cl.ob.done = false; c.audit("افزودن مورد چک‌لیست راه‌اندازی", cl.name); ask(c, `مورد «${tt}» به چک‌لیست راه‌اندازی افزوده شد.`, "setup|"); done(); return true; }
      case "igckdel": { const k = cl.ob.check.find((x) => x.id === id); if (k) { k.removed = true; c.audit(`حذف نرم مورد چک‌لیست: «${k.t}»`, cl.name); cl.ob.done = chks(cl).length > 0 && chks(cl).every((x) => x.done); ask(c, `مورد «${k.t}» از چک‌لیست راه‌اندازی حذف شد.`, "setup|"); done(); } return true; }
      case "igckmv": { const l = chks(cl); const i = l.findIndex((x) => x.id === id), j = i + Number(el.dataset.d); if (i < 0 || j < 0 || j >= l.length) return true; const ia = cl.ob.check.indexOf(l[i]), ja = cl.ob.check.indexOf(l[j]); [cl.ob.check[ia], cl.ob.check[ja]] = [cl.ob.check[ja], cl.ob.check[ia]]; c.audit("تغییر ترتیب چک‌لیست راه‌اندازی", cl.name); ask(c, "ترتیب چک‌لیست راه‌اندازی تغییر کرد.", "setup|"); done(); return true; }
      case "igshadd": { const t = new Date(); const j = toJalali(t.getFullYear(), t.getMonth() + 1, t.getDate()); cl.shoots.push({ id: uid("s"), date: keyOf(j.jy, j.jm, j.jd), time: "۱۰:۰۰", place: "[محل]", prep: "", shots: "", shown: false, done: false }); c.audit("افزودن جلسه‌ی فیلم‌برداری", cl.name); done(); return true; }
      case "igshdel": { const s = cl.shoots.find((x) => x.id === id); if (s) { s.removed = true; c.audit("حذف نرم جلسه‌ی فیلم‌برداری", cl.name); done(); } return true; }
      case "igrptadd": { const t = toJalali(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate()); cl.reports.push({ id: uid("r"), date: stamp(), period: `${MONTHS[t.jm - 1]} ${nf.format(t.jy).replace(/٬/g, "")}`, views: 0, saves: 0, shares: 0, follows: 0, note: "", sent: false }); done(); return true; }
      case "igrptsend": { const r = cl.reports.find((x) => x.id === id); if (r) { r.sent = !r.sent; if (r.sent) r.seen = false; c.audit(r.sent ? "ارسال گزارش برای کارفرما" : "پس‌گرفتن گزارش", r.period); if (r.sent) ask(c, `گزارش «${r.period}» برای کارفرما ارسال شد.`, `rep|r:${r.id}`); done(); } return true; }
      case "igrptdel": { const r = cl.reports.find((x) => x.id === id); if (r) { r.removed = true; c.audit("حذف نرم گزارش", r.period); done(); } return true; }
    }
  } else {
    switch (a) {
      case "igapprove": if (it && it.st === "review" && it.sent) { it.st = "approved"; it.stage = it.sent.stage; addHist(c, it, `تأیید ${STAGE_FA[it.stage]}`); c.notify("staff", `کارفرما «${it.code}» را تأیید کرد (${STAGE_FA[it.stage]}).`); c.toast("تأیید شد."); done(); } return true;
      case "igsgok": case "igsgno": {
        const s = cl.strat, i = Number(el.dataset.i), sc = s.sec[i]; if (!sc || sc.st !== "review") return true; const fb = val(c, `[data-igfb="sg:${i}"]`);
        if (a === "igsgno") { if (S.reqFor !== `sg:${i}`) { S.reqFor = `sg:${i}`; done(false); return true; } if (!fb) { c.toast("برای رد کردن، دلیل را بنویسید."); return true; } } S.reqFor = "";
        sc.st = a === "igsgok" ? "approved" : "rejected"; sc.fb = fb; sc.ss = false;
        c.audit(`${a === "igsgok" ? "تأیید" : "رد"} بخش «${SG_TITLE[i]}» استراتژی`, cl.name); c.notify("staff", `کارفرما بخش «${SG_TITLE[i]}» استراتژی را ${a === "igsgok" ? "تأیید کرد" : "رد کرد"}${fb ? `: ${fb}` : ""}`, `strategy|sg${i + 1}`);
        if (!s.sec.some((x) => x.st === "review")) {
          if (s.sec.some((x) => x.st === "rejected")) { s.st = "revision"; s.rev++; s.over = s.rev > FREE_REV; if (s.over) c.notify("ceo", "اصلاح استراتژی خارج از سقف پکیج"); } else { s.st = "approved"; c.notify("staff", "کارفرما کل استراتژی را تأیید کرد.", "strategy|"); }
          const v = s.versions[s.versions.length - 1]; if (v) v.st = `${nf.format(appr(s.sec))} از ۹ بخش تأیید شد`;
        }
        c.toast(a === "igsgok" ? "تأیید شد." : "رد شد؛ مجری مطلع می‌شود."); done(); return true; }
      case "igsgchg": {
        const s = cl.strat, i = Number(el.dataset.i), sc = s.sec[i]; if (!sc || (sc.st !== "approved" && sc.st !== "rejected")) return true;
        if (s.st === "revision") { s.rev = Math.max(0, s.rev - 1); s.over = s.rev > FREE_REV; } sc.st = "review"; sc.fb = ""; sc.ss = true; s.st = "review"; S.reqFor = "";
        c.audit(`تغییر تصمیم بخش «${SG_TITLE[i]}» استراتژی`, cl.name); c.notify("staff", `کارفرما در حال بازبینی تصمیم بخش «${SG_TITLE[i]}» است.`, `strategy|sg${i + 1}`); c.toast("دوباره می‌توانید تصمیم بگیرید."); done(); return true; }
      case "igrepchg": {
        const i = Number(el.dataset.i), r = cl.ob.replies[i]; if (!r || (r.st !== "approved" && r.st !== "rejected")) return true;
        r.st = "review"; r.fb = ""; r.ss = true; S.reqFor = ""; c.audit("تغییر تصمیم پاسخ آماده", cl.name); c.notify("staff", `کارفرما در حال بازبینی تصمیم پاسخ «${r.sq}» است.`, "replies|"); c.toast("دوباره می‌توانید تصمیم بگیرید."); done(); return true; }
      case "igrepok": case "igrepno": {
        const i = Number(el.dataset.i), r = cl.ob.replies[i]; if (!r || r.st !== "review") return true; const fb = val(c, `[data-igfb="rp:${i}"]`);
        if (a === "igrepno") { if (S.reqFor !== `rp:${i}`) { S.reqFor = `rp:${i}`; done(false); return true; } if (!fb) { c.toast("برای رد کردن، دلیل را بنویسید."); return true; } } S.reqFor = "";
        r.st = a === "igrepok" ? "approved" : "rejected"; r.fb = fb; r.ss = false; c.audit(`${a === "igrepok" ? "تأیید" : "رد"} پاسخ آماده`, cl.name);
        c.notify("staff", `کارفرما پاسخ آماده‌ی «${r.sq}» را ${a === "igrepok" ? "تأیید کرد" : "رد کرد"}${fb ? `: ${fb}` : ""}`, "replies|"); c.toast(a === "igrepok" ? "تأیید شد." : "رد شد؛ مجری مطلع می‌شود."); done(); return true; }
      case "igreq": S.reqFor = id; done(false); return true;
      case "igreqcancel": S.reqFor = ""; done(false); return true;
      case "igreqsend": {
        if (!it || !it.sent) return true; const note = val(c, "[data-igreq]"); if (!note) { c.toast("توضیح اصلاح را بنویسید."); return true; }
        const stage = it.sent.stage; it.rev[stage]++; it.over = it.rev[stage] > FREE_REV; it.st = "revision"; it.ss = false; it.reqNote = note; S.reqFor = "";
        it.thread.push({ from: "client", who: "کارفرما", t: `درخواست اصلاح (${STAGE_FA[stage]}، نوبت ${nf.format(it.rev[stage])}): ${note}`, at: nowT() });
        if (it.over) it.thread.push({ from: "staff", who: "سیستم", t: "این اصلاح خارج از سقف پکیج است؛ مدیر اکانت هماهنگ می‌کند.", at: nowT() });
        addHist(c, it, `درخواست اصلاح ${STAGE_FA[stage]} (نوبت ${nf.format(it.rev[stage])})${it.over ? " · خارج از سقف پکیج" : ""}`);
        c.notify("staff", `درخواست اصلاح برای «${it.code}»${it.over ? " (خارج از سقف پکیج)" : ""}`); if (it.over) c.notify("ceo", `اصلاح خارج از سقف پکیج: «${it.code}»`);
        c.toast(it.over ? "ثبت شد؛ این نوبت خارج از سقف پکیج است و مدیر اکانت هماهنگ می‌کند." : "درخواست اصلاح ثبت شد."); done(); return true; }
    }
  }
  if (a === "igsend") {
    const key = id; const ta = c.root.querySelector<HTMLTextAreaElement>(`[data-igchat="${CSS.escape(key)}"]`); const text = ta?.value.trim() ?? ""; if (!text) return true;
    const src = ta?.getBoundingClientRect(); sendMsg(c, cl, key, text); c.render(); fly(c, src); c.root.querySelector<HTMLTextAreaElement>(`[data-igchat="${CSS.escape(key)}"]`)?.focus({ preventScroll: true }); return true;
  }
  return true;
}

/** Field edits (input / change). Returns true when the element belonged to the Instagram workflow. */
export function igField(c: IgCtx, el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, ev: "input" | "change"): boolean {
  const cl = clientOf(c);
  if (el.dataset.igchat) { c.drafts[el.dataset.igchat] = el.value; c.save(); if (el.tagName === "TEXTAREA") { el.style.height = "auto"; el.style.height = `${Math.min(el.scrollHeight, 128)}px`; } return true; }
  if (el.dataset.igattach !== undefined) {
    const f = (el as HTMLInputElement).files?.[0]; if (!f || !cl) return true; if (f.size > MAX) { el.value = ""; c.toast("حجم فایل بیشتر از ۳ مگابایت است."); return true; }
    sendMsg(c, cl, el.dataset.igattach, "فایل پیوست شد", f.name); c.render(); return true;
  }
  if (el.dataset.igfile !== undefined) {
    const f = (el as HTMLInputElement).files?.[0]; const it = itemOf(cl, el.dataset.igfile); if (!f || !it) return true; if (f.size > MAX) { el.value = ""; c.toast("حجم فایل بیشتر از ۳ مگابایت است."); return true; }
    it.files.push({ name: f.name, final: false }); addHist(c, it, `افزودن فایل «${f.name}»`, false); c.save(); c.render(); return true;
  }
  const p = el.dataset.igp; if (!p || !cl) return false;
  const [k, a, b, d] = p.split(":"); const v = el.value; const chk = (el as HTMLInputElement).checked;
  const num = (s: string) => { const n = Number(faD(s).replace(/[^\d.]/g, "")); return Number.isFinite(n) ? n : 0; };
  const it = itemOf(cl, a);
  if (k === "oa") cl.ob.answers[Number(a)].a = v;
  else if (k === "ck") { const x = cl.ob.check.find((y) => y.id === a); if (x && ev === "change") { x.done = chk; c.audit(`چک‌لیست راه‌اندازی: «${x.t}» ${chk ? "انجام شد" : "برگشت"}`, cl.name); const all = chks(cl).every((y) => y.done); cl.ob.done = all; ask(c, all ? "همه‌ی موردهای راه‌اندازی پیج انجام شد." : `چک‌لیست راه‌اندازی: «${x.t}» ${chk ? "انجام شد" : "برگشت"}.`, "setup|"); c.save(); c.render(); return true; } }
  else if (k === "rp") { const r = cl.ob.replies[Number(a)]; if (r) { if (b === "q") r.q = v; else r.a = v; } }
  else if (k === "obon") { if (ev === "change") { cl.ob.enabled = chk; c.audit(chk ? "فعال‌سازی تب راه‌اندازی برای کارفرما" : "پنهان کردن تب راه‌اندازی از کارفرما", cl.name); c.save(); c.render(); return true; } }
  else if (k === "ckt") { const x = cl.ob.check.find((y) => y.id === a); if (x) x.t = v; }
  else if (k === "sg") {
    const d = cl.strat.doc, N = (s: string) => num(s);
    if (["goal", "diff", "tone", "kw", "pname", "bio", "red", "note"].includes(a)) (d as unknown as Record<string, unknown>)[a] = v;
    else if (a === "goals") (d.goals[Number(b)] as unknown as Record<string, string>)[p.split(":")[3]] = v;
    else if (a === "pers") (d.personas[Number(b)] as unknown as Record<string, string>)[p.split(":")[3]] = v;
    else if (a === "pil") { const r = d.pillars[Number(b)]; if (r) { if (p.split(":")[3] === "p") { r.p = N(v); if (ev === "change") { c.save(); c.render(); return true; } } else (r as unknown as Record<string, string>)[p.split(":")[3]] = v; } }
    else if (a === "rh") { (d.rhythm as unknown as Record<string, number>)[b] = N(v); if (ev === "change") { c.save(); c.render(); return true; } }
  }
  else if (k === "sh") { const s = cl.shoots.find((x) => x.id === a); if (s) { if (b === "shown" || b === "done") { if (ev === "change") { (s as unknown as Record<string, unknown>)[b] = chk; c.audit(`جلسه‌ی فیلم‌برداری: ${b === "shown" ? "نمایش به کارفرما" : "انجام شد"}`, cl.name); if (b === "shown" && chk) ask(c, "جلسه‌ی فیلم‌برداری برای کارفرما نمایش داده شد.", "pack|"); c.save(); c.render(); return true; } } else if (b === "date") { if (ev === "change") { const dk = parseDate(v); if (dk) { s.date = dk; c.save(); c.render(); } else c.toast("تاریخ را مثل ۱۴۰۵/۰۹/۱۵ بنویسید."); return true; } } else (s as unknown as Record<string, unknown>)[b] = v; } }
  else if (k === "rpt") { const r = cl.reports.find((x) => x.id === a); if (r) { if (["views", "saves", "shares", "follows"].includes(b)) (r as unknown as Record<string, unknown>)[b] = num(v); else (r as unknown as Record<string, unknown>)[b] = v; } }
  else if (it && k === "it") (it as unknown as Record<string, unknown>)[b] = v;
  else if (it && k === "shot") it.shots[Number(b)] = v;
  else if (it && k === "fl") { if (ev === "change") { const f = it.files[Number(b)]; if (f) { f.final = chk; c.save(); c.render(); return true; } } }
  else if (it && k === "date") { if (ev === "change") { const dk = parseDate(v); if (dk) { it.date = dk; it.code = mkCode(it.kind, dk, it.seq); addHist(c, it, `تغییر تاریخ به ${dayName(dk)}`, false); c.save(); c.render(); } else c.toast("تاریخ را مثل ۱۴۰۵/۰۹/۱۵ بنویسید."); return true; } }
  else if (it && k === "pu") { if (it.pub) it.pub.url = v; }
  else if (it && k === "ps") { if (it.pub) (it.pub[b as "s48" | "s7"] as unknown as Record<string, number>)[d] = num(v); }
  c.save();
  return true;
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
