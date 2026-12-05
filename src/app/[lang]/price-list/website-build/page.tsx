import type { Metadata } from "next";
import { WEBSITE_BUILD_PACKAGES as C } from "@/data/packages";
import WebPriceList from "@/components/WebPriceList";

/** Printable A4 price list of the website build packages (PDF: `node tools/make-price-pdf.js`). Private: noindex. */
export const metadata: Metadata = { title: "Price list", robots: { index: false, follow: false } };

export default async function PriceListPage({ params }: PageProps<"/[lang]/price-list/website-build">) {
  const { lang } = await params;
  return <WebPriceList lang={lang} C={C} title={{ fa: "لیست پکیج‌های طراحی سایت", en: "Website design packages" }} />;
}
