# راه‌اندازی روی سرور (فاز ۱ بک‌اند)

## چی داخلشه
احراز هویت واقعی (ثبت‌نام ← تأیید ایمیل ← تأیید ادمین ← ورود)، تأیید دومرحله‌ای با اپ (TOTP، اجباری برای مجری/ادمین/مدیرعامل، بدون پیامک)، قفل ضدحدس رمز، نشست امن، پنل کاربران/پیام‌های تماس/لاگ ممیزی (hash-chain، غیرقابل ویرایش)، فرم تماس ذخیره‌شونده، حذف نرم، صف ایمیل، بکاپ رمزگذاری‌شده.
**هنوز ساخته نشده:** پنل‌های کاری (گردش کار اینستاگرام، فاکتور، مدیریت محتوا). کد نمونه‌ی آن‌ها از سایت حذف شد و در تگ گیت `demo-panels-v1` (= کامیت `e35cd54`) محفوظ است (`git show demo-panels-v1:src/lib/panel/panel.ts`).

## پیش‌نیاز
سرور لینوکس (Ubuntu 22.04/24.04) با Docker + Compose، حداقل ۲ گیگ رم؛ دامنه‌ای که A رکوردش به IP سرور اشاره کند؛ پورت‌های ۸۰ و ۴۴۳ باز.

## مراحل
```bash
git clone <repo> && cd Shabahang-Studio && git checkout claude/gifted-planck-f6ewz9
cp .env.example .env && nano .env      # DOMAIN، DB_PASSWORD، APP_DB_PASSWORD، APP_SECRET، BACKUP_PASSPHRASE را پر کنید (با openssl rand -base64 48)
docker compose up -d --build           # مایگریشن خودکار هنگام بالا آمدن اجرا می‌شود
docker compose exec app sh -c 'node --no-warnings tools/create-user.ts --username OWNER --email you@domain --name "نام شما" --role ceo'
```
رمز را همان‌جا (مخفی) می‌پرسد. اولین ورود: همان صفحه‌ی `/fa/login`؛ بلافاصله فعال‌سازی تأیید دومرحله‌ای را از «امنیت» انجام دهید.
مدیرعامل فقط از همین کنسول ساخته می‌شود؛ نقش‌های دیگر را مدیرعامل در پنل می‌دهد.

## تنظیمات مهم (`.env`)
- `APP_SECRET`: کلید رمزنگاری رازهای TOTP. **یک نسخه‌ی آفلاین نگه دارید**؛ گم شود همه باید دوباره TOTP بسازند.
- `BACKUP_PASSPHRASE`: بدون آن بکاپ‌ها خوانده نمی‌شوند؛ آفلاین نگه دارید.
- ایمیل (اختیاری): `SMTP_*` و `OWNER_EMAIL`. بدون SMTP، ایمیل‌ها در جدول `outbox` می‌مانند و ادمین حساب‌ها را با «تأیید دستی ایمیل» تأیید می‌کند. تلگرام (اختیاری): `TELEGRAM_*`.
- `TRUST_PROXY=1` فقط پشت Caddy همین کامپوز درست است (IP واقعی از آخرین X-Forwarded-For). اگر اپ را بدون Caddy مستقیم به اینترنت بدهید **۰** باشد.

## سخت‌سازی سرور (یک‌بار)
```bash
ufw default deny incoming && ufw allow 22,80,443/tcp && ufw enable
apt install -y unattended-upgrades fail2ban
# ورود SSH فقط با کلید: PasswordAuthentication no ، PermitRootLogin no  در /etc/ssh/sshd_config
```
پورت دیتابیس هیچ‌جا به بیرون باز نیست (فقط شبکه‌ی داخلی کامپوز).

## بکاپ و بازیابی
- بکاپ رمزگذاری‌شده‌ی روزانه در `deploy/backups/` (۱۴ روز نگه می‌دارد). **حتماً هر چند روز یک نسخه را خارج از سرور کپی کنید** (`rsync`/`rclone`).
- بازیابی: `docker compose stop app && BACKUP_PASSPHRASE=... sh deploy/restore.sh deploy/backups/<فایل>` (روی دیتابیس خالی). ماهی یک‌بار روی سرور آزمایشی تست کنید.
- فایل‌های آپلودی هنوز نداریم (فاز بعد: همین‌جا به دیسک/اسپیس اضافه می‌شود).

## نگهداری
```bash
docker compose exec app node --no-warnings tools/maintenance.ts   # پاک‌سازی نشست/تلاش‌های منقضی + ارسال دوباره‌ی صف ایمیل (cron روزانه)
docker compose exec app node --no-warnings tools/audit-verify.ts  # بررسی سلامت زنجیره‌ی لاگ ممیزی (هفتگی)
docker compose logs -f app
git pull && docker compose up -d --build                          # به‌روزرسانی
```
نمونه‌ی cron: `0 4 * * * cd /path && docker compose exec -T app node --no-warnings tools/maintenance.ts`

## تست
`DATABASE_URL=... APP_SECRET=... SITE_URL=http://localhost:3077 node --no-warnings tools/e2e.mjs http://localhost:3077` (فقط روی دیتابیس آزمایشی؛ ۵۰ بررسی: ثبت‌نام، TOTP، قفل، CSRF، نقش‌ها، ریست رمز، ممیزی).

## نکته‌ی ساخت (build)
فونت‌ها هنگام `docker build` از Google Fonts گرفته و روی خود سایت ذخیره می‌شوند (کاربر بعداً به گوگل وصل نمی‌شود). اگر سرور شما به Google Fonts / Docker Hub / npm دسترسی ندارد، ایمیج را روی سیستم دیگری بسازید و منتقل کنید: `docker compose build && docker save shabahang-app | ssh server docker load`.
دامنه‌ی نهایی هنگام build داخل canonical/sitemap/ساختار داده قرار می‌گیرد؛ با عوض شدن `DOMAIN` باید دوباره `docker compose up -d --build` بزنید.

## امنیت دیتابیس
وب‌سایت با نقش محدود `shabahang_app` به دیتابیس وصل می‌شود (نه مالک): نمی‌تواند جدول بسازد/حذف کند، تریگرهای لاگ ممیزی را بردارد یا ردیف لاگ را ویرایش/حذف کند. مایگریشن فقط با سرویس یک‌بارمصرف `migrate` و رمز مالک اجرا می‌شود.

## Automatic deploy

A systemd timer (`deploy/install-auto-update.sh`, also run by `deploy/setup.sh`) checks the server's checked-out branch every 5 minutes and, on new commits, builds and restarts (`deploy/auto-update.sh`). A failed build leaves the running site untouched. Log: `journalctl -u shabahang-update`. Stop: `systemctl disable --now shabahang-update.timer`. Whoever can push to that branch controls the server: keep 2FA on the GitHub account.

## Mail server (info@DOMAIN)

Once, on the server: `cd /root/Shabahang-Studio && bash deploy/setup-mail.sh` (extra mailboxes: add names, e.g. `amirhossein`).
Status and the public DKIM value: https://mail.shabahangstudio.ir/status.txt
DNS needed: A `mail` -> server IP; MX `@` -> `mail.DOMAIN`; TXT `@` `v=spf1 mx -all`; TXT `_dmarc` `v=DMARC1; p=quarantine`; TXT `mail._domainkey` = `dkim=` value from status.txt.
PTR of the server IP must be `mail.DOMAIN` (only OnlineServer support can set it).
Mail apps: IMAP `mail.DOMAIN` 993 SSL, SMTP 465 SSL, user = full address. No webmail yet.
Encrypted daily mail backups: `deploy/backups/mail-*.enc` (7 days, same BACKUP_PASSPHRASE; still on the same server).
