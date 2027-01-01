import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/dictionaries";
import { getServicesDict } from "@/dictionaries/services";
import { PILLARS, SERVICES_UI, type PillarId } from "@/data/services";
import { FAQ, FAQ_UI } from "@/data/faq";
import Header from "@/components/Header";
import { AskUs, Footer, StepList } from "@/components/Sections";
import ServiceIcon from "@/components/ServiceIcon";
import InstagramPackages from "@/components/InstagramPackages";
import WebPackages from "@/components/WebPackages";
import FaqCarousel from "@/components/FaqCarousel";
import FaqAccordion from "@/components/FaqAccordion";
import JsonLd from "@/components/JsonLd";
import { PAGE_SEO } from "@/data/seo";
import { pageMeta, serviceLd, faqLd, breadcrumbLd } from "@/lib/seo";
import ItServices, { ItCta } from "@/components/ItServices";

const LANGS = ["fa", "en"] as const;

export function generateStaticParams() {
  return LANGS.flatMap((lang) => PILLARS.filter((p) => p.enabled).map((p) => ({ lang, service: p.id })));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/services/[service]">): Promise<Metadata> {
  const { lang, service } = await params;
  const p = PILLARS.find((x) => x.id === service && x.enabled);
  if (!hasLocale(lang) || !p) return {};
  const s = PAGE_SEO[p.id];
  return pageMeta({ lang, page: `services/${p.id}`, title: s.title[lang], description: s.description[lang] });
}

const sect = "mx-auto max-w-6xl scroll-mt-20 px-5 py-9 md:px-10 md:py-12";
const h2 = "text-2xl font-black leading-snug md:text-4xl";

export default async function ServicePage({ params }: PageProps<"/[lang]/services/[service]">) {
  const { lang, service } = await params;
  if (!hasLocale(lang)) notFound();
  const p = PILLARS.find((x) => x.id === service && x.enabled);
  if (!p) notFound();
  const [t, home] = [getServicesDict(lang), await getDictionary(lang)];
  const ui = SERVICES_UI;
  const id = p.id as PillarId;
  const others = PILLARS.filter((x) => x.enabled && x.id !== id);
  const contact = `/${lang}/contact`;

  const priced = id === "website" || id === "growth";
  const Ask = { title: t.cta.title, text: t.cta.text, button: t.cta.button };
  const prefill = JSON.stringify({ service: id });

  const prices: Partial<Record<PillarId, React.ReactNode>> = {
    website: <WebPackages lang={lang} />,
    growth: <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-5 sm:p-8"><InstagramPackages lang={lang} /></div>,
  };

  return (
    <>
      <Header lang={lang} t={home.nav} path={`services/${id}`} />
      <JsonLd data={[serviceLd(lang, p, PAGE_SEO[p.id].description[lang]), breadcrumbLd(lang, [{ name: lang === "fa" ? "خانه" : "Home", page: "" }, { name: t.hero.kicker, page: "services" }, { name: p.name[lang], page: `services/${p.id}` }]), ...(FAQ[id].length ? [faqLd(lang, FAQ[id])] : [])]} />
      <main>
        <section className="page-head mx-auto max-w-6xl px-5 pt-28 pb-4 md:px-10 md:pt-36">
          <p className="text-sm"><Link href={`/${lang}/services`} className="text-muted hover:text-gold">{t.hero.kicker}</Link> <span className="text-muted">/</span> <span className="text-gold">{p.name[lang]}</span></p>
          <div className="mt-5 flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-gold/30 bg-gold/10 text-gold md:h-16 md:w-16"><ServiceIcon name={p.icon} size={30} /></span>
            <div>
              <h1 className="gold-text text-3xl font-black leading-snug md:text-5xl">{p.name[lang]}</h1>
              <p className="mt-1 text-sm font-bold text-gold-light md:text-base">{p.line[lang]}</p>
            </div>
          </div>
          <p className="mt-6 max-w-3xl leading-8 text-muted">{p.intro[lang]}</p>
          <div className="mt-7 flex flex-wrap gap-3">
            {priced && <a href="#prices" className="rounded-full bg-gold px-7 py-3 text-sm font-bold text-midnight transition hover:bg-gold-light">{ui.seePrices[lang]}</a>}
            <Link href={contact} data-prefill={prefill} className={"rounded-full px-7 py-3 text-sm font-bold transition " + (priced ? "border border-white/20 hover:border-gold hover:text-gold" : "bg-gold text-midnight hover:bg-gold-light")}>{ui.cta[lang]}</Link>
          </div>
        </section>

        {id === "it" ? (
          <ItServices lang={lang} />
        ) : (
          <>
            <section className={sect}>
              <h2 className={h2}>{ui.inside[lang]}</h2>
              <ul className={"mt-7 grid gap-4 sm:grid-cols-2 " + (p.subs.length === 4 ? "lg:grid-cols-4" : "lg:grid-cols-3")}>
                {p.subs.map((x) => (
                  <li key={x.name.fa} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                    <ServiceIcon name={x.icon} size={24} className="text-gold" />
                    <h3 className="mt-3 font-black">{x.name[lang]}</h3>
                    <p className="mt-1.5 text-sm leading-7 text-muted">{x.text[lang]}</p>
                  </li>
                ))}
              </ul>
              {p.page && (
                <div className="mt-8 rounded-2xl border border-gold/25 bg-gold/5 p-5 md:p-6">
                  <h2 className="font-black text-gold-light">{ui.fit[lang]}</h2>
                  <ul className="mt-3 grid gap-x-8 gap-y-2 md:grid-cols-3">{p.page.fit.map((x) => <Tick key={x.fa}>{x[lang]}</Tick>)}</ul>
                </div>
              )}
            </section>

            {id === "growth" && <section id="prices" className={sect}>{prices.growth}</section>}

            {p.page && (
              <section className={sect}>
                <h2 className={h2}>{p.page.stepsTitle[lang]}</h2>
                <StepList lang={lang} items={p.page.steps.map((x) => ({ name: x.name[lang], text: x.text[lang] }))} />
                <div className="mt-8 grid gap-4 md:grid-cols-2">
                  <Box title={ui.gets[lang]} items={p.page.gets.map((x) => x[lang])} note={ui.contractNote[lang]} />
                  <Box title={ui.needs[lang]} items={p.page.needs.map((x) => x[lang])} />
                </div>
                {ui.price[id] && (
                  <div className="mt-4 rounded-2xl border border-gold/30 bg-gold/5 p-5 md:flex md:items-center md:justify-between md:gap-8 md:p-6">
                    <div><h2 className="font-black text-gold-light">{ui.priceTitle[lang]}</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-muted">{ui.price[id]?.[lang]}</p></div>
                    <Link href={contact} data-prefill={prefill} className="mt-4 inline-block shrink-0 rounded-full bg-gold px-7 py-3 text-sm font-bold text-midnight transition hover:bg-gold-light md:mt-0">{ui.cta[lang]}</Link>
                  </div>
                )}
              </section>
            )}

            {/* last, because its questions follow right under the packages */}
            {id === "website" && <section id="prices" className={sect}>{prices.website}</section>}
          </>
        )}

        {/* the website questions sit under their own packages (build / support) */}
        {id !== "website" && id !== "it" && <div className="mx-auto max-w-4xl px-5 pb-4 md:px-10"><FaqAccordion items={FAQ[id]} lang={lang} title={FAQ_UI.title[lang]} id="faq" /></div>}
        {id === "it" && <FaqCarousel items={FAQ[id]} lang={lang} />}

        {id === "it" ? <ItCta lang={lang} /> : <AskUs t={Ask} lang={lang} service={id} />}

        <nav aria-label={ui.jump[lang]} className={sect + " !pt-4"}>
          <h2 className="text-sm font-bold tracking-[0.2em] text-muted">{ui.others[lang]}</h2>
          <ul className="chip-row mt-4 flex flex-wrap gap-2">
            {others.map((o) => (
              <li key={o.id}><Link href={`/${lang}/services/${o.id}`} className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white/15 bg-white/[0.03] px-4 py-2 text-sm text-muted transition hover:border-gold/70 hover:bg-gold/10 hover:text-gold"><ServiceIcon name={o.icon} size={16} className="text-gold" />{o.name[lang]}</Link></li>
            ))}
          </ul>
        </nav>
      </main>
      <Footer t={home.footer} nav={home.nav} lang={lang} />
    </>
  );
}

function Tick({ children }: { children: React.ReactNode }) {
  return <li className="flex gap-2.5 text-sm leading-7 text-text/85"><span aria-hidden="true" className="font-black text-gold">✓</span><span>{children}</span></li>;
}

function Box({ title, items, note }: { title: string; items: string[]; note?: string }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
      <h2 className="text-lg font-black">{title}</h2>
      <ul className="mt-3 space-y-1.5">{items.map((x) => <Tick key={x}>{x}</Tick>)}</ul>
      {note && <p className="mt-3 text-xs leading-6 text-muted">{note}</p>}
    </div>
  );
}
