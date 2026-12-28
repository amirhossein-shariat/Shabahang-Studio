import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, hasLocale } from "@/dictionaries";
import AccountPanel from "@/components/AccountPanel";
import Header from "@/components/Header";

export async function generateMetadata({ params }: PageProps<"/[lang]/panel">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: "پیشخوان | شباهنگ استودیو", robots: { index: false, follow: false } };
}

/** The signed-in area (client, staff, admin, CEO). Persian-only for now. Private: noindex. */
export default async function PanelPage({ params }: PageProps<"/[lang]/panel">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const home = await getDictionary(lang);
  return (<><Header lang={lang} t={home.nav} path="panel" /><main className="w-full"><AccountPanel lang={lang} /></main></>);
}
