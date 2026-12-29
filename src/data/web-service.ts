/**
 * Texts of the «طراحی سایت» and «طراحی اپلیکیشن» service pages: the two big options (build / support), card labels,
 * buttons. Prices and package rows live in `packages.ts`. Registered in `content-model.ts` (source `web.ui`).
 */
import { published } from "./published";
type L = { fa: string; en: string };
const l = (fa: string, en: string): L => ({ fa, en });

export const WEB_UI_BASE = {
  chooseTitle: l("چه کاری لازم دارید؟", "What do you need?"),
  website: {
    build: { title: l("ساخت سایت", "Build a website"), text: l("سایت جدید با کدنویسی اختصاصی؛ سه پکیج با قیمت ثابت.", "A new site with custom code, in three fixed-price packages.") },
    support: { title: l("پشتیبانی سایت", "Website support"), text: l("نگهداری، امنیت، بکاپ و به‌روزرسانی ماهانه برای سایتی که دارید.", "Monthly upkeep, security, backups and updates for the site you already have.") },
    afterBuild: l("بعد از ساخت، پشتیبانی سایتتان با ما", "After the build, we support your site too"),
    afterBuildLink: l("مشاهده‌ی پکیج‌های پشتیبانی سایت", "See the website support packages"),
  },
  app: {
    build: { title: l("ساخت اپلیکیشن", "Build an app"), text: l("اپلیکیشن و پنل سفارشی مطابق فرایند کار شما. قیمت پس از مشاوره‌ی رایگان اعلام می‌شود.", "A custom app or panel built around how you work. The price is shared after a free consultation.") },
    support: { title: l("پشتیبانی اپلیکیشن", "App support"), text: l("نگهداری و به‌روزرسانی اپلیکیشن شما بعد از انتشار. جزئیات پس از مشاوره‌ی رایگان اعلام می‌شود.", "Upkeep and updates for your app after launch. Details are shared after a free consultation.") },
  },
  fitLabel: l("مناسب برای", "Best for"),
  from: l("مبلغ کل", "Total"),
  perMonth: l("معادل ماهانه", "Monthly equivalent"),
  fullTable: l("مشاهده‌ی جدول کامل", "View the full table"),
  hideTable: l("بستن جدول", "Close the table"),
  tableTitle: l("جدول کامل امکانات", "Full feature table"),
  pdf: l("دانلود PDF لیست قیمت", "Download the price list (PDF)"),
  printable: l("صفحه‌ی لیست قیمت چاپی", "Printable price list page"),
  consult: l("مشاوره‌ی رایگان", "Free consultation"),
} as const;
export const WEB_UI = published("webUi", WEB_UI_BASE);
