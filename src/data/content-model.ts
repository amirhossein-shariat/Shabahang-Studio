/**
 * CONTENT MODEL for the CEO page manager («مدیریت صفحات» in the CEO panel).
 *
 * One list of SOURCES (each source = one piece of content that may appear on several pages) and one list of PAGES
 * (each page says which sources it shows). A source that is used by more than one page is "shared": editing it once
 * changes it everywhere. IMPORTANT RULE FOR WHOEVER BUILDS A NEW PAGE OR NEW CONTENT:
 *   1. put the editable texts in a source below (or reuse an existing source so the content stays linked),
 *   2. add the page to PAGES with the sources it shows,
 *   so that it appears in the CEO panel automatically. See docs/memory/admin-panel.md.
 * The model is plain JSON (it is sent to the panel). Texts are bilingual {fa,en}; numbers and switches are single values.
 */
import { PHONE_BASE, EMAIL_BASE, type Dict } from "@/dictionaries";
import faDict, { faBase } from "@/dictionaries/fa";
import enDict, { enBase } from "@/dictionaries/en";
import { ABOUT_BASE, CONTACT_BASE, type AboutDict, type ContactDict } from "@/dictionaries/pages";
import { SERVICES_BASE, type ServicesDict } from "@/dictionaries/services";
import { PILLARS_BASE, type Pillar } from "@/data/services";
import { INSTAGRAM_PACKAGES_BASE, WEBSITE_SUPPORT_PACKAGES_BASE, WEBSITE_BUILD_PACKAGES_BASE, type PackagesConfig } from "@/data/packages";
import { WEB_UI_BASE } from "@/data/web-service";
import { FAQ_BASE, FAQ_UI_BASE, FAQ_WEB_BASE, type Faq } from "@/data/faq";
import { PAGE_SEO_BASE } from "@/data/seo";
import { published } from "@/data/published";

/** Everything the panel can edit, in the shapes the pages use. Keys are the keys of a published patch. */
export type SiteData = {
  dictFa: Dict; dictEn: Dict; phone: { display: string; intl: string }; email: string;
  about: { fa: AboutDict; en: AboutDict }; contact: { fa: ContactDict; en: ContactDict }; services: { fa: ServicesDict; en: ServicesDict };
  pillars: Pillar[]; instagram: PackagesConfig; support: PackagesConfig; build: PackagesConfig;
  webUi: typeof WEB_UI_BASE; faqWeb: { build: Faq[]; support: Faq[] }; faq: typeof FAQ_BASE; faqUi: typeof FAQ_UI_BASE; seo: typeof PAGE_SEO_BASE;
};
/** the texts as written in the code */
export const BASE_DATA: SiteData = {
  dictFa: faBase, dictEn: enBase, phone: PHONE_BASE, email: EMAIL_BASE, about: ABOUT_BASE, contact: CONTACT_BASE, services: SERVICES_BASE,
  pillars: PILLARS_BASE, instagram: INSTAGRAM_PACKAGES_BASE, support: WEBSITE_SUPPORT_PACKAGES_BASE, build: WEBSITE_BUILD_PACKAGES_BASE,
  webUi: WEB_UI_BASE, faqWeb: FAQ_WEB_BASE, faq: FAQ_BASE, faqUi: FAQ_UI_BASE, seo: PAGE_SEO_BASE,
};
/** what the running site shows (code + the release it was built with) */
export const liveData = (): SiteData => ({
  ...(Object.fromEntries(Object.entries(BASE_DATA).map(([k, v]) => [k, published(k, v as unknown)])) as unknown as SiteData),
  dictFa: faDict, dictEn: enDict,
});

export type Field = { t: "f"; id: string; label: string; fa: string; en: string; long?: boolean; same?: boolean };
export type Num = { t: "n"; id: string; label: string; v: number; unit?: string };
export type Bool = { t: "b"; id: string; label: string; v: boolean; yes: string };
export type Group = { t: "g"; id: string; label: string; nodes: Node[] };
export type Item = { key: string; nodes: Node[]; extra?: Record<string, unknown>; removed?: boolean };
export type ListN = { t: "l"; id: string; label: string; itemLabel: string; fixed?: boolean; items: Item[]; template: Node[]; templateExtra?: Record<string, unknown> };
export type Node = Field | Num | Bool | Group | ListN;
export type Source = { id: string; title: string; hint?: string; all?: boolean; nodes: Node[] };
export type PageDef = { id: string; title: string; path: string; desc: string; sources: string[]; custom?: boolean };
export type ContentModel = { version: 1; sources: Record<string, Source>; pages: PageDef[] };

/* ---------- Persian labels for dictionary keys ---------- */
const LABELS: Record<string, string> = {
  meta: "عنوان و توضیح برای گوگل", title: "عنوان", description: "توضیح", kicker: "عنوان کوچک بالای تیتر", intro: "متن معرفی", desc: "توضیح",
  text: "متن", name: "نام", button: "متن دکمه", cta: "دکمه‌ی دعوت به اقدام", label: "برچسب", sub: "زیرعنوان", eyebrow: "عنوان بالای صفحه",
  tagline: "شعار", cta1: "دکمه‌ی اول", cta2: "دکمه‌ی دوم", scroll: "راهنمای اسکرول", hero: "بالای صفحه", nav: "منو", footer: "پاورقی", rights: "متن حقوق",
  work: "نمونه‌کارها", note: "یادداشت", placeholder: "متن جایگزین", all: "دکمه‌ی همه", clients: "مشتریان", services: "خدمات", steps: "ترتیب کار",
  promise: "تعهدها", team: "تیم", concept: "حال‌وهوای برند", channels: "راه‌های ارتباطی", form: "فرم", items: "موارد", starters: "پیشنهادهای آماده",
  back: "لینک بازگشت", phone: "تلفن", call: "دکمه‌ی تماس", telegram: "تلگرام", bale: "بله", email: "ایمیل", hours: "عنوان ساعت پاسخ‌گویی",
  hoursValue: "ساعت پاسخ‌گویی", reach: "عنوان راه تماس", reachHint: "راهنمای راه تماس", message: "عنوان پیام", submit: "متن دکمه‌ی ارسال",
  opened: "پیام پس از باز شدن ایمیل", fallback: "پیام جایگزین", required: "پیام خطای فیلد اجباری", subject: "موضوع ایمیل", bodyName: "برچسب نام در ایمیل",
  bodyReach: "برچسب راه تماس در ایمیل", bodyService: "برچسب موضوع در ایمیل", talk: "دکمه‌ی درخواست مشاوره", studio: "درباره‌ی ما", contact: "تماس",
  login: "ورود", panel: "پنل کاربری", free: "موارد رایگان", paid: "موارد پولی", freeTitle: "عنوان بخش رایگان", paidTitle: "عنوان بخش پولی", plans: "توضیح پکیج‌ها",
  domain: "توضیح دامنه", emailLabel: "برچسب ایمیل", phoneLabel: "برچسب تلفن",
};
const lab = (k: string) => LABELS[k] ?? k;
const LONG = /text|desc|intro|plans|note|fallback|opened|hint|placeholder|subtitle/;

const F = (id: string, label: string, fa: string, en: string, long?: boolean): Field => ({ t: "f", id, label, fa, en, long: long ?? (fa.length > 70 || en.length > 70) });
const L = (id: string, label: string, v: { fa: string; en: string }, long?: boolean): Field => F(id, label, v.fa, v.en, long);

type Dyn = Record<string, unknown> | unknown[] | string | number | undefined;
/** Align a Persian dictionary object with its English twin and turn every text into a bilingual field. */
function fromDicts(fa: Record<string, Dyn>, en: Record<string, Dyn> | undefined, path: string, skip: string[] = []): Node[] {
  const out: Node[] = [];
  for (const k of Object.keys(fa)) {
    if (skip.includes(k)) continue;
    const a = fa[k], b = en?.[k], id = `${path}.${k}`;
    if (typeof a === "string") out.push(F(id, lab(k), a, typeof b === "string" ? b : "", LONG.test(k) || a.length > 70));
    else if (Array.isArray(a)) {
      const arr = b as unknown[] | undefined;
      const strings = a.length > 0 && typeof a[0] === "string";
      const items: Item[] = a.map((x, i) => ({
        key: String(i),
        nodes: strings ? [F(`${id}[${i}].text`, "متن", x as string, (arr?.[i] as string) ?? "")] : fromDicts(x as Record<string, Dyn>, arr?.[i] as Record<string, Dyn>, `${id}[${i}]`, skip),
      }));
      const blank = (n: Node): Node => (n.t === "f" ? { ...n, id: n.id.replace(/\[\d+\]/, "[{ID}]"), fa: "", en: "" } : n.t === "g" ? { ...n, nodes: n.nodes.map(blank) } : n);
      out.push({ t: "l", id, label: lab(k), itemLabel: "مورد", items, template: items[0] ? items[0].nodes.map(blank) : [F(`${id}[{ID}].text`, "متن", "", "")] });
    } else if (a && typeof a === "object") out.push({ t: "g", id, label: lab(k), nodes: fromDicts(a as Record<string, Dyn>, b as Record<string, Dyn>, id, skip) });
  }
  return out;
}
/** Objects whose leaves are already {fa,en} pairs (the src/data files). */
function fromLoc(o: Record<string, { fa: string; en: string }>, path: string, labels: Record<string, string>): Node[] {
  return Object.keys(o).map((k) => L(`${path}.${k}`, labels[k] ?? k, o[k]));
}
const blankL = (id: string, label: string): Field => F(id, label, "", "");

export function buildContentModel(d: SiteData = liveData()): ContentModel {
  const S: Record<string, Source> = {};
  const add = (s: Source) => { S[s.id] = s; };
  const faD = d.dictFa, enD = d.dictEn;

  /* site-wide */
  add({ id: "site.nav", title: "منو و پاورقی", all: true, nodes: [...fromDicts(faD.nav as unknown as Record<string, Dyn>, enD.nav as unknown as Record<string, Dyn>, "nav"), ...fromDicts(faD.footer as unknown as Record<string, Dyn>, enD.footer as unknown as Record<string, Dyn>, "footer")] });
  add({ id: "site.contact", title: "اطلاعات تماس (تلفن و ایمیل)", hint: "یک‌بار اینجا تغییر دهید، همه‌جا عوض می‌شود.", all: true, nodes: [
    { ...F("site.phone", "شماره‌ی تلفن / تلگرام / بله", d.phone.display, d.phone.display, false), same: true },
    { ...F("site.email", "ایمیل", d.email, d.email, false), same: true },
  ] });

  /* home */
  add({ id: "home.meta", title: "عنوان و توضیح صفحه‌ی اصلی (برای گوگل)", nodes: fromDicts(faD.meta as unknown as Record<string, Dyn>, enD.meta as unknown as Record<string, Dyn>, "home.meta") });
  add({ id: "home.hero", title: "بالای صفحه‌ی اصلی", nodes: fromDicts(faD.hero as unknown as Record<string, Dyn>, enD.hero as unknown as Record<string, Dyn>, "home.hero") });
  add({ id: "home.services", title: "عنوان بخش خدمات", nodes: fromDicts(faD.services as unknown as Record<string, Dyn>, enD.services as unknown as Record<string, Dyn>, "home.services") });
  add({ id: "home.clients", title: "مشتریان ما", nodes: fromDicts(faD.clients as unknown as Record<string, Dyn>, enD.clients as unknown as Record<string, Dyn>, "home.clients") });
  add({ id: "home.cta", title: "پایین صفحه‌ی اصلی (شروع پروژه)", nodes: fromDicts(faD.cta as unknown as Record<string, Dyn>, enD.cta as unknown as Record<string, Dyn>, "home.cta") });

  /* services (shared by home cards, overview, service pages, contact list) */
  const pillars = d.pillars.filter((p) => p.enabled);
  const pillarNodes = (p: (typeof pillars)[number], id: string): Node[] => [
    L(`${id}.name`, "نام خدمت", p.name), L(`${id}.line`, "شعار", p.line), L(`${id}.summary`, "خلاصه (روی کارت)", p.summary, true),
    L(`${id}.model`, "نحوه‌ی همکاری", p.model), L(`${id}.intro`, "متن معرفی", p.intro, true),
  ];
  add({ id: "pillars", title: "خدمت‌ها: نام، شعار و خلاصه", hint: "در صفحه‌ی اصلی، خدمات، صفحه‌ی هر خدمت و فرم تماس مشترک است.", nodes: [{
    t: "l", id: "pillars", label: "خدمت‌ها", itemLabel: "خدمت", fixed: true,
    items: pillars.map((p) => ({ key: p.id, nodes: pillarNodes(p, `pillars[${p.id}]`) })),
    template: [],
  }] });
  for (const p of pillars) {
    const subT = (id: string): Node[] => [blankL(`${id}.name`, "نام"), blankL(`${id}.text`, "توضیح")];
    add({ id: `sub.${p.id}`, title: `زیرخدمت‌های «${p.name.fa}»`, nodes: [{
      t: "l", id: `sub.${p.id}`, label: "زیرخدمت‌ها", itemLabel: "زیرخدمت",
      items: p.subs.map((s, i) => ({ key: String(i), extra: { icon: s.icon }, nodes: [L(`sub.${p.id}[${i}].name`, "نام", s.name), L(`sub.${p.id}[${i}].text`, "توضیح", s.text, true)] })),
      template: subT(`sub.${p.id}[{ID}]`), templateExtra: { icon: "layers" },
    }] });
  }
  const sv = (l: "fa" | "en") => d.services[l] as unknown as Record<string, Dyn>;
  add({ id: "services.page", title: "صفحه‌ی خدمات (نمای کلی)", nodes: fromDicts(sv("fa"), sv("en"), "services.page", ["it", "price"]) });
  /* website / app service pages: the two big options, card labels and buttons */
  const uiLabels: Record<string, string> = { chooseTitle: "عنوان انتخاب (چه کاری لازم دارید؟)", website: "طراحی سایت", app: "طراحی اپلیکیشن", build: "گزینه‌ی ساخت", support: "گزینه‌ی پشتیبانی", title: "عنوان", text: "توضیح", afterBuild: "جمله‌ی پایین ساخت سایت", afterBuildLink: "دکمه‌ی لینک به پشتیبانی", fitLabel: "برچسب «مناسب برای»", from: "برچسب مبلغ کل", perMonth: "برچسب معادل ماهانه", fullTable: "دکمه‌ی جدول کامل", hideTable: "دکمه‌ی بستن جدول", tableTitle: "عنوان جدول کامل", pdf: "دکمه‌ی دانلود PDF", printable: "لینک صفحه‌ی چاپی", consult: "دکمه‌ی مشاوره‌ی رایگان" };
  const flat = (o: Record<string, unknown>, path: string): Node[] => Object.keys(o).map((k) => { const v = o[k] as { fa?: string; en?: string } & Record<string, unknown>; return typeof v.fa === "string" ? L(`${path}.${k}`, uiLabels[k] ?? k, v as { fa: string; en: string }) : { t: "g", id: `${path}.${k}`, label: uiLabels[k] ?? k, nodes: flat(v, `${path}.${k}`) } as Node; });
  add({ id: "web.ui", title: "طراحی سایت و اپلیکیشن: گزینه‌ها و دکمه‌ها", hint: "دو گزینه‌ی بزرگ «ساخت» و «پشتیبانی» و برچسب‌های کارت پکیج.", nodes: flat(d.webUi as unknown as Record<string, unknown>, "web.ui") });

  /* Packages: Instagram and website support (both also drive their printable price lists) */
  const pkgSources = (P: PackagesConfig, sid: string, p: string, nm: string) => {
    const web = !!p;
    const pk = (k: string, label: string, v: { fa: string; en: string }) => L(`${p}pk.${k}`, label, v);
    add({ id: `${sid}.main`, title: `متن‌های بالای ${nm}`, nodes: [
      pk("kicker", "عنوان کوچک", P.kicker), pk("title", "عنوان", P.title), { ...pk("subtitle", "زیرعنوان", P.subtitle), long: true },
      pk("currency", "واحد پول", P.currency), pk("durationTitle", "عنوان مدت قرارداد", P.durationTitle), pk("monthlyLabel", "برچسب معادل ماهانه", P.monthlyLabel),
      ...(web ? [pk("footnote", "متن لینک لیست قیمت چاپی (صفحه‌ی طراحی سایت)", P.footnote)] : [pk("setupIncluded", "برچسب راه‌اندازی زیر قیمت", P.setupIncluded)]), pk("discountLabel", "برچسب تخفیف", P.discountLabel), pk("cta", "دکمه‌ی پکیج", P.cta),
    ] });
    const featT = (id: string): Node[] => [blankL(`${id}.label`, "عنوان ردیف"), ...(web ? [blankL(`${id}.sub`, "زیرعنوان ردیف (کوچک)")] : []), blankL(`${id}.value`, "مقدار"), { t: "b", id: `${id}.off`, label: "این پکیج شامل نمی‌شود", v: false, yes: "شامل نمی‌شود" }];
    add({ id: `${sid}.plans`, title: "پکیج‌ها: نام، قیمت و امکانات", hint: "قیمت‌ها به میلیون تومان و ماهانه‌اند؛ مبلغ کل هر مدت خودکار حساب می‌شود.", nodes: [{
      t: "l", id: `${sid}.plans`, label: "پکیج‌ها", itemLabel: "پکیج", fixed: true,
      items: P.plans.map((pl) => ({ key: pl.id, nodes: [
        L(`${p}pl[${pl.id}].name`, "نام پکیج", pl.name), ...(web ? [L(`${p}pl[${pl.id}].subtitle`, "زیرعنوان پکیج", pl.subtitle ?? { fa: "", en: "" })] : []), ...(pl.fit ? [L(`${p}pl[${pl.id}].fit`, "«مناسب برای» (روی کارت)", pl.fit)] : []), L(`${p}pl[${pl.id}].badge`, "برچسب ویژه (مثلاً پیشنهادی)", pl.badge ?? { fa: "", en: "" }),
        { t: "n", id: `${p}pl[${pl.id}].price`, label: "قیمت پایه‌ی ماهانه", v: pl.basePrice, unit: "میلیون تومان" },
        { t: "l", id: `${p}pl[${pl.id}].features`, label: "امکانات پکیج", itemLabel: "ردیف", items: pl.features.map((f, i) => ({ key: String(i), nodes: [
          L(`${p}pl[${pl.id}].features[${i}].label`, "عنوان ردیف", f.label), ...(web ? [L(`${p}pl[${pl.id}].features[${i}].sub`, "زیرعنوان ردیف (کوچک)", f.sub ?? { fa: "", en: "" })] : []), L(`${p}pl[${pl.id}].features[${i}].value`, "مقدار", f.value), { t: "b", id: `${p}pl[${pl.id}].features[${i}].off`, label: "این پکیج شامل نمی‌شود", v: !!f.off, yes: "شامل نمی‌شود" },
        ] })), template: featT(`${p}pl[${pl.id}].features[{ID}]`) },
      ] })),
      template: [],
    }] });
    add({ id: `${sid}.durations`, title: "مدت قرارداد، تخفیف و هزینه‌ی راه‌اندازی", nodes: [{
      t: "l", id: `${sid}.durations`, label: "مدت‌ها", itemLabel: "مدت",
      items: P.durations.map((d) => ({ key: d.id, nodes: [
        L(`${p}du[${d.id}].label`, "نام مدت", d.label), ...(d.note ? [L(`${p}du[${d.id}].note`, "یادداشت زیر نام (کوچک)", d.note)] : []), { t: "n", id: `${p}du[${d.id}].months`, label: "تعداد ماه", v: d.months, unit: "ماه" },
        { t: "n", id: `${p}du[${d.id}].discount`, label: "درصد تخفیف", v: d.discountPercent, unit: "٪" }, { t: "n", id: `${p}du[${d.id}].setup`, label: "هزینه‌ی راه‌اندازی این مدت (۰ = رایگان)", v: d.setupFee, unit: "میلیون تومان" },
      ] })),
      template: [blankL(`${p}du[{ID}].label`, "نام مدت"), { t: "n", id: `${p}du[{ID}].months`, label: "تعداد ماه", v: 1, unit: "ماه" }, { t: "n", id: `${p}du[{ID}].discount`, label: "درصد تخفیف", v: 0, unit: "٪" }, { t: "n", id: `${p}du[{ID}].setup`, label: "هزینه‌ی راه‌اندازی این مدت (۰ = رایگان)", v: 0, unit: "میلیون تومان" }],
    }] });
    const T = P.terms;
    add({ id: `${sid}.terms`, title: "شرایط پرداخت، راه‌اندازی و یادداشت‌ها", nodes: [
      L(`${p}tm.paymentTitle`, "عنوان شرایط پرداخت", T.paymentTitle),
      { t: "l", id: `${p}tm.payment`, label: "شرایط پرداخت", itemLabel: "شرط", items: T.payment.map((x, i) => ({ key: String(i), nodes: [L(`${p}tm.payment[${i}].when`, "مدت", x.when), L(`${p}tm.payment[${i}].text`, "شرط", x.text)] })), template: [blankL(`${p}tm.payment[{ID}].when`, "مدت"), blankL(`${p}tm.payment[{ID}].text`, "شرط")] },
      { t: "n", id: `${p}tm.setupAmount`, label: "مبلغ هزینه‌ی راه‌اندازی", v: T.setupAmount, unit: "میلیون تومان" },
      L(`${p}tm.setup`, "عنوان هزینه‌ی راه‌اندازی", T.setup), L(`${p}tm.setupFree`, "توضیح هزینه‌ی راه‌اندازی", T.setupFree, true), L(`${p}tm.setupTime`, "زمان راه‌اندازی", T.setupTime, true), L(`${p}tm.setupIncludes`, "راه‌اندازی شامل چه چیزهایی است", T.setupIncludes, true),
      { t: "l", id: `${p}tm.notes`, label: "یادداشت‌ها", itemLabel: "یادداشت", items: T.notes.map((n, i) => ({ key: String(i), nodes: [L(`${p}tm.notes[${i}].text`, "متن", n, true)] })), template: [blankL(`${p}tm.notes[{ID}].text`, "متن")] },
      ...(T.extras ? [
        L(`${p}tm.extrasTitle`, "عنوان کادر خدمات اضافه", T.extras.title),
        { t: "l", id: `${p}tm.extras`, label: "خدمات اضافه", itemLabel: "مورد", items: T.extras.items.map((x, i) => ({ key: String(i), nodes: [L(`${p}tm.extras[${i}].label`, "عنوان", x.label), L(`${p}tm.extras[${i}].value`, "مبلغ / شرط", x.value)] })), template: [blankL(`${p}tm.extras[{ID}].label`, "عنوان"), blankL(`${p}tm.extras[{ID}].value`, "مبلغ / شرط")] } as Node,
        L(`${p}tm.extrasNote`, "یادداشت زیر خدمات اضافه", T.extras.note, true),
      ] : []),
      ...(T.redesign ? [L(`${p}tm.redesignTitle`, "عنوان بند بازطراحی", T.redesign.title), L(`${p}tm.redesignText`, "متن بند بازطراحی", T.redesign.text, true)] : []),
      L(`${p}tm.validity`, "اعتبار قیمت‌ها", T.validity),
    ] });
  };
  pkgSources(d.instagram, "packages", "", "پکیج‌های اینستاگرام");
  pkgSources(d.support, "wsp", "wsp.", "پکیج‌های پشتیبانی سایت");
  pkgSources(d.build, "wbp", "wbp.", "پکیج‌های ساخت سایت");

  /* FAQ */
  const faqIds = pillars.map((p) => p.id);
  const faqSet = (sid: string, q: Faq[], title: string) => add({ id: sid, title, hint: "هر تعداد پرسش اضافه یا حذف کنید؛ آکاردئون خودش تنظیم می‌شود.", nodes: [{
    t: "l", id: sid, label: "پرسش‌ها", itemLabel: "پرسش",
    items: q.map((x, i) => ({ key: String(i), nodes: [F(`${sid}[${i}].q`, "پرسش", x.q.fa, x.q.en ?? "", false), F(`${sid}[${i}].a`, "پاسخ", x.a.fa, x.a.en ?? "", true)] })),
    template: [blankL(`${sid}[{ID}].q`, "پرسش"), { ...blankL(`${sid}[{ID}].a`, "پاسخ"), long: true }],
  }] });
  faqSet("faq.web.build", d.faqWeb.build, "سوالات متداول ساخت سایت");
  faqSet("faq.web.support", d.faqWeb.support, "سوالات متداول پشتیبانی سایت");
  for (const id of faqIds) {
    if (id === "website") continue;
    const q = d.faq[id];
    add({ id: `faq.${id}`, title: "سوالات متداول", hint: "هر تعداد پرسش اضافه یا حذف کنید؛ کاروسل/آکاردئون خودش تنظیم می‌شود.", nodes: [{
      t: "l", id: `faq.${id}`, label: "پرسش‌ها", itemLabel: "پرسش",
      items: q.map((x, i) => ({ key: String(i), nodes: [F(`faq.${id}[${i}].q`, "پرسش", x.q.fa, x.q.en ?? "", false), F(`faq.${id}[${i}].a`, "پاسخ", x.a.fa, x.a.en ?? "", true)] })),
      template: [blankL(`faq.${id}[{ID}].q`, "پرسش"), { ...blankL(`faq.${id}[{ID}].a`, "پاسخ"), long: true }],
    }] });
  }
  add({ id: "faq.ui", title: "عنوان‌های بخش سوالات متداول", nodes: fromLoc(d.faqUi as unknown as Record<string, { fa: string; en: string }>, "faq.ui", { title: "عنوان", sub: "زیرعنوان", list: "دکمه‌ی نمایش فهرست", carousel: "دکمه‌ی نمایش کاروسل", of: "کلمه‌ی «از»", prev: "پرسش قبلی", next: "پرسش بعدی", moreTitle: "عنوان کارت پایانی", moreText: "متن کارت پایانی", moreButton: "دکمه‌ی کارت پایانی" }) });

  /* SEO titles and descriptions (what Google and AI assistants show) */
  for (const id of ["services", ...pillars.map((x) => x.id)] as const) {
    const s = d.seo[id as keyof typeof d.seo];
    add({ id: `seo.${id}`, title: "عنوان و توضیح برای گوگل و هوش مصنوعی (سئو)", hint: "عنوان تا ۶۰ نویسه و توضیح ۱۱۰ تا ۱۶۰ نویسه؛ روی نتیجه‌ی جست‌وجو و پیش‌نمایش شبکه‌ها دیده می‌شود.", nodes: [L(`seo.${id}.title`, "عنوان صفحه (سئو)", s.title), L(`seo.${id}.description`, "توضیح صفحه (سئو)", s.description, true)] });
  }

  /* about / contact */
  const ab = (l: "fa" | "en") => d.about[l] as unknown as Record<string, Dyn>;
  add({ id: "about", title: "متن‌های صفحه‌ی درباره‌ی ما", nodes: fromDicts(ab("fa"), ab("en"), "about") });
  const ct = (l: "fa" | "en") => d.contact[l] as unknown as Record<string, Dyn>;
  add({ id: "contact.page", title: "متن‌های صفحه‌ی تماس", hint: "فهرست «موضوع» فرم از نام خدمت‌ها ساخته می‌شود و با آن‌ها هماهنگ است.", nodes: fromDicts(ct("fa"), ct("en"), "contact", ["services"]) });

  const PAGES: PageDef[] = [
    { id: "global", title: "همه‌ی صفحات: منو، پاورقی و تماس", path: "", desc: "چیزهایی که در همه‌ی صفحه‌ها دیده می‌شوند.", sources: ["site.nav", "site.contact"] },
    { id: "home", title: "صفحه‌ی اصلی", path: "", desc: "اولین صفحه‌ای که بازدیدکننده می‌بیند.", sources: ["home.meta", "home.hero", "home.services", "pillars", "home.clients", "home.cta"] },
    { id: "services", title: "خدمات (نمای کلی)", path: "services", desc: "کارت همه‌ی خدمت‌ها و پیشنهادهای آماده.", sources: ["services.page", "seo.services", "pillars"] },
    ...pillars.map((p) => ({
      id: `svc-${p.id}`, title: `${p.name.fa}`, path: `services/${p.id}`, desc: "صفحه‌ی اختصاصی این خدمت.",
      sources: ["pillars", `seo.${p.id}`, `sub.${p.id}`, ...(p.id === "website" ? ["web.ui", "wbp.main", "wbp.plans", "wbp.durations", "wbp.terms", "faq.web.build", "wsp.main", "wsp.plans", "wsp.durations", "wsp.terms", "faq.web.support"] : []), ...(p.id === "app" ? ["web.ui"] : []), ...(p.id === "growth" ? ["packages.main", "packages.plans", "packages.durations", "packages.terms"] : []), ...(p.id === "website" ? [] : [`faq.${p.id}`]), "faq.ui"],
    })),
    { id: "about", title: "درباره‌ی ما", path: "about", desc: "معرفی استودیو.", sources: ["about"] },
    { id: "contact", title: "تماس با ما", path: "contact", desc: "راه‌های ارتباط و فرم درخواست.", sources: ["contact.page", "pillars"] },
    { id: "pricelist", title: "لیست قیمت چاپی (PDF اینستاگرام)", path: "price-list/instagram", desc: "صفحه‌ی A4 که از آن PDF لیست قیمت ساخته می‌شود.", sources: ["packages.main", "packages.plans", "packages.durations", "packages.terms", "site.contact"] },
    { id: "pricelist-wbp", title: "لیست قیمت چاپی (PDF ساخت سایت)", path: "price-list/website-build", desc: "صفحه‌ی A4 پکیج‌های ساخت سایت که PDF از آن ساخته می‌شود.", sources: ["wbp.main", "wbp.plans", "wbp.durations", "wbp.terms", "site.contact"] },
    { id: "pricelist-wsp", title: "لیست قیمت چاپی (PDF پشتیبانی سایت)", path: "price-list/website-support", desc: "صفحه‌ی A4 پکیج‌های پشتیبانی سایت که PDF از آن ساخته می‌شود.", sources: ["wsp.main", "wsp.plans", "wsp.durations", "wsp.terms", "site.contact"] },
  ];
  return { version: 1, sources: S, pages: PAGES };
}
