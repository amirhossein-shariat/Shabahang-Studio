import { published } from "../data/published";
import type { Dict } from "./index";

const en: Dict = {
  meta: {
    title: "Shabahang Studio | Design, Motion & Digital",
    description: "Shabahang Studio is a design and digital studio: branding and visual identity, website and app development, and social media content with Instagram packages.",
  },
  nav: { work: "Work", services: "Services", studio: "Studio", contact: "Contact", talk: "Get in touch", login: "Sign in", panel: "My panel" },
  hero: {
    eyebrow: "Design · Digital",
    title: "Shabahang",
    sub: "STUDIO",
    tagline: "While everyone sleeps, we stay awake.",
    desc: "Design, motion and digital, crafted for brands that never sleep.",
    cta1: "Start a project",
    cta2: "View our work",
    scroll: "Scroll",
  },
  services: {
    kicker: "Services",
    title: "Four pillars, one studio",
  },
  work: {
    kicker: "Work",
    title: "Selected projects",
    note: "Case studies are coming soon.",
    placeholder: "[Project — awaiting content]",
    all: "All work →",
  },
  clients: { title: "Our clients", placeholder: "[Client logo]" },
  cta: {
    title: "Ready for a brand that never sleeps?",
    desc: "Tell us about your project and let's begin.",
    button: "Start a project",
    emailLabel: "Email",
    phoneLabel: "Phone and messengers",
    call: "Call",
    telegram: "Telegram",
    bale: "Bale",
  },
  footer: { rights: "Shabahang Studio. All rights reserved." },
};
export const enBase = en;
export default published("dictEn", en);
