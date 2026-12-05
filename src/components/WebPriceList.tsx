import { notFound } from "next/navigation";
import { hasLocale, EMAIL, PHONE } from "@/dictionaries";
import { priceFor, type PackagesConfig, type Plan, type L } from "@/data/packages";
import { LogoMark } from "@/components/Logo";
import PrintButton from "@/components/PrintButton";

/** Printable one-page price list (A4) shared by the website packages (build and support). Same data as the site, so prices never drift.
 *  PDF files are generated from these pages with `node tools/make-price-pdf.js`. */
const TIER: Record<Plan["tier"], string> = { bronze: "#D98E5B", silver: "#D5DAE4", gold: "#EBCB88" };

export default function WebPriceList({ lang, C, title, tight = true }: { lang: string; C: PackagesConfig; title: L; tight?: boolean }) {
  if (!hasLocale(lang)) notFound();
  const plans = C.plans.filter((p) => p.enabled);
  const durations = C.durations.filter((d) => d.enabled);
  const nf = new Intl.NumberFormat(lang === "fa" ? "fa-IR" : "en-US", { maximumFractionDigits: 2 });
  const fa = lang === "fa";
  const full = (m: number) => { const n = String(Math.round(m * 1_000_000)).replace(/\B(?=(\d{3})+(?!\d))/g, fa ? "٬" : ","); return fa ? n.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]) : n; };
  const unit = fa ? "تومان" : "toman";
  const T = {
    price: C.priceHeader?.[lang] ?? (fa ? "مبلغ کل دوره" : "Total for the period"),
    print: fa ? "ذخیره به‌صورت PDF" : "Save as PDF",
    contact: fa ? "برای مشاوره و ثبت سفارش" : "For advice and orders",
  };
  const K = C.terms;
  return (
    <main className="pl-root">
      <div className="pl-bar print:hidden"><PrintButton label={T.print} /></div>
      <div className={"pl-sheet" + (tight ? " pl-tight" : "")} style={{ ["--cols" as string]: `${plans.length}` }}>
        <header className="pl-head">
          <div className="flex items-center gap-3"><LogoMark size={34} /><div className="leading-none"><b className="block text-xl font-black">{fa ? "شباهنگ" : "Shabahang"}</b><span dir="ltr" className="font-latin text-[9px] tracking-[0.3em] text-muted">SHABAHANG STUDIO</span></div></div>
          <div className="text-end"><h1 className="gold-text text-2xl font-black leading-tight">{title[lang]}</h1></div>
        </header>

        <section className="pl-grid pl-prices" aria-label={T.price}>
          <div className="pl-corner">{T.price}</div>
          {plans.map((p) => (
            <div key={p.id} className="pl-th" style={{ ["--c" as string]: TIER[p.tier] }}>
              <i aria-hidden="true" />{p.name[lang]}{p.subtitle && <small>{p.subtitle[lang]}</small>}
            </div>
          ))}
          {durations.map((d) => (
            <div key={d.id} className="contents">
              <div className="pl-label">{d.label[lang]}{d.discountPercent > 0 ? <small>{nf.format(d.discountPercent)}٪ {C.discountLabel[lang]}</small> : d.note && <small>{d.note[lang]}</small>}</div>
              {plans.map((p) => { const { total } = priceFor(p, d); return (
                <div key={p.id} className="pl-price"><b>{full(total)}</b><span>{unit}</span></div>
              ); })}
            </div>
          ))}
        </section>

        <div className="pl-pay">{K.payment.map((x, i) => (<p key={i}><b>{x.when[lang]}:</b> {x.text[lang]}</p>))}</div>
        <section className="pl-grid pl-feats">
          {plans[0].features.map((f, i) => (
            <div key={i} className="contents">
              <div className="pl-label">{f.label[lang]}{f.sub && <small>{f.sub[lang]}</small>}</div>
              {plans.map((p) => { const x = p.features[i]; return (
                <div key={p.id} className={"pl-cell" + (x.off ? " off" : "")}><i aria-hidden="true">{x.off ? "—" : "✓"}</i> <span>{x.value[lang]}</span></div>
              ); })}
            </div>
          ))}
        </section>

        {K.extras ? (
          <div className="pl-setupbox pl-extras">
            <p><b>{K.extras.title[lang]}</b></p>
            <ul>{K.extras.items.map((x, i) => (<li key={i}><span>{x.label[lang]}:</span> <b>{x.value[lang]}</b></li>))}</ul>
            <p className="pl-redesign">{K.extras.note[lang]}</p>
          </div>
        ) : (
          <div className="pl-setupbox">
            <p><b>{K.setup[lang]}: {full(K.setupAmount)} {unit}{fa ? "،" : ","} {K.setupFree[lang]}</b></p>
            <p>{K.setupIncludes[lang]}</p>
            {K.redesign && <p className="pl-redesign"><b>{K.redesign.title[lang]}</b> {K.redesign.text[lang]}</p>}
          </div>
        )}
        <footer className="pl-foot">
          <div className={"pl-contact" + (fa ? " pl-fa" : "")}><span>{T.contact}</span><b dir="ltr">{PHONE.display}</b><b dir="ltr">{EMAIL}</b></div>
          <p className="pl-notes">{K.notes.map((n) => n[lang]).join(" · ")} · {K.validity[lang]}</p>
        </footer>
      </div>
    </main>
  );
}
