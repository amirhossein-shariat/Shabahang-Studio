import type { MetadataRoute } from "next";
import { PILLARS } from "@/data/services";
import { FEATURES } from "@/config";
import { CONTENT_UPDATED, SITE_URL } from "@/data/seo";
import { CUSTOM_PAGES } from "@/data/published";

/** Every public page in both languages with hreflang alternates. New services appear automatically (PILLARS.enabled). Bump CONTENT_UPDATED when content changes. */
const PAGES: { page: string; priority: number; freq: "weekly" | "monthly" | "yearly" }[] = [
  { page: "", priority: 1, freq: "weekly" },
  { page: "services", priority: 0.9, freq: "monthly" },
  ...PILLARS.filter((p) => p.enabled).map((p) => ({ page: `services/${p.id}`, priority: p.id === "growth" ? 0.9 : 0.8, freq: "monthly" as const })),
  { page: "about", priority: 0.6, freq: "yearly" },
  { page: "contact", priority: 0.7, freq: "yearly" },
  ...CUSTOM_PAGES.map((p) => ({ page: `p/${p.slug}`, priority: 0.5, freq: "monthly" as const })),
  ...(FEATURES.showWork ? [{ page: "work", priority: 0.7, freq: "monthly" as const }] : []),
];
const url = (lang: string, page: string) => `${SITE_URL}/${lang}${page ? `/${page}` : ""}`;

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.flatMap(({ page, priority, freq }) =>
    (["fa", "en"] as const).map((lang) => ({
      url: url(lang, page), lastModified: CONTENT_UPDATED, changeFrequency: freq, priority,
      alternates: { languages: { fa: url("fa", page), en: url("en", page), "x-default": url("fa", page) } },
    })),
  );
}
