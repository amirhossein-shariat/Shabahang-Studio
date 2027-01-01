import Link from "next/link";
import Reveal from "./Reveal";
import ServiceIcon from "./ServiceIcon";
import { PILLARS, SERVICES_UI, type Pillar, type PillarId } from "@/data/services";
import { INSTAGRAM_PACKAGES, WEBSITE_BUILD_PACKAGES } from "@/data/packages";
import { LogoMark } from "./Logo";
import { BaleIcon, PhoneIcon, TelegramIcon } from "./Icons";
import { EMAIL, PHONE, type Dict } from "@/dictionaries";

const sect = "mx-auto max-w-7xl scroll-mt-20 px-5 py-14 md:px-10 md:py-20";
const kick = "text-sm font-bold tracking-[0.25em] text-gold";
const big = "mt-3 max-w-3xl text-3xl font-black leading-snug md:text-5xl md:leading-tight";

/** «شروع قیمت»: only for services whose prices are published; read from packages.ts */
function fromPrice(id: PillarId, lang: "fa" | "en") {
  const p = id === "website" ? WEBSITE_BUILD_PACKAGES : id === "growth" ? INSTAGRAM_PACKAGES : null;
  if (!p) return null;
  const min = Math.min(...p.plans.filter((x) => x.enabled).map((x) => x.basePrice));
  const n = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US").format(min);
  return { label: SERVICES_UI.from[lang], value: `${n} ${(id === "growth" ? SERVICES_UI.perMonth : SERVICES_UI.once)[lang]}` };
}

/** One service as a link card (home page and /services) */
export function ServiceCard({ p, lang, level: H }: { p: Pillar; lang: "fa" | "en"; level: "h2" | "h3" }) {
  const from = fromPrice(p.id, lang);
  return (
    <Link href={`/${lang}/services/${p.id}`} className="group flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-sm transition duration-300 hover:-translate-y-1 hover:border-gold/60 hover:bg-white/[0.06] hover:shadow-[0_0_50px_-14px_rgba(232,198,130,0.5)] md:p-7">
      <span className="flex h-12 w-12 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold transition duration-300 group-hover:bg-gold group-hover:text-midnight"><ServiceIcon name={p.icon} size={24} /></span>
      <H className="mt-5 text-xl font-black leading-8 md:text-2xl">{p.name[lang]}</H>
      <p className="mt-1 text-sm font-bold text-gold-light">{p.line[lang]}</p>
      <p className="mt-3 flex-1 text-sm leading-7 text-muted">{p.summary[lang]}</p>
      {from && <p className="mt-4 text-xs text-muted">{from.label}: <b className="text-sm text-text">{from.value}</b></p>}
      <p className="mt-4 flex items-center gap-2 text-sm font-bold text-gold">
        {(from ? SERVICES_UI.seePrices : SERVICES_UI.seeMore)[lang]}
        <ServiceIcon name="arrow" size={16} className="transition group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" />
      </p>
    </Link>
  );
}

export function Services({ t, lang }: { t: Dict["services"]; lang: "fa" | "en" }) {
  return (
    <Reveal id="services" className={sect}>
      <p data-item className={kick}>{t.kicker}</p>
      <h2 data-item className={big}>{t.title}</h2>
      <ul className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {PILLARS.filter((p) => p.enabled).map((p) => <li key={p.id} data-item><ServiceCard p={p} lang={lang} level="h3" /></li>)}
      </ul>
    </Reveal>
  );
}

const WHY_ICONS = ["tag", "book", "key", "users"] as const;
export function Why({ t }: { t: Dict["why"] }) {
  return (
    <Reveal id="why" className={sect}>
      <p data-item className={kick}>{t.kicker}</p>
      <h2 data-item className={big}>{t.title}</h2>
      <ul className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2">
        {t.items.map((x, i) => (
          <li key={x.name} data-item className="flex gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold/30 bg-gold/10 text-gold"><ServiceIcon name={WHY_ICONS[i]} /></span>
            <div><h3 className="text-lg font-black">{x.name}</h3><p className="mt-1.5 text-sm leading-7 text-muted">{x.text}</p></div>
          </li>
        ))}
      </ul>
    </Reveal>
  );
}

/** Numbered stages (home, service pages, about) */
export function StepList({ items, lang }: { items: { name: string; text: string }[]; lang: "fa" | "en" }) {
  const nf = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US");
  return (
    <ol className={"mt-8 grid gap-4 sm:grid-cols-2 " + (items.length === 5 ? "lg:grid-cols-5" : "lg:grid-cols-4")}>
      {items.map((x, i) => (
        <li key={x.name} data-item className="flex gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 lg:block">
          <span aria-hidden="true" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-gold/50 text-sm font-black text-gold">{nf.format(i + 1)}</span>
          <div className="lg:mt-4"><h3 className="font-black">{x.name}</h3><p className="mt-1.5 text-sm leading-7 text-muted">{x.text}</p></div>
        </li>
      ))}
    </ol>
  );
}

export function Steps({ t, lang }: { t: Dict["steps"]; lang: "fa" | "en" }) {
  return (
    <Reveal id="steps" className={sect}>
      <p data-item className={kick}>{t.kicker}</p>
      <h2 data-item className={big}>{t.title}</h2>
      <StepList items={t.items} lang={lang} />
    </Reveal>
  );
}

export function Work({ t, lang }: { t: Dict["work"]; lang: string }) {
  return (
    <Reveal id="work" className="mx-auto max-w-7xl scroll-mt-20 px-5 py-28 md:px-10">
      <p data-item className="text-sm font-bold tracking-[0.25em] text-gold">{t.kicker}</p>
      <h2 data-item className="mt-3 text-4xl font-black md:text-5xl">{t.title}</h2>
      <ul className="mt-14 grid gap-5 md:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <li
            key={i}
            data-item
            className="flex aspect-[4/3] items-center justify-center rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-6 text-center text-sm text-muted"
          >
            {t.placeholder}
          </li>
        ))}
      </ul>
      <p data-item className="mt-6 text-sm text-muted">{t.note}</p>
      <p data-item className="mt-6">
        <Link href={`/${lang}/work`} className="font-bold text-gold hover:text-gold">{t.all}</Link>
      </p>
    </Reveal>
  );
}

export function Cta({ t, lang }: { t: Dict["cta"]; lang: string }) {
  return (
    <Reveal id="contact" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-16 text-center md:px-10 md:py-24">
      <h2 data-item className="gold-text text-3xl font-black leading-snug md:text-5xl">{t.title}</h2>
      <p data-item className="mx-auto mt-4 max-w-xl leading-8 text-muted">{t.desc}</p>
      <div data-item className="mt-8">
        <Link href={`/${lang}/contact`} className="inline-block rounded-full bg-gold px-10 py-4 text-sm font-bold text-midnight transition hover:bg-gold-light">
          {t.button}
        </Link>
      </div>
      <div data-item className="mt-10 flex flex-col items-center gap-4">
        <p className="text-xs tracking-widest text-muted">{t.phoneLabel}</p>
        <p dir="ltr" className="font-latin text-2xl font-light tracking-wider text-gold-light">{PHONE.display}</p>
        <ul className="flex flex-wrap justify-center gap-3 text-sm">
          <li><a href={`tel:${PHONE.intl}`} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2 transition hover:border-gold hover:text-gold"><PhoneIcon className="text-gold" />{t.call}</a></li>
          <li><a href={`https://t.me/${PHONE.intl}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-2 transition hover:border-gold hover:text-gold"><TelegramIcon className="text-gold" />{t.telegram}</a></li>
          <li><span className="inline-flex items-center gap-2 rounded-full border border-white/10 px-5 py-2 text-muted"><BaleIcon />{t.bale}</span></li>
        </ul>
        <p className="mt-2 text-xs text-muted">{t.emailLabel}</p>
        <a href={`mailto:${EMAIL}`} dir="ltr" className="font-latin text-sm text-gold-light underline-offset-4 hover:underline">{EMAIL}</a>
      </div>
    </Reveal>
  );
}

/** «مشاوره رایگان» block at the end of the service pages */
export function AskUs({ t, lang, service }: { t: { title: string; text: string; button: string }; lang: "fa" | "en"; service?: PillarId }) {
  return (
    <section className="mx-auto max-w-3xl px-5 py-14 text-center md:py-20">
      <h2 className="gold-text text-2xl font-black leading-snug md:text-4xl">{t.title}</h2>
      <p className="mt-4 leading-8 text-muted">{t.text}</p>
      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <Link href={`/${lang}/contact`} data-prefill={service ? JSON.stringify({ service }) : undefined} className="inline-block rounded-full bg-gold px-8 py-3.5 text-sm font-bold text-midnight transition hover:bg-gold-light">{t.button}</Link>
        <a href={`tel:${PHONE.intl}`} className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm transition hover:border-gold hover:text-gold"><PhoneIcon className="text-gold" /><span dir="ltr" className="font-latin">{PHONE.display}</span></a>
      </div>
    </section>
  );
}

export function Footer({ t, nav, lang }: { t: Dict["footer"]; nav: Dict["nav"]; lang: "fa" | "en" }) {
  const head = "text-sm font-black text-text", link = "transition-colors hover:text-gold";
  // Persian pages show the Solar Hijri year
  const year = lang === "fa" ? new Intl.DateTimeFormat("fa-IR-u-ca-persian-nu-arabext", { year: "numeric", timeZone: "Asia/Tehran" }).formatToParts(new Date()).find((x) => x.type === "year")?.value : String(new Date().getFullYear());
  return (
    <footer className="border-t border-white/10 pt-10 pb-6 text-sm text-muted">
      <div className="mx-auto grid max-w-7xl px-5 md:px-10 grid-cols-2 gap-x-6 gap-y-8 md:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
        <div className="col-span-2 md:col-span-1">
          <p className="flex items-center gap-2 font-black text-text"><LogoMark size={22} />{lang === "fa" ? "شباهنگ استودیو" : "Shabahang Studio"}</p>
          <p className="mt-3 max-w-xs leading-7">{t.about}</p>
        </div>
        <nav aria-label={t.services}>
          <p className={head}>{t.services}</p>
          <ul className="mt-3 space-y-2.5">{PILLARS.filter((p) => p.enabled).map((p) => <li key={p.id}><Link href={`/${lang}/services/${p.id}`} className={link}>{p.name[lang]}</Link></li>)}</ul>
        </nav>
        <nav aria-label={t.pages}>
          <p className={head}>{t.pages}</p>
          <ul className="mt-3 space-y-2.5">{[["", nav.home], ["/services", nav.services], ["/about", nav.studio], ["/contact", nav.contact]].map(([href, label]) => <li key={href}><Link href={`/${lang}${href}`} className={link}>{label}</Link></li>)}</ul>
        </nav>
        <div className="col-span-2 md:col-span-1">
          <p className={head}>{t.contact}</p>
          <ul className="mt-3 space-y-2.5">
            <li><a href={`tel:${PHONE.intl}`} dir="ltr" className={"font-latin " + link}>{PHONE.display}</a></li>
            <li><a href={`mailto:${EMAIL}`} dir="ltr" className={"font-latin " + link}>{EMAIL}</a></li>
            <li>{t.hours}</li>
          </ul>
        </div>
      </div>
      <div className="mx-auto mt-8 max-w-7xl px-5 md:px-10"><p className="border-t border-white/10 pt-5 text-center text-xs">© {year} {t.rights}</p></div>
    </footer>
  );
}
