/**
 * Instagram / Content & Growth packages. Everything the page shows lives here so an admin panel can
 * later read and write this one object: titles, texts, prices, discounts, cards, rows, durations.
 * Prices are in `currency` units (million toman). Monthly and total prices are always computed from
 * `basePrice`, the duration's `discountPercent` and `setupFee`; never typed by hand.
 */
import { published } from "./published";
export type L = { fa: string; en: string };
export type Feature = { label: L; /** small grey line under the label (optional) */ sub?: L; value: L; /** true = not included in this plan (shown muted) */ off?: boolean };
export type Plan = {
  id: string;
  enabled: boolean;
  tier: "bronze" | "silver" | "gold";
  name: L;
  /** small line under the plan name (optional) */
  subtitle?: L;
  /** "Best for" line shown first on the service-page card (optional) */
  fit?: L;
  /** Monthly price before any discount */
  basePrice: number;
  badge?: L;
  features: Feature[];
};
export type Duration = {
  id: string;
  enabled: boolean;
  months: number;
  discountPercent: number;
  /** Selected when the page opens (exactly one duration should have this) */
  default?: boolean;
  /** One-time fee added to the total of this duration */
  setupFee: number;
  label: L;
  /** small grey line under the label on the price list (optional) */
  note?: L;
};
export type Terms = {
  paymentTitle: L;
  payment: { when: L; text: L }[];
  /** One-time setup fee in `currency` units. NOT part of the totals; waived when a duration has setupFee 0 */
  setupAmount: number;
  setup: L; setupFree: L; setupTime: L; setupIncludes: L;
  /** Optional separate paragraph under the setup/inspection box (bold title + text) */
  redesign?: { title: L; text: L };
  /** Optional box of add-on services (title, label/value pairs, closing note) shown instead of the setup box */
  extras?: { title: L; items: { label: L; value: L }[]; note: L };
  notes: L[];
  validity: L;
};
export type PackagesConfig = {
  enabled: boolean;
  kicker: L; title: L; subtitle: L; footnote: L;
  /** Slug of the printable price list (/price-list/<slug>, PDF public/price-lists/<slug>-packages-<lang>.pdf). Optional */
  slug?: string;
  /** Header text of the price table corner (default: "total for the period") */
  priceHeader?: L;
  currency: L; durationTitle: L; monthlyLabel: L; setupIncluded: L; discountLabel: L; cta: L; included: L; notIncluded: L;
  plans: Plan[];
  durations: Duration[];
  /** Payment terms, setup, notes: shown under the cards and on the printable price list */
  terms: Terms;
};

const f = (faL: string, enL: string, fa: string, en: string, off = false): Feature => ({ label: { fa: faL, en: enL }, value: { fa, en }, off });

export const INSTAGRAM_PACKAGES_BASE: PackagesConfig = {
  enabled: true,
  kicker: { fa: "اینستاگرام", en: "Instagram" },
  title: { fa: "پکیج‌های اینستاگرام", en: "Instagram packages" },
  subtitle: {
    fa: "سه سطح برای همراهی ماهانه. مدت قرارداد را انتخاب کنید تا مبلغ کل همان دوره، با تخفیف، نمایش داده شود.",
    en: "Three levels of monthly support. Pick a contract length to see the total for that whole period, discount included.",
  },
  footnote: {
    fa: "",
    en: "",
  },
  currency: { fa: "میلیون تومان", en: "million toman" },
  durationTitle: { fa: "مدت قرارداد", en: "Contract length" },
  monthlyLabel: { fa: "معادل ماهانه", en: "Monthly equivalent" },
  setupIncluded: { fa: "به‌علاوه‌ی هزینه‌ی راه‌اندازی", en: "plus one-time setup fee" },
  discountLabel: { fa: "تخفیف", en: "off" },
  cta: { fa: "دریافت مشاوره‌ی این بسته", en: "Ask about this plan" },
  included: { fa: "شامل", en: "Included" },
  notIncluded: { fa: "شامل نمی‌شود", en: "Not included" },
  durations: [
    { id: "m1", enabled: true, months: 1, discountPercent: 0, setupFee: 4, label: { fa: "۱ ماهه", en: "1 month" } },
    { id: "m3", enabled: true, default: true, months: 3, discountPercent: 6, setupFee: 4, label: { fa: "۳ ماهه", en: "3 months" } },
    { id: "m6", enabled: true, months: 6, discountPercent: 12, setupFee: 0, label: { fa: "۶ ماهه", en: "6 months" } },
  ],
  plans: [
    {
      id: "bronze", enabled: true, tier: "bronze", name: { fa: "بسته برنزی", en: "Bronze plan" }, basePrice: 18,
      features: [
        f("استراتژی و تقویم محتوایی", "Strategy & content calendar", "تقویم ماهانه", "Monthly calendar"),
        f("سناریو و شات‌لیست (ماهانه)", "Scripts & shot lists (monthly)", "۴ ریلز", "4 reels"),
        f("فیلمبرداری", "Filming", "ندارد (راهنمای فیلمبرداری با موبایل)", "None (phone filming guide included)", true),
        f("تدوین ریلز (ماهانه)", "Reels editing (monthly)", "۴ ریلز", "4 reels"),
        f("پست ثابت / کاروسل (ماهانه)", "Static / carousel posts (monthly)", "۴ پست", "4 posts"),
        f("استوری (ماهانه)", "Stories (monthly)", "۸ استوری", "8 stories"),
        f("استوری موشن (ماهانه)", "Motion stories (monthly)", "ندارد", "None", true),
        f("کپشن و هشتگ", "Captions & hashtags", "همه‌ی محتواها", "All content"),
        f("هایلایت و کاور", "Highlights & covers", "۵ هایلایت (یک‌بار در شروع)", "5 highlights (one-time, at start)"),
        f("پاسخ‌های آماده (سؤالات پرتکرار)", "Ready replies (FAQ)", "ندارد", "None", true),
        f("اصلاحات", "Revisions", "۲ نوبت برای هر محتوا", "2 rounds per piece"),
        f("گزارش", "Reporting", "ماهانه (مکتوب)", "Monthly (written)"),
      ],
    },
    {
      id: "silver", enabled: true, tier: "silver", name: { fa: "بسته نقره‌ای", en: "Silver plan" }, basePrice: 29,
      badge: { fa: "پیشنهادی", en: "Recommended" },
      features: [
        f("استراتژی و تقویم محتوایی", "Strategy & content calendar", "ماهانه + بازبینی هفتگی", "Monthly + weekly review"),
        f("سناریو و شات‌لیست (ماهانه)", "Scripts & shot lists (monthly)", "۶ ریلز", "6 reels"),
        f("فیلمبرداری", "Filming", "۱ جلسه (تا ۴ ساعت) در محل کسب‌وکار شما", "1 session (up to 4 hours) at your business"),
        f("تدوین ریلز (ماهانه)", "Reels editing (monthly)", "۶ ریلز", "6 reels"),
        f("پست ثابت / کاروسل (ماهانه)", "Static / carousel posts (monthly)", "۶ پست", "6 posts"),
        f("استوری (ماهانه)", "Stories (monthly)", "۱۵ استوری", "15 stories"),
        f("استوری موشن (ماهانه)", "Motion stories (monthly)", "۲ استوری", "2 stories"),
        f("کپشن و هشتگ", "Captions & hashtags", "همه‌ی محتواها", "All content"),
        f("هایلایت و کاور", "Highlights & covers", "۵ هایلایت (بازبینی ماهانه)", "5 highlights (monthly review)"),
        f("پاسخ‌های آماده (سؤالات پرتکرار)", "Ready replies (FAQ)", "تا ۱۵ پاسخ (یک‌بار در شروع)", "Up to 15 replies (one-time, at start)"),
        f("اصلاحات", "Revisions", "۲ نوبت برای هر محتوا", "2 rounds per piece"),
        f("گزارش", "Reporting", "ماهانه + جلسه‌ی ۳۰ دقیقه‌ای", "Monthly + 30-minute meeting"),
      ],
    },
    {
      id: "gold", enabled: true, tier: "gold", name: { fa: "بسته طلایی", en: "Gold plan" }, basePrice: 40,
      features: [
        f("استراتژی و تقویم محتوایی", "Strategy & content calendar", "ماهانه + تحلیل رقبا و ترند هفتگی", "Monthly + weekly competitor and trend analysis"),
        f("سناریو و شات‌لیست (ماهانه)", "Scripts & shot lists (monthly)", "۱۰ ریلز", "10 reels"),
        f("فیلمبرداری", "Filming", "۲ جلسه (هر کدام تا ۴ ساعت) در محل کسب‌وکار شما", "2 sessions (up to 4 hours each) at your business"),
        f("تدوین ریلز (ماهانه)", "Reels editing (monthly)", "۱۰ ریلز", "10 reels"),
        f("پست ثابت / کاروسل (ماهانه)", "Static / carousel posts (monthly)", "۸ پست", "8 posts"),
        f("استوری (ماهانه)", "Stories (monthly)", "۲۵ استوری", "25 stories"),
        f("استوری موشن (ماهانه)", "Motion stories (monthly)", "۴ استوری", "4 stories"),
        f("کپشن و هشتگ", "Captions & hashtags", "همه‌ی محتواها", "All content"),
        f("هایلایت و کاور", "Highlights & covers", "۸ هایلایت (به‌روزرسانی ماهانه)", "8 highlights (monthly update)"),
        f("پاسخ‌های آماده (سؤالات پرتکرار)", "Ready replies (FAQ)", "تا ۲۵ پاسخ + به‌روزرسانی ماهانه", "Up to 25 replies + monthly update"),
        f("اصلاحات", "Revisions", "۲ نوبت برای هر محتوا", "2 rounds per piece"),
        f("گزارش", "Reporting", "هر ۲ هفته + جلسه‌ی ماهانه", "Every 2 weeks + monthly meeting"),
      ],
    },
  ],
  terms: {
    paymentTitle: { fa: "شرایط پرداخت", en: "Payment terms" },
    payment: [
      { when: { fa: "۱ ماهه", en: "1 month" }, text: { fa: "تسویه‌ی کامل در شروع همکاری", en: "Full payment at the start" } },
      { when: { fa: "۳ و ۶ ماهه", en: "3 and 6 months" }, text: { fa: "۵۰٪ در شروع همکاری و ۵۰٪ در ابتدای ماه دوم", en: "50% at the start and 50% at the beginning of month 2" } },
    ],
    setupAmount: 4,
    setup: { fa: "هزینه‌ی راه‌اندازی", en: "Setup fee" },
    setupFree: { fa: "فقط یک‌بار در شروع همکاری؛ در قرارداد ۶ ماهه رایگان", en: "One-time, at the start; free on a 6-month contract" },
    setupTime: {
      fa: "حدود ۵ روز کاری پس از دریافت اطلاعات و پاسخ پرسشنامه (پاسخ‌های آماده‌ی نقره‌ای و طلایی هم در همین بازه آماده می‌شود)؛ انتشار محتوا بعد از آن شروع می‌شود.",
      en: "About 5 working days after we receive your information and the questionnaire (the ready replies of Silver and Gold are prepared in the same window); publishing starts after that.",
    },
    setupIncludes: {
      fa: "بررسی کسب‌وکار و رقبای اصلی · تنظیم پروفایل پیج (نام، بیو، لینک و دکمه‌های تماس) · طراحی قالب‌های اختصاصی پست، استوری و کاور ریلز · طراحی کاور هایلایت‌ها · تعیین ستون‌های محتوایی و لحن پیج. اگر پیج از قبل هویت بصری آماده داشته باشد، فقط بخش‌های لازم انجام و هزینه به همان نسبت کم می‌شود.",
      en: "Review of your business and main competitors · page profile setup (name, bio, link and contact buttons) · custom post, story and reel-cover templates · highlight covers · content pillars and tone of voice. If the page already has a visual identity, only the needed parts are done and the fee is reduced accordingly.",
    },
    notes: [
      { fa: "در پکیج‌های شامل فیلمبرداری، از دوربین iPhone 16، گیمبال و میکروفن استفاده می‌شود و تجهیزات نورپردازی در صورت نیاز به کار گرفته می‌شود.", en: "Packages with filming use an iPhone 16, a gimbal and a microphone; lighting equipment is added when needed." },
      { fa: "بودجه‌ی تبلیغات، فیلمبرداری خارج از شهر و محتوای بیش از سقف پکیج جداگانه محاسبه می‌شود.", en: "Ad budget, filming outside the city and content beyond the package limit are charged separately." },
      { fa: "هر کاروسل ۳ تا ۶ اسلاید یک پست حساب می‌شود.", en: "A carousel of 3 to 6 slides counts as one post." },
      { fa: "پاسخ‌گویی به کامنت و دایرکت با خود کسب‌وکار است و جزو پکیج‌ها نیست.", en: "Replying to comments and DMs is handled by the business itself and is not part of the packages." },
    ],
    validity: { fa: "قیمت‌ها تا پایان سال ۱۴۰۵ معتبر است.", en: "Prices are valid until the end of 1405 (Solar Hijri)." },
  },
};
export const INSTAGRAM_PACKAGES: PackagesConfig = published("instagram", INSTAGRAM_PACKAGES_BASE);

/** Website packages (support and build): same shape and same price list design as the Instagram ones. */
const w = (faL: string, enL: string, faS: string, enS: string, vals: [string, string][]): Feature[] => {
  return vals.map(([fa, en]) => ({ label: { fa: faL, en: enL }, sub: faS ? { fa: faS, en: enS } : undefined, value: { fa, en }, off: fa === "ندارد" }));
};
const supportRows: Feature[][] = [
  w("رفع ایراد و مشکلات سایت", "Fixing site issues", "", "", [["بدون محدودیت", "Unlimited"], ["بدون محدودیت", "Unlimited"], ["بدون محدودیت", "Unlimited"]]),
  w("بررسی خودکار باز بودن سایت", "Automatic uptime monitoring", "هر ۵ دقیقه", "every 5 minutes", [["۲۴ ساعته", "24/7"], ["۲۴ ساعته", "24/7"], ["۲۴ ساعته", "24/7"]]),
  w("نسخه‌ی پشتیبان (بکاپ)", "Backups", "برای بازگرداندن سایت", "to restore the site", [["هفتگی", "Weekly"], ["روزانه", "Daily"], ["روزانه + نگهداری ۳۰ روزه خارج از سرور", "Daily + 30-day retention off-server"]]),
  w("به‌روزرسانی امنیتی و فنی", "Security & technical updates", "", "", [["ماهانه", "Monthly"], ["هر ۲ هفته", "Every 2 weeks"], ["هفتگی", "Weekly"]]),
  w("تغییرات کوچک", "Small changes", "متن، تصویر، بخش ساده؛ در ماه", "text, images, simple sections; per month", [["تا ۳ درخواست", "Up to 3 requests"], ["تا ۸ درخواست", "Up to 8 requests"], ["تا ۱۵ درخواست", "Up to 15 requests"]]),
  w("قرار دادن محتوای جدید روی سایت", "Publishing new content on the site", "ماهانه؛ متن و عکس از شما", "monthly; text and photos from you", [["ندارد", "None"], ["۴ مقاله یا ۲۰ محصول", "4 articles or 20 products"], ["۱۰ مقاله یا ۵۰ محصول", "10 articles or 50 products"]]),
  w("زمان پاسخ درخواست عادی", "Response time for regular requests", "", "", [["۲ روز کاری", "2 working days"], ["۱ روز کاری", "1 working day"], ["۴ ساعت کاری", "4 working hours"]]),
  w("رسیدگی اضطراری", "Emergency handling", "قطعی یا حمله", "outage or attack", [["۸ ساعت کاری", "8 working hours"], ["۴ ساعت کاری", "4 working hours"], ["۲ ساعت، حتی در تعطیلات", "2 hours, even on holidays"]]),
  w("سلامت فنی سئو و سرعت", "Technical SEO & speed health", "", "", [["بررسی خطاهای سرچ کنسول", "Search Console error checks"], ["خطاها + بهینه‌سازی سرعت ماهانه", "Errors + monthly speed optimization"], ["خطاها + سرعت + بهبود فنی ماهانه", "Errors + speed + monthly technical improvements"]]),
  w("گزارش", "Reporting", "", "", [["ماهانه (مکتوب)", "Monthly (written)"], ["ماهانه (مکتوب)", "Monthly (written)"], ["ماهانه + جلسه‌ی ۳۰ دقیقه‌ای", "Monthly + 30-minute meeting"]]),
  w("راه ارتباط", "Contact channels", "", "", [["تیکت و پیام‌رسان", "Ticket and messenger"], ["تیکت و پیام‌رسان", "Ticket and messenger"], ["تیکت، پیام‌رسان و تماس تلفنی", "Ticket, messenger and phone"]]),
  w("روزهای پشتیبانی", "Support days", "", "", [["شنبه تا چهارشنبه، ۹ تا ۱۷", "Sat–Wed, 9:00–17:00"], ["شنبه تا چهارشنبه، ۹ تا ۱۷", "Sat–Wed, 9:00–17:00"], ["شنبه تا پنجشنبه، ۹ تا ۱۷ + اضطراری", "Sat–Thu, 9:00–17:00 + emergency"]]),
];
const col = (rows: Feature[][], i: number) => rows.map((r) => r[i]);

export const WEBSITE_SUPPORT_PACKAGES_BASE: PackagesConfig = {
  enabled: true,
  kicker: { fa: "پشتیبانی سایت", en: "Website support" },
  title: { fa: "پکیج‌های پشتیبانی سایت", en: "Website support packages" },
  subtitle: {
    fa: "سه سطح پشتیبانی ماهانه برای نگهداری سایت شما. مدت قرارداد را انتخاب کنید تا مبلغ کل همان دوره، با تخفیف، نمایش داده شود.",
    en: "Three levels of monthly support to keep your website healthy. Pick a contract length to see the total for that whole period, discount included.",
  },
  slug: "website-support",
  /** Text of the link from the web-design service page to the printable price list */
  footnote: { fa: "مشاهده‌ی لیست قیمت پکیج‌های پشتیبانی سایت", en: "View the website support price list" },
  currency: { fa: "میلیون تومان", en: "million toman" },
  durationTitle: { fa: "مدت قرارداد", en: "Contract length" },
  monthlyLabel: { fa: "معادل ماهانه", en: "Monthly equivalent" },
  setupIncluded: { fa: "", en: "" },
  discountLabel: { fa: "تخفیف", en: "off" },
  cta: { fa: "دریافت مشاوره‌ی این بسته", en: "Ask about this plan" },
  included: { fa: "شامل", en: "Included" },
  notIncluded: { fa: "شامل نمی‌شود", en: "Not included" },
  durations: [
    { id: "m1", enabled: true, months: 1, discountPercent: 0, setupFee: 0, label: { fa: "۱ ماهه", en: "1 month" } },
    { id: "m3", enabled: true, default: true, months: 3, discountPercent: 6, setupFee: 0, label: { fa: "۳ ماهه", en: "3 months" } },
    { id: "m6", enabled: true, months: 6, discountPercent: 12, setupFee: 0, label: { fa: "۶ ماهه", en: "6 months" } },
  ],
  plans: [
    { id: "bronze", enabled: true, tier: "bronze", name: { fa: "بسته برنزی", en: "Bronze plan" }, subtitle: { fa: "حفظ و نگهداری سایت", en: "Site upkeep" }, basePrice: 5, features: col(supportRows, 0) },
    { id: "silver", enabled: true, tier: "silver", name: { fa: "بسته نقره‌ای", en: "Silver plan" }, subtitle: { fa: "نگهداری + به‌روزرسانی محتوا", en: "Upkeep + content updates" }, basePrice: 9, features: col(supportRows, 1) },
    { id: "gold", enabled: true, tier: "gold", name: { fa: "بسته طلایی", en: "Gold plan" }, subtitle: { fa: "پشتیبانی کامل و فوری", en: "Full, fast support" }, basePrice: 15, features: col(supportRows, 2) },
  ],
  terms: {
    paymentTitle: { fa: "شرایط پرداخت", en: "Payment terms" },
    payment: [
      { when: { fa: "۱ ماهه", en: "1 month" }, text: { fa: "تسویه‌ی کامل در شروع دوره", en: "Full payment at the start of the period" } },
      { when: { fa: "۳ و ۶ ماهه", en: "3 and 6 months" }, text: { fa: "۵۰٪ در شروع و ۵۰٪ در ابتدای ماه دوم", en: "50% at the start and 50% at the beginning of month 2" } },
    ],
    setupAmount: 6,
    setup: { fa: "بررسی اولیه (فقط برای سایتی که شباهنگ نساخته)", en: "Initial review (only for sites Shabahang did not build)" },
    setupFree: { fa: "یک‌بار", en: "one-time" },
    setupTime: { fa: "", en: "" },
    setupIncludes: {
      fa: "شامل بررسی کد، امنیت، سرعت و بکاپ و تحویل گزارش وضعیت پیش از شروع پشتیبانی. برای سایت‌هایی که شباهنگ ساخته رایگان است. اگر سایت با ساختار ناامن یا قدیمی ساخته شده باشد، رفع آن جداگانه برآورد می‌شود.",
      en: "Covers a review of the code, security, speed and backups, and a status report delivered before support starts. Free for sites built by Shabahang. If the site was built on an insecure or outdated structure, fixing it is estimated separately.",
    },
    redesign: {
      title: { fa: "بازطراحی سایت فعلی:", en: "Redesigning your current site:" },
      text: { fa: "اگر سایت شما به بازطراحی نیاز داشته باشد، پس از بررسی و متناسب با حجم کار، هزینه‌ی آن به شما اعلام می‌شود.", en: "If your site needs a redesign, the cost is quoted after the review, in proportion to the amount of work." },
    },
    notes: [
      { fa: "درخواست‌های بیش از سقف ماهانه و امکانات یا بخش‌های جدید جداگانه برآورد می‌شود", en: "Requests beyond the monthly limit, and new features or sections, are estimated separately" },
      { fa: "سئوی محتوایی و رتبه گرفتن در گوگل جزو پشتیبانی نیست و جداگانه قیمت‌گذاری می‌شود", en: "Content SEO and ranking on Google are not part of support and are priced separately" },
      { fa: "هزینه‌ی دامنه، هاست یا سرور، پنل پیامک و سرویس‌های جانبی جزو پکیج نیست و با کارفرماست", en: "Domain, hosting or server, SMS panel and third-party services are not part of the package and are paid by the client" },
    ],
    validity: { fa: "قیمت‌ها تا پایان سال ۱۴۰۵ معتبر است.", en: "Prices are valid until the end of 1405 (Solar Hijri)." },
  },
};
export const WEBSITE_SUPPORT_PACKAGES: PackagesConfig = published("support", WEBSITE_SUPPORT_PACKAGES_BASE);

/** Website build packages: fixed one-time price per plan, same shape and price list design as the others. */
const buildRows: Feature[][] = [
  w("تعداد صفحات", "Number of pages", "", "", [["تا ۶ صفحه", "Up to 6 pages"], ["تا ۱۵ صفحه", "Up to 15 pages"], ["تا ۳۰ صفحه + صفحات محصول/خدمت نامحدود", "Up to 30 pages + unlimited product/service pages"]]),
  w("طراحی رابط کاربری", "User interface design", "", "", [["اختصاصی (صفحه‌ی اصلی + قالب صفحات)", "Custom (home page + page templates)"], ["اختصاصی برای همه‌ی صفحات", "Custom for every page"], ["اختصاصی همه‌ی صفحات + سیستم طراحی برند", "Custom for every page + brand design system"]]),
  w("پنل مدیریت", "Admin panel", "", "", [["ویرایش متن و تصاویر", "Edit text and images"], ["محتوا + بلاگ و نمونه‌کار", "Content + blog and portfolio"], ["پنل اختصاصی: محصولات، سفارش‌ها، کاربران و گزارش فروش", "Custom panel: products, orders, users and sales reports"]]),
  w("فروشگاه یا رزرو آنلاین", "Online store or booking", "", "", [["ندارد", "None"], ["ندارد", "None"], ["سبد خرید یا نوبت‌دهی، درگاه پرداخت، کد تخفیف، پیگیری سفارش", "Cart or appointment booking, payment gateway, discount codes, order tracking"]]),
  w("فرم‌ها و ارتباط", "Forms and contact", "", "", [["فرم تماس + دکمه‌های پیام‌رسان", "Contact form + messenger buttons"], ["فرم‌های اختصاصی + اطلاع‌رسانی پیامکی", "Custom forms + SMS notifications"], ["ورود کاربران با پیامک + اعلان‌های پیامکی سفارش", "User login by SMS + SMS order notifications"]]),
  w("زبان", "Languages", "", "", [["فارسی", "Persian"], ["فارسی + انگلیسی", "Persian + English"], ["فارسی + انگلیسی", "Persian + English"]]),
  w("سئو فنی", "Technical SEO", "", "", [["پایه (متا، نقشه‌ی سایت، سرعت)", "Basic (meta, sitemap, speed)"], ["کامل + اسکیما + اتصال سرچ کنسول", "Full + schema + Search Console setup"], ["کامل + سئوی محصولات و دسته‌بندی‌ها", "Full + product and category SEO"]]),
  w("بارگذاری محتوای اولیه", "Initial content upload", "", "", [["همه‌ی صفحات پکیج", "All pages in the package"], ["صفحات + ۵ مطلب بلاگ", "Pages + 5 blog posts"], ["صفحات + تا ۵۰ محصول یا خدمت", "Pages + up to 50 products or services"]]),
  w("آمار و گزارش", "Analytics and reports", "", "", [["اتصال آمار بازدید", "Visit analytics setup"], ["آمار بازدید + رصد فرم‌ها", "Visit analytics + form tracking"], ["آمار + داشبورد فروش", "Analytics + sales dashboard"]]),
  w("اصلاحات طراحی", "Design revisions", "", "", [["۲ نوبت", "2 rounds"], ["۲ نوبت", "2 rounds"], ["۳ نوبت", "3 rounds"]]),
  w("زمان تحویل", "Delivery time", "", "", [["۱۵ روز کاری", "15 working days"], ["۲۵ روز کاری", "25 working days"], ["۴۰ روز کاری", "40 working days"]]),
  w("ضمانت رفع باگ رایگان", "Free bug-fix warranty", "", "", [["۳ ماه", "3 months"], ["۶ ماه", "6 months"], ["۱۲ ماه", "12 months"]]),
  w("آموزش و تحویل", "Training and handover", "", "", [["ویدیوی آموزش پنل + سورس کد", "Panel training video + source code"], ["جلسه‌ی آموزش + سورس کد", "Training session + source code"], ["جلسه‌ی آموزش + مستندات فنی + سورس کد", "Training session + technical documentation + source code"]]),
];

export const WEBSITE_BUILD_PACKAGES_BASE: PackagesConfig = {
  enabled: true,
  slug: "website-build",
  kicker: { fa: "ساخت سایت", en: "Website build" },
  title: { fa: "پکیج‌های طراحی سایت", en: "Website design packages" },
  subtitle: {
    fa: "سه پکیج با قیمت ثابت برای ساخت سایت. مبلغ کل پروژه یک‌بار پرداخت می‌شود و محدوده‌ی کار در قرارداد نوشته می‌شود.",
    en: "Three fixed-price packages for building your website. The total project price is paid once and the scope is written into the contract.",
  },
  /** Text of the link from the web-design service page to the printable price list */
  footnote: { fa: "مشاهده‌ی لیست قیمت پکیج‌های طراحی سایت", en: "View the website design price list" },
  priceHeader: { fa: "قیمت", en: "Price" },
  currency: { fa: "میلیون تومان", en: "million toman" },
  durationTitle: { fa: "", en: "" },
  monthlyLabel: { fa: "", en: "" },
  setupIncluded: { fa: "", en: "" },
  discountLabel: { fa: "تخفیف", en: "off" },
  cta: { fa: "دریافت مشاوره‌ی این بسته", en: "Ask about this plan" },
  included: { fa: "شامل", en: "Included" },
  notIncluded: { fa: "شامل نمی‌شود", en: "Not included" },
  durations: [
    { id: "once", enabled: true, default: true, months: 1, discountPercent: 0, setupFee: 0, label: { fa: "مبلغ کل پروژه", en: "Total project price" }, note: { fa: "یک‌بار پرداخت، قیمت ثابت", en: "one-time payment, fixed price" } },
  ],
  plans: [
    { id: "bronze", enabled: true, tier: "bronze", name: { fa: "بسته برنزی", en: "Bronze plan" }, subtitle: { fa: "سایت معرفی", en: "Presentation site" }, fit: { fa: "سایت معرفی برای کسب‌وکار کوچک", en: "A presentation site for a small business" }, basePrice: 45, features: col(buildRows, 0) },
    { id: "silver", enabled: true, tier: "silver", name: { fa: "بسته نقره‌ای", en: "Silver plan" }, subtitle: { fa: "سایت شرکتی حرفه‌ای", en: "Professional company site" }, fit: { fa: "سایت شرکتی با بلاگ و نمونه‌کار", en: "A company site with a blog and portfolio" }, basePrice: 85, features: col(buildRows, 1) },
    { id: "gold", enabled: true, tier: "gold", name: { fa: "بسته طلایی", en: "Gold plan" }, subtitle: { fa: "سایت فروشگاهی / رزرو آنلاین", en: "Online store / online booking" }, fit: { fa: "سایت فروشگاهی یا رزرو آنلاین", en: "An online store or online booking site" }, basePrice: 145, features: col(buildRows, 2) },
  ],
  terms: {
    paymentTitle: { fa: "شرایط پرداخت", en: "Payment terms" },
    payment: [
      { when: { fa: "پرداخت", en: "Payment" }, text: { fa: "۵۰٪ در شروع · ۳۰٪ پس از تأیید طراحی · ۲۰٪ هنگام تحویل", en: "50% at the start · 30% after design approval · 20% at handover" } },
      { when: { fa: "مراحل کار", en: "Steps" }, text: { fa: "جلسه‌ی نیازسنجی (رایگان) ← طراحی و تأیید شما ← ساخت ← تست ← تحویل و آموزش", en: "Needs-assessment call (free) → your design and approval → build → testing → handover and training" } },
    ],
    setupAmount: 0,
    setup: { fa: "", en: "" }, setupFree: { fa: "", en: "" }, setupTime: { fa: "", en: "" }, setupIncludes: { fa: "", en: "" },
    extras: {
      title: { fa: "خدمات اضافه (در صورت نیاز)", en: "Extra services (if needed)" },
      items: [
        { label: { fa: "صفحه‌ی اضافه", en: "Extra page" }, value: { fa: "۱٫۵ میلیون تومان", en: "1.5 million toman" } },
        { label: { fa: "زبان اضافه", en: "Extra language" }, value: { fa: "۲۰٪ مبلغ پکیج", en: "20% of the package price" } },
        { label: { fa: "بارگذاری هر ۲۰ محصول اضافه", en: "Uploading every extra 20 products" }, value: { fa: "۱ میلیون تومان", en: "1 million toman" } },
        { label: { fa: "نوبت اصلاح اضافه", en: "Extra revision round" }, value: { fa: "۲ میلیون تومان", en: "2 million toman" } },
        { label: { fa: "اتصال به نرم‌افزار دیگر (حسابداری، CRM و…)", en: "Connecting to other software (accounting, CRM, etc.)" }, value: { fa: "از ۸ میلیون تومان", en: "from 8 million toman" } },
      ],
      note: { fa: "ارتقا به پکیج بالاتر در حین کار فقط با پرداخت مابه‌التفاوت انجام می‌شود.", en: "Upgrading to a higher package during the work only requires paying the difference." },
    },
    notes: [
      { fa: "همه‌ی سایت‌ها با کدنویسی اختصاصی و سریع، بدون قالب آماده، با SSL و بارگذاری زیر ۲٫۵ ثانیه ساخته می‌شوند و سورس کد پس از تسویه تحویل می‌شود", en: "Every site is built with custom, fast code, no ready-made templates, with SSL and a load time under 2.5 seconds, and the source code is handed over after final payment" },
      { fa: "دامنه، هاست یا سرور ابری (معمولاً ۰٫۵ تا ۱٫۵ میلیون تومان در ماه)، پنل پیامک و کارمزد درگاه به نام و هزینه‌ی کارفرماست؛ خرید و راه‌اندازی آن‌ها را ما انجام می‌دهیم", en: "The domain, hosting or cloud server (usually 0.5 to 1.5 million toman a month), SMS panel and gateway fees are in the client's name and at the client's cost; we buy and set them up for you" },
      { fa: "محدوده‌ی دقیق هر پروژه پس از جلسه‌ی نیازسنجی رایگان، به‌صورت فهرست امکانات مکتوب در قرارداد ثبت می‌شود", en: "The exact scope of each project is written into the contract as a list of features after the free needs-assessment call" },
      { fa: "ضمانت رفع باگ فقط شامل خطاهای کد ماست؛ تغییرات و امکانات جدید با پکیج‌های پشتیبانی انجام می‌شود", en: "The bug-fix warranty covers only errors in our code; changes and new features are handled through the support packages" },
    ],
    validity: { fa: "قیمت‌ها تا پایان سال ۱۴۰۵ معتبر است.", en: "Prices are valid until the end of 1405 (Solar Hijri)." },
  },
};
export const WEBSITE_BUILD_PACKAGES: PackagesConfig = published("build", WEBSITE_BUILD_PACKAGES_BASE);

const round = (n: number) => Math.round(n * 100) / 100;

/** Monthly and total price of a plan for a contract length. */
export function priceFor(plan: Plan, d: Duration) {
  const monthly = round(plan.basePrice * (1 - d.discountPercent / 100));
  /** Setup fee is separate (see `terms`), never part of the total. Totals are rounded to 0.1 million toman as in the final price list. */
  const total = Math.round(plan.basePrice * (1 - d.discountPercent / 100) * d.months * 10) / 10;
  return { monthly, total };
}
