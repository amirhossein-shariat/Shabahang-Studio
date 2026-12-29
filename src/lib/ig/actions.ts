/* Every change to an Instagram workspace goes through here, on the server. The browser only sends a command; this file
 * checks who may do it and in which state, validates every value, and returns what happened (audit, notifications).
 * Ported from the click handlers of the owner's demo (git e35cd54). Nothing is ever hard-deleted. */
import {
  type IgClient, type IgItem, type IgKind, type IgStage, type StratDoc, type Dec,
  KIND, PLAN_Q, FREE_REV, SG_TITLE, STAGE_FA, TAG_FA, MONTHS, nf,
  validKey as addableDate, parseDate, mkCode, dayName, stamp, nowT, today, keyOf, uid, faD,
  chks, itemOf, used, canReady, secVal, appr, blank, markSeen, markSeenS,
} from "./model.ts";

export type Actor = { role: "client" | "staff"; name: string };
export type Note = { to: "client" | "staff" | "ceo"; t: string; link?: string; sticky?: boolean };
export type Result = {
  error?: string; toast?: string; changed: boolean;
  audit: { action: string; target: string }[]; notes: Note[];
  /** after a change the executor decides whether to notify the customer */
  ask?: { t: string; link: string; dec: boolean };
  /** id of a newly created content, so the panel can open it */
  created?: string;
};
export type Command = { a: string; id?: string; i?: number; k?: string; d?: number; to?: number; path?: string; value?: unknown; f?: Record<string, unknown> };

const SHORT = 200, LONG = 6000, MAX_ITEMS = 1500, MAX_LIST = 80;
const text = (v: unknown, max = SHORT) => (typeof v === "string" ? v.slice(0, max) : "");
const line = (v: unknown, max = SHORT) => text(v, max).trim();
const num = (v: unknown, max = 1e9) => { const n = Number(faD(String(v ?? "")).replace(/[^\d.]/g, "")); return Number.isFinite(n) ? Math.min(max, Math.max(0, Math.round(n))) : 0; };
const index = (v: unknown, len: number) => { const n = Number(v); return Number.isInteger(n) && n >= 0 && n < len ? n : -1; };
const httpsUrl = (v: unknown) => { const s = line(v, 500); if (!s) return ""; try { const u = new URL(s); return u.protocol === "https:" || u.protocol === "http:" ? u.href.slice(0, 500) : ""; } catch { return ""; } };
const stats0 = () => ({ views: 0, saves: 0, shares: 0, follows: 0 });
const STATS = ["views", "saves", "shares", "follows"] as const;

export function apply(cl: IgClient, actor: Actor, cmd: Command, now = new Date()): Result {
  const r: Result = { changed: true, audit: [], notes: [] };
  const no = (error: string) => ({ ...r, changed: false, error });
  const skip = (toast?: string) => ({ ...r, changed: false, toast });
  const at = stamp(now);
  const log = (action: string, target: string = cl.name) => r.audit.push({ action, target });
  const tell = (to: Note["to"], t: string, link?: string) => r.notes.push({ to, t, link });
  const ask = (t: string, link: string) => { r.ask = { t, link, dec: /^(strategy|reply)\|$|^cal\|.+/.test(link) }; };
  const hist = (it: IgItem, act: string, vis = true) => { it.hist.push({ at, who: actor.role === "staff" ? "مجری" : "کارفرما", act, vis }); log(act, it.code); };
  const id = text(cmd.id, 40), f = cmd.f ?? {};
  const it = id ? itemOf(cl, id) : undefined;
  const a = cmd.a;

  if (actor.role === "client") {
    switch (a) {
      case "seen": { const tab = text(cmd.k, 10); if (!["cal", "rep", "strategy", "reply"].includes(tab)) return no("bad"); const before = JSON.stringify(cl); markSeen(cl, tab); return JSON.stringify(cl) === before ? skip() : r; }
      case "igapprove": {
        if (!it || it.st !== "review" || !it.sent) return no("state");
        it.st = "approved"; it.stage = it.sent.stage; hist(it, `تأیید ${STAGE_FA[it.stage]}`);
        tell("staff", `کارفرما «${it.code}» را تأیید کرد (${STAGE_FA[it.stage]}).`, `cal|${it.id}`); r.toast = "تأیید شد."; return r;
      }
      case "igreqsend": {
        if (!it || it.st !== "review" || !it.sent) return no("state");
        const note = line(f.note, 2000); if (!note) return skip("توضیح اصلاح را بنویسید.");
        const stage: IgStage = it.sent.stage; it.rev[stage]++; it.over = it.rev[stage] > FREE_REV; it.st = "revision"; it.ss = false; it.reqNote = note;
        it.thread.push({ from: "client", who: "کارفرما", t: `درخواست اصلاح (${STAGE_FA[stage]}، نوبت ${nf.format(it.rev[stage])}): ${note}`, at: nowT(now) });
        hist(it, `درخواست اصلاح ${STAGE_FA[stage]} (نوبت ${nf.format(it.rev[stage])})${it.over ? " · خارج از سقف پکیج" : ""}`);
        tell("staff", `درخواست اصلاح برای «${it.code}»${it.over ? " (خارج از سقف پکیج)" : ""}`, `cal|${it.id}`);
        if (it.over) tell("ceo", `اصلاح خارج از سقف پکیج: «${it.code}» (${cl.name})`);
        r.toast = it.over ? "ثبت شد؛ این نوبت خارج از سقف پکیج است و مدیر اکانت هماهنگ می‌کند." : "درخواست اصلاح ثبت شد."; return r;
      }
      case "igsgok": case "igsgno": {
        const s = cl.strat, i = index(cmd.i, 9), sc = s.sec[i]; if (!s.sent || !sc || sc.st !== "review") return no("state");
        const fb = line(f.fb, 2000); if (a === "igsgno" && !fb) return skip("برای رد کردن، دلیل را بنویسید.");
        sc.st = a === "igsgok" ? "approved" : "rejected"; sc.fb = fb; sc.ss = false;
        log(`${a === "igsgok" ? "تأیید" : "رد"} بخش «${SG_TITLE[i]}» استراتژی`);
        tell("staff", `کارفرما بخش «${SG_TITLE[i]}» استراتژی را ${a === "igsgok" ? "تأیید کرد" : "رد کرد"}${fb ? `: ${fb}` : ""}`, `strategy|sg${i + 1}`);
        if (!s.sec.some((x) => x.st === "review")) {
          if (s.sec.some((x) => x.st === "rejected")) { s.st = "revision"; s.rev++; s.over = s.rev > FREE_REV; if (s.over) tell("ceo", `اصلاح استراتژی خارج از سقف پکیج (${cl.name})`); }
          else { s.st = "approved"; tell("staff", "کارفرما کل استراتژی را تأیید کرد.", "strategy|"); }
          const v = s.versions[s.versions.length - 1]; if (v) v.st = `${nf.format(appr(s.sec))} از ۹ بخش تأیید شد`;
        }
        r.toast = a === "igsgok" ? "تأیید شد." : "رد شد؛ مجری مطلع می‌شود."; return r;
      }
      case "igsgchg": {
        const s = cl.strat, i = index(cmd.i, 9), sc = s.sec[i]; if (!sc || (sc.st !== "approved" && sc.st !== "rejected")) return no("state");
        if (s.st === "revision") { s.rev = Math.max(0, s.rev - 1); s.over = s.rev > FREE_REV; }
        sc.st = "review"; sc.fb = ""; sc.ss = true; s.st = "review";
        log(`تغییر تصمیم بخش «${SG_TITLE[i]}» استراتژی`); tell("staff", `کارفرما در حال بازبینی تصمیم بخش «${SG_TITLE[i]}» است.`, `strategy|sg${i + 1}`); r.toast = "دوباره می‌توانید تصمیم بگیرید."; return r;
      }
      case "igrepok": case "igrepno": {
        const p = cl.ob.replies[index(cmd.i, cl.ob.replies.length)]; if (!p || p.removed || p.st !== "review") return no("state");
        const fb = line(f.fb, 2000); if (a === "igrepno" && !fb) return skip("برای رد کردن، دلیل را بنویسید.");
        p.st = a === "igrepok" ? "approved" : "rejected"; p.fb = fb; p.ss = false; log(`${a === "igrepok" ? "تأیید" : "رد"} پاسخ آماده`);
        tell("staff", `کارفرما پاسخ آماده‌ی «${p.sq}» را ${a === "igrepok" ? "تأیید کرد" : "رد کرد"}${fb ? `: ${fb}` : ""}`, "replies|"); r.toast = a === "igrepok" ? "تأیید شد." : "رد شد؛ مجری مطلع می‌شود."; return r;
      }
      case "igrepchg": {
        const p = cl.ob.replies[index(cmd.i, cl.ob.replies.length)]; if (!p || p.removed || (p.st !== "approved" && p.st !== "rejected")) return no("state");
        p.st = "review"; p.fb = ""; p.ss = true; log("تغییر تصمیم پاسخ آماده"); tell("staff", `کارفرما در حال بازبینی تصمیم پاسخ «${p.sq}» است.`, "replies|"); r.toast = "دوباره می‌توانید تصمیم بگیرید."; return r;
      }
    }
    return no("forbidden");
  }

  /* ---------- executor ---------- */
  switch (a) {
    case "sseen": { const before = JSON.stringify(cl); markSeenS(cl, text(cmd.k, 10)); if (it) it.ss = true; return JSON.stringify(cl) === before ? skip() : r; }
    case "field": return field(cl, text(cmd.path, 80), cmd.value, r, { at, log, hist, ask, now });
    case "igadd": {
      const date = line(f.date, 12); if (!addableDate(date)) return no("bad");
      const kind = line(f.kind, 10) as IgKind; if (!Object.hasOwn(KIND, kind)) return no("bad");
      const title = line(f.title); if (!title) return skip("موضوع محتوا را بنویسید.");
      if (cl.items.length >= MAX_ITEMS) return no("limit");
      const seq = Math.max(0, ...cl.items.map((x) => x.seq)) + 1, q = KIND[kind].q;
      const [y, m] = date.split("-").map(Number);
      const extra = used(cl, q, y, m, false) >= PLAN_Q[cl.plan][q];
      const n: IgItem = { id: uid("i"), seq, code: mkCode(kind, date, seq), kind, title, date, st: "draft", stage: "script", tags: [], script: "", shots: [], overlay: "", caption: "", hashtags: "", files: [], versions: [{ n: 1, at, note: "نسخه‌ی اول" }], sent: null, rev: { script: 0, final: 0 }, seen: true, over: false, extra, reqNote: "", thread: [], notes: [], hist: [], pub: null };
      hist(n, "ساخت محتوا", false); cl.items.push(n); r.created = n.id; r.toast = extra ? "افزوده شد؛ این مورد خارج از سقف پکیج است." : "محتوا افزوده شد."; return r;
    }
    case "igsendreview": case "igsendfinal": {
      if (!it) return no("state");
      if (a === "igsendreview" && it.st !== "draft" && it.st !== "revision") return no("state");
      if (a === "igsendfinal" && !(it.st === "approved" && it.stage === "script")) return no("state");
      const stage: IgStage = a === "igsendfinal" ? "final" : it.stage;
      it.stage = stage; it.st = "review"; it.seen = false; it.sent = { stage, at, script: it.script, overlay: it.overlay, caption: it.caption, hashtags: it.hashtags, files: it.files.filter((x) => !x.removed).map((x) => ({ ...x })) };
      hist(it, `ارسال ${STAGE_FA[stage]} برای تأیید`); ask(`«${it.code}» برای تأیید کارفرما ارسال شد (${STAGE_FA[stage]}).`, `cal|${it.id}`); r.toast = "برای کارفرما ارسال شد."; return r;
    }
    case "igwithdraw": if (!it || it.st !== "review") return no("state"); it.st = "draft"; hist(it, "پس‌گرفتن از کارفرما", false); ask(`«${it.code}» از کارفرما پس گرفته شد.`, "cal|"); return r;
    case "igready":
      if (!it || (it.st !== "draft" && it.st !== "approved")) return no("state");
      if (!canReady(it)) return skip("این محتوا برچسب دارد و باید نسخه‌ی نهایی‌اش را کارفرما تأیید کند.");
      if (!it.sent) it.sent = { stage: it.stage, at, script: it.script, overlay: it.overlay, caption: it.caption, hashtags: it.hashtags, files: it.files.filter((x) => !x.removed).map((x) => ({ ...x })) };
      it.st = "ready"; hist(it, "آماده‌ی انتشار"); ask(`«${it.code}» آماده‌ی انتشار شد.`, `cal|${it.id}`); return r;
    case "igpublish":
      if (!it || it.st !== "ready") return no("state");
      it.st = "published"; it.pub = { url: httpsUrl(f.url), at, s48: stats0(), s7: stats0() }; hist(it, "منتشر شد"); ask(`«${it.code}» منتشر شد.`, `cal|${it.id}`); return r;
    case "igtag": {
      const k = cmd.k === "special" || cmd.k === "offer" ? cmd.k : null; if (!it || !k) return no("bad");
      it.tags = it.tags.includes(k) ? it.tags.filter((t) => t !== k) : [...it.tags, k]; hist(it, `برچسب «${TAG_FA[k]}» ${it.tags.includes(k) ? "افزوده شد" : "برداشته شد"}`, false); return r;
    }
    case "igshotadd": if (!it || it.shots.length >= MAX_LIST) return no("bad"); it.shots.push(""); return r;
    case "igshotdel": { if (!it) return no("bad"); const i = index(cmd.i, it.shots.length); if (i < 0) return no("bad"); const [gone] = it.shots.splice(i, 1); if (gone?.trim()) hist(it, `حذف شات «${gone.slice(0, 60)}»`, false); return r; }
    case "igfladd": {
      if (!it || it.files.length >= MAX_LIST) return no("bad");
      const name = line(f.name), url = httpsUrl(f.url); if (!name || !url) return skip("نام فایل و لینک کامل (با https) را وارد کنید.");
      it.files.push({ name, url, final: false }); hist(it, `افزودن فایل «${name}»`, false); return r;
    }
    case "igfldel": { const x = it?.files[index(cmd.i, it.files.length)]; if (!it || !x) return no("bad"); x.removed = true; hist(it, `حذف نرم فایل «${x.name}»`, false); return r; }
    case "igveradd": if (!it || it.versions.length >= MAX_LIST) return no("bad"); it.versions.push({ n: it.versions.length + 1, at, note: line(f.ver) || "نسخه‌ی جدید" }); hist(it, "ثبت نسخه‌ی کاری", false); return r;
    case "igitemdel": if (!it) return no("bad"); it.removed = true; hist(it, "حذف نرم محتوا", false); r.toast = "حذف شد؛ از «حذف‌شده‌ها» قابل بازگردانی است."; if (it.sent && it.st !== "draft") ask(`«${it.code}» از تقویم حذف شد.`, "cal|"); return r;
    case "igrestore": { const x = cl.items.find((y) => y.id === id); if (!x || !x.removed) return no("bad"); x.removed = false; hist(x, "بازگردانی محتوا", false); return r; }
    case "ignoteadd": { if (!it || it.notes.length >= 300) return no("bad"); const t = line(f.note, 2000); if (!t) return skip(); it.notes.push({ id: uid("n"), t, at, who: actor.name }); log("یادداشت داخلی روی محتوا", it.code); return r; }
    case "ignotedel": { const n = it?.notes.find((x) => x.id === line(f.nid, 40)); if (!it || !n) return no("bad"); n.removed = true; log("حذف نرم یادداشت داخلی", it.code); return r; }
    case "igrepadd": if (cl.plan === "bronze" || cl.ob.replies.filter((x) => !x.removed).length >= 40) return no("limit"); if (cl.ob.replies.length >= 200) return no("limit"); cl.ob.replies.push({ q: "", a: "" }); return r;
    case "igrepdel": { const p = cl.ob.replies[index(cmd.i, cl.ob.replies.length)]; if (!p) return no("bad"); p.removed = true; log("حذف نرم پاسخ آماده"); return r; }
    case "notify": {
      const t = line(f.t, 600), link = line(f.link, 60); if (!t || !/^(cal|strategy|reply|rep|setup|pack)\|[\w:-]{0,40}$/.test(link)) return no("bad");
      const note = line(f.note, 1000), sticky = f.sticky === true && /^(strategy|reply)\|$|^cal\|.+/.test(link);
      if (sticky) { const [tb, ti = ""] = link.split("|"); if (tb === "strategy") cl.strat.stk = true; else if (tb === "reply") cl.ob.repStk = true; else { const x = itemOf(cl, ti); if (x) x.stk = true; } }
      r.notes.push({ to: "client", t: note ? `${t} — یادداشت مجری: ${note}` : t, link, sticky }); r.changed = sticky; r.toast = sticky ? "اعلان ماندگار ارسال شد." : "اعلان برای کارفرما ارسال شد."; return r;
    }
    case "igstratsend": {
      const s = cl.strat, prev = s.sent?.doc; let n = 0;
      for (let i = 0; i < 9; i++) { if (s.sec[i].st === "approved" && prev && secVal(prev, i) === secVal(s.doc, i)) continue; s.sec[i] = { st: "review" as Dec, fb: "" }; n++; }
      if (!n) return skip("تغییری نسبت به نسخه‌ی تأییدشده نیست.");
      const v = s.versions.length + 1; if (s.st === "approved") s.rev = 0;
      s.sent = { n: v, at, doc: structuredClone(s.doc) }; s.versions.push({ n: v, at, doc: structuredClone(s.doc), st: `ارسال برای تأیید (${nf.format(n)} بخش)` }); s.st = "review"; s.seen = false; s.over = false;
      log(`ارسال استراتژی (نسخه ${v}) برای کارفرما`); ask(`استراتژی محتوایی (نسخه ${nf.format(v)}، ${nf.format(n)} بخش) برای تأیید کارفرما ارسال شد.`, "strategy|"); return r;
    }
    case "igrepsend": {
      let n = 0; for (const p of cl.ob.replies) { if (p.removed || blank(p.q) || blank(p.a)) continue; if (p.st === "approved" && p.sq === p.q && p.sa === p.a) continue; p.st = "review"; p.sq = p.q; p.sa = p.a; p.fb = ""; n++; }
      if (!n) return skip("پاسخ تازه‌ای برای ارسال نیست (هر پاسخ باید سؤال و جواب داشته باشد).");
      cl.ob.repSeen = false; log(`ارسال ${n} پاسخ آماده برای کارفرما`); ask(`${nf.format(n)} پاسخ آماده برای تأیید کارفرما ارسال شد.`, "reply|"); return r;
    }
    case "igckdrop": { const l = chks(cl); const i = l.findIndex((x) => x.id === id), j = index(cmd.to, l.length); if (i < 0 || j < 0 || i === j) return skip(); const [m] = l.splice(i, 1); l.splice(j, 0, m); cl.ob.check = [...l, ...cl.ob.check.filter((x) => x.removed)]; log("تغییر ترتیب چک‌لیست راه‌اندازی"); ask("ترتیب چک‌لیست راه‌اندازی تغییر کرد.", "setup|"); return r; }
    case "igckmv": { const l = chks(cl); const i = l.findIndex((x) => x.id === id), j = i + (cmd.d === -1 ? -1 : 1); if (i < 0 || j < 0 || j >= l.length) return skip(); const ia = cl.ob.check.indexOf(l[i]), ja = cl.ob.check.indexOf(l[j]); [cl.ob.check[ia], cl.ob.check[ja]] = [cl.ob.check[ja], cl.ob.check[ia]]; log("تغییر ترتیب چک‌لیست راه‌اندازی"); ask("ترتیب چک‌لیست راه‌اندازی تغییر کرد.", "setup|"); return r; }
    case "igsgadd": { const d = cl.strat.doc; if (cmd.k === "goals" && d.goals.length < 10) d.goals.push({ t: "", m: "", n: "" }); else if (cmd.k === "pers" && d.personas.length < 2) d.personas.push({ d: "", q: "" }); else if (cmd.k === "pil" && d.pillars.length < 5) d.pillars.push({ n: "", d: "", p: 0 }); else return skip(); return r; }
    case "igsgdel": {
      const d = cl.strat.doc;
      if (cmd.k === "goals") { const i = index(cmd.i, d.goals.length); if (i < 0) return no("bad"); d.goals.splice(i, 1); }
      else if (cmd.k === "pers" && d.personas.length > 1) { const i = index(cmd.i, d.personas.length); if (i < 0) return no("bad"); d.personas.splice(i, 1); }
      else if (cmd.k === "pil" && d.pillars.length > 3) { const i = index(cmd.i, d.pillars.length); if (i < 0) return no("bad"); d.pillars.splice(i, 1); }
      else return skip();
      return r;
    }
    case "igckadd": { const tt = line(f.title); if (!tt) return skip("عنوان مورد را بنویسید."); if (cl.ob.check.length >= 200) return no("limit"); cl.ob.check.push({ id: uid("k"), t: tt, done: false, removed: false }); cl.ob.done = false; log("افزودن مورد چک‌لیست راه‌اندازی"); ask(`مورد «${tt}» به چک‌لیست راه‌اندازی افزوده شد.`, "setup|"); return r; }
    case "igckdel": { const k = cl.ob.check.find((x) => x.id === id); if (!k) return no("bad"); k.removed = true; log(`حذف نرم مورد چک‌لیست: «${k.t}»`); cl.ob.done = chks(cl).length > 0 && chks(cl).every((x) => x.done); ask(`مورد «${k.t}» از چک‌لیست راه‌اندازی حذف شد.`, "setup|"); return r; }
    case "igshadd": { if (cl.shoots.length >= 300) return no("limit"); const j = today(now); cl.shoots.push({ id: uid("s"), date: keyOf(j.jy, j.jm, j.jd), time: "۱۰:۰۰", place: "", prep: "", shots: "", shown: false, done: false }); log("افزودن جلسه‌ی فیلم‌برداری"); return r; }
    case "igshdel": { const s = cl.shoots.find((x) => x.id === id); if (!s) return no("bad"); s.removed = true; log("حذف نرم جلسه‌ی فیلم‌برداری"); return r; }
    case "igrptadd": { if (cl.reports.length >= 300) return no("limit"); const t = today(now); cl.reports.push({ id: uid("r"), date: at, period: `${MONTHS[t.jm - 1]} ${nf.format(t.jy).replace(/٬/g, "")}`, views: 0, saves: 0, shares: 0, follows: 0, note: "", sent: false }); return r; }
    case "igrptsend": { const x = cl.reports.find((y) => y.id === id && !y.removed); if (!x) return no("bad"); x.sent = !x.sent; if (x.sent) x.seen = false; log(x.sent ? "ارسال گزارش برای کارفرما" : "پس‌گرفتن گزارش", x.period); if (x.sent) ask(`گزارش «${x.period}» برای کارفرما ارسال شد.`, `rep|r:${x.id}`); return r; }
    case "igrptdel": { const x = cl.reports.find((y) => y.id === id); if (!x) return no("bad"); x.removed = true; log("حذف نرم گزارش", x.period); return r; }
  }
  return no("forbidden");
}

type Ctx = { at: string; log: (a: string, t?: string) => void; hist: (it: IgItem, act: string, vis?: boolean) => void; ask: (t: string, link: string) => void; now: Date };
/** A single autosaved form field (executor only). Every path and key is white-listed. */
function field(cl: IgClient, path: string, value: unknown, r: Result, x: Ctx): Result {
  const no = () => ({ ...r, changed: false, error: "bad" });
  const [k, a = "", b = "", d = "", ...rest] = path.split(":");
  if (rest.length) return no();
  const on = value === true;
  if (k === "ck") {
    const c = cl.ob.check.find((y) => y.id === a); if (!c) return no();
    c.done = on; x.log(`چک‌لیست راه‌اندازی: «${c.t}» ${on ? "انجام شد" : "برگشت"}`);
    const all = chks(cl).every((y) => y.done); cl.ob.done = all; x.ask(all ? "همه‌ی موردهای راه‌اندازی پیج انجام شد." : `چک‌لیست راه‌اندازی: «${c.t}» ${on ? "انجام شد" : "برگشت"}.`, "setup|"); return r;
  }
  if (k === "ckt") { const c = cl.ob.check.find((y) => y.id === a); if (!c) return no(); c.t = text(value); return r; }
  if (k === "obon") { cl.ob.enabled = on; x.log(on ? "فعال‌سازی تب راه‌اندازی برای کارفرما" : "پنهان کردن تب راه‌اندازی از کارفرما"); return r; }
  if (k === "rp") { const p = cl.ob.replies[index(a, cl.ob.replies.length)]; if (!p || (b !== "q" && b !== "a")) return no(); p[b] = text(value, b === "q" ? 500 : 2000); return r; }
  if (k === "sg") {
    const s: StratDoc = cl.strat.doc;
    if (a === "goal" || a === "diff" || a === "tone" || a === "kw" || a === "pname" || a === "bio" || a === "red" || a === "note") { if (b) return no(); s[a] = text(value, LONG); return r; }
    if (a === "goals") { const g = s.goals[index(b, s.goals.length)]; if (!g || (d !== "t" && d !== "m" && d !== "n")) return no(); g[d] = text(value, 500); return r; }
    if (a === "pers") { const p = s.personas[index(b, s.personas.length)]; if (!p || (d !== "d" && d !== "q")) return no(); p[d] = text(value, 2000); return r; }
    if (a === "pil") { const p = s.pillars[index(b, s.pillars.length)]; if (!p) return no(); if (d === "p") p.p = num(value, 100); else if (d === "n" || d === "d") p[d] = text(value, 500); else return no(); return r; }
    if (a === "rh") { if (b !== "reel" && b !== "post" && b !== "story" && b !== "motion") return no(); s.rhythm[b] = num(value, 200); return r; }
    return no();
  }
  if (k === "sh") {
    const s = cl.shoots.find((y) => y.id === a); if (!s) return no();
    if (b === "shown" || b === "done") { s[b] = on; x.log(`جلسه‌ی فیلم‌برداری: ${b === "shown" ? "نمایش به کارفرما" : "انجام شد"}`); if (b === "shown" && on) x.ask("جلسه‌ی فیلم‌برداری برای کارفرما نمایش داده شد.", "pack|"); return r; }
    if (b === "date") { const dk = parseDate(line(value, 20)); if (!dk) return { ...r, changed: false, toast: "تاریخ را مثل ۱۴۰۵/۰۹/۱۵ بنویسید." }; s.date = dk; return r; }
    if (b === "time" || b === "place" || b === "prep" || b === "shots") { s[b] = text(value, b === "time" ? 40 : 3000); return r; }
    return no();
  }
  if (k === "rpt") {
    const p = cl.reports.find((y) => y.id === a); if (!p) return no();
    if (b === "views" || b === "saves" || b === "shares" || b === "follows") { p[b] = num(value); return r; }
    if (b === "period" || b === "date" || b === "note") { p[b] = text(value, b === "note" ? LONG : 100); return r; }
    return no();
  }
  const it = itemOf(cl, a); if (!it) return no();
  if (k === "it") { if (b !== "title" && b !== "script" && b !== "overlay" && b !== "caption" && b !== "hashtags") return no(); const v = text(value, b === "title" ? SHORT : LONG); if (b === "title" && !v.trim()) return { ...r, changed: false }; it[b] = v; return r; }
  if (k === "shot") { const i = index(b, it.shots.length); if (i < 0) return no(); it.shots[i] = text(value, 500); return r; }
  if (k === "fl") { const fl = it.files[index(b, it.files.length)]; if (!fl) return no(); fl.final = on; return r; }
  if (k === "date") { const dk = parseDate(line(value, 20)); if (!dk) return { ...r, changed: false, toast: "تاریخ را مثل ۱۴۰۵/۰۹/۱۵ بنویسید." }; if (dk === it.date) return { ...r, changed: false }; it.date = dk; it.code = mkCode(it.kind, dk, it.seq); x.hist(it, `تغییر تاریخ به ${dayName(dk)}`, false); return r; }
  if (k === "pu") { if (!it.pub) return no(); it.pub.url = httpsUrl(value); return r; }
  if (k === "ps") { if (!it.pub || (b !== "s48" && b !== "s7") || !(STATS as readonly string[]).includes(d)) return no(); it.pub[b][d as (typeof STATS)[number]] = num(value); return r; }
  return no();
}