/* Instagram workflow: data model and pure rules, shared by the server (which enforces them) and the panel UI.
 * Ported from the owner's demo panel (git e35cd54, docs/shabahang-panels-spec.md §۱۷). No DOM, no I/O. */
import { toJalali, toGregorian, jMonthLen, weekCol, MONTHS, WEEKDAYS } from "./jalali.ts";
export { toJalali, toGregorian, jMonthLen, weekCol, MONTHS, WEEKDAYS };

export type IgStatus = "draft" | "review" | "revision" | "approved" | "ready" | "published";
export type IgKind = "reel" | "post" | "carousel" | "story" | "motion";
export type IgStage = "script" | "final";
export type IgMsg = { from: "client" | "staff"; who: string; t: string; at: string; file?: string; seen?: boolean };
export type Hist = { at: string; who: string; act: string; vis: boolean };
export type Stats = { views: number; saves: number; shares: number; follows: number };
export type IgFile = { name: string; url?: string; final: boolean; removed?: boolean };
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
export type StratSt = "draft" | "review" | "revision" | "approved";
export type Dec = "idle" | "review" | "approved" | "rejected";
export type StratSec = { st: Dec; fb: string; ss?: boolean };
export type Strat = { stk?: boolean; sec: StratSec[]; doc: StratDoc; st: StratSt; rev: number; over: boolean; reqNote: string; seen?: boolean; sent: null | { n: number; at: string; doc: StratDoc }; versions: { n: number; at: string; doc: StratDoc; st: string }[] };
export type Shoot = { id: string; date: string; time: string; place: string; prep: string; shots: string; shown: boolean; done: boolean; removed?: boolean };
export type Report = { id: string; seen?: boolean; period: string; date: string; views: number; saves: number; shares: number; follows: number; note: string; sent: boolean; removed?: boolean };
export type IgClient = {
  id: string; userId: string; name: string; plan: "bronze" | "silver" | "gold"; months: number; startDate: string;
  ob: { startedAt: number; done: boolean; enabled: boolean; answers: { q: string; a: string }[]; check: { id: string; t: string; done: boolean; removed?: boolean }[]; replies: { q: string; a: string; removed?: boolean; st?: Dec; fb?: string; sq?: string; sa?: string; ss?: boolean }[]; repliesFinal: boolean; repSeen?: boolean; repStk?: boolean };
  strat: Strat;
  items: IgItem[]; shoots: Shoot[]; reports: Report[];
  notes: { id: string; t: string; at: string; who: string; removed?: boolean }[];
  internal: IgMsg[];
};

export type IgData = { clients: IgClient[] };
export function newStratDoc(plan: IgClient["plan"]): StratDoc {
  const q = PLAN_Q[plan];
  return {
    goal: "[هدف کسب‌وکار از اینستاگرام]", goals: [{ t: "[هدف ۱]", m: "[معیار]", n: "[عدد هدف]" }], personas: [{ d: "[توصیف پرسونا]", q: "[سؤال‌های پرتکرار]" }], diff: "[تمایز]",
    pillars: [{ n: "آموزشی", d: "[توضیح]", p: 40 }, { n: "اعتمادساز", d: "[توضیح]", p: 30 }, { n: "سرگرمی", d: "[توضیح]", p: 20 }, { n: "پیشنهاد", d: "[توضیح]", p: 10 }],
    tone: "[لحن و هویت بصری]", kw: "[کلمات کلیدی]", pname: "[نام نمایشی]", bio: "[بیو]",
    rhythm: { reel: Math.floor(q.reel / 4), post: Math.floor(q.post / 4), story: Math.floor(q.story / 4), motion: Math.floor(q.motion / 4) }, red: "[خطوط قرمز]", note: "",
  };
}
export const nf = new Intl.NumberFormat("fa-IR", { maximumFractionDigits: 2 });
export const KIND: Record<IgKind, { fa: string; ch: string; q: "reel" | "post" | "story" | "motion" }> = {
  reel: { fa: "ریلز", ch: "R", q: "reel" }, post: { fa: "پست ثابت", ch: "P", q: "post" }, carousel: { fa: "کروسل", ch: "C", q: "post" },
  story: { fa: "استوری", ch: "S", q: "story" }, motion: { fa: "استوری موشن", ch: "M", q: "motion" },
};
export const QUOTA_FA = { reel: "ریلز", post: "پست / کروسل", story: "استوری", motion: "استوری موشن", shoot: "جلسه‌ی فیلم‌برداری" };
export const PLAN_Q: Record<IgClient["plan"], Record<keyof typeof QUOTA_FA, number>> = {
  bronze: { reel: 4, post: 4, story: 8, motion: 0, shoot: 0 },
  silver: { reel: 6, post: 6, story: 15, motion: 2, shoot: 1 },
  gold: { reel: 10, post: 8, story: 25, motion: 4, shoot: 2 },
};
export const PLAN_FA = { bronze: "بسته برنزی", silver: "بسته نقره‌ای", gold: "بسته طلایی" };
export const ST_FA: Record<IgStatus, string> = { draft: "پیش‌نویس", review: "منتظر تأیید", revision: "اصلاح درخواست‌شده", approved: "تأییدشده", ready: "آماده‌ی انتشار", published: "منتشرشده" };
export const ST_CLIENT: Record<IgStatus, string> = { ...ST_FA, review: "منتظر تأیید شما", revision: "در حال اصلاح" };
export const ST_CLS: Record<IgStatus, string> = {
  draft: "border-white/25 text-muted", review: "border-gold/60 text-gold", revision: "border-[#a89bff]/55 text-[#b8aeff]",
  approved: "border-[#a89bff]/55 text-[#b8aeff]", ready: "border-[#a89bff]/55 text-[#b8aeff]", published: "border-emerald-400/55 text-emerald-400",
};
/** Calendar colours (3 on purpose, from the customer's point of view): gold = your turn, violet = in our hands, green = done. */
export const ST_DOT: Record<IgStatus, string> = { draft: "bg-white/35", review: "bg-gold", revision: "bg-[#a89bff]", approved: "bg-[#a89bff]", ready: "bg-[#a89bff]", published: "bg-emerald-400" };
export const ST_CELL: Record<IgStatus, string> = {
  draft: "border-dashed border-white/20 bg-white/[0.03]", review: "border-gold/45 bg-gold/[0.09]", revision: "border-[#a89bff]/35 bg-[#a89bff]/[0.08]",
  approved: "border-[#a89bff]/35 bg-[#a89bff]/[0.08]", ready: "border-[#a89bff]/35 bg-[#a89bff]/[0.08]", published: "border-emerald-400/35 bg-emerald-400/[0.08]",
};
export const ORDER: IgStatus[] = ["review", "revision", "approved", "ready", "published", "draft"];

export const STAGE_FA: Record<IgStage, string> = { script: "سناریو", final: "نسخه‌ی نهایی" };
export const TAG_FA = { special: "تخصصی", offer: "قیمت/پیشنهاد" };
export const FREE_REV = 2;
export const PREP_Q = ["نام کسب‌وکار و حوزه‌ی فعالیت", "مخاطب هدف", "آدرس پیج فعلی (در صورت وجود)", "رقبای اصلی", "لحن دلخواه پیج", "هدف اصلی از اینستاگرام", "محتوای ممنوع یا حساس", "اطلاعات تماس و ساعت کاری برای بیو"];
export const SG_HINT = ["مثلاً جذب مشتری جدید، اعتمادسازی، رزرو.", "با معیار قابل اندازه‌گیری: بازدید غیرفالوور، ذخیره، ارسال، فالو، تماس.", "۱ یا ۲ پرسونا، به‌همراه سؤال‌هایی که واقعاً می‌پرسند.", "چرا این کسب‌وکار و نه رقبا، در یک یا دو جمله.", "۳ تا ۵ ستون، هر کدام به سهم درصدی (پیش‌فرض: آموزشی ۴۰، اعتمادساز ۳۰، سرگرمی ۲۰، پیشنهاد ۱۰).", "خلاصه‌ی کوتاه.", "عبارت‌های جست‌وجو همراه با شهر.", "چند ریلز، پست و استوری در هفته و در چه روزهایی، طبق پکیج.", "موضوعات ممنوع، و محتوایی که تأیید کارشناس می‌خواهد."];
export const SG_TITLE = ["هدف کسب‌وکار از اینستاگرام", "اهداف ۳ ماهه", "مخاطب", "تمایز", "ستون‌های محتوایی", "لحن و هویت بصری", "کلمات کلیدی، نام نمایشی و بیو", "ریتم انتشار", "خطوط قرمز"];
export const SG_ST_FA: Record<StratSt, string> = { draft: "پیش‌نویس", review: "منتظر تأیید", revision: "اصلاح درخواست‌شده", approved: "تأییدشده" };
export const CHECK = ["بررسی کسب‌وکار و رقبای اصلی", "تنظیم پروفایل پیج (نام، بیو، لینک و دکمه‌های تماس)", "طراحی قالب‌های اختصاصی پست، استوری و کاور ریلز", "طراحی کاور هایلایت‌ها", "تعیین ستون‌های محتوایی و لحن پیج", "نوشتن پاسخ‌های آماده (نقره‌ای و طلایی)"];

/* ---------- small helpers ---------- */
export const keyOf = (y: number, m: number, d: number) => `${y}-${m}-${d}`;
export const parseKey = (k: string) => { const [y, m, d] = k.split("-").map(Number); return { y, m, d }; };
export const dayName = (k: string) => { const { y, m, d } = parseKey(k); return `${WEEKDAYS[weekCol(y, m, d)]} ${nf.format(d)} ${MONTHS[m - 1]}`; };
export const faD = (s: string) => s.replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d))).replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)));
export const pad2 = (n: number) => String(n).padStart(2, "0");
export const uid = (p: string) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
export const TZ = "Asia/Tehran";
/** Today in Tehran as Gregorian parts (the server runs in UTC). */
export const today = (now = new Date()) => { const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(now).split("-").map(Number); return toJalali(y, m, d); };
export const nowT = (now = new Date()) => now.toLocaleTimeString("fa-IR", { timeZone: TZ, hour: "2-digit", minute: "2-digit" });
export const stamp = (now = new Date()) => { const t = today(now); return `${nf.format(t.jd)} ${MONTHS[t.jm - 1]} ${nowT(now)}`; };
export const parseDate = (s: string): string | null => {
  const m = /^(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})$/.exec(faD(s.trim())); if (!m) return null;
  const y = +m[1], mo = +m[2], d = +m[3]; if (mo < 1 || mo > 12 || d < 1 || d > jMonthLen(y, mo)) return null;
  return keyOf(y, mo, d);
};
export const showDate = (k: string) => { const { y, m, d } = parseKey(k); return `${nf.format(y).replace(/٬/g, "")}/${pad2(m).replace(/\d/g, (x) => "۰۱۲۳۴۵۶۷۸۹"[+x])}/${pad2(d).replace(/\d/g, (x) => "۰۱۲۳۴۵۶۷۸۹"[+x])}`; };
export const validKey = (k: string) => { if (!/^1[34]\d\d-\d{1,2}-\d{1,2}$/.test(k)) return false; const { y, m, d } = parseKey(k); return m >= 1 && m <= 12 && d >= 1 && d <= jMonthLen(y, m); };
export const mkCode = (kind: IgKind, date: string, seq: number) => { const { m, d } = parseKey(date); return `${KIND[kind].ch}${pad2(m)}${pad2(d)}-${pad2(seq)}`; };
export const topic = (it: IgItem) => { const m = it.title.split(/\s[—–-]\s/); const s = (m.length > 1 ? m.slice(1).join(" — ") : it.title).trim(); return s; };
export const KIND_SHORT: Record<IgKind, string> = { reel: "ریلز", post: "پست", carousel: "کروسل", story: "استوری", motion: "موشن" };


/* ---------- queries ---------- */
export const chks = (cl: IgClient) => cl.ob.check.filter((k) => !k.removed);
export const live = (cl: IgClient) => cl.items.filter((i) => !i.removed);
export const visible = (cl: IgClient) => live(cl).filter((i) => i.st !== "draft" && i.sent);
export const itemOf = (cl: IgClient | undefined, id: string) => cl?.items.find((i) => i.id === id && !i.removed);
export const inMonth = (it: IgItem, y: number, m: number) => it.date.startsWith(`${y}-${m}-`);
export function used(cl: IgClient, q: keyof typeof QUOTA_FA, y: number, m: number, clientView: boolean): number {
  if (q === "shoot") return cl.shoots.filter((s) => !s.removed && s.date.startsWith(`${y}-${m}-`) && (!clientView || s.shown)).length;
  return (clientView ? visible(cl) : live(cl)).filter((i) => KIND[i.kind].q === q && inMonth(i, y, m)).length;
}
export function workdaysLeft(ob: IgClient["ob"]): number {
  if (ob.done) return 0;
  let passed = 0; const s = new Date(ob.startedAt); s.setHours(0, 0, 0, 0);
  for (let d = new Date(s.getTime() + 86400000); d.getTime() <= Date.now(); d = new Date(d.getTime() + 86400000)) if (d.getDay() !== 5) passed++;
  return Math.max(0, 5 - passed);
}
export const unseenCal = (cl: IgClient) => awaiting(cl).filter((i) => i.seen === false || i.stk).length;
export const unseenRep = (cl: IgClient) => cl.reports.filter((r) => !r.removed && r.sent && r.seen === false).length;
export const unseenStrat = (cl: IgClient) => (cl.strat.st === "review" && (cl.strat.seen === false || cl.strat.stk) ? 1 : 0);
export const unseenRep2 = (cl: IgClient) => (cl.ob.replies.some((r) => !r.removed && r.st === "review") && (cl.ob.repSeen === false || cl.ob.repStk) ? 1 : 0);
export const staffBadges = (cl: IgClient) => { const rev = live(cl).filter((i) => i.st === "revision" && i.ss === false).length; return { strategy: cl.strat.sec.filter((x) => x.st === "rejected" && x.ss === false).length, replies: cl.ob.replies.filter((r) => !r.removed && r.st === "rejected" && r.ss === false).length, list: rev, cal: rev }; };
export const markSeenS = (cl: IgClient, tab: string) => { if (tab === "strategy") cl.strat.sec.forEach((x) => { x.ss = true; }); if (tab === "replies") cl.ob.replies.forEach((r) => { r.ss = true; }); if (tab === "list" || tab === "cal") live(cl).forEach((i) => { if (i.st === "revision") i.ss = true; }); };
export const markSeen = (cl: IgClient, tab: string) => { if (tab === "strategy") cl.strat.seen = true; if (tab === "reply") cl.ob.repSeen = true; if (tab === "cal") awaiting(cl).forEach((i) => { i.seen = true; }); if (tab === "rep") cl.reports.forEach((r) => { if (r.sent) r.seen = true; }); };
export const awaiting = (cl: IgClient) => visible(cl).filter((i) => i.st === "review");
export const canReady = (it: IgItem) => it.tags.length === 0 ? (it.st === "draft" || it.st === "approved") : (it.st === "approved" && it.stage === "final");

export const pilSum = (d: StratDoc) => d.pillars.reduce((n, p) => n + (Number(p.p) || 0), 0);
export const rhWarn = (cl: IgClient, d: StratDoc) => (["reel", "post", "story", "motion"] as const).filter((k) => d.rhythm[k] * 4 > PLAN_Q[cl.plan][k]);
export const blank = (s: string) => !s.trim() || /^\[[^\]]*\]$/.test(s.trim());
export function secFilled(d: StratDoc, i: number): boolean {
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
export const secVal = (d: StratDoc, i: number) => JSON.stringify([[d.goal], [d.goals], [d.personas], [d.diff], [d.pillars], [d.tone], [d.kw, d.pname, d.bio], [d.rhythm], [d.red]][i]);
export const appr = (a: { st?: Dec }[]) => a.filter((x) => x.st === "approved").length;
/** Is the thing a notification points to ("tab|item") still waiting for the customer's decision? */
export function pendingFor(cl: IgClient, link: string): boolean {
  const [tab, item = ""] = link.split("|");
  if (tab === "strategy") return cl.strat.sec.some((x) => x.st === "review");
  if (tab === "reply") return cl.ob.replies.some((r) => !r.removed && r.st === "review");
  if (tab === "cal" && item) return itemOf(cl, item)?.st === "review";
  return false;
}
export const emptyWorkspace = (p: { id: string; userId: string; name: string; plan: IgClient["plan"]; months: number; startDate: string; now: number }): IgClient => ({
  id: p.id, userId: p.userId, name: p.name, plan: p.plan, months: p.months, startDate: p.startDate,
  ob: { startedAt: p.now, done: false, enabled: true, answers: [], check: CHECK.map((t, i) => ({ id: `k${i}`, t, done: false, removed: false })), replies: [], repliesFinal: false },
  strat: { sec: Array.from({ length: 9 }, () => ({ st: "idle" as Dec, fb: "" })), doc: emptyStratDoc(p.plan), st: "draft", rev: 0, over: false, reqNote: "", sent: null, versions: [] },
  items: [], shoots: [], reports: [], notes: [], internal: [],
});
/** A real workspace starts blank (the demo used bracketed placeholders). */
export function emptyStratDoc(plan: IgClient["plan"]): StratDoc {
  const d = newStratDoc(plan);
  return { ...d, goal: "", goals: [{ t: "", m: "", n: "" }], personas: [{ d: "", q: "" }], diff: "", pillars: d.pillars.map((p) => ({ ...p, d: "" })), tone: "", kw: "", pname: "", bio: "", red: "", note: "" };
}
