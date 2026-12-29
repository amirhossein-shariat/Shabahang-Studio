import type { Locale } from "./index";
import { published } from "../data/published";

export type Row = { group?: string; label: string; v: [string, string, string] };
export type Pkg = { title: string; sub: string; levels: [string, string, string]; rows: Row[]; priceNote: string };

export type ServicesDict = {
  meta: { title: string; description: string };
  hero: { kicker: string; title: string; desc: string };
  price: string;
  it: Pkg & { basis: string; setup: string };
  starters: { title: string; items: { name: string; text: string }[] };
  cta: { title: string; button: string };
  back: string;
};

const fa: ServicesDict = {
  meta: { title: "خدمات و پکیج‌ها | شباهنگ استودیو", description: "سه ستون خدمات شباهنگ استودیو و پکیج‌های ماهانه‌ی اینستاگرام." },
  hero: { kicker: "خدمات و پکیج‌ها", title: "هر چیزی که برندت برای بیدار ماندن لازم دارد", desc: "کارهای پروژه‌ای یک‌بار قیمت می‌خورند و خدمات مستمر به‌صورت پکیج ماهانه ارائه می‌شوند. قیمت‌ها پس از جلسه‌ی اول و بر اساس نیاز شما اعلام می‌شود." },
  price: "[قیمت]",
  it: {
    title: "پشتیبانی IT و شبکه",
    sub: "سیستم‌هات همیشه سالم و روشن بمونن. قرارداد ماهانه با سه سطح.",
    levels: ["برنزی", "نقره‌ای", "طلایی"],
    priceNote: "قیمت ماهانه به‌ازای هر کاربر",
    basis: "قیمت بر اساس تعداد کاربر محاسبه می‌شود.",
    rows: [
      { label: "پشتیبانی کاربران", v: ["تلفنی و از راه دور", "+ ویزیت حضوری دوره‌ای", "حضوری با اولویت و زمان پاسخ تضمینی"] },
      { label: "مانیتورینگ شبکه و سیستم‌ها", v: ["بررسی ماهانه", "بررسی هفتگی", "مداوم"] },
      { label: "بکاپ‌گیری", v: ["نظارت بر بکاپ", "+ تست بازیابی", "+ طراحی و مدیریت کامل"] },
      { label: "مصرف اینترنت", v: ["—", "گزارش ماهانه", "گزارش + بهینه‌سازی"] },
      { label: "VoIP", v: ["—", "پشتیبانی", "مدیریت و تنظیم داخلی‌ها"] },
      { label: "نگهداری زیرساخت", v: ["—", "✓", "✓ + برنامه‌ریزی ارتقا"] },
      { label: "گزارش", v: ["ساده", "ماهانه", "ماهانه + جلسه"] },
    ],
    setup: "راه‌اندازی اولیه (شبکه‌کشی، سرور، VoIP) پروژه‌ای است و جدا قیمت می‌خورد.",
  },
  starters: {
    title: "پیشنهادهای آماده",
    items: [
      { name: "راه‌اندازی کسب‌وکار جدید", text: "لوگو + سایت ساده + پکیج نقره‌ای اینستاگرام." },
      { name: "شرکت‌های صنعتی و تاسیساتی", text: "کاتالوگ و عکس محصول + سایت شرکتی با پکیج قیمت ثابت." },
    ],
  },
  cta: { title: "نمی‌دانی کدام پکیج به کارت می‌آید؟", button: "گفتگو با ما" },
  back: "بازگشت به خانه",
};

const en: ServicesDict = {
  meta: { title: "Services & Packages | Shabahang Studio", description: "Shabahang Studio's three service pillars, with monthly Instagram packages." },
  hero: { kicker: "Services & Packages", title: "Everything a brand needs to stay awake", desc: "Projects are priced once; ongoing work runs as monthly packages. Prices are shared after a first call, based on what you need." },
  price: "[price]",
  it: {
    title: "IT Support & Networks",
    sub: "Keep your systems healthy and on. A monthly contract in three levels.",
    levels: ["Bronze", "Silver", "Gold"],
    priceNote: "Monthly price per user",
    basis: "Pricing is based on the number of users.",
    rows: [
      { label: "User support", v: ["Phone and remote", "+ periodic on-site visits", "On-site, priority, guaranteed response time"] },
      { label: "Network and system monitoring", v: ["Monthly check", "Weekly check", "Continuous"] },
      { label: "Backups", v: ["Backup oversight", "+ restore tests", "+ full design and management"] },
      { label: "Internet usage", v: ["—", "Monthly report", "Report + optimisation"] },
      { label: "VoIP", v: ["—", "Support", "Management and extension setup"] },
      { label: "Infrastructure upkeep", v: ["—", "✓", "✓ + upgrade planning"] },
      { label: "Report", v: ["Simple", "Monthly", "Monthly + meeting"] },
    ],
    setup: "Initial setup (cabling, servers, VoIP) is a separate project with its own price.",
  },
  starters: {
    title: "Ready-made offers",
    items: [
      { name: "New business launch", text: "Logo + simple site + Silver Instagram package." },
      { name: "Industrial and HVAC companies", text: "Catalogue and product photos + company site in a fixed-price package." },
    ],
  },
  cta: { title: "Not sure which package fits?", button: "Talk to us" },
  back: "Back to home",
};

export const SERVICES_BASE = { fa, en };
const dict = published("services", SERVICES_BASE);
export const getServicesDict = (l: Locale) => dict[l];
