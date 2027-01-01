import type { Locale } from "./index";

export type ServicesDict = {
  hero: { kicker: string; title: string; desc: string };
  starters: { title: string; items: { name: string; text: string }[] };
  cta: { title: string; text: string; button: string };
};

const fa: ServicesDict = {
  hero: {
    kicker: "خدمات",
    title: "خدمات شباهنگ استودیو",
    desc: "هر خدمت را می‌توانید جداگانه سفارش بدهید یا چند کار را با هم به ما بسپارید. قیمت پکیج‌های سایت و اینستاگرام مشخص است و برای لوگو و اپلیکیشن، بعد از مشاوره رایگان قیمت می‌دهیم.",
  },
  starters: {
    title: "از کجا شروع کنم؟",
    items: [
      { name: "تازه کسب‌وکار راه انداخته‌اید", text: "معمولاً یک لوگو و یک سایت معرفی برای شروع کافی است. پیج اینستاگرام را هم می‌توانید کمی بعد اضافه کنید." },
      { name: "شرکت صنعتی یا تولیدی دارید", text: "سایت شرکتی با معرفی محصولات و یک کاتالوگ مرتب، بیشترین کمک را به تیم فروش شما می‌کند." },
      { name: "سایت یا پیج دارید ولی راضی نیستید", text: "اول وضعیت فعلی را بررسی می‌کنیم، بعد می‌گوییم اصلاح کافی است یا بهتر است از نو ساخته شود." },
    ],
  },
  cta: { title: "نمی‌دانید کدام خدمت یا پکیج مناسب شماست؟", text: "چند دقیقه صحبت کنیم تا راهنمایی‌تان کنیم. مشاوره رایگان است.", button: "درخواست مشاوره رایگان" },
};

const en: ServicesDict = {
  hero: {
    kicker: "Services",
    title: "Shabahang Studio services",
    desc: "Order a single service or hand us several jobs together. Website and Instagram packages have set prices; for logos and apps we quote after a free consultation.",
  },
  starters: {
    title: "Where should I start?",
    items: [
      { name: "You have just started a business", text: "A logo and a simple presentation site are usually enough to begin. The Instagram page can follow a little later." },
      { name: "You run an industrial or manufacturing company", text: "A company site that presents your products, plus a tidy catalogue, helps your sales team most." },
      { name: "You have a site or page but are not happy with it", text: "We first review what you have, then tell you whether a fix is enough or a rebuild is better." },
    ],
  },
  cta: { title: "Not sure which service or package fits?", text: "Let us talk for a few minutes and point you the right way. It is free.", button: "Get a free consultation" },
};

const dict = { fa, en };
export const getServicesDict = (l: Locale) => dict[l];
