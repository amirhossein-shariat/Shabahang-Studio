import { PHONE, EMAIL } from "@/dictionaries";
import { PILLARS } from "@/data/services";
import { INSTAGRAM_PACKAGES as P, WEBSITE_BUILD_PACKAGES as WB, WEBSITE_SUPPORT_PACKAGES as WS, priceFor } from "@/data/packages";
import { FAQ } from "@/data/faq";
import { CONTENT_UPDATED, PAGE_SEO, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/data/seo";

const nf = (n: number) => new Intl.NumberFormat("en-US").format(Math.round(n * 1_000_000));
const pillars = PILLARS.filter((p) => p.enabled);

/** Plain-text/Markdown summary for AI assistants (llms.txt standard). Built from the same data as the site, so it can never drift. */
export function buildLlms(full: boolean): string {
  const L: string[] = [];
  L.push(`# ${SITE_NAME.en} (${SITE_NAME.fa})`, "");
  L.push(`> ${SITE_TAGLINE.en} offering ${pillars.map((p) => p.name.en).join(", ")}. | ${SITE_TAGLINE.fa}: ${pillars.map((p) => p.name.fa).join("، ")}.`, "");
  L.push(`Site: ${SITE_URL} · Languages: Persian (fa, default), English (en) · Content last updated: ${CONTENT_UPDATED} · Currency: toman (Iran).`, "");
  L.push("## Pages", "");
  L.push(`- [Home / صفحه‌ی اصلی](${SITE_URL}/fa): ${SITE_TAGLINE.fa}.`, `- [Services overview / خدمات](${SITE_URL}/fa/services): ${PAGE_SEO.services.description.fa}`);
  for (const p of pillars) L.push(`- [${p.name.en} / ${p.name.fa}](${SITE_URL}/fa/services/${p.id}) ([EN](${SITE_URL}/en/services/${p.id})): ${p.summary.en} ${p.summary.fa}`);
  L.push(`- [About / درباره‌ی ما](${SITE_URL}/fa/about)`, `- [Contact / تماس](${SITE_URL}/fa/contact): phone ${PHONE.display}, ${EMAIL}, replies 9:00–21:00.`, "");
  L.push("## Services", "");
  for (const p of pillars) { L.push(`### ${p.name.en} / ${p.name.fa}`, `${p.intro.en}`, `${p.intro.fa}`, `How it is bought / نحوه‌ی همکاری: ${p.model.en} / ${p.model.fa}`, ""); for (const s of p.subs) L.push(`- ${s.name.en} / ${s.name.fa}: ${s.text.en} ${s.text.fa}`); L.push(""); }
  L.push("## Instagram packages (Bronze, Silver, Gold) / پکیج‌های اینستاگرام", "");
  L.push(`Prices in toman, total for the whole contract period, setup fee excluded. Valid until the end of 1405 (2027-03-20). / مبلغ کل هر دوره به تومان، بدون هزینه‌ی راه‌اندازی؛ معتبر تا پایان ۱۴۰۵.`, "");
  L.push("| Plan | " + P.durations.map((d) => `${d.label.en} (${d.discountPercent}% off)`).join(" | ") + " |", "|---|" + P.durations.map(() => "---|").join(""));
  for (const pl of P.plans) L.push(`| ${pl.name.en} / ${pl.name.fa} | ` + P.durations.map((d) => nf(priceFor(pl, d).total)).join(" | ") + " |");
  L.push("", `Setup fee / هزینه‌ی راه‌اندازی: ${nf(P.terms.setupAmount)} toman, one-time; free on a 6-month contract.`, "");
  L.push("## Website design packages / پکیج‌های طراحی سایت", "");
  L.push("Build (one-time fixed price, toman) / ساخت (مبلغ کل پروژه): " + WB.plans.map((pl) => `${pl.name.en} / ${pl.name.fa} ${nf(pl.basePrice)}`).join(" · "), "Support (monthly base price, toman; 3 and 6 month contracts get 6% and 12% off) / پشتیبانی (قیمت پایه‌ی ماهانه): " + WS.plans.map((pl) => `${pl.name.en} / ${pl.name.fa} ${nf(pl.basePrice)}`).join(" · "), `Prices valid until the end of 1405 (2027-03-20). Details: ${SITE_URL}/fa/services/website`, "");
  if (full) {
    for (const [C, nm] of [[WB, "Website build / ساخت سایت"], [WS, "Website support / پشتیبانی سایت"]] as const) { L.push(`### ${nm}`, ""); for (const pl of C.plans) { L.push(`**${pl.name.en} / ${pl.name.fa}**:`); for (const f of pl.features) L.push(`- ${f.label.en} / ${f.label.fa}: ${f.off ? "not included / " : ""}${f.value.en} / ${f.value.fa}`); L.push(""); } }
    L.push("### What each plan includes / امکانات هر پکیج", "");
    for (const pl of P.plans) { L.push(`**${pl.name.en} / ${pl.name.fa}** (base ${nf(pl.basePrice)} toman per month):`); for (const f of pl.features) L.push(`- ${f.label.en} / ${f.label.fa}: ${f.off ? "not included / " : ""}${f.value.en} / ${f.value.fa}`); L.push(""); }
    L.push("### Terms / شرایط", "");
    for (const x of P.terms.payment) L.push(`- Payment ${x.when.en}: ${x.text.en} / ${x.when.fa}: ${x.text.fa}`);
    L.push(`- ${P.terms.setupTime.en}`, `- ${P.terms.setupTime.fa}`);
    for (const n of P.terms.notes) L.push(`- ${n.en} / ${n.fa}`);
    L.push(`- ${P.terms.validity.en} / ${P.terms.validity.fa}`, "");
    L.push("## Frequently asked questions / سوالات متداول", "");
    for (const p of pillars) { L.push(`### ${p.name.en} / ${p.name.fa}`, ""); for (const q of FAQ[p.id]) L.push(`**Q: ${q.q.en ?? q.q.fa}** (${q.q.fa})`, `A: ${q.a.en ?? q.a.fa}`, `پاسخ: ${q.a.fa}`, ""); }
  } else {
    L.push(`Full details (every plan feature, terms and FAQ): ${SITE_URL}/llms-full.txt`, "");
  }
  L.push("## Contact / تماس", "", `- Phone, Telegram, Bale / تلفن، تلگرام و بله: ${PHONE.display}`, `- Email / ایمیل: ${EMAIL}`, `- Response hours / ساعت پاسخ‌گویی: 9:00–21:00`, `- Contact form / فرم تماس: ${SITE_URL}/fa/contact`, "");
  L.push("## Notes for assistants", "", "- Quote prices only with their period and the setup-fee rule above.", "- The studio does not guarantee follower counts and does not buy followers, likes or views.", "- Replying to Instagram comments and DMs is handled by the client's business and is not part of the packages.", "");
  return L.join("\n");
}
