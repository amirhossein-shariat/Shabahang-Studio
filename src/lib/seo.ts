import type { Metadata } from "next";
import { PHONE, EMAIL } from "@/dictionaries";
import { SITE_NAME, SITE_TAGLINE, SITE_URL, PRICES_VALID_UNTIL } from "@/data/seo";
import { INSTAGRAM_PACKAGES as P, WEBSITE_BUILD_PACKAGES as WB, priceFor } from "@/data/packages";
import type { Pillar } from "@/data/services";
import type { Faq } from "@/data/faq";

type Lang = "fa" | "en";
export const abs = (path: string) => `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
/** Path of a public page in each language, e.g. langPath("services/growth") */
export const langPath = (lang: Lang, page: string) => `/${lang}${page ? `/${page}` : ""}`;

/** Metadata shared by every public page: canonical, hreflang (+ x-default), Open Graph and Twitter. The image comes from opengraph-image.tsx. */
export function pageMeta(o: { lang: Lang; page: string; title: string; description: string; noindex?: boolean }): Metadata {
  const url = langPath(o.lang, o.page);
  return {
    title: o.title,
    description: o.description,
    alternates: { canonical: url, languages: { fa: langPath("fa", o.page), en: langPath("en", o.page), "x-default": langPath("fa", o.page) } },
    openGraph: { type: "website", url, siteName: SITE_NAME[o.lang], title: o.title, description: o.description, locale: o.lang === "fa" ? "fa_IR" : "en_US", alternateLocale: o.lang === "fa" ? "en_US" : "fa_IR", images: [{ url: `/${o.lang}/opengraph-image`, width: 1200, height: 630, alt: SITE_NAME[o.lang] }] },
    twitter: { card: "summary_large_image", title: o.title, description: o.description, images: [`/${o.lang}/twitter-image`] },
    robots: o.noindex ? { index: false, follow: false } : { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  };
}

/* ---------------- JSON-LD builders (must always match the visible text of the page) ---------------- */
export const ORG_ID = `${SITE_URL}/#organization`;
export const SITE_ID = `${SITE_URL}/#website`;

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": ["Organization", "ProfessionalService"],
    "@id": ORG_ID,
    name: SITE_NAME.fa,
    alternateName: [SITE_NAME.en, "Shabahang"],
    description: `${SITE_TAGLINE.fa}: طراحی سایت، طراحی لوگو و هویت بصری، مدیریت اینستاگرام و طراحی اپلیکیشن.`,
    url: SITE_URL,
    logo: { "@type": "ImageObject", url: abs("/logo.png"), width: 512, height: 512 },
    areaServed: { "@type": "Country", name: "Iran" },
    knowsAbout: ["طراحی سایت", "طراحی لوگو", "هویت بصری", "مدیریت پیج اینستاگرام", "تولید محتوا", "ساخت ریلز", "طراحی اپلیکیشن"],
    image: abs("/logo.png"),
    email: EMAIL,
    telephone: PHONE.intl,
    contactPoint: [{ "@type": "ContactPoint", contactType: "customer support", telephone: PHONE.intl, email: EMAIL, availableLanguage: ["fa", "en"], hoursAvailable: { "@type": "OpeningHoursSpecification", opens: "09:00", closes: "21:00" } }],
    sameAs: [`https://t.me/${PHONE.intl}`],
    knowsLanguage: ["fa", "en"],
    makesOffer: ["طراحی سایت", "طراحی لوگو و هویت بصری", "مدیریت اینستاگرام", "طراحی اپلیکیشن"].map((n) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: n } })),
  };
}
export function websiteLd(lang: Lang) {
  return { "@context": "https://schema.org", "@type": "WebSite", "@id": SITE_ID, url: SITE_URL, name: SITE_NAME[lang], alternateName: [SITE_NAME[lang === "fa" ? "en" : "fa"], "Shabahang Studio", "شباهنگ"].filter((x, i, a) => x !== SITE_NAME[lang] && a.indexOf(x) === i), inLanguage: lang === "fa" ? "fa-IR" : "en", publisher: { "@id": ORG_ID } };
}
export function breadcrumbLd(lang: Lang, items: { name: string; page: string }[]) {
  return { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: items.map((x, i) => ({ "@type": "ListItem", position: i + 1, name: x.name, item: abs(langPath(lang, x.page)) })) };
}
export function faqLd(lang: Lang, items: Faq[]) {
  return { "@context": "https://schema.org", "@type": "FAQPage", inLanguage: lang, mainEntity: items.map((x) => ({ "@type": "Question", name: x.q[lang] ?? x.q.fa, acceptedAnswer: { "@type": "Answer", text: x.a[lang] ?? x.a.fa } })) };
}
export function serviceLd(lang: Lang, p: Pillar, description: string) {
  const url = abs(langPath(lang, `services/${p.id}`));
  const base = { "@context": "https://schema.org", "@type": "Service", "@id": `${url}#service`, name: p.name[lang], description, url, serviceType: p.name[lang], inLanguage: lang, provider: { "@id": ORG_ID }, availableChannel: { "@type": "ServiceChannel", serviceUrl: abs(langPath(lang, "contact")) } };
  if (p.id === "website") return { ...base, hasOfferCatalog: { "@type": "OfferCatalog", name: WB.title[lang], itemListElement: WB.plans.filter((x) => x.enabled).map((pl) => ({ "@type": "Offer", name: `${pl.name[lang]} (${pl.subtitle?.[lang]})`, url, priceCurrency: "IRR", price: String(Math.round(pl.basePrice * 10_000_000)), validThrough: PRICES_VALID_UNTIL, itemOffered: { "@type": "Service", name: pl.fit?.[lang] ?? pl.name[lang], provider: { "@id": ORG_ID } } })) } };
  if (p.id !== "growth") return base;
  const plans = P.plans.filter((x) => x.enabled), d1 = P.durations.find((d) => d.months === 1) ?? P.durations[0];
  return {
    ...base,
    hasOfferCatalog: {
      "@type": "OfferCatalog", name: P.title[lang],
      itemListElement: plans.map((pl) => ({
        "@type": "Offer", name: pl.name[lang], url, priceCurrency: "IRR", price: String(Math.round(priceFor(pl, d1).total * 1_000_000 * 10)), validThrough: PRICES_VALID_UNTIL,
        priceSpecification: { "@type": "UnitPriceSpecification", priceCurrency: "IRR", price: String(Math.round(priceFor(pl, d1).total * 1_000_000 * 10)), unitText: "1 month contract" },
        description: pl.features.filter((f) => !f.off).map((f) => `${f.label[lang]}: ${f.value[lang]}`).join("؛ "),
        itemOffered: { "@type": "Service", name: pl.name[lang], provider: { "@id": ORG_ID } },
      })),
    },
  };
}
