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
export const SITE_TAGLINE = { fa: "استودیوی طراحی و دیجیتال", en: "Design and digital studio" } as const;
/** Bump this date whenever page content changes: it is the honest `lastmod` of the sitemap. */
export const CONTENT_UPDATED = "2026-11-30";
/** Last day the published prices are valid (end of 1405 in the Solar Hijri calendar). */
export const PRICES_VALID_UNTIL = "2027-03-20";
export const GEO_NOTE = "Prices are in toman unless stated; JSON-LD prices use IRR (1 toman = 10 rial).";

type L = { fa: string; en: string };
/** Title (≤ 60 chars) and description (110–160 chars) of the pages that do not take them from a dictionary. */
export const PAGE_SEO: Record<"services" | PillarId, { title: L; description: L }> = {
  services: {
    title: { fa: "خدمات شباهنگ استودیو: برندینگ، طراحی سایت و اینستاگرام", en: "Services: branding, web and Instagram | Shabahang Studio" },
    description: {
      fa: "سه خدمت شباهنگ استودیو: برندینگ و هویت بصری، طراحی سایت و اپلیکیشن، و شبکه‌های اجتماعی و محتوا با پکیج‌های ماهانه‌ی اینستاگرام.",
      en: "Shabahang Studio's three services: branding and visual identity, web and app development, and social media content with monthly Instagram packages.",
    },
  },
  growth: {
    title: { fa: "پکیج‌های اینستاگرام: مدیریت پیج، ریلز و محتوا | شباهنگ", en: "Instagram packages: page management, reels and content" },
    description: {
      fa: "پکیج برنزی، نقره‌ای و طلایی اینستاگرام با استراتژی محتوا، سناریو، فیلم‌برداری، تدوین ریلز، طراحی پست و استوری و گزارش. قرارداد ۱، ۳ و ۶ ماهه.",
      en: "Bronze, Silver and Gold Instagram packages: content strategy, scripts, filming, reel editing, post and story design and reports. 1, 3 and 6 month contracts.",
    },
  },
  brand: {
    title: { fa: "طراحی لوگو و هویت بصری، کاتالوگ و بسته‌بندی | شباهنگ", en: "Logo and visual identity design, catalogues, packaging" },
    description: {
      fa: "طراحی لوگو و هویت بصری، کاتالوگ و مواد چاپی، بسته‌بندی گرافیکی و موشن لوگو؛ یک زبان بصری یک‌دست برای هر چیزی که مشتری از برند شما می‌بیند.",
      en: "Logo and visual identity design, catalogues and print material, packaging graphics and logo motion: one consistent visual language for your brand.",
    },
  },
  web: {
    title: { fa: "طراحی سایت و اپلیکیشن شرکتی و فروشگاهی | شباهنگ استودیو", en: "Company and store website and app development" },
    description: {
      fa: "طراحی سایت معرفی و فروشگاهی، اپ و پنل سفارشی با ۳ ماه پشتیبانی رایگان بعد از تحویل. قیمت بر اساس نوع کار و پس از جلسه‌ی اول اعلام می‌شود.",
      en: "Company sites, online stores, custom apps and panels with 3 months of free support after launch. Price depends on the type of work and is shared after a first call.",
    },
  },
  it: { title: { fa: "", en: "" }, description: { fa: "", en: "" } },
  product: { title: { fa: "", en: "" }, description: { fa: "", en: "" } },
};
