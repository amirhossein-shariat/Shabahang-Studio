/**
 * SEO + GEO (generative-engine optimisation) settings. One place for everything search engines and AI assistants read.
 * RULE (CLAUDE.md §۱ item 9): every new page or new service must be added here and to `sitemap.ts` (it is automatic for
 * services that are enabled in `PILLARS`), must have a unique title (≤ 60 characters), a description (110–160 characters),
 * one <h1>, JSON-LD that matches the visible text, and must be listed in `llms.txt`. Checklist: docs/seo-geo.md.
 */
import type { PillarId } from "./services";

/** Public address. The domain is not registered yet: set NEXT_PUBLIC_SITE_URL when it is (default below is the planned one). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://shabahangstudio.ir").replace(/\/$/, "");
export const SITE_NAME = { fa: "شباهنگ استودیو", en: "Shabahang Studio" } as const;
export const SITE_TAGLINE = { fa: "استودیو طراحی و دیجیتال", en: "Design and digital studio" } as const;
/** Bump this date whenever page content changes: it is the honest `lastmod` of the sitemap. */
export const CONTENT_UPDATED = "2027-01-01";
/** Last day the published prices are valid (end of 1405 in the Solar Hijri calendar). */
export const PRICES_VALID_UNTIL = "2027-03-20";
export const GEO_NOTE = "Prices are in toman unless stated; JSON-LD prices use IRR (1 toman = 10 rial).";

type L = { fa: string; en: string };
/** Title (≤ 60 chars) and description (110–160 chars) of the pages that do not take them from a dictionary. */
export const PAGE_SEO: Record<"services" | PillarId, { title: L; description: L }> = {
  services: {
    title: { fa: "خدمات و قیمت‌ها: سایت، لوگو، اینستاگرام | شباهنگ", en: "Services: websites, logos and Instagram | Shabahang" },
    description: {
      fa: "خدمات شباهنگ استودیو: طراحی سایت با قیمت ثابت، طراحی لوگو و هویت بصری، مدیریت اینستاگرام با پکیج ماهانه و طراحی اپلیکیشن. مشاوره اول رایگان است.",
      en: "Shabahang Studio's services: fixed-price websites, logo and brand identity, Instagram management in monthly packages, and app design. First call free.",
    },
  },
  growth: {
    title: { fa: "مدیریت اینستاگرام: پکیج و قیمت ادمین پیج | شباهنگ", en: "Instagram management packages and prices | Shabahang" },
    description: {
      fa: "مدیریت پیج اینستاگرام با پکیج برنزی، نقره‌ای و طلایی: تقویم محتوا، سناریو، تدوین ریلز، فیلم‌برداری، طراحی پست و استوری و گزارش. قیمت‌ها را ببینید.",
      en: "Bronze, Silver and Gold Instagram packages: content calendar, scripts, filming, reel editing, post and story design and reports. See the prices.",
    },
  },
  brand: {
    title: { fa: "طراحی لوگو و هویت بصری، کاتالوگ و بسته‌بندی | شباهنگ", en: "Logo and brand identity design, catalogue, packaging" },
    description: {
      fa: "طراحی لوگو، هویت بصری و ست اداری، کاتالوگ، بسته‌بندی و لوگو موشن. مراحل کار و آنچه تحویل می‌گیرید را ببینید و مشاوره رایگان بگیرید.",
      en: "Logo design, visual identity and stationery, catalogues, packaging and logo animation. See the stages and what you receive, and get a free consultation.",
    },
  },
  website: {
    title: { fa: "طراحی سایت شرکتی و فروشگاهی: قیمت و پکیج | شباهنگ", en: "Website design: packages and prices | Shabahang" },
    description: {
      fa: "طراحی سایت شرکتی، فروشگاهی و نوبت‌دهی با کدنویسی اختصاصی، قیمت ثابت و ضمانت رفع باگ؛ همراه با پکیج‌های پشتیبانی ماهانه سایت و مشاوره رایگان.",
      en: "Company, store and booking websites with custom code, a fixed price and a bug-fix warranty, plus monthly website support packages and a free first call.",
    },
  },
  app: {
    title: { fa: "طراحی اپلیکیشن و پنل مدیریت اختصاصی | شباهنگ", en: "Custom app and admin panel design | Shabahang Studio" },
    description: {
      fa: "طراحی و ساخت اپلیکیشن و پنل مدیریت اختصاصی مطابق روند کار شما؛ از نیازسنجی رایگان و فهرست امکانات تا برنامه‌نویسی، آموزش و پشتیبانی.",
      en: "Custom apps and admin panels built around how you work: from a free consultation and feature list to programming, training and ongoing support.",
    },
  },
  it: { title: { fa: "", en: "" }, description: { fa: "", en: "" } },
  product: { title: { fa: "", en: "" }, description: { fa: "", en: "" } },
};
