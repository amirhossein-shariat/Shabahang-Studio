import type { Dict } from "./index";

const en: Dict = {
  meta: {
    title: "Shabahang Studio | Web Design, Logos & Instagram",
    description: "Websites, logos and brand identity, Instagram management and custom apps. Website and Instagram package prices are on the site; the first call is free.",
  },
  nav: { home: "Home", work: "Work", services: "Services", studio: "About", contact: "Contact", talk: "Free consultation", login: "Sign in", panel: "My panel", menu: "Menu", close: "Close menu" },
  hero: {
    eyebrow: "Design and digital studio",
    title: "Shabahang",
    sub: "STUDIO",
    tagline: "Websites, logos and Instagram management",
    desc: "From your logo to your website and Instagram page, one team does it all.",
    cta1: "Get a free consultation",
    cta2: "See services and prices",
  },
  services: { kicker: "Services", title: "What can we do for you?" },
  why: {
    kicker: "Why Shabahang?",
    title: "Everything is clear before we start",
    items: [
      { name: "You know the price first", text: "Website and Instagram package prices are published here. For logos and apps, we quote before any work starts." },
      { name: "You get a written contract", text: "Scope, delivery time, number of revisions and payment stages are all in the contract." },
      { name: "The site is yours", text: "The domain and hosting are registered in your name, and you receive the source code after final payment." },
      { name: "You deal with one team", text: "One team does the logo, website and Instagram, so you do not have to coordinate several contractors." },
    ],
  },
  steps: {
    kicker: "How we work",
    title: "From the first call to handover",
    items: [
      { name: "Free consultation", text: "We talk about your business and needs, and tell you which service or package is enough." },
      { name: "Price and contract", text: "The price, delivery time and scope are agreed and written into the contract." },
      { name: "Design and build", text: "You see the work stage by stage, comment on it and approve it." },
      { name: "Handover and support", text: "You receive the finished work, and monthly support is available afterwards." },
    ],
  },
  faq: { title: "Frequently asked questions" },
  work: {
    kicker: "Work",
    title: "Our work",
    note: "Case studies are coming soon.",
    placeholder: "[Project — awaiting content]",
    all: "All work →",
  },
  clients: { title: "Our clients", placeholder: "[Client logo]" },
  cta: {
    title: "Shall we talk about your project?",
    desc: "Call, message or fill in the form. The first consultation is free, and we answer from 9:00 to 21:00.",
    button: "Request a consultation",
    emailLabel: "Email",
    phoneLabel: "Phone and messengers",
    call: "Call",
    telegram: "Telegram",
    bale: "Bale",
  },
  footer: {
    about: "Websites, logos and brand identity, Instagram management and custom apps.",
    services: "Services", pages: "Quick links", contact: "Contact", hours: "We answer 9:00 to 21:00",
    rights: "Shabahang Studio. All rights reserved.",
  },
  notFound: { title: "This page was not found", text: "The address may be wrong, or the page may have moved.", home: "Back to home", services: "See services" },
};
export const enBase = en;
export default en;
