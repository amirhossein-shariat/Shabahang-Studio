import { published } from "../data/published";
import type { Dict } from "./index";

const fa: Dict = {
  meta: {
    title: "شباهنگ استودیو | طراحی سایت، لوگو و مدیریت اینستاگرام",
    description: "شباهنگ استودیو: طراحی سایت و اپلیکیشن، طراحی لوگو و هویت بصری، و مدیریت پیج اینستاگرام با پکیج‌های ماهانه که قیمتشان روی سایت است.",
  },
  nav: { work: "نمونه‌کارها", services: "خدمات", studio: "درباره‌ی ما", contact: "تماس", talk: "درخواست مشاوره", login: "ورود", panel: "پنل کاربری" },
  hero: {
    eyebrow: "طراحی · دیجیتال",
    title: "شباهنگ",
    sub: "STUDIO",
    tagline: "وقتی همه خوابن، ما بیداریم",
    desc: "Design, motion and digital, crafted for brands that never sleep.",
    cta1: "شروع پروژه",
    cta2: "دیدن نمونه‌کارها",
    scroll: "اسکرول کنید",
  },
  services: {
    kicker: "خدمات",
    title: "چهار ستون، یک استودیو",
  },
  work: {
    kicker: "نمونه‌کارها",
    title: "کارهای منتخب",
    note: "نمونه‌کارها به‌زودی اضافه می‌شوند.",
    placeholder: "[نمونه‌کار — در انتظار محتوا]",
    all: "همه‌ی نمونه‌کارها ←",
  },
  clients: { title: "مشتریان ما", placeholder: "[لوگوی مشتری]" },
  cta: {
    title: "آماده‌ای برند بیدار بماند؟",
    desc: "درباره‌ی پروژه‌ات برایمان بنویس تا با هم شروع کنیم.",
    button: "شروع پروژه",
    emailLabel: "ایمیل",
    phoneLabel: "تلفن و پیام‌رسان‌ها",
    call: "تماس",
    telegram: "تلگرام",
    bale: "بله",
  },
  footer: { rights: "شباهنگ استودیو. همه‌ی حقوق محفوظ است." },
};
export const faBase = fa;
export default published("dictFa", fa);
