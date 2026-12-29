import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/dictionaries";
import { CUSTOM_PAGES } from "@/data/published";
import Header from "@/components/Header";
import { Footer } from "@/components/Sections";
import JsonLd from "@/components/JsonLd";
import { pageMeta, breadcrumbLd } from "@/lib/seo";

/* Pages made in «مدیریت صفحات». Only the published ones exist; everything else is a 404. */
export const dynamicParams = false;
export const generateStaticParams = () => CUSTOM_PAGES.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: PageProps<"/[lang]/p/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const p = CUSTOM_PAGES.find((x) => x.slug === slug);
  if (!hasLocale(lang) || !p) return {};
  return pageMeta({ lang, page: `p/${slug}`, title: p.title[lang] || p.title.fa, description: p.desc[lang] || p.desc.fa });
}

export default async function CustomPage({ params }: PageProps<"/[lang]/p/[slug]">) {
  const { lang, slug } = await params;
  const p = CUSTOM_PAGES.find((x) => x.slug === slug);
  if (!hasLocale(lang) || !p) notFound();
  const home = await getDictionary(lang);
  const title = p.title[lang] || p.title.fa;
  return (
    <>
      <Header lang={lang} t={home.nav} path={`p/${slug}`} />
      <JsonLd data={[breadcrumbLd(lang, [{ name: lang === "fa" ? "خانه" : "Home", page: "" }, { name: title, page: `p/${slug}` }])]} />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-36 md:px-10">
        <h1 className="gold-text text-4xl font-black leading-tight md:text-5xl">{title}</h1>
        {(p.desc[lang] || p.desc.fa) && <p className="mt-6 leading-8 text-muted">{p.desc[lang] || p.desc.fa}</p>}
        {p.blocks.map((b, i) => (
          <section key={i} className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-7">
            {(b.h[lang] || b.h.fa) && <h2 className="text-2xl font-black text-gold-light">{b.h[lang] || b.h.fa}</h2>}
            <p className="mt-4 whitespace-pre-line leading-8 text-muted">{b.p[lang] || b.p.fa}</p>
          </section>
        ))}
      </main>
      <Footer t={home.footer} />
    </>
  );
}
