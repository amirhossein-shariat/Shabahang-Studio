/**
 * The way back from the page manager's model to the site's data. Only known slots of the current data are filled
 * (with the right type), so nothing typed in the panel can change the shape the pages rely on.
 */
import type { SiteData, Source, Node, ListN, Item, Field, Num, Bool } from "../data/content-model";
import type { Faq } from "../data/faq";
import type { PackagesConfig, Feature } from "../data/packages";
import type { CustomPage } from "../data/published";

export class BadContent extends Error {}
type Obj = Record<string, unknown>;
type L = { fa: string; en: string };
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;
const fail = (why: string): never => { throw new BadContent(why); };
const txt = (v: unknown, max = 5000) => (typeof v === "string" && v.length <= max ? v : fail("متن خیلی بلند یا نامعتبر است."));
const num = (v: unknown, max = 100000) => (typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max ? v : fail("عدد نامعتبر است."));
const key = (id: string) => id.slice(id.lastIndexOf(".") + 1);
const list = (x: unknown): Node[] => (Array.isArray(x) && x.length <= 300 ? (x as Node[]) : fail("ساختار نامعتبر است."));
const find = <T extends Node>(nodes: Node[], k: string) => nodes.find((n) => key(n.id) === k) as T | undefined;
const loc = (nodes: Node[], k: string): L | undefined => { const n = find<Field>(nodes, k); return n ? { fa: txt(n.fa), en: txt(n.en) } : undefined; };
const need = (nodes: Node[], k: string): L => loc(nodes, k) ?? fail("یک فیلد لازم وجود ندارد.");
const numOf = (nodes: Node[], k: string, old: number) => { const n = find<Num>(nodes, k); return n ? num(n.v) : old; };
/** the items that are still there, in the order shown in the panel */
function items(n: Node | undefined, min = 1): Item[] {
  if (!n || n.t !== "l" || !Array.isArray(n.items)) return fail("ساختار فهرست نامعتبر است.");
  const live = n.items.filter((x) => !x.removed);
  if (live.length < min) fail(`«${n.label}» دست‌کم باید ${min} مورد داشته باشد.`);
  if (live.length > 60 || live.some((x) => typeof x.key !== "string" || !/^[\w-]{1,40}$/.test(x.key))) fail("فهرست بیش از اندازه بزرگ یا نامعتبر است.");
  live.forEach((x) => list(x.nodes));
  return live;
}
const only = <T extends Node>(nodes: Node[]) => (nodes[0] as T) ?? fail("ساختار نامعتبر است.");

/** dictionary objects: one tree per language */
function fillDict(nodes: Node[], fa: Obj, en: Obj) {
  for (const n of list(nodes)) {
    const k = key(n.id);
    if (!Object.hasOwn(fa, k)) continue;
    if (n.t === "f") { if (typeof fa[k] === "string") { fa[k] = txt(n.fa); en[k] = txt(n.en); } }
    else if (n.t === "g") fillDict(n.nodes, fa[k] as Obj, en[k] as Obj);
    else if (n.t === "l" && Array.isArray(fa[k])) {
      const a = fa[k] as unknown[], b = en[k] as unknown[], live = items(n);
      if (typeof a[0] === "string") {
        const f = live.map((it) => only<Field>(it.nodes));
        fa[k] = f.map((x) => txt(x.fa)); en[k] = f.map((x) => txt(x.en));
      } else {
        const rows = live.map((it) => {
          const i = /^\d+$/.test(it.key) && a[Number(it.key)] ? Number(it.key) : 0;
          const x = clone(a[i]) as Obj, y = clone(b[i] ?? a[i]) as Obj;
          fillDict(it.nodes, x, y);
          return [x, y];
        });
        fa[k] = rows.map((r) => r[0]); en[k] = rows.map((r) => r[1]);
      }
    }
  }
}
/** objects whose leaves are {fa,en} */
function fillLoc(nodes: Node[], o: Obj) {
  for (const n of list(nodes)) {
    const k = key(n.id);
    if (!Object.hasOwn(o, k)) continue;
    if (n.t === "f") o[k] = { fa: txt(n.fa), en: txt(n.en) };
    else if (n.t === "g") fillLoc(n.nodes, o[k] as Obj);
  }
}
const byKey = <T>(old: T[], k: string): T | undefined => (/^\d+$/.test(k) ? old[Number(k)] : undefined);
const faqs = (src: Source): Faq[] => items(src.nodes[0]).map((it) => {
  const q = need(it.nodes, "q"), a = need(it.nodes, "a");
  return { q: { fa: q.fa, en: q.en || undefined }, a: { fa: a.fa, en: a.en || undefined } };
});
const optional = (o: Obj, k: string, v: L | undefined) => { if (!v) return; if (v.fa || v.en || o[k]) o[k] = v; };

function packages(P: PackagesConfig, sid: string, part: string, src: Source) {
  if (part === "main") { for (const n of list(src.nodes)) { const k = key(n.id); if (n.t === "f" && Object.hasOwn(P, k)) (P as unknown as Obj)[k] = { fa: txt(n.fa), en: txt(n.en) }; } return; }
  if (part === "plans") {
    P.plans = items(src.nodes[0]).map((it) => {
      const plan = clone(P.plans.find((x) => x.id === it.key) ?? fail("پکیج ناشناخته."));
      plan.name = need(it.nodes, "name");
      for (const k of ["subtitle", "fit", "badge"]) optional(plan as unknown as Obj, k, loc(it.nodes, k));
      plan.basePrice = numOf(it.nodes, "price", plan.basePrice);
      const old = plan.features;
      plan.features = items(find(it.nodes, "features")).map((r) => {
        const f: Feature = { ...(clone(byKey(old, r.key) ?? {}) as Partial<Feature>), label: need(r.nodes, "label"), value: need(r.nodes, "value") };
        optional(f as unknown as Obj, "sub", loc(r.nodes, "sub"));
        const off = find<Bool>(r.nodes, "off");
        if (off && (off.v || f.off !== undefined)) f.off = !!off.v;
        return f;
      });
      return plan;
    });
    return;
  }
  if (part === "durations") {
    const old = P.durations;
    P.durations = items(src.nodes[0]).map((it) => {
      const d = clone(old.find((x) => x.id === it.key) ?? { id: it.key, enabled: true, months: 1, discountPercent: 0, setupFee: 0, label: { fa: "", en: "" } });
      d.label = need(it.nodes, "label");
      optional(d as unknown as Obj, "note", loc(it.nodes, "note"));
      d.months = numOf(it.nodes, "months", d.months) || fail("تعداد ماه باید بیشتر از صفر باشد.");
      d.discountPercent = Math.min(100, numOf(it.nodes, "discount", d.discountPercent));
      d.setupFee = numOf(it.nodes, "setup", d.setupFee);
      return d;
    });
    if (!P.durations.some((d) => d.default && d.enabled)) P.durations[0].default = true;
    return;
  }
  const T = P.terms, n = src.nodes;
  for (const k of ["paymentTitle", "setup", "setupFree", "setupTime", "setupIncludes", "validity"] as const) T[k] = loc(n, k) ?? T[k];
  T.setupAmount = numOf(n, "setupAmount", T.setupAmount);
  T.payment = items(find(n, "payment"), 0).map((it) => ({ when: need(it.nodes, "when"), text: need(it.nodes, "text") }));
  T.notes = items(find(n, "notes"), 0).map((it) => need([{ ...only<Field>(it.nodes), id: "x.text" }], "text"));
  if (T.extras) {
    T.extras = {
      title: loc(n, "extrasTitle") ?? T.extras.title, note: loc(n, "extrasNote") ?? T.extras.note,
      items: items(find(n, "extras"), 0).map((it) => ({ label: need(it.nodes, "label"), value: need(it.nodes, "value") })),
    };
  }
  if (T.redesign) T.redesign = { title: loc(n, "redesignTitle") ?? T.redesign.title, text: loc(n, "redesignText") ?? T.redesign.text };
  void sid;
}

/** Fills a copy of `current` with everything in the model's sources. */
export function applyContent(sources: Record<string, Source>, current: SiteData): SiteData {
  const d = clone(current);
  const PK = { packages: d.instagram, wsp: d.support, wbp: d.build };
  for (const [sid, src] of Object.entries(sources)) {
    if (!src || !Array.isArray(src.nodes)) fail("ساختار نامعتبر است.");
    const [head, part = ""] = sid.split(".");
    if (sid === "site.nav") {
      fillDict(src.nodes.filter((n) => n.id.startsWith("nav.")), d.dictFa.nav as unknown as Obj, d.dictEn.nav as unknown as Obj);
      fillDict(src.nodes.filter((n) => n.id.startsWith("footer.")), d.dictFa.footer as unknown as Obj, d.dictEn.footer as unknown as Obj);
    } else if (sid === "site.contact") {
      const phone = txt(find<Field>(src.nodes, "phone")?.fa, 30).trim(), email = txt(find<Field>(src.nodes, "email")?.fa, 100).trim();
      const digits = phone.replace(/[۰-۹]/g, (c) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(c))).replace(/[^\d+]/g, "");
      if (!/^(\+|0)\d{8,14}$/.test(digits)) fail("شماره‌ی تلفن درست نیست.");
      if (!/^[^\s@<>"']+@[^\s@<>"']+\.[a-z]{2,}$/i.test(email)) fail("ایمیل درست نیست.");
      if (phone !== d.phone.display) d.phone = { display: phone, intl: digits.startsWith("0") ? "+98" + digits.slice(1) : digits };
      d.email = email;
    } else if (head === "home") {
      const k = part as "meta" | "hero" | "services" | "clients" | "cta";
      if (d.dictFa[k]) fillDict(src.nodes, d.dictFa[k] as unknown as Obj, d.dictEn[k] as unknown as Obj);
    } else if (sid === "services.page") fillDict(src.nodes, d.services.fa as unknown as Obj, d.services.en as unknown as Obj);
    else if (sid === "about") fillDict(src.nodes, d.about.fa as unknown as Obj, d.about.en as unknown as Obj);
    else if (sid === "contact.page") fillDict(src.nodes, d.contact.fa as unknown as Obj, d.contact.en as unknown as Obj);
    else if (sid === "pillars") {
      const rows = items(src.nodes[0]).map((it) => {
        const p = d.pillars.find((x) => x.id === it.key) ?? fail("خدمت ناشناخته.");
        for (const k of ["name", "line", "summary", "model", "intro"] as const) p[k] = loc(it.nodes, k) ?? p[k];
        return p;
      });
      let i = 0; // disabled services keep their places
      d.pillars = d.pillars.map((p) => (p.enabled ? rows[i++] ?? p : p));
    } else if (head === "sub") {
      const p = d.pillars.find((x) => x.id === part);
      if (p) p.subs = items(src.nodes[0]).map((it) => ({ icon: byKey(p.subs, it.key)?.icon ?? "layers", name: need(it.nodes, "name"), text: need(it.nodes, "text") })) as typeof p.subs;
    } else if (sid === "web.ui") fillLoc(src.nodes, d.webUi as unknown as Obj);
    else if (head in PK) packages(PK[head as keyof typeof PK], head, part, src);
    else if (sid === "faq.web.build") d.faqWeb.build = faqs(src);
    else if (sid === "faq.web.support") d.faqWeb.support = faqs(src);
    else if (sid === "faq.ui") fillLoc(src.nodes, d.faqUi as unknown as Obj);
    else if (head === "faq" && Object.hasOwn(d.faq, part)) d.faq[part as keyof typeof d.faq] = faqs(src);
    else if (head === "seo" && Object.hasOwn(d.seo, part)) {
      const s = d.seo[part as keyof typeof d.seo];
      s.title = loc(src.nodes, "title") ?? s.title; s.description = loc(src.nodes, "description") ?? s.description;
    }
  }
  return d;
}

export type CustomEntry = { page: { id: string; title: string; path: string; desc: string; sources: string[]; custom?: boolean }; source: Source; removed?: boolean };
/** The new pages made in the panel, as the site shows them at /<lang>/p/<slug>. */
export function customPages(custom: CustomEntry[]): CustomPage[] {
  const out: CustomPage[] = [], used = new Set<string>();
  for (const c of custom.slice(0, 40)) {
    if (c.removed) continue;
    const nodes = list(c.source?.nodes);
    const title = need(nodes, "title"), desc = loc(nodes, "desc") ?? { fa: "", en: "" };
    if (!title.fa.trim()) continue;
    let slug = String(c.page?.path ?? "").toLowerCase().replace(/^p\//, "").replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "page";
    for (let i = 2; used.has(slug); i++) slug = `${slug.replace(/-\d+$/, "")}-${i}`;
    used.add(slug);
    const blocks = items(find<ListN>(nodes, "blocks"), 0).map((it) => ({ h: need(it.nodes, "h"), p: need(it.nodes, "p") })).filter((b) => b.h.fa || b.p.fa);
    out.push({ slug, title, desc, blocks });
  }
  return out;
}
