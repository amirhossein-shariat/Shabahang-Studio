import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/dictionaries";
import { getServicesDict } from "@/dictionaries/services";
import { PILLARS } from "@/data/services";
import { PAGE_SEO } from "@/data/seo";
import { pageMeta, breadcrumbLd } from "@/lib/seo";
import JsonLd from "@/components/JsonLd";
import { SITE_URL as SITE_ORIGIN } from "@/data/seo";
import Header from "@/components/Header";
import { AskUs, Footer, ServiceCard } from "@/components/Sections";

export async function generateMetadata({ params }: PageProps<"/[lang]/services">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return pageMeta({ lang, page: "services", title: PAGE_SEO.services.title[lang], description: PAGE_SEO.services.description[lang] });
}

export default async function ServicesPage({ params }: PageProps<"/[lang]/services">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const [t, home] = [getServicesDict(lang), await getDictionary(lang)];
  const pillars = PILLARS.filter((p) => p.enabled);
  return (
    <>
      <Header lang={lang} t={home.nav} path="services" />
      <JsonLd data={[breadcrumbLd(lang, [{ name: lang === "fa" ? "خانه" : "Home", page: "" }, { name: t.hero.kicker, page: "services" }]), { "@context": "https://schema.org", "@type": "ItemList", name: t.hero.title, itemListElement: pillars.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name[lang], url: `${SITE_ORIGIN}/${lang}/services/${p.id}` })) }]} />
      <main>
        <section className="page-head mx-auto max-w-6xl px-5 pt-28 pb-4 md:pt-36 md:pb-8 md:px-10">
          <p className="text-sm font-bold tracking-[0.25em] text-gold">{t.hero.kicker}</p>
          <h1 className="gold-text mt-4 max-w-3xl text-3xl font-black leading-snug md:text-5xl">{t.hero.title}</h1>
          <p className="mt-6 max-w-2xl leading-8 text-muted">{t.hero.desc}</p>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
          <ul className="grid gap-5 md:grid-cols-2">
            {pillars.map((p) => <li key={p.id}><ServiceCard p={p} lang={lang} level="h2" /></li>)}
          </ul>
        </section>
        <section className="mx-auto max-w-6xl px-5 py-10 md:px-10">
          <h2 className="text-3xl font-black leading-tight md:text-4xl">{t.starters.title}</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {t.starters.items.map((s) => (
              <li key={s.name} className="rounded-2xl border border-white/10 bg-white/[0.03] p-6"><h3 className="text-lg font-black leading-8">{s.name}</h3><p className="mt-3 text-sm leading-7 text-muted">{s.text}</p></li>
            ))}
          </ul>
        </section>
        <AskUs t={t.cta} lang={lang} />
      </main>
      <Footer t={home.footer} nav={home.nav} lang={lang} />
    </>
  );
}
