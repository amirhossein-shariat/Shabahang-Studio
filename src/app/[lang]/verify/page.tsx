import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/dictionaries";
import { FEATURES } from "@/config";
import { pageMeta } from "@/lib/seo";
import Header from "@/components/Header";
import { Footer } from "@/components/Sections";
import TokenAction from "@/components/TokenAction";

export async function generateMetadata({ params }: PageProps<"/[lang]/verify">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return pageMeta({ lang, page: "verify", title: lang === "fa" ? "شباهنگ استودیو" : "Shabahang Studio", description: lang === "fa" ? "صفحه‌ی خصوصی حساب کاربری." : "Private account page.", noindex: true });
}

/** Private page opened from an e-mail link. noindex, also listed in robots.ts. */
export default async function Page({ params }: PageProps<"/[lang]/verify">) {
  const { lang } = await params;
  if (!hasLocale(lang) || FEATURES.demoPanel) notFound();
  const home = await getDictionary(lang);
  return (
    <>
      <Header lang={lang} t={home.nav} path="login" />
      <main className="flex w-full flex-col items-center justify-center px-5 pt-32 pb-20">
        <Suspense><TokenAction kind="verify" lang={lang} /></Suspense>
      </main>
      <Footer t={home.footer} />
    </>
  );
}
