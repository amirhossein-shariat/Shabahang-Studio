import Link from "next/link";
import fa from "@/dictionaries/fa";
import { LogoMark } from "@/components/Logo";

/** Not-found pages get no params, so this one speaks the site's default language. */
export default function NotFound() {
  const t = fa.notFound;
  return (
    <main lang="fa" dir="rtl" className="flex flex-col items-center justify-center px-5 py-20 text-center">
      <LogoMark size={44} />
      <h1 className="gold-text mt-5 text-3xl font-black leading-snug md:text-5xl">{t.title}</h1>
      <p className="mt-3 text-muted">{t.text}</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/fa" className="rounded-full bg-gold px-7 py-3 text-sm font-bold text-midnight transition hover:bg-gold-light">{t.home}</Link>
        <Link href="/fa/services" className="rounded-full border border-white/20 px-7 py-3 text-sm font-bold transition hover:border-gold hover:text-gold">{t.services}</Link>
      </div>
    </main>
  );
}
