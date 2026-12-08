import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/dictionaries";
import { FEATURES } from "@/config";
import { PILLARS } from "@/data/services";
import { buildContentModel } from "@/data/content-model";
import PanelClient from "@/components/PanelClient";
import AccountPanel from "@/components/AccountPanel";
import Header from "@/components/Header";
import { getDictionary } from "@/dictionaries";

export async function generateMetadata({ params }: PageProps<"/[lang]/panel">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: "پیشخوان | شباهنگ استودیو", robots: { index: false, follow: false } };
}

/** Real account panel in production builds; the sample (demo) panels only in a build made with NEXT_PUBLIC_DEMO_PANEL=1. Persian-only for now. */
export default async function PanelPage({ params }: PageProps<"/[lang]/panel">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  if (!FEATURES.demoPanel) {
    const home = await getDictionary(lang);
    return (<><Header lang={lang} t={home.nav} path="panel" /><main className="w-full"><AccountPanel lang={lang} /></main></>);
  }
  const services = PILLARS.filter((p) => p.enabled).map((p) => ({ id: p.id, name: p.name.fa, line: p.line.fa }));
  return (
    <main className="w-full">
      <PanelClient lang={lang} services={services} cms={buildContentModel()} />
    </main>
  );
}
