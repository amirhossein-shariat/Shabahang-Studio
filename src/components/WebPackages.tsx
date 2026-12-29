"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { WEBSITE_BUILD_PACKAGES, WEBSITE_SUPPORT_PACKAGES, priceFor, type PackagesConfig, type Plan } from "@/data/packages";
import { WEB_UI as U } from "@/data/web-service";
import ServiceIcon from "@/components/ServiceIcon";
import FaqAccordion from "@/components/FaqAccordion";
import { FAQ_WEB, FAQ_UI } from "@/data/faq";
import { isPublished } from "@/data/published";

const TIER: Record<Plan["tier"], string> = { bronze: "#D98E5B", silver: "#D5DAE4", gold: "#EBCB88" };
const mix = (c: string, pct: number) => `color-mix(in srgb, ${c} ${pct}%, transparent)`;
type Tab = "build" | "support";

/** The two big options of the website / app service pages. Website: each option opens its package cards (click a card for the full table, PDF download).
 *  App: only a short text and a free-consultation button for now (packages come later). */
export default function WebPackages({ lang, kind }: { lang: "fa" | "en"; kind: "website" | "app" }) {
  const [tab, setTab] = useState<Tab>("build");
  const top = useRef<HTMLDivElement>(null);
  const ui = U[kind];
  const opts: { id: Tab; icon: "globe" | "headset" | "layers"; title: string; text: string }[] = [
    { id: "build", icon: kind === "website" ? "globe" : "layers", title: ui.build.title[lang], text: ui.build.text[lang] },
    { id: "support", icon: "headset", title: ui.support.title[lang], text: ui.support.text[lang] },
  ];
  const go = (t: Tab) => { setTab(t); top.current?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <div ref={top} className="mt-12 scroll-mt-28">
      <h2 className="text-2xl font-black md:text-3xl">{U.chooseTitle[lang]}</h2>
      <div role="tablist" aria-label={U.chooseTitle[lang]} className="mt-6 grid gap-4 md:grid-cols-2">
        {opts.map((o) => {
          const on = tab === o.id;
          return (
            <button key={o.id} type="button" role="tab" id={`${kind}-tab-${o.id}`} aria-selected={on} aria-controls={kind === "website" ? `${kind}-panel-${o.id}` : `${kind}-panel`} onClick={() => setTab(o.id)}
              className={"flex items-start gap-4 rounded-3xl border p-6 text-start transition duration-300 " + (on ? "border-gold bg-gold/10 shadow-[0_0_44px_-16px_rgba(232,198,130,0.55)]" : "border-white/10 bg-white/[0.03] hover:border-gold/50")}>
              <span className={"flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border " + (on ? "border-gold bg-gold text-midnight" : "border-gold/30 bg-gold/10 text-gold")}><ServiceIcon name={o.icon} size={28} /></span>
              <span>
                <span className="block text-xl font-black">{o.title}</span>
                <span className="mt-2 block text-sm leading-7 text-muted">{o.text}</span>
              </span>
            </button>
          );
        })}
      </div>
      {kind === "website" ? (
        (["build", "support"] as Tab[]).map((id) => (
          <div key={id} role="tabpanel" id={`${kind}-panel-${id}`} aria-labelledby={`${kind}-tab-${id}`} hidden={tab !== id} className="mt-8">
            {id === "build"
              ? <PlanList lang={lang} C={WEBSITE_BUILD_PACKAGES} fit footer={<AfterBuild lang={lang} onGo={() => go("support")} />} />
              : <PlanList lang={lang} C={WEBSITE_SUPPORT_PACKAGES} />}
            <FaqAccordion items={FAQ_WEB[id]} lang={lang} title={FAQ_UI.title[lang]} id={`faq-web-${id}`} />
          </div>
        ))
      ) : (
        <div role="tabpanel" id={`${kind}-panel`} aria-labelledby={`${kind}-tab-${tab}`} className="mt-8">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
            <p className="max-w-2xl text-sm leading-7 text-muted">{ui[tab].text[lang]}</p>
            <Link href={`/${lang}/contact`} className="rounded-full bg-gold px-7 py-3 text-sm font-bold text-midnight transition hover:bg-gold-light">{U.consult[lang]}</Link>
          </div>
        </div>
      )}
    </div>
  );
}

function AfterBuild({ lang, onGo }: { lang: "fa" | "en"; onGo: () => void }) {
  return (
    <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gold/30 bg-gold/5 p-5">
      <p className="font-bold text-gold-light">{U.website.afterBuild[lang]}</p>
      <button type="button" data-go-support onClick={onGo} className="rounded-full border border-gold/60 px-6 py-2.5 text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight">{U.website.afterBuildLink[lang]}</button>
    </div>
  );
}

function PlanList({ lang, C, fit, footer }: { lang: "fa" | "en"; C: PackagesConfig; fit?: boolean; footer?: React.ReactNode }) {
  const durations = C.durations.filter((d) => d.enabled);
  const plans = C.plans.filter((p) => p.enabled);
  const [did, setDid] = useState((durations.find((x) => x.default) ?? durations[0])?.id);
  const [sel, setSel] = useState<string | null>(null);
  const table = useRef<HTMLDivElement>(null);
  const d = durations.find((x) => x.id === did) ?? durations[0];
  const nf = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 2 });
  if (!d || plans.length === 0) return null;
  const multi = durations.length > 1;
  const K = C.terms;
  const open = (id: string) => { setSel(sel === id ? null : id); if (sel !== id) setTimeout(() => table.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 60); };
  // the PDF files are generated by hand; once prices are changed from the panel, the printable page is the up-to-date list
  const pdf = isPublished("support") || isPublished("build") ? `/${lang}/price-list/${C.slug}` : `/price-lists/${C.slug}-packages-${lang}.pdf`;
  return (
    <div>
      <p className="text-sm font-bold tracking-[0.25em] text-gold">{C.kicker[lang]}</p>
      <h3 className="mt-3 text-3xl font-black leading-tight md:text-4xl">{C.title[lang]}</h3>
      <p className="mt-2 max-w-2xl text-muted">{C.subtitle[lang]}</p>

      {multi && (
        <div className="mt-8 flex flex-col items-center text-center">
          <p className="text-xs font-bold tracking-[0.2em] text-muted">{C.durationTitle[lang]}</p>
          <div role="radiogroup" aria-label={C.durationTitle[lang]} className="mt-3 inline-flex flex-wrap justify-center gap-1 rounded-full border border-white/15 bg-white/[0.03] p-1">
            {durations.map((x) => {
              const on = x.id === d.id;
              return (
                <button key={x.id} type="button" role="radio" aria-checked={on} onClick={() => setDid(x.id)} className={"rounded-full px-5 py-2 text-sm font-bold transition " + (on ? "bg-gold text-midnight" : "text-muted hover:text-gold")}>
                  {x.label[lang]}
                  {x.discountPercent > 0 && <span className={"ms-2 text-xs font-normal " + (on ? "text-midnight/80" : "text-gold")}>{nf.format(x.discountPercent)}٪ {C.discountLabel[lang]}</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <ul className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,300px),1fr))] gap-5">
        {plans.map((p) => {
          const c = TIER[p.tier];
          const { monthly, total } = priceFor(p, d);
          const on = sel === p.id;
          return (
            <li key={p.id} className="relative flex flex-col overflow-hidden rounded-2xl border bg-white/[0.03] p-7 pt-9 transition duration-300 hover:scale-[1.02]"
              style={{ borderColor: mix(c, on ? 90 : 60), backgroundImage: `linear-gradient(180deg, ${mix(c, 16)}, transparent 240px)`, boxShadow: on ? `0 0 44px -14px ${mix(c, 60)}` : undefined }}>
              <div aria-hidden="true" className="band-shine absolute inset-x-0 top-0 h-2.5" style={{ background: `linear-gradient(90deg, ${c}, color-mix(in srgb, ${c} 45%, #ffffff), ${c}, color-mix(in srgb, ${c} 45%, #ffffff), ${c})`, backgroundSize: "200% 100%" }} />
              {fit && p.fit && <p className="mb-4 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm"><span className="text-muted">{U.fitLabel[lang]}: </span><span className="font-bold text-text">{p.fit[lang]}</span></p>}
              <h4 className="flex items-center gap-3 text-xl font-black" style={{ color: c }}>
                <span aria-hidden="true" className="h-4 w-4 shrink-0 rounded-full" style={{ background: `radial-gradient(circle at 32% 30%, #ffffffcc, ${c} 50%, color-mix(in srgb, ${c} 55%, #000000))`, boxShadow: `0 0 14px ${mix(c, 55)}` }} />
                {p.name[lang]}
              </h4>
              {p.subtitle && <p className="mt-1 text-sm text-muted">{p.subtitle[lang]}</p>}
              <p className="mt-5 flex flex-wrap items-baseline gap-2">
                <span className="text-4xl font-black">{nf.format(total)}</span>
                <span className="text-sm text-muted">{C.currency[lang]}{multi ? ` / ${d.label[lang]}` : ""}</span>
              </p>
              <p className="mt-2 min-h-5 text-sm text-muted">
                {multi ? <>{C.monthlyLabel[lang]}: <span className="font-bold text-gold-light">{nf.format(monthly)} {C.currency[lang]}</span></> : d.note?.[lang]}
              </p>
              <ul className="mt-5 flex-1 divide-y divide-white/5 text-sm">
                {p.features.slice(0, 5).map((x, i) => (
                  <li key={i} className="flex items-center gap-3 py-2">
                    <span aria-hidden="true" className={"flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs leading-none " + (x.off ? "border-white/15 text-muted" : "border-emerald-400/70 bg-emerald-400/10 text-emerald-400")}>{x.off ? "–" : "✓"}</span>
                    <span className="min-w-0"><span className="block text-xs text-muted">{x.label[lang]}</span><span className={x.off ? "text-muted" : "text-text"}>{x.value[lang]}</span></span>
                  </li>
                ))}
              </ul>
              <button type="button" aria-expanded={on} aria-controls={`tbl-${C.slug}`} onClick={() => open(p.id)} className="mt-6 block w-full rounded-full border border-gold/60 px-6 py-3 text-center text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight">
                {on ? U.hideTable[lang] : U.fullTable[lang]}
              </button>
              <Link href={`/${lang}/contact`} className="mt-3 block rounded-full border border-white/25 px-6 py-3 text-center text-sm font-bold transition hover:border-gold hover:text-gold">{C.cta[lang]}</Link>
            </li>
          );
        })}
      </ul>

      <div ref={table} id={`tbl-${C.slug}`} className="scroll-mt-28" hidden={!sel}>
        {(
          <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h4 className="text-lg font-black">{U.tableTitle[lang]}</h4>
              <div className="flex flex-wrap gap-2">
                <a href={pdf} download className="rounded-full bg-gold px-5 py-2 text-sm font-bold text-midnight transition hover:bg-gold-light">{U.pdf[lang]}</a>
                <Link href={`/${lang}/price-list/${C.slug}`} className="rounded-full border border-white/25 px-5 py-2 text-sm font-bold transition hover:border-gold hover:text-gold">{U.printable[lang]}</Link>
              </div>
            </div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-sm">
                <thead>
                  <tr className="border-b border-white/10">
                    <th scope="col" className="p-3 text-start font-normal text-muted">&nbsp;</th>
                    {plans.map((p) => (<th key={p.id} scope="col" className="p-3 text-start font-black" style={{ color: TIER[p.tier], background: sel === p.id ? mix(TIER[p.tier], 14) : undefined }}>{p.name[lang]}</th>))}
                  </tr>
                </thead>
                <tbody>
                  {plans[0].features.map((f, i) => (
                    <tr key={i} className="border-b border-white/5 align-top last:border-0">
                      <th scope="row" className="p-3 text-start font-normal">{f.label[lang]}{f.sub && <span className="block text-xs text-muted">{f.sub[lang]}</span>}</th>
                      {plans.map((p) => { const x = p.features[i]; return (<td key={p.id} className={"p-3 " + (x.off ? "text-muted" : "text-text")} style={{ background: sel === p.id ? mix(TIER[p.tier], 8) : undefined }}>{x.off ? "—" : x.value[lang]}</td>); })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h4 className="font-black">{K.paymentTitle[lang]}</h4>
          <ul className="mt-3 space-y-2 text-sm">{K.payment.map((x, i) => (<li key={i}><span className="font-bold text-gold-light">{x.when[lang]}:</span> <span className="text-muted">{x.text[lang]}</span></li>))}</ul>
        </div>
        {K.extras ? (
          <div className="rounded-2xl border border-gold/30 bg-white/[0.03] p-5">
            <h4 className="font-black text-gold-light">{K.extras.title[lang]}</h4>
            <ul className="mt-3 space-y-1 text-sm">{K.extras.items.map((x, i) => (<li key={i}><span className="text-muted">{x.label[lang]}:</span> <span className="font-bold">{x.value[lang]}</span></li>))}</ul>
            <p className="mt-3 text-xs leading-6 text-muted">{K.extras.note[lang]}</p>
          </div>
        ) : (
          <div className="rounded-2xl border border-gold/30 bg-white/[0.03] p-5">
            <h4 className="font-black text-gold-light">{K.setup[lang]}: {nf.format(K.setupAmount)} {C.currency[lang]}</h4>
            <p className="mt-2 text-sm leading-7 text-muted">{K.setupIncludes[lang]}</p>
            {K.redesign && <p className="mt-2 text-sm leading-7 text-muted"><b className="text-gold-light">{K.redesign.title[lang]}</b> {K.redesign.text[lang]}</p>}
          </div>
        )}
      </div>
      <ul className="mt-6 max-w-4xl list-disc space-y-1 ps-5 text-xs leading-6 text-muted marker:text-gold">
        {K.notes.map((n, i) => (<li key={i}>{n[lang]}</li>))}
        <li>{K.validity[lang]}</li>
      </ul>
      {!sel && <p className="mt-6"><a href={pdf} download className="inline-flex rounded-full border border-gold/50 px-5 py-2.5 text-sm font-bold text-gold transition hover:bg-gold hover:text-midnight">{U.pdf[lang]}</a></p>}
      {footer}
    </div>
  );
}
