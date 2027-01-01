/**
 * Texts of the «طراحی سایت» service page: the two big options (build / support), card labels,
 * buttons. Prices and package rows live in `packages.ts`.
 */
type L = { fa: string; en: string };
const l = (fa: string, en: string): L => ({ fa, en });

export const WEB_UI = {
  chooseTitle: l("کدام را لازم دارید؟", "Which one do you need?"),
  website: {
    build: { title: l("ساخت سایت", "Build a website"), text: l("سایت ندارید یا می‌خواهید از نو ساخته شود. سه پکیج با قیمت ثابت داریم.", "You have no site, or want a new one. Three fixed-price packages.") },
    support: { title: l("پشتیبانی سایت", "Website support"), text: l("سایت دارید و می‌خواهید کسی مراقب امنیت، بکاپ و به‌روزرسانی آن باشد.", "You have a site and want someone to look after its security, backups and updates.") },
    afterBuild: l("بعد از تحویل، نگهداری سایت را هم می‌توانید به ما بسپارید.", "After handover, you can leave the upkeep to us as well."),
    afterBuildLink: l("پکیج‌های پشتیبانی سایت", "Website support packages"),
  },
  fitLabel: l("مناسب برای", "Best for"),
  from: l("مبلغ کل", "Total"),
  perMonth: l("معادل ماهانه", "Monthly equivalent"),
  fullTable: l("مشاهده جدول کامل", "View the full table"),
  hideTable: l("بستن جدول", "Close the table"),
  tableTitle: l("جدول کامل امکانات", "Full feature table"),
  pdf: l("دانلود PDF لیست قیمت", "Download the price list (PDF)"),
  printable: l("صفحه لیست قیمت چاپی", "Printable price list page"),
  consult: l("مشاوره رایگان", "Free consultation"),
} as const;
