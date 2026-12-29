/* What a customer is allowed to receive. The server sends ONLY this to the customer's browser (spec §۱۷, "what is shown
 * to the customer"): no drafts, no unsent edits, no internal notes or chat, no shooting location or shot list. */
import { type IgClient, type IgItem, emptyStratDoc, visible } from "./model.ts";

export function forClient(cl: IgClient): IgClient {
  const item = (i: IgItem): IgItem => {
    const s = i.sent!;
    return {
      id: i.id, seq: i.seq, code: i.code, kind: i.kind, title: i.title, date: i.date, st: i.st, stage: i.stage, tags: i.tags,
      script: s.script, shots: [], overlay: s.overlay, caption: s.caption, hashtags: s.hashtags, files: s.files.filter((f) => !f.removed), versions: [],
      sent: { stage: s.stage, at: s.at, script: s.script, overlay: s.overlay, caption: s.caption, hashtags: s.hashtags, files: s.files.filter((f) => !f.removed) },
      rev: i.rev, seen: i.seen, stk: i.stk, over: i.over, extra: false, reqNote: i.reqNote, thread: [], notes: [], hist: i.hist.filter((h) => h.vis), pub: i.st === "published" ? i.pub : null,
    };
  };
  const s = cl.strat;
  return {
    id: cl.id, userId: cl.userId, name: cl.name, plan: cl.plan, months: cl.months, startDate: cl.startDate,
    ob: {
      startedAt: cl.ob.startedAt, done: cl.ob.done, enabled: cl.ob.enabled, answers: [],
      check: cl.ob.enabled ? cl.ob.check.filter((k) => !k.removed) : [],
      // positions are kept (commands address a reply by its index); unsent replies are blank
      replies: cl.ob.replies.map((r) => (cl.plan !== "bronze" && !r.removed && r.sq ? { q: r.sq, a: r.sa ?? "", sq: r.sq, sa: r.sa, st: r.st, fb: r.fb } : { q: "", a: "", removed: true })),
      repliesFinal: cl.ob.repliesFinal, repSeen: cl.ob.repSeen, repStk: cl.ob.repStk,
    },
    strat: s.sent
      ? { stk: s.stk, sec: s.sec.map((x) => ({ st: x.st, fb: x.fb })), doc: s.sent.doc, st: s.st, rev: s.rev, over: s.over, reqNote: "", seen: s.seen, sent: s.sent, versions: s.versions }
      : { sec: s.sec.map(() => ({ st: "idle" as const, fb: "" })), doc: emptyStratDoc(cl.plan), st: "draft", rev: 0, over: false, reqNote: "", sent: null, versions: [] },
    items: visible(cl).map(item),
    shoots: cl.shoots.filter((x) => x.shown && !x.removed).map((x) => ({ id: x.id, date: x.date, time: x.time, place: "", prep: x.prep, shots: "", shown: true, done: x.done })),
    reports: cl.reports.filter((x) => x.sent && !x.removed),
    notes: [], internal: [],
  };
}
