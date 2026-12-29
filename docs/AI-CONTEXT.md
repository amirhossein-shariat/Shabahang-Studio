# AI-CONTEXT — خواندن اول برای هر هوش مصنوعی یا برنامه‌نویسی که پروژه را ادامه می‌دهد

> این فایل و بقیه‌ی `docs/` یک «بکاپ کامل دانش پروژه» است. اگر این مخزن به ChatGPT، Claude یا هر ابزار دیگری وصل شد، ابتدا همین فایل را بخوان.
> زبان مالک: فارسی. با مالک فارسی و کوتاه حرف بزن؛ نام فایل‌ها و کد انگلیسی بماند. آخرین به‌روزرسانی: ۲۰۲۶-۱۱-۱۱.

## ۱. پروژه چیست
«شباهنگ استودیو» (Shabahang Studio): سایت دوزبانه (fa پیش‌فرض RTL، en) با تم تیره‌ی لوکس (آبی شبانه + طلایی) برای استودیوی طراحی + دیجیتال + IT. پنج ستون خدمت: برندینگ، طراحی سایت/اپ، شبکه‌های اجتماعی (اینستاگرام)، پشتیبانی IT و شبکه، طراحی محصول. به‌علاوه‌ی **پنل‌های نمایشی (دمو)** مشتری و مدیرعامل و ابزار فاکتور.
مخزن: `amirhossein-shariat/shabahang-studio`، شاخه‌ی کاری `claude/gifted-planck-f6ewz9`.

## ۲. قواعد دائمی مالک (نقض نشود)
فایل `CLAUDE.md` بخش ۰ — **حذف یا ویرایش نشود**: تصمیم‌ها با مقایسه‌ی نمونه‌های جهانی و ایرانی؛ سیو‌محور (پیش‌نویس خودکار، حذف نرم، سند وضعیت در پایان هر مرحله)؛ امنیت بسیار بالا؛ نام‌گذاری رایج فارسی؛ PWA فقط در برنامه (ساخته نشود)؛ **بدون سرویس پیامکی (نه OTP نه ورود با شماره)**؛ بدون محتوای ساختگی (نامعلوم = `[جای‌گذار]`).
قواعد افزوده‌ی مالک در گفت‌وگوها: هیچ افکت واکنش‌دهنده به ماوس/انگشت؛ هیچ letter-spacing روی متن فارسی؛ بعد از هر تغییر پیش‌نمایش دوباره منتشر شود؛ نیازمندی‌های قابل‌ویرایش ادمین در `docs/memory/` ثبت شود؛ قبل از کار با Next.js این نسخه (۱۶) `AGENTS.md` و `node_modules/next/dist/docs/` را بخوان.

## ۳. اجرا و ساخت
```bash
npm install
npm run dev        # توسعه
npm run lint && npm run build
```
Next.js 16 (App Router، `proxy.ts` به‌جای middleware، `PageProps<"/[lang]/...">` از انواع تولیدشده در build)، React 19، TypeScript، Tailwind v4 (utility در layer و CSS دستی بدون layer؛ container query با `@container` / `@xl:`).

## ۴. نقشه‌ی کد
- `src/app/[lang]/` — صفحه‌ها: `page` (خانه)، `services` (نمای کلی)، `services/[service]` (صفحه‌ی اختصاصی هر خدمت: brand, web, growth, it, product)، `about`, `contact`, `login`, `panel`، `work` (خاموش).
- `src/data/` — داده‌های قابل‌ویرایش (آینده: پنل ادمین): `services.ts` (۵ ستون و زیرخدمت‌ها)، `packages.ts` (پکیج‌های اینستاگرام)، `it.ts` (پکیج‌های IT، خدمات پروژه‌ای، تعرفه، شرایط قرارداد)، `faq.ts` (سوالات متداول هر خدمت)، `studio.ts` (لوگوی مشتریان `CLIENTS`).
- `src/dictionaries/` — متن‌های fa/en. `src/config.ts` — فلگ‌ها (`FEATURES.showWork=false`, `showLogin`).
- `src/components/` — `FaqCarousel`, `ItServices`, `InstagramPackages`, `ClientsMarquee`, `Header`, `PanelClient`, `Enhance`, ...
- `src/lib/enhance.ts` — بهبود تدریجی بدون فریم‌ورک: تعویض ماهانه/سه‌ماهه، کاروسل FAQ، نوار انتخاب خدمات پروژه‌ای، پیش‌پر شدن فرم تماس (`sessionStorage["sh-prefill"]`).
- `src/lib/panel/` — پنل‌ها (رندر رشته‌ای DOM): `panel.ts` (مشتری/مدیرعامل)، `invoices.ts` (ابزار فاکتور)، `jalali.ts` (تقویم شمسی دقیق)، `demo.ts` (ورود نمایشی: مشتری `2222`، مدیرعامل `1111`).
- `src/app/globals.css` — همه‌ی استایل دستی: حرکت، `pn-*` پنل، `.inv-*` برگه‌ی فاکتور A4 و چاپ، FAQ/IT.
- `public/clients/` — لوگوهای مشتریان (سفید روی شفاف؛ SVG یا PNG). `tools/build_preview.py` — ساخت پیش‌نمایش ایستا از خروجی `next build` (برای Artifact؛ نیاز به `node` و TypeScript از node_modules).

## ۵. وضعیت فعلی (کارهای انجام‌شده)
خانه، خدمات (نمای کلی + ۵ صفحه‌ی اختصاصی با FAQ کاروسلی)، IT کامل طبق `docs/it-services-brief.md`، اینستاگرام (پکیج‌ها)، تماس (mailto)، ورود/ثبت‌نام (UI)، پنل مشتری (پیشخوان جدید: خلاصه، آخرین ۳ اعلان، آخرین ۳ پیام، پرداخت بعدی)، پنل مدیرعامل، ابزار فاکتور (لیست کنار فرم، دفترچه مخاطبین، پیش‌نویس خودکار، حذف نرم، وضعیت پرداخت، PDF)، لوگوهای مشتریان (۹ لوگو؛ دو مورد هنوز بی‌نام).
جزئیات: `docs/memory/project-state.md`، `panels-status.md`، `admin-panel.md`، `auth-and-panels.md`، `docs/shabahang-panels-spec.md`، `docs/shabahang-studio-handoff.md`، `docs/invoice-website-brief.md`، `docs/it-services-brief.md`، `docs/shabahang-studio-brief.md`.

## ۶. هنوز باز / نیازمند تصمیم مالک
- **قیمت‌ها و جزئیات IT**: قیمت دو پکیج، ساعت پشتیبانی، شهرهای حضوری، مالیات (VAT)، مسیر تماس، بازه‌ی تست بکاپ، ارزیابی رایگان (فهرست ۱۱ در `docs/it-services-brief.md`).
- نام دو مشتری جدید (لوگوی R آبی/قرمز و D آبی) و املای «Pratti»؛ در `src/data/studio.ts` فعلاً `[نام مشتری ۱]` و `[نام مشتری ۲]`.
- محتوای IT فقط فارسی است (`/en` همان را نشان می‌دهد).
- بک‌اند واقعی وجود ندارد: ورود، ذخیره‌ی فاکتور و پنل‌ها فقط نمایشی‌اند (sessionStorage/localStorage). ایمیل تماس mailto است.
- پنل ادمین برای ویرایش FAQ/قیمت‌ها ساخته نشده (فعلاً ویرایش فایل‌های `src/data/*`).
- PWA (manifest/service worker) عمداً ساخته نشده. دامنه‌ی `shabahangstudio.ir` ثبت نشده. لوگوی نهایی استودیو، بخش تیم `/about`، لینک بله.
- بعدی که مالک گفته: ادامه‌ی پنل‌ها (پیشخوان مدیرعامل، بخش‌های دیگر).

## ۷. نکات فنی که زمان می‌برند
- Tailwind: utility در layer است و CSS دستی بیرون layer؛ برای override گاهی `!important` لازم است.
- روی `main` از `animation-fill-mode: backwards` استفاده می‌شود (وگرنه `position:fixed` فرزندان خراب می‌شود).
- ظهور با اسکرول: IntersectionObserver (نه `animation-timeline`).
- فاکتور: PDF ابتدا `window.print()`؛ اگر بلاک شد، فایل PDF تصویری ساخته و دانلود می‌شود. در Artifact پیش‌نمایش Claude چاپ/دانلود بسته است.
- لوگوها: سفید روی شفاف (SVG با ماسک یا PNG سفید با آلفا)؛ `opacity-95` در `ClientsMarquee.tsx`.
- `git push` مستقیم اکنون کار می‌کند (remote با پروکسی)؛ قبلاً فقط MCP متنی بود.

## ۸. لیست قیمت قابل‌چاپ (PDF) برای مشتری
- صفحه‌ی `/[lang]/price-list/instagram` (A4، همان طراحی سایت، noindex) از همان داده‌ی `src/data/packages.ts` ساخته می‌شود؛ هر تغییر قیمت خودکار در آن اعمال می‌شود.
- فایل‌های PDF: `public/price-lists/instagram-packages-{fa,en}.pdf`. بازسازی بعد از تغییر قیمت: `npm run build`، `npx next start -p 3099 &`، `node tools/make-price-pdf.js http://localhost:3099`.
- «اعتبار قیمت‌ها» فعلاً `[جای‌گذار]` است.
- واژه‌ی «کلینیک» از متن سایت حذف شد (سایت عمومی است).

## ۹. تغییرات ۲۰۲۶-۱۱-۲۱ (تصمیم مالک)
- فعلاً فقط سه بخش در سایت فعال است: «شبکه‌های اجتماعی و محتوا»، «برندینگ و هویت بصری»، «طراحی سایت و اپلیکیشن». IT و طراحی محصول با `enabled:false` در `src/data/services.ts` خاموش شدند (صفحه‌ها ۴۰۴، کد و داده‌ی `it.ts`/`faq.ts` حفظ شده‌اند؛ برای برگرداندن فقط `enabled:true`). متن‌های عمومی (هیرو، درباره‌ی ما، فرم تماس) از IT پاک شد.
- پکیج‌ها: برنزی بدون «استراتژی و تقویم محتوایی»؛ استوری ۸ / ۱۵ / ۲۵؛ ردیف «مشاوره و همراهی» حذف؛ متن توضیح زیر کارت‌ها (footnote) حذف.
- PDF لیست قیمت: عنوان «لیست پکیج‌های اینستاگرام»، فقط مبلغ کل هر مدت، تیک سبز/خط تیره‌ی طوسی، همه‌چیز وسط‌چین، هزینه‌ی راه‌اندازی جدا، بدون «اعتبار قیمت».

## ۱۰. پکیج اینستاگرام — نسخه‌ی نهایی (۲۰۲۶-۱۱-۲۸)
- منبع حقیقت: `docs/final/3ae230c8-Shabahang_Instagram_Packages_1405.pdf` (فایل نهایی مالک). داده در `src/data/packages.ts`.
- قیمت پایه ماهانه: برنزی ۱۸، نقره‌ای ۲۹، طلایی ۴۰ میلیون تومان؛ تخفیف ۶٪ (۳ ماهه) و ۱۲٪ (۶ ماهه). مبلغ کل بدون هزینه‌ی راه‌اندازی و تا یک رقم اعشار گرد می‌شود (۵۰٫۸ / ۸۱٫۸ / ۱۱۲٫۸ و ۹۵ / ۱۵۳٫۱ / ۲۱۱٫۲).
- هزینه‌ی راه‌اندازی ۴ میلیون تومان جداست، یک‌بار؛ در ۶ ماهه رایگان. شرایط پرداخت، زمان راه‌اندازی، یادداشت‌ها و اعتبار تا پایان ۱۴۰۵ در `terms`.
- ردیف «کامنت و دایرکت» و «مشاوره و همراهی» حذف؛ ردیف‌های «پاسخ‌های آماده» و «اصلاحات» افزوده شد.
- طراحی سایت دست نخورد؛ فقط بخش شرایط زیر کارت‌ها اضافه شد. PDF لیست قیمت با `tools/make-price-pdf.js` از همین داده ساخته می‌شود.

## ۱۱. سؤالات متداول پکیج اینستاگرام (۲۰۲۶-۱۱-۲۸)
- ۱۱ پرسش/پاسخ (fa + en) در `FAQ.growth` داخل `src/data/faq.ts`؛ نمایش به‌صورت آکاردئون (`FaqAccordion.tsx`: دکمه با `aria-expanded`/`aria-controls`، ناحیه‌ی پاسخ با `role=region`، تغییر وضعیت در `src/lib/enhance.ts` با `[data-acc-btn]`) زیر پکیج‌ها در `/[lang]/services/growth`. کاروسل FAQ برای این صفحه حذف شد تا تکراری نباشد.
- اسکیمای JSON-LD از نوع FAQPage در همان صفحه از همین داده ساخته می‌شود. صفحه‌ی PDF چاپی (`/price-list/instagram`) FAQ ندارد.

## ۱۲. مدیریت صفحات (مدیرعامل) و رفع‌های ۲۰۲۶-۱۱-۲۸
- تب «مدیریت صفحات» در پنل مدیرعامل: `src/data/content-model.ts` (SOURCES + PAGES؛ **هر صفحه/محتوای جدید باید اینجا ثبت شود**)، `src/lib/panel/pages.ts` (رابط)، `/content-model.json` (خروجی ایستا). محتوای مشترک بین صفحات یک source است. فعلاً نمایشی (ذخیره در مرورگر)؛ انتشار واقعی بعد از بک‌اند. بریف کامل برای چت اینستاگرام: `docs/INSTAGRAM-CHAT-BRIEF.md`.
- آکاردئون FAQ: باز و بسته شدن نرم (grid-rows)، فقط یکی باز؛ «سه ستون، یک استودیو» در صفحه‌ی اصلی.
- باگ موبایل پنل: گریدهای بدون ستون پایه در عرض‌های کم از صفحه عریض‌تر می‌شدند و مرورگر زوم می‌کرد؛ با CSS (`[data-panel-root] .grid` زیر ۶۴۰px) و فونت ۱۶px فیلدها در موبایل رفع شد.

## ۱۳. اینستاگرام در پنل‌ها (۲۰۲۶-۱۱-۳۰)
- میز کار مجری (`staff`, ورود `3333/3333`) و تب «اینستاگرام» مشتری: `src/lib/panel/ig.ts`؛ جزئیات و قواعد: `docs/shabahang-panels-spec.md` §۱۷. فقط سوشال مدیا؛ پنل مدیرعامل و خدمات دیگر دست نخورد.

## ۱۴. سئو و GEO (۲۰۲۶-۱۱-۳۰)
- همه‌چیز در `docs/seo-geo.md`: `src/data/seo.ts` (تنظیمات و عنوان/توضیح)، `src/lib/seo.ts` (متادیتا و JSON-LD)، `robots.ts`، `sitemap.ts`، `llms.txt`/`llms-full.txt` (`src/lib/llms.ts`)، `opengraph-image.tsx`، هدرها در `next.config.ts`. قاعده‌ی دائمی در `CLAUDE.md` بند ۹.

## ۱۵. خدمت «طراحی سایت» و «طراحی اپلیکیشن» (۲۰۲۶-۱۲-۰۶)
- «طراحی سایت و اپلیکیشن» دو خدمت شد: `website` و `app` در `src/data/services.ts` (مسیر قدیمی `/services/web` در `next.config.ts` به `/services/website` redirect می‌شود). صفحه‌ی خانه چهار کارت دارد.
- صفحه‌ی `website`: دو گزینه‌ی بزرگ «ساخت سایت» و «پشتیبانی سایت» (`src/components/WebPackages.tsx`، متن‌ها در `src/data/web-service.ts`)؛ هر گزینه کارت‌های خلاصه، جدول کامل با کلیک، دانلود PDF و سؤالات متداول آکاردئونی مخصوص خودش (`FAQ_WEB` در `faq.ts`؛ اسکیمای FAQPage هر دو مجموعه را با هم می‌دهد). صفحه‌ی `app` فعلاً فقط متن کوتاه + «مشاوره‌ی رایگان»؛ پکیج‌هایش بعداً.
- داده‌ی ساخت سایت: `WEBSITE_BUILD_PACKAGES` (۴۵/۸۵/۱۴۵ میلیون، یک‌بار؛ فیلد `fit` = «مناسب برای»؛ `terms.extras` = خدمات اضافه) در `packages.ts`؛ صفحه‌ی چاپی `/[lang]/price-list/website-build` و PDF در `public/price-lists/website-build-packages-{fa,en}.pdf`. کامپوننت مشترک چاپ: `src/components/WebPriceList.tsx` (ساخت و پشتیبانی). ثبت در content-model: `web.ui`, `wbp.*`, `wsp.*`, `faq.web.build`, `faq.web.support`.
- بازسازی PDFها: `node tools/make-price-pdf.js http://localhost:3099 website-build website-support`.

## ۱۶. بک‌اند فاز ۱ (۲۰۲۶-۱۲-۰۸)
Next standalone + PostgreSQL + Caddy با Docker Compose (`Dockerfile`, `docker-compose.yml`, `Caddyfile`, `.env.example`, `deploy/`). کد سرور در `src/server/*.ts` (importهای نسبی با پسوند `.ts` تا `tools/*.ts` با Node اجرا شوند)، APIها در `src/app/api`، مایگریشن در `db/migrations`. تست یکپارچه: `tools/e2e.mjs`. راه‌اندازی: `docs/DEPLOY.md`. بیلد پیش‌نمایش آرتیفکت باید `NEXT_PUBLIC_DEMO_PANEL=1` داشته باشد. داده‌ی پنل‌های نمایشی هنوز به DB وصل نیست.

## وضعیت دیپلوی (۲۰۲۶-۱۲-۲۸)
- سایت زنده است: https://shabahangstudio.ir (سرور OnlineServer، IP 185.81.99.158، مسیر `/root/Shabahang-Studio`).
- DNS: سرویس رایگان آنلاین‌سرور (ns1..ns4.mizbandp.com)، بدون پروکسی؛ نیم‌سرورها در ایرنیک ثبت شده.
- شاخه‌ی دیپلوی: `claude/gifted-planck-f6ewz9`. دیپلوی خودکار: `docs/DEPLOY.md` (نصب تایمر هنوز باید روی سرور اجرا شود).
- باقی‌مانده: ساخت حساب مدیرعامل و TOTP، نصب تایمر، نگه‌داشتن نسخه‌ی خصوصی `.env`، تست ثبت‌نام/فرم تماس، بکاپ خارج از سرور.

## ایمیل روی سرور (۲۰۲۶-۱۲-۲۹)
مالک خواست info@shabahangstudio.ir روی همین سرور باشد (docker-mailserver، فایل جدا `docker-compose.mail.yml`، راه‌اندازی با `deploy/setup-mail.sh` — جزئیات در DEPLOY.md). روی سرور هنوز اجرا و تست نشده. باقی‌مانده: اجرای اسکریپت توسط مالک، رکوردهای MX/SPF/DKIM/DMARC، تیکت PTR (در آن لحظه PTR نداشت)، تست ارسال/دریافت بین‌الملل، ایمیل مدیرعامل. Claude در تست محلی image را نتوانست دانلود کند.
