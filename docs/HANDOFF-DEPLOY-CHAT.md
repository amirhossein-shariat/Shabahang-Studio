# شباهنگ استودیو — سند تحویل برای بالا آوردن سایت روی سرور

> این فایل را در ابتدای یک چت جدید Claude بدهید (یا کنار مخزن/پوشه‌ی پروژه). هدف: چتِ جدید بدون هیچ توضیح اضافه بداند پروژه چیست، چه ساخته شده، چه چیزی ساخته نشده، قواعد مالک چیست و دقیقاً چگونه سایت را روی سرور بالا بیاورد.
> آخرین به‌روزرسانی: ۲۰۲۶-۱۲-۲۸ · شاخه‌ی گیت: `claude/gifted-planck-f6ewz9` · مخزن: `amirhossein-shariat/shabahang-studio` (نام در جاهایی `Shabahang-Studio`).
> زبان مالک فارسی است؛ کوتاه و فارسی جواب بده، نام فایل/کد انگلیسی بماند. مالک برنامه‌نویس نیست؛ دستورها را کپی‌پیست‌کردنی و مرحله‌به‌مرحله بده.

---

## ۱. پروژه چیست
سایت دوزبانه (فارسی پیش‌فرض راست‌به‌چپ، انگلیسی) با تم تیره‌ی لوکس (آبی شبانه + طلایی) برای «شباهنگ استودیو»: طراحی، دیجیتال و IT.
خدمت‌های فعال: **شبکه‌های اجتماعی و محتوا** (پکیج ماهانه‌ی اینستاگرام)، **برندینگ و هویت بصری**، **طراحی سایت** (ساخت سایت با پکیج قیمت ثابت + پشتیبانی ماهانه‌ی سایت)، **طراحی اپلیکیشن** (قیمت پس از مشاوره). IT و طراحی محصول با `enabled:false` خاموش‌اند. بخش نمونه‌کار (`/work`) خاموش است.
صفحه‌ها: خانه، خدمات (+ صفحه‌ی هر خدمت)، درباره، تماس، ورود/ثبت‌نام، تأیید ایمیل، بازنشانی رمز، پنل (`/panel`)، لیست قیمت قابل‌چاپ (`/price-list/*`، noindex).
تماس‌های واقعی: تلفن/تلگرام/بله ۰۹۱۲۸۶۷۲۵۲۲، ایمیل `Amirhosseinshariatt@gmail.com`، ساعت پاسخ ۹ تا ۲۱.
دامنه‌ی برنامه‌ریزی‌شده `shabahangstudio.ir` است ولی **ثبت نشده**؛ دامنه‌ی نهایی را مالک می‌دهد (مقدار `DOMAIN` در `.env`).

## ۲. قواعد دائمی مالک (نقض نشود)
(متن کامل در `CLAUDE.md`؛ بخش ۰ آن هرگز حذف/ویرایش نشود.)
1. هر تصمیم: اول مقایسه با نمونه‌های بزرگ جهانی و ایرانی، بعد پیشنهاد بازاریابی‌محور.
2. سیو‌محور: ذخیره‌ی خودکار پیش‌نویس، هیچ داده‌ای بی‌صدا از بین نرود، حذف نرم، تاریخچه‌ی نسخه، و در پایان هر مرحله سند وضعیت به‌روز.
3. امنیت بسیار بالا (هم از سمت مشتری هم از سمت پنل کارمندان/خرابکاری داخلی).
4. نام‌گذاری رایج فارسی/انگلیسی از اصطلاحات رایج سایت‌ها و پنل‌های مشابه («پیشخوان»، «کارتابل»، «تیکت»).
5. PWA (manifest/service worker/push) **فقط در برنامه ثبت شود، فعلاً ساخته نشود**.
6. **هرگز سرویس پیامکی: نه OTP، نه کد پیامکی، نه ورود با شماره.**
7. محتوای ساختگی ننویس؛ نامعلوم‌ها `[جای‌گذار]`.
8. هر صفحه/محتوای جدید در `src/data/content-model.ts` ثبت شود (تب «مدیریت صفحات» مدیرعامل در آینده).
9. سئو/GEO در هر تغییر: عنوان/توضیح یکتا (`src/data/seo.ts`)، یک h1، JSON-LD منطبق، hreflang، sitemap، `llms.txt`، تغییر `CONTENT_UPDATED`، بررسی خروجی build (جزئیات: `docs/seo-geo.md`).
10. قواعد ظاهری: هیچ افکت واکنش‌دهنده به ماوس/لمس؛ هیچ `letter-spacing` روی متن فارسی؛ حرکت‌ها فقط CSS.
قبل از هر کار فریم‌ورکی: `AGENTS.md` و `node_modules/next/dist/docs/` را بخوان (Next.js 16 با نسخه‌های قدیمی فرق دارد: `src/proxy.ts` به‌جای middleware، انواع `PageProps<"/[lang]/...">` هنگام build تولید می‌شوند).

## ۳. فنی در یک نگاه
- Next.js 16 (App Router) + React 19 + TypeScript + Tailwind v4، خروجی `standalone`. صفحه‌های عمومی همه prerender ایستا هستند (HTML حدود ۱۴KB، جاوااسکریپت حدود ۱۸۰KB فشرده).
- بک‌اند در همان پروژه‌ی Next: `src/app/api/**/route.ts` (روت‌هندلرها) + `src/server/*.ts` (منطق). PostgreSQL 16 با درایور `pg` (بدون ORM). مایگریشن SQL ساده در `db/migrations`.
- فایل‌های `src/server/*.ts` importهای **نسبی با پسوند `.ts`** دارند تا ابزارهای `tools/*.ts` با Node 22 (type-stripping داخلی) مستقیم اجرا شوند؛ API‌ها با `@/server/...` import می‌کنند.
- استقرار: Docker Compose (Caddy → app → Postgres). فایل‌ها: `Dockerfile`, `docker-compose.yml`, `Caddyfile`, `.env.example`, `deploy/backup.sh`, `deploy/restore.sh`.

## ۴. چه چیزی ساخته شده (بک‌اند فاز ۱) — و تست شده
تست یکپارچه `tools/e2e.mjs` (۵۶ بررسی) روی نسخه‌ی standalone با Postgres واقعی و با نقش محدود دیتابیس **همه پاس** است؛ `npm run build` و `eslint` بدون خطا.
- **ثبت‌نام → تأیید ایمیل → تأیید ادمین → ورود.** ثبت‌نام همیشه «کارفرمای منتظر تأیید» می‌سازد؛ نقش را فقط ادمین/مدیرعامل می‌دهد. اولین مدیرعامل فقط با دستور کنسول سرور ساخته می‌شود.
- **تأیید دومرحله‌ای (TOTP با اپ احراز هویت، بدون پیامک)**: برای مجری/ادمین/مدیرعامل اجباری (تا فعال نشود APIهای حساس 403 می‌دهند)؛ ضدتکرار کد؛ راز رمزنگاری‌شده AES-256-GCM با کلید مشتق از `APP_SECRET`.
- **رمز**: scrypt (N=2^16,r=8,p=2، پارامترها داخل هش)، یکسان‌سازی زمان برای کاربر ناموجود، حداکثر ۳ هش هم‌زمان و ۳۰ در صف (بیشتر → 503) برای جلوگیری از DoS حافظه.
- **قفل ضدحدس** (در دیتابیس، با ماندن بعد از ری‌استارت): ۵ شکست برای یک شناسه از یک IP در ۱۵ دقیقه، ۳۰ شکست برای یک شناسه از هرجا در ساعت، ۶۰ شکست یک IP در ۱۵ دقیقه. محدودیت نرخ برای ثبت‌نام/فراموشی/تماس/تأیید/بازنشانی.
- **نشست**: توکن مات (sha256 در دیتابیس)، کوکی `__Host-sid` (HttpOnly, Secure, SameSite=Lax). نقش‌های ویژه: بی‌فعالیتی ۲ ساعت/حداکثر ۱۲ ساعت؛ کارفرما: ۷ روز/۳۰ روز. تغییر/بازنشانی رمز، غیرفعال‌سازی یا تغییر نقش، نشست‌ها را باطل می‌کند.
- **CSRF**: فقط JSON + بررسی Origin/Sec-Fetch-Site + SameSite.
- **پنل واقعی** (`AccountPanel`، فارسی): حساب من، امنیت (تغییر رمز، فعال‌سازی TOTP با QR)، برای ادمین/مدیرعامل: کاربران (تأیید، غیرفعال/فعال، تأیید دستی ایمیل، تغییر نقش، رمز موقت یک‌بارنمایش، حذف نرم/بازیابی فقط مدیرعامل)، پیام‌های تماس (وضعیت‌ها)، و فقط مدیرعامل: لاگ ممیزی.
- **لاگ ممیزی** زنجیره‌ی هش (hash-chain)، فقط-افزودنی؛ تریگر دیتابیس UPDATE/DELETE/TRUNCATE را رد می‌کند؛ نقش وب‌سایت اصلاً دسترسی UPDATE/DELETE ندارد؛ `tools/audit-verify.ts` سلامت زنجیره را می‌سنجد.
- **فرم تماس واقعی** (ذخیره در دیتابیس + هشدار تلگرام/ایمیل مالک؛ اگر سرور جواب نداد به `mailto` برمی‌گردد تا پیام گم نشود) با فیلد تله‌ی ربات (honeypot).
- **صف ایمیل** (`outbox`): اول ذخیره، بعد ارسال با SMTP؛ بدون SMTP «در صف» می‌ماند و ادمین ایمیل را دستی تأیید می‌کند. سرویس `jobs` هر ۱۰ دقیقه ایمیل‌های ارسال‌نشده را دوباره می‌فرستد و نشست/توکن/تلاش‌های منقضی را پاک می‌کند.
- **بکاپ** رمزگذاری‌شده‌ی روزانه (pg_dump + AES-256) با نگه‌داری ۱۴ روز.
- **سخت‌سازی کانتینر**: read-only، `cap_drop: ALL`، `no-new-privileges`، حد حافظه، کاربر غیرroot، دیتابیس فقط روی شبکه‌ی داخلی، CSP/HSTS/COOP/nosniff/Referrer-Policy/Permissions-Policy، تمام خطاهای غیرمنتظره‌ی API به کاربر نشت نمی‌کنند (فقط لاگ سرور).

### جدول‌های دیتابیس (`db/migrations/001_init.sql`)
`users` (نقش client/staff/admin/ceo؛ وضعیت pending/active/disabled؛ `deleted_at` حذف نرم)، `sessions`، `email_tokens` (هش‌شده، یک‌بارمصرف)، `attempts` (قفل/نرخ)، `audit_log` + `audit_head` (زنجیره‌ی هش)، `contact_messages`، `outbox`، و `schema_migrations`.

### نقاط API (همه JSON؛ در `src/app/api`)
`GET /api/health` · `POST /api/auth/{register,verify-email,login,logout,forgot,reset,password,totp}` · `GET /api/auth/me` (برای ناشناس ۲۰۰ با `user:null`) · `GET /api/admin/{users,messages,audit}` · `POST /api/admin/users/[id]` (approve|disable|enable|verify_email|set_role|temp_password|delete|restore) · `POST /api/admin/messages/[id]` · `POST /api/contact`.
قواعد نقش: هیچ‌کس نقش/وضعیت خودش را تغییر نمی‌دهد؛ ادمین فقط client/staff را مدیریت می‌کند؛ ساخت ادمین/مدیرعامل، حذف/بازیابی و دیدن لاگ ممیزی فقط مدیرعامل.

## ۵. چه چیزی ساخته نشده (صادقانه)
- **پنل‌های کاری** (گردش‌کار اینستاگرام، فاکتور، مدیریت محتوا/«مدیریت صفحات»، پروژه‌ها، تیکت، امور مالی، فایل‌ها): فقط نمونه‌ی ظاهری بود و **از سایت حذف شد**. کد کامل آن‌ها در تگ گیت `demo-panels-v1` (= کامیت `e35cd54`) است (`git show demo-panels-v1:src/lib/panel/panel.ts`، `ig.ts`، `invoices.ts`، `pages.ts`؛ مشخصات: `docs/shabahang-panels-spec.md`، `docs/memory/panels-status.md`). این‌ها مرجع طراحی فاز بعد هستند که به API/دیتابیس وصل می‌شوند. پنل واقعی فعلی فقط حساب/امنیت/مدیریت کاربران/پیام‌ها/لاگ را دارد.
- آپلود فایل (دیسک/ذخیره‌ساز)، PWA/Push (فقط در برنامه)، پنل ویرایش FAQ/قیمت (فعلاً فایل‌های `src/data/*`)، انگلیسیِ پنل، محتوای انگلیسی IT.
- پیش‌نمایش Artifact (`tools/build_preview.py`) دیگر روی شاخه‌ی اصلی کار نمی‌کند چون به کد نمونه‌ی پنل وابسته است؛ فقط روی تگ `demo-panels-v1`.

## ۶. چیزهایی که مالک باید بدهد / تصمیم بگیرد
1. **سرور** لینوکس (Ubuntu 22.04/24.04، حداقل ۲ گیگ رم، Docker + Compose) و **دامنه** (A رکورد به IP سرور). پورت ۸۰ و ۴۴۳ باز.
2. **SMTP** (اختیاری ولی توصیه‌شده) برای ایمیل تأیید/بازنشانی: `SMTP_HOST/PORT/USER/PASS/SECURE/FROM` و `OWNER_EMAIL`. **تلگرام** (اختیاری): `TELEGRAM_BOT_TOKEN`، `TELEGRAM_CHAT_ID` برای هشدار ثبت‌نام و پیام تماس.
3. مقدارهای مخفی: `DB_PASSWORD`, `APP_DB_PASSWORD`, `APP_SECRET` (≥۳۲ نویسه), `BACKUP_PASSPHRASE` (همه با `openssl rand -base64 48`). **نسخه‌ی آفلاین `APP_SECRET` و `BACKUP_PASSPHRASE` نگه دارید**: گم شدن اولی یعنی همه باید TOTP را دوباره بسازند؛ گم شدن دومی یعنی بکاپ‌ها خوانده نمی‌شوند.
4. موارد باز محتوایی: قیمت‌های IT (فعلاً خاموش)، «اعتبار قیمت‌ها» در PDF، نام دو مشتری جدید در `src/data/studio.ts`، بخش تیم `/about`، لینک بله، لوگوی نهایی، تعیین دامنه.
5. سرورها و دسترسی شبکه: اگر سرور در ایران است، ببینید `docker build` به Google Fonts (دانلود فونت هنگام build)، Docker Hub و npm دسترسی دارد یا نه (بخش ۸).

## ۷. مراحل بالا آوردن (برای چت جدید: این‌ها را قدم‌به‌قدم با مالک انجام بده)
```bash
# روی سرور
git clone https://github.com/amirhossein-shariat/shabahang-studio.git && cd shabahang-studio
git checkout claude/gifted-planck-f6ewz9
cp .env.example .env && nano .env     # DOMAIN، رمزها، SMTP/تلگرام را پر کن
docker compose up -d --build          # migrate (مالک) → app (نقش محدود) + jobs + db + caddy + backup
docker compose ps && curl -s https://DOMAIN/api/health   # باید {"ok":true} بدهد
# ساخت اولین مدیرعامل (رمز مخفی پرسیده می‌شود)
docker compose exec app sh -c 'node --no-warnings tools/create-user.ts --username OWNER --email you@domain --name "نام شما" --role ceo'
```
سپس: `https://DOMAIN/fa/login` ← ورود ← «امنیت» ← فعال‌سازی تأیید دومرحله‌ای (اجباری) ← «کاربران». نکته: نام کاربری «admin/root/ceo/…» رزرو است؛ برای مدیرعامل از کنسول هر نام معتبری می‌شود.
**بعد از بالا آمدن:** گواهی HTTPS را Caddy خودکار می‌گیرد (نیاز به DNS درست و پورت‌های ۸۰/۴۴۳). SEO: در Google Search Console دامنه را ثبت و `https://DOMAIN/sitemap.xml` را بفرست؛ `llms.txt` و `robots.txt` خودکارند.

### سخت‌سازی سرور (یک‌بار)
```bash
ufw default deny incoming && ufw allow 22,80,443/tcp && ufw enable
apt install -y unattended-upgrades fail2ban
# /etc/ssh/sshd_config: PasswordAuthentication no ، PermitRootLogin no  (فقط کلید SSH)
```
بکاپ‌های `deploy/backups/` را خارج از سرور هم کپی کن (`rclone`/`rsync`) و ماهی یک‌بار بازیابی را روی سرور آزمایشی تست کن: `BACKUP_PASSPHRASE=... sh deploy/restore.sh deploy/backups/<file>`.
نگهداری: `docker compose logs -f app` · به‌روزرسانی: `git pull && docker compose up -d --build` · سلامت لاگ ممیزی (هفتگی): `docker compose exec app node --no-warnings tools/audit-verify.ts`.

## ۸. ریسک‌ها و تصمیم‌های آگاهانه (امنیت از دید مهاجم)
بررسی‌شده و اصلاح‌شده: تزریق SQL (همه‌ی کوئری‌ها پارامتری؛ تست در e2e)، جعل هدر IP (فقط پشت Caddy و آخرین `X-Forwarded-For` معتبر است؛ بدون پروکسی IP نامعلوم شمرده می‌شود)، شمارش کاربران (پاسخ یکسان برای فراموشی رمز و ایمیل تکراری؛ کار پشت پرده انجام می‌شود تا زمان پاسخ فرق نکند)، سوءاستفاده از توکن (فقط هش ذخیره، یک‌بارمصرف، رمز قبل از سوزاندن توکن بررسی می‌شود)، ارتقای نقش از طریق فرم (نقش از ورودی خوانده نمی‌شود؛ تست شده)، CSRF، DoS با هش رمز، نشت خطا، دستکاری لاگ ممیزی حتی با نفوذ به وب‌سایت (نقش دیتابیس محدود)، دسترسی مستقیم به دیتابیس از اینترنت (بسته).
**ریسک‌های باقی‌مانده که مالک باید بداند:**
- CSP شامل `'unsafe-inline'` برای اسکریپت است (لازمه‌ی رندر Next بدون nonce). چون هیچ ورودی کاربری بدون escape رندر نمی‌شود (React) و تنها `dangerouslySetInnerHTML` JSON-LD خودمان است (با escape `<`)، ریسک پایین است؛ بهبود آینده: nonce.
- قفل ۳۰-شکست-در-ساعت برای یک شناسه از هرجا می‌تواند توسط مهاجم برای «قفل کردن» حساب قربانی (DoS حساب) سوءاستفاده شود؛ مهاجم دسترسی نمی‌گیرد، فقط ورود قربانی تا یک ساعت کند می‌شود. معامله‌ی آگاهانه.
- ادمین می‌تواند برای کارفرما/مجری «رمز موقت» بدهد و نامرئی به حساب او برود؛ این کار در لاگ ممیزی ثبت می‌شود و قربانی در ورود بعدی باید رمز عوض کند. اگر خرابکاری داخلی نگران‌کننده است، فاز بعد: تأیید دومرحله‌ای مدیرعامل برای این عملیات یا «ورود به‌جای کاربر» با اعلان.
- شناسه‌های کاربری قابل‌حدس‌اند (ثبت‌نام «نام کاربری تکراری» می‌گوید)؛ رمز و TOTP محافظ‌اند.
- بدون WAF/CDN: برای حمله‌ی حجمی (DDoS) باید از Cloudflare یا پشتیبان اینترنت سرور استفاده شود.
- ساخت ایمیج به Google Fonts دسترسی می‌خواهد (فونت‌ها در build دانلود و روی سایت ذخیره می‌شوند). اگر سرور دسترسی ندارد، روی سیستم دیگر `docker compose build` بزن و با `docker save shabahang-app | ssh server docker load` منتقل کن، یا فونت‌ها را محلی کن (`next/font/local`؛ فایل‌های woff2 در `.next/static/media` پس از یک build هستند).
- `NEXT_PUBLIC_SITE_URL` هنگام build داخل کد می‌رود؛ با عوض شدن دامنه دوباره build کن.

## ۹. نقشه‌ی فایل‌ها
- `src/app/[lang]/…` صفحه‌ها · `src/app/api/**` API · `src/server/*` منطق سرور (`env, db, crypto, auth, http, audit, mail, notify, accounts`) · `db/migrations/` · `tools/` (`migrate.ts, create-user.ts, maintenance.ts, audit-verify.ts, e2e.mjs, make-price-pdf.js, build_preview.py`).
- `src/data/*` داده‌های قابل‌ویرایش: `services.ts`, `packages.ts` (اینستاگرام/پشتیبانی سایت/ساخت سایت), `web-service.ts`, `faq.ts`, `it.ts`, `studio.ts` (مشتریان/نمونه‌کار), `seo.ts` (**`CONTENT_UPDATED`** و **`SITE_URL`**), `content-model.ts`.
- `src/components/AccountPanel.tsx` پنل واقعی · `LoginForm.tsx`, `TokenAction.tsx` (صفحه‌های verify/reset) · `ContactForm.tsx`.
- مستندات: `CLAUDE.md`, `AGENTS.md`, `docs/AI-CONTEXT.md` (خواندن اول برای هر AI), `docs/DEPLOY.md`, `docs/seo-geo.md`, `docs/memory/*`, `docs/shabahang-panels-spec.md`, `docs/shabahang-studio-handoff.md`.
- پیکربندی: `next.config.ts` (هدرها/CSP، `output: standalone`)، `Dockerfile`، `docker-compose.yml` (سرویس‌ها: `db, migrate, app, jobs, caddy, backup`)، `Caddyfile`، `.env.example`.

## ۱۰. دستورهای توسعه و تست
```bash
npm ci
npm run dev                         # توسعه (نیاز به DATABASE_URL و APP_SECRET برای APIها)
npm run lint && npm run build
# تست یکپارچه (فقط روی دیتابیس آزمایشی!)
DATABASE_URL=postgres://… APP_SECRET=<32+ نویسه> SITE_URL=http://localhost:3077 TRUST_PROXY=0 node --no-warnings tools/e2e.mjs http://localhost:3077
# بازسازی PDFهای لیست قیمت بعد از تغییر قیمت
npm run build && npx next start -p 3099 & node tools/make-price-pdf.js http://localhost:3099
```
هشدار Node درباره‌ی `MODULE_TYPELESS_PACKAGE_JSON` بی‌خطر است (اسکریپت‌ها با `--no-warnings` اجرا می‌شوند).

## ۱۱. قدم‌های بعدی پیشنهادی (به ترتیب)
1. بالا آوردن روی سرور + ساخت مدیرعامل + تست دستی ثبت‌نام/تأیید/ورود/TOTP/فرم تماس + تنظیم SMTP.
2. ثبت دامنه در Search Console، تنظیم `DOMAIN` نهایی و بازبینی canonical/sitemap.
3. فاز ۲: اتصال پنل‌ها به دیتابیس به ترتیب: **پروژه‌ها/کارتابل** → **اینستاگرام (گردش‌کار)** → **فاکتور/امور مالی** → **تیکت/پیام** → **مدیریت صفحات**. مرجع طراحی: تگ `demo-panels-v1`. هر جدول جدید مایگریشن جدید (`002_…sql`)؛ هر عملیات حساس در `audit` ثبت شود؛ حذف‌ها نرم باشند؛ هر نقش دسترسی را سمت سرور چک کند (نه فقط UI).
4. آپلود فایل (ذخیره‌ساز + اسکن/محدودیت نوع و حجم)، ورود به‌جای کاربر با اعلان، nonce برای CSP، WAF/Cloudflare.

## ۱۲. نکات تحویل کار (روال مالک)
- بعد از هر تغییر کدی: `npm run build` بدون خطا، commit و `git push origin claude/gifted-planck-f6ewz9`. پایان commit: `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>` و `Claude-Session: …`.
- تغییر محتوا ← قواعد ۸ و ۹ بخش ۲.
- در پایان هر مرحله سند وضعیت (`docs/AI-CONTEXT.md` و `docs/memory/*`) به‌روز شود.
