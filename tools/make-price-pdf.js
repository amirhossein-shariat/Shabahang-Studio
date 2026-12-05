/* eslint-disable @typescript-eslint/no-require-imports */
/* Builds the printable price-list PDFs from the real site (same data and design).
 * Usage: npm run build && npx next start -p 3099 &  then  node tools/make-price-pdf.js http://localhost:3099
 * Optional 2nd+ args pick which lists to build (default: all): node tools/make-price-pdf.js http://localhost:3099 website-support
 * Output: public/price-lists/{instagram,website-support,website-build}-packages-{fa,en}.pdf */
const { chromium } = require("playwright");
const fs = require("fs");
const base = process.argv[2] || "http://localhost:3099";
const LISTS = { instagram: "instagram-packages", "website-support": "website-support-packages", "website-build": "website-build-packages" };
const only = process.argv.slice(3);
const slugs = Object.keys(LISTS).filter((k) => !only.length || only.includes(k));
(async () => {
  fs.mkdirSync("public/price-lists", { recursive: true });
  const b = await chromium.launch();
  for (const slug of slugs) for (const lang of ["fa", "en"]) {
    const pg = await b.newPage({ viewport: { width: 900, height: 1200 } });
    await pg.goto(`${base}/${lang}/price-list/${slug}`, { waitUntil: "networkidle" });
    await pg.evaluate(() => document.fonts.ready);
    await pg.pdf({ path: `public/price-lists/${LISTS[slug]}-${lang}.pdf`, format: "A4", printBackground: true, preferCSSPageSize: true });
    await pg.close();
  }
  await b.close();
})();
