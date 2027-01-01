import Link from "next/link";
import { FEATURES } from "@/config";
import Logo from "./Logo";
import HeaderAccount from "./HeaderAccount";
import MobileMenu from "./MobileMenu";
import { PILLARS } from "@/data/services";
import type { Dict, Locale } from "@/dictionaries";

export default function Header({ lang, t, path = "" }: { lang: Locale; t: Dict["nav"]; path?: string }) {
  const other: Locale = lang === "fa" ? "en" : "fa";
  const links = [
    ...(FEATURES.showWork ? [[`/${lang}/work`, t.work]] : []),
    [`/${lang}/services`, t.services],
    [`/${lang}/about`, t.studio],
    [`/${lang}/contact`, t.contact],
  ];
  return (
    <header className="fixed inset-x-0 top-0 z-30 border-b border-white/5 bg-midnight/50 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 py-4 sm:px-5 md:px-10">
        <Link href={`/${lang}`} aria-label="Shabahang Studio">
          <Logo />
        </Link>
        <nav aria-label="Main" className="hidden items-center gap-8 text-sm text-muted md:flex">
          {links.map(([href, label]) => (
            <Link key={href} href={href} className="nav-link transition-colors hover:text-gold">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {FEATURES.showLogin && <HeaderAccount lang={lang} login={t.login} panel={t.panel} />}
          <Link
            href={path ? `/${other}/${path}` : `/${other}`}
            hrefLang={other}
            className="hidden font-latin text-xs text-muted transition-colors hover:text-gold md:inline"
          >
            {other === "en" ? "EN" : "فا"}
          </Link>
          <Link
            href={`/${lang}/contact`}
            className="whitespace-nowrap rounded-full border border-gold/60 px-2.5 max-[374px]:hidden py-2 text-[11px] font-bold tracking-wider text-gold sm:px-3 sm:text-xs transition hover:bg-gold hover:text-midnight md:px-4"
          >
            {t.talk}
          </Link>
          <MobileMenu
            label={t.menu}
            closeLabel={t.close}
            other={{ href: path ? `/${other}/${path}` : `/${other}`, lang: other, label: other === "en" ? "English" : "فارسی" }}
            links={[
              { href: `/${lang}`, label: t.home },
              { href: `/${lang}/services`, label: t.services },
              ...PILLARS.filter((p) => p.enabled).map((p) => ({ href: `/${lang}/services/${p.id}`, label: p.name[lang], sub: true })),
              { href: `/${lang}/about`, label: t.studio },
              { href: `/${lang}/contact`, label: t.contact },
            ]}
          />
        </div>
      </div>
    </header>
  );
}
