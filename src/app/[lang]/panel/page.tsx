import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "@/dictionaries";
import AccountPanel from "@/components/AccountPanel";

export async function generateMetadata({ params }: PageProps<"/[lang]/panel">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  return { title: "پیشخوان | شباهنگ استودیو", robots: { index: false, follow: false } };
}

/** The signed-in area (client, staff, admin, CEO). Persian-only for now. Private: noindex. */
export default async function PanelPage({ params }: PageProps<"/[lang]/panel">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  return <AccountPanel lang={lang} />; // the panel has its own frame (sidebar / drawer), like the approved design
}
