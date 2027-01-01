export const locales = ["fa", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "fa";
export const hasLocale = (l: string): l is Locale =>
  (locales as readonly string[]).includes(l);

export const EMAIL: string = "info@shabahangstudio.ir";
export const PHONE: { display: string; intl: string } = { display: "0912 867 2522", intl: "+989128672522" };

export type Dict = {
  meta: { title: string; description: string };
  nav: { home: string; work: string; services: string; studio: string; contact: string; talk: string; login: string; panel: string; menu: string; close: string };
  hero: { eyebrow: string; title: string; sub: string; tagline: string; desc: string; cta1: string; cta2: string };
  services: { kicker: string; title: string };
  why: { kicker: string; title: string; items: { name: string; text: string }[] };
  steps: { kicker: string; title: string; items: { name: string; text: string }[] };
  faq: { title: string };
  work: { kicker: string; title: string; note: string; placeholder: string; all: string };
  clients: { title: string; placeholder: string };
  cta: { title: string; desc: string; button: string; emailLabel: string; phoneLabel: string; call: string; telegram: string; bale: string };
  footer: { about: string; services: string; pages: string; contact: string; hours: string; rights: string };
  notFound: { title: string; text: string; home: string; services: string };
};

const dictionaries: Record<Locale, () => Promise<Dict>> = {
  fa: () => import("./fa").then((m) => m.default),
  en: () => import("./en").then((m) => m.default),
};

export const getDictionary = (l: Locale) => dictionaries[l]();
