import type { Metadata } from "next";
import { WEBSITE_SUPPORT_PACKAGES as C } from "@/data/packages";
import WebPriceList from "@/components/WebPriceList";

/** Printable A4 price list of the website support packages (PDF: `node tools/make-price-pdf.js`). Private: noindex. */
export const metadata: Metadata = { title: "Price list", robots: { index: false, follow: false } };

export default async function PriceListPage({ params }: PageProps<"/[lang]/price-list/website-support">) {
  const { lang } = await params;
  return <WebPriceList lang={lang} C={C} title={{ fa: "لیست پکیج‌های پشتیبانی سایت", en: "Website support packages" }} />;
}
