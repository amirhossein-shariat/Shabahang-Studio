import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Sora, Vazirmatn } from "next/font/google";
import { getDictionary, hasLocale, locales } from "@/dictionaries";
import Sky from "@/components/Sky";
import ScrollReveal from "@/components/ScrollReveal";
import Enhance from "@/components/Enhance";
import JsonLd from "@/components/JsonLd";
import { organizationLd, websiteLd, pageMeta } from "@/lib/seo";
import { SITE_URL } from "@/data/seo";
import "../globals.css";

const sora = Sora({ variable: "--font-sora", subsets: ["latin"], weight: ["300", "400", "600"], display: "swap" });
const vazir = Vazirmatn({ variable: "--font-vazir", subsets: ["arabic", "latin"], weight: ["300", "400", "700", "900"], display: "swap" });

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport = { themeColor: "#0b0e27", colorScheme: "dark" as const };

export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const { meta } = await getDictionary(lang);
  return { metadataBase: new URL(SITE_URL), applicationName: lang === "fa" ? "شباهنگ استودیو" : "Shabahang Studio", ...pageMeta({ lang, page: "", title: meta.title, description: meta.description }) };
}

export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return (
    <html lang={lang} dir={lang === "fa" ? "rtl" : "ltr"} className={`${sora.variable} ${vazir.variable}`}>
      <body className="flex min-h-svh flex-col">
        <div className="scroll-progress" aria-hidden="true" />
        <Sky />
        <ScrollReveal />
        <Enhance />
        <JsonLd data={[organizationLd(), websiteLd(lang)]} />
        {children}
      </body>
    </html>
  );
}
