> **۲۰۲۶-۱۲-۲۸:** کد نمایشی پنل‌ها از درخت حذف شد؛ همه‌چیز در تگ گیت `demo-panels-v1` (= کامیت `e35cd54`) است (`git show demo-panels-v1:src/lib/panel/panel.ts` و …). طراحی/گردش کار آن‌ها مرجع ساخت پنل‌های واقعی فاز بعد است. بقیه‌ی این فایل توصیف همان نسخه‌ی نمایشی است.

> **2026-12-29:** the Instagram panel (executor + client) is now REAL (server + DB), see `docs/AI-CONTEXT.md`. Everything below describes the removed demo (tag `demo-panels-v1`).

# Panels — status (2026-11-10)

Source of decisions: `docs/shabahang-panels-spec.md` (owner's panel spec). Permanent rules: `CLAUDE.md` (section 0, copied verbatim, do not edit).

## Built now: DEMO prototype only
- Routes `/fa/panel` and `/en/panel` (Persian-only UI, `noindex`), behind `FEATURES.demoPanel` in `src/config.ts`.
- **Demo accounts (browser-only, protect nothing):** `2222` / `2222` = client panel, `1111` / `1111` = CEO panel. Defined in `src/lib/panel/demo.ts`.
  Any other ID or password gives the generic error "شناسه یا رمز عبور درست نیست." (same message for unknown ID and wrong password).
  The sign-in page has no role picker; the role comes from the account.
- The session and all sample data live in `sessionStorage` (`sh-demo-session`, `sh-demo-data`); drafts of messages autosave there; "بازنشانی داده‌های نمایشی" resets it.
- UI source: `src/lib/panel/panel.ts` (string-rendered, shared by the Next page through `src/components/PanelClient.tsx` and by the static preview).
- Client panel: پیشخوان (action items, active packages with remaining-time bar and تمدید, running projects, notifications, messages) · پروژه‌ها (stage stepper, reports timeline with visible-to-client only, content calendar, تحویل with تأیید / درخواست ویرایش, 5-star rating, complementary-service suggestion) · پیام‌ها (inbox with CEO and executor, attachment limit 3 MB checked, voice limited to 2 minutes is a stub) · فایل‌ها · امور مالی (unofficial invoice units, card-to-card, receipt upload, statuses unpaid / pending / paid / rejected with reason) · سفارش جدید · اعلان‌ها · حساب کاربری (5-step آموزش, first-visit prompt "شروع آموزش / بعداً").
- CEO panel: پیشخوان · کاربران و حساب‌ها (approve / reject pending accounts, role change only by CEO) · رسیدها و فاکتورها (approve, reject with reason) · پروژه‌ها (CEO can toggle stages) · پیام‌ها · اعلان‌ها · لاگ ممیزی (append-only list in the demo) · امور مالی (🔒 protected placeholder, no data, owner completes it) · حساب کاربری.
- Client actions show up for the CEO and the other way round (uploading a receipt creates a pending receipt; approving it updates the client).

## Round 2 (2026-11-10) — owner's review notes, implemented in the demo
- آموزش is now a spotlight tour: each step dims the page and rings the real tab (پیشخوان، پروژه‌ها، پیام‌ها، امور مالی، سفارش جدید) with a tooltip next to it.
- Chat: Enter sends, Shift+Enter new line; Telegram-style vector buttons (attach paperclip, mic that becomes the send plane once text exists); drafts autosave.
- People are shown as name first, then a role chip in a different colour (مدیرعامل gold, طراح گرافیک violet, مشتری grey). Names are placeholders `آقا/خانم [نام …]`.
- CEO messages: three tabs: گفت‌وگو با مجریان, گفت‌وگو با مشتریان, نظارت (read-only view of every executor-client chat).
- امور مالی: one box per invoice with its own details, a «مشاهده‌ی فاکتور» modal, payment terms (نقدی / قسطی / چکی / اعتباری) set by the CEO per invoice and changeable later, allowed payment methods per invoice (کارت‌به‌کارت، پل، …), «پرداخت» button (choose method, tracking number, receipt photo). The CEO also picks the destination account per invoice.
- Bank accounts: CEO page «کارت‌ها و حساب‌های بانکی» (several cards with holder, bank, card number, sheba, active flag, default for the demo customer). Account details appear only where needed (payment form, top reference card) with copy buttons.
- Projects: new timeline (horizontal on wide screens, vertical on phones) and an accurate Jalali content calendar: month navigation, weekday header (شنبه … جمعه), real weekday per date (algorithm checked against Intl for every day 1990–2070, zero mismatches), selected day shown as "یکشنبه ۱۷ آبان", items with kind and white/grey detail, and a comment box on each item (client comments go to the executor; the CEO sees everything and can reply).
- Not done yet: invoice creation, real attachments upload, executor panel (comments are stored, no executor UI).

## Invoice tool (2026-11-10)
CEO nav «فاکتورها» opens the owner's invoice tool (spec: `docs/invoice-website-brief.md`): form with Jalali date picker, live A4 preview with one-page fit, PDF through the browser (title `فاکتور-<number>-<customer>`), saved list with search / name filter / unpaid summary / paid checkbox / copy / soft delete, phone book, settings dialog, drag and drop, Ctrl+S and Ctrl+P, draft autosave. It is separate from the client-facing demo invoices (the old nav item is now «رسیدها و پرداخت‌ها»). Data lives in localStorage until the backend exists.

## NOT built (per spec, do not build without the owner)
- Real backend: Node server, PostgreSQL, S3 storage, SMTP, real auth (email verification → admin approval, TOTP, lockout, CSRF, hashed passwords), server-side access control, real audit log. All of this needs the hosting decision (spec section 12: Liara PaaS + managed DB + S3 suggested; prices unchecked).
- Executor (staff) panel: waiting for the owner's answers to the 3 questions in spec section 8.
- Admin-only panel: waiting for the owner's invoice-format md file; package editing, invoice and instalment builder, stage templates are not built.
- CEO finance section: owner completes it himself; the task must not be closed (spec section 10).
- Telegram admin alerts, e-mail notifications, PWA (only registered in the plan; manifest / service worker intentionally not built), online payment gateway.
- Real sign-up: the "ساخت حساب" tab still only validates and says it is not live.

## Before going live
Delete `src/lib/panel/demo.ts`, the `FEATURES.demoPanel` flag, the demo login branch in `LoginForm.tsx`, and the sample data seed in `panel.ts`. The hard-coded demo IDs and passwords must never reach production.

## پیشخوان مشتری (به‌روز: ۲۰۲۶-۱۱-۱۰)
- «در انتظار اقدام شما» حذف شد. اضافه شد: ۴ کارت خلاصه (پروژه‌ی در حال انجام، پکیج فعال، پرداخت باز، پیام خوانده‌نشده)، آخرین ۳ اعلان، آخرین ۳ پیام (با نام و نقش فرستنده، ساعت، شمارنده‌ی خوانده‌نشده؛ کلیک = باز شدن همان گفت‌وگو)، پکیج‌های فعال، پروژه‌ها، پرداخت بعدی، میانبرها.
- منتظر تغییرات بعدی مالک.

## ابزار فاکتور — ظاهر جدید (۲۰۲۶-۱۱-۱۰)
- طبق تصویر مالک: لیست فاکتورها بدون باکس کنار فرم (فیلتر «اسم‌ها» + جستجو؛ کارت‌ها با نوار رنگی سبز=پرداخت‌شده/قرمز=پرداخت‌نشده و تیک وضعیت)؛ پیش‌نمایش حذف شد؛ باکس «فاکتورهای ذخیره‌شده» حذف شد. نام مشتری = ورودی با دفترچه‌ی مخاطبین (انتخاب ← پر شدن خودکار تلفن).
- فرم: عنوان، نام/تلفن، تاریخ، جدول اقلام (#، شرح، تعداد، فی)، + افزودن ردیف، تخفیف، جمع کل/قابل پرداخت، یادداشت، دکمه‌های ذخیره (سبز) و PDF.
- PDF: ابتدا دیالوگ چاپ مرورگر؛ اگر بلاک شد (مثلاً iframe سندباکس) خودکار فایل `invoice-XXXX.pdf` ساخته و دانلود می‌شود (رندر صفحه به تصویر، بدون کتابخانه). متن فایل دانلودی تصویری است (انتخاب‌پذیر نیست)؛ دیالوگ چاپ متن واقعی می‌دهد.

## اینستاگرام: میز کار مجری + بخش مشتری (۲۰۲۶-۱۱-۳۰)
- ساخته شد (دمو): `src/lib/panel/ig.ts`. ورود مجری `3333/3333`. تصمیم‌ها و جدول «مشتری می‌بیند؟»: `docs/shabahang-panels-spec.md` §۱۷. داده‌ی دمو: یک مشتری نقره‌ای با ۹ محتوا. کلید ذخیره‌ی داده‌ی دمو به `sh-demo-data-4` تغییر کرد.

## پنل واقعی — پروژه‌ها، کارتابل، پیشخوان‌ها و پیام‌ها (۲۰۲۶-۱۲-۲۹)
ساخته شد (مایگریشن `004_projects_messages.sql`):
- قاب پنل مثل نمونه: منوی کناری با نشانگر طلایی / نوار بالا و منوی کشویی در موبایل (`src/components/panel/Shell.tsx`)؛ Header سایت از `/panel` برداشته شد.
- پیشخوان کارفرما، مجری و مدیرعامل و «سفارش جدید» (`panel/Home.tsx`). درخواست سفارش/تمدید = پیام به مدیرعامل.
- پروژه‌ها (`panel/Projects.tsx`, `lib/projects.ts`, `server/projects.ts`, `api/projects[/admin]`): مرحله‌ها، گزارش با «نمایش به کارفرما»، تحویل با تأیید/ویرایش، امتیاز، تقویم با نظر، ساخت/واگذاری/حذف نرم توسط ادمین و مدیرعامل، تاریخچه‌ی نسخه‌ها در `project_history`.
- پیام‌ها (`panel/Messages.tsx`, `server/messages.ts`, `api/messages`): کارفرما↔مدیرعامل و مجریِ واگذارشده، مجری↔مدیرعامل؛ تیک دیده‌شدن، پیش‌نویس، نظارت فقط‌خواندنی مدیرعامل (مثل نمونه؛ مالک می‌تواند خاموشش را بخواهد). پیام‌ها در دیتابیس حذف/ویرایش نمی‌شوند. به‌روزرسانی هر ۶ ثانیه.
- تست دسترسی در `tools/e2e.mjs`.
باقی‌مانده نسبت به نمونه: آموزش ۵مرحله‌ای، پیوست/صدا (مرحله‌ی آپلود فایل)، امور مالی و فاکتور، مدیریت صفحات، رسیدها و حساب‌های بانکی.

## فایل و پیام صوتی + مالی (۲۰۲۶-۱۲-۲۹)
- پیوست و پیام صوتی در گفت‌وگو: `db/migrations/005_files.sql`، `src/server/files.ts` (نوع از روی محتوا، سقف ۳MB و ۱۰۰MB برای هر کاربر).
- مالی: `006_finance.sql`، `src/lib/finance.ts`، `src/server/finance.ts`، `/api/finance`، `src/components/panel/Finance.tsx` (امور مالی کارفرما، رسیدها، کارت‌ها، کارت پیشخوان، صفحه‌ی قفل امور مالی مدیرعامل بدون داده).
- فاکتورساز A4: `src/lib/demo/invoices.ts` (همان کد نمونه) + `/api/owner/*` فقط مدیرعامل.
- تصمیم‌ها: ویرایش کارت‌های بانکی فقط مدیرعامل (ضد خرابکاری داخلی)؛ فرم «فاکتور جدید برای کارفرما» در رسیدها اضافه شد چون نمونه راه ساخت فاکتور نداشت؛ «ثبت وصول» برای چک و اعتباری.

## آموزش ۵مرحله‌ای + مدیریت صفحات (۲۰۲۶-۱۲-۲۹)
- آموزش: `panel/Tour.tsx` (پیشنهاد در اولین ورود کارفرما، کارت «آموزش» در حساب کاربری).
- مدیریت صفحات با ذخیره و انتشار واقعی: جزئیات در `docs/memory/admin-panel.md`. تست‌ها در `tools/e2e.mjs` (۲۱۹ مورد، همه موفق).
- همه‌ی بخش‌های «باقی‌مانده نسبت به نمونه» ساخته شد. باز: تصمیم مالک درباره‌ی نظارت مدیرعامل بر گفت‌وگو؛ داده‌ی امور مالی مدیرعامل (مالک خودش)؛ پشتیبان خارج از سرور.
- به‌روزرسانی ۲۰۲۶-۱۲-۳۰: «مدیریت صفحات» در ۲۰۲۶-۱۲-۳۰ به دستور مالک کامل حذف شد (قاعده‌ی ۸ در `CLAUDE.md`).
