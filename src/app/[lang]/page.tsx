import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/dictionaries";
import { FEATURES } from "@/config";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import ClientsMarquee from "@/components/ClientsMarquee";
import { Services, Why, Steps, Work, Cta, Footer } from "@/components/Sections";
import FaqAccordion from "@/components/FaqAccordion";
import JsonLd from "@/components/JsonLd";
import { FAQ_HOME } from "@/data/faq";
import { faqLd } from "@/lib/seo";

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);
  return (
    <>
      <Header lang={lang} t={t.nav} />
      <JsonLd data={faqLd(lang, FAQ_HOME)} />
      <main>
        <Hero t={t.hero} lang={lang} />
        <ClientsMarquee t={t.clients} />
        <Services t={t.services} lang={lang} />
        {FEATURES.showWork && <Work t={t.work} lang={lang} />}
        <Why t={t.why} />
        <Steps t={t.steps} lang={lang} />
        <div className="mx-auto max-w-4xl px-5 pb-6 md:px-10"><FaqAccordion items={FAQ_HOME} lang={lang} title={t.faq.title} id="home-faq" /></div>
        <Cta t={t.cta} lang={lang} />
      </main>
      <Footer t={t.footer} nav={t.nav} lang={lang} />
    </>
  );
}
