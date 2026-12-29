/* Projects: the document, what each role may do with it, and what the customer gets to see. Server is the authority. */
import { jMonthLen } from "./ig/jalali.ts";
export type Stage = { id: string; n: string; done: boolean };
export type Report = { id: string; at: string; who: string; t: string; vis: boolean; removed?: boolean };
export type Delivery = { id: string; at: string; title: string; url: string; st: "await" | "ok" | "edit"; note: string; removed?: boolean };
export type Comment = { id: string; from: "client" | "staff"; t: string; at: string };
export type Ev = { id: string; date: string; kind: string; title: string; detail: string; comments: Comment[]; removed?: boolean };
export type ProjectDoc = { stages: Stage[]; reports: Report[]; deliveries: Delivery[]; events: Ev[]; rating: { stars: number; text: string } | null };
export type Project = ProjectDoc & { id: string; clientId: number; clientName: string; title: string; service: string; staff: { id: number; name: string }[] };

/** Starting stages per service; the executor can change them for each project. */
export const STAGE_TEMPLATES: Record<string, string[]> = {
  growth: ["سناریو", "فیلمبرداری", "تدوین", "تأیید کارفرما", "انتشار"],
  brand: ["مشاوره", "طرح اولیه", "بازبینی", "تحویل نهایی"],
  website: ["مشاوره", "طراحی", "پیاده‌سازی", "بازبینی", "تحویل نهایی"],
  app: ["مشاوره", "طراحی", "پیاده‌سازی", "بازبینی", "تحویل نهایی"],
};

export type ProjectCommand = { a: string; id?: string; t?: string; url?: string; vis?: boolean; d?: number; stars?: number; date?: string; kind?: string; detail?: string };
export type ProjectNote = { to: "client" | "team"; t: string };
export type Applied = { error?: "forbidden" | "bad_request" | "state" | "limit"; audit?: string; notes: ProjectNote[]; toast?: string };

const validKey = (s: string) => { const m = /^(1[34]\d\d)-([1-9]|1[0-2])-([1-9]|[12]\d|3[01])$/.exec(s); return !!m && Number(m[3]) <= jMonthLen(Number(m[1]), Number(m[2])); };
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const webUrl = (v: unknown): string => {
  const s = text(v, 600);
  if (!s) return "";
  try { const u = new URL(s); return u.protocol === "https:" || u.protocol === "http:" ? u.href : ""; } catch { return ""; }
};
const CLIENT_CMDS = ["approve", "edit", "rate"];
const BOTH_CMDS = ["eventComment"];
export const emptyDoc = (service: string, newId: () => string): ProjectDoc => ({ stages: (STAGE_TEMPLATES[service] ?? STAGE_TEMPLATES.website).map((n) => ({ id: newId(), n, done: false })), reports: [], deliveries: [], events: [], rating: null });

export function applyProject(p: ProjectDoc, title: string, actor: { role: "client" | "staff"; name: string }, c: ProjectCommand, newId: () => string, now: string): Applied {
  const out: Applied = { notes: [] };
  const no = (error: Applied["error"]) => ({ ...out, error });
  if (!BOTH_CMDS.includes(c.a) && (actor.role === "client") !== CLIENT_CMDS.includes(c.a)) return no("forbidden");
  p.events ??= [];
  const stage = () => p.stages.find((s) => s.id === c.id);
  const delivery = () => p.deliveries.find((d) => d.id === c.id && !d.removed);
  switch (c.a) {
    case "stageToggle": { const s = stage(); if (!s) return no("state"); s.done = !s.done; out.audit = `مرحله ${s.done ? "انجام شد" : "دوباره باز شد"}: ${s.n}`; out.notes.push({ to: "client", t: `مرحله‌ی «${s.n}» در «${title}» به‌روز شد.` }); return out; }
    case "stageAdd": { const n = text(c.t, 60); if (!n) return no("bad_request"); if (p.stages.length >= 20) return no("limit"); p.stages.push({ id: newId(), n, done: false }); out.audit = `مرحله افزوده شد: ${n}`; return out; }
    case "stageRename": { const s = stage(), n = text(c.t, 60); if (!s || !n) return no("bad_request"); s.n = n; out.audit = `نام مرحله عوض شد: ${n}`; return out; }
    case "stageDel": { const s = stage(); if (!s) return no("state"); if (p.stages.length <= 1) return no("limit"); p.stages = p.stages.filter((x) => x !== s); out.audit = `مرحله حذف شد: ${s.n}`; return out; }
    case "stageMove": { const i = p.stages.findIndex((s) => s.id === c.id), j = i + (c.d === -1 ? -1 : 1); if (i < 0 || j < 0 || j >= p.stages.length) return no("state"); [p.stages[i], p.stages[j]] = [p.stages[j], p.stages[i]]; out.audit = "ترتیب مرحله‌ها عوض شد"; return out; }
    case "reportAdd": {
      const t = text(c.t, 3000); if (!t) return no("bad_request"); if (p.reports.length >= 300) return no("limit");
      p.reports.push({ id: newId(), at: now, who: actor.name, t, vis: c.vis === true }); out.audit = `گزارش ثبت شد (${c.vis ? "برای کارفرما" : "داخلی"})`;
      if (c.vis) out.notes.push({ to: "client", t: `گزارش تازه‌ای برای «${title}» ثبت شد.` });
      out.toast = "گزارش ثبت شد."; return out;
    }
    case "reportVis": { const r = p.reports.find((x) => x.id === c.id && !x.removed); if (!r) return no("state"); r.vis = !r.vis; out.audit = `نمایش گزارش: ${r.vis ? "برای کارفرما" : "داخلی"}`; return out; }
    case "reportDel": case "reportRestore": { const r = p.reports.find((x) => x.id === c.id); if (!r) return no("state"); r.removed = c.a === "reportDel"; out.audit = c.a === "reportDel" ? "گزارش حذف شد" : "گزارش بازیابی شد"; return out; }
    case "deliveryAdd": {
      const t = text(c.t, 120), url = webUrl(c.url); if (!t || (c.url && !url)) return no("bad_request"); if (p.deliveries.length >= 100) return no("limit");
      p.deliveries.push({ id: newId(), at: now, title: t, url, st: "await", note: "" }); out.audit = `تحویل ارسال شد: ${t}`;
      out.notes.push({ to: "client", t: `«${t}» برای تأیید شما آماده است.` }); out.toast = "برای کارفرما ارسال شد."; return out;
    }
    case "deliveryDel": case "deliveryRestore": { const d = p.deliveries.find((x) => x.id === c.id); if (!d) return no("state"); d.removed = c.a === "deliveryDel"; out.audit = `تحویل ${d.removed ? "حذف" : "بازیابی"} شد: ${d.title}`; return out; }
    case "approve": { const d = delivery(); if (!d || d.st !== "await") return no("state"); d.st = "ok"; out.audit = `تحویل تأیید شد: ${d.title}`; out.notes.push({ to: "team", t: `کارفرما «${d.title}» را تأیید کرد.` }); out.toast = "تحویل تأیید شد."; return out; }
    case "edit": { const d = delivery(), note = text(c.t, 2000); if (!d || d.st !== "await") return no("state"); if (!note) return no("bad_request"); d.st = "edit"; d.note = note; out.audit = `درخواست ویرایش: ${d.title}`; out.notes.push({ to: "team", t: `درخواست ویرایش برای «${d.title}»: ${note}` }); out.toast = "درخواست ویرایش ارسال شد."; return out; }
    case "rate": {
      const stars = Number(c.stars), shown = p.deliveries.filter((d) => !d.removed);
      if (!Number.isInteger(stars) || stars < 1 || stars > 5) return no("bad_request");
      if (p.rating || !shown.length || shown.some((d) => d.st !== "ok")) return no("state");
      p.rating = { stars, text: text(c.t, 1000) }; out.audit = `امتیاز ثبت شد: ${stars}`; out.notes.push({ to: "team", t: `امتیاز کارفرما به «${title}»: ${"★".repeat(stars)}` }); out.toast = "ممنون از بازخورد شما."; return out;
    }
    case "eventAdd": {
      const t = text(c.t, 120), date = text(c.date, 10); if (!t || !validKey(date)) return no("bad_request"); if (p.events.length >= 500) return no("limit");
      p.events.push({ id: newId(), date, kind: text(c.kind, 30) || "کار", title: t, detail: text(c.detail, 1000), comments: [] }); out.audit = `مورد تقویم افزوده شد: ${t}`;
      out.notes.push({ to: "client", t: `مورد تازه‌ای در تقویم «${title}» ثبت شد.` }); return out;
    }
    case "eventDel": { const e = p.events.find((x) => x.id === c.id); if (!e) return no("state"); e.removed = true; out.audit = `مورد تقویم حذف شد: ${e.title}`; return out; }
    case "eventComment": {
      const e = p.events.find((x) => x.id === c.id && !x.removed), t = text(c.t, 1000); if (!e) return no("state"); if (!t) return no("bad_request"); if (e.comments.length >= 100) return no("limit");
      e.comments.push({ id: newId(), from: actor.role, t, at: now }); out.audit = `نظر روی: ${e.title}`;
      out.notes.push({ to: actor.role === "client" ? "team" : "client", t: `نظر تازه روی «${e.title}» در «${title}».` }); return out;
    }
    default: return no("bad_request");
  }
}

/** What the customer may receive: no internal or removed reports, no removed deliveries, no author names. */
export const forCustomer = (p: Project): Project => ({ ...p, reports: p.reports.filter((r) => r.vis && !r.removed).map((r) => ({ ...r, who: "" })), deliveries: p.deliveries.filter((d) => !d.removed), events: (p.events ?? []).filter((e) => !e.removed), staff: p.staff });
