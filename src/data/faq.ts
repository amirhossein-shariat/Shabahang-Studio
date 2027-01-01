/**
 * Frequently asked questions, per service. Edit, add or remove entries freely (the carousel adapts to any count);
 * the admin panel will edit this object later. `en` falls back to `fa` where no English text exists.
 * IT answers come from the owner's brief; the other services only restate what the site already says (no new promises).
 */
import type { PillarId } from "./services";
import { INSTAGRAM_PACKAGES as IG, WEBSITE_BUILD_PACKAGES as WB } from "./packages";

export type Faq = { q: { fa: string; en?: string }; a: { fa: string; en?: string } };

const f = (qf: string, af: string, qe?: string, ae?: string): Faq => ({ q: { fa: qf, en: qe }, a: { fa: af, en: ae } });

/** FAQ of the «طراحی سایت» page, one set per option: shown only under the packages of that option (not in the PDFs). */
export const FAQ_WEB: { build: Faq[]; support: Faq[] } = {
  build: [
    f("سایت را با وردپرس یا قالب آماده می‌سازید؟", "خیر. همه سایت‌ها با کدنویسی اختصاصی ساخته می‌شوند؛ سریع‌تر، امن‌تر و دقیقاً مطابق نیاز شما. برای ویرایش محتوا هم پنل مدیریت ساده دارید.", "Do you build with WordPress or a ready-made template?", "No. Every site is built with custom code: faster, safer and exactly to your needs. You also get a simple admin panel for editing content."),
    f("ساخت سایت چقدر طول می‌کشد؟", "بسته به پکیج ۱۵، ۲۵ یا ۴۰ روز کاری. زمان دقیق بعد از جلسه نیازسنجی و دریافت محتوای شما مشخص می‌شود.", "How long does a build take?", "15, 25 or 40 working days depending on the package. The exact time is set after the needs-assessment call and once we receive your content."),
    f("متن و عکس‌های سایت را چه کسی آماده می‌کند؟", "متن و عکس را شما می‌فرستید و ما آن‌ها را در سایت قرار می‌دهیم. تعداد صفحه و محصول هر پکیج در جدول نوشته شده است.", "Who provides the text and photos?", "You provide the text and photos, and we upload them initially as the package states."),
    f("هزینه دامنه و هاست در قیمت هست؟", "خیر. دامنه و هاست به نام خود شما ثبت می‌شود و خرید و راه‌اندازی‌اش را ما انجام می‌دهیم. هزینه هاست معمولاً ۰٫۵ تا ۱٫۵ میلیون تومان در ماه است.", "Are the domain and hosting included in the price?", "No. The domain and hosting are registered in your own name, and we buy and set them up. Hosting usually costs 0.5 to 1.5 million toman a month."),
    f("نحوه پرداخت چگونه است؟", "۵۰٪ در شروع، ۳۰٪ پس از تأیید طراحی و ۲۰٪ هنگام تحویل.", "How does payment work?", "50% at the start, 30% after design approval and 20% at handover."),
    f("چند بار می‌توانم طراحی را اصلاح کنم؟", "در پکیج برنزی و نقره‌ای ۲ نوبت و در طلایی ۳ نوبت. هر نوبت اضافه ۲ میلیون تومان است.", "How many times can I ask for design changes?", "2 rounds in Bronze and Silver and 3 in Gold. Each extra round is 2 million toman."),
    f("بعد از تحویل، خودم می‌توانم محتوا را تغییر دهم؟", "بله. پنل مدیریت دارید و نحوه کار با آن را آموزش می‌دهیم.", "After handover, can I change the content myself?", "Yes. You have an admin panel and we teach you how to use it."),
    f("مالک سایت و کدهای آن کیست؟", "خود شما. سورس کد پس از تسویه تحویل داده می‌شود و دامنه و هاست هم به نام خودتان است.", "Who owns the site and its code?", "You do. The source code is handed over after final payment, and the domain and hosting are in your own name."),
    f("اگر بعد از تحویل ایرادی پیش بیاید؟", "خطاهای کد ما تا ۳، ۶ یا ۱۲ ماه (بسته به پکیج) رایگان رفع می‌شود. تغییرات و امکانات جدید با پکیج‌های پشتیبانی انجام می‌شود.", "What if a problem appears after handover?", "Errors in our code are fixed free for 3, 6 or 12 months (depending on the package). Changes and new features are handled through the support packages."),
    f("سایت در گوگل دیده می‌شود؟", "سئوی فنی (ساختار، سرعت، نقشه سایت و…) در همه پکیج‌ها انجام می‌شود. سئوی محتوایی و رتبه گرفتن در گوگل خدمتی جداست.", "Will the site show up on Google?", "Technical SEO (structure, speed, sitemap and so on) is done in every package. Content SEO and ranking on Google is a separate service."),
    f("سایت فعلی دارم؛ می‌توانید بازطراحی‌اش کنید؟", "بله. پس از بررسی سایت فعلی، هزینه متناسب با حجم کار به شما اعلام می‌شود.", "I already have a site; can you redesign it?", "Yes. After reviewing your current site, we quote the cost in proportion to the amount of work."),
  ],
  support: [
    f("پشتیبانی دقیقاً شامل چه کارهایی است؟", "رفع ایرادهای سایت، بررسی خودکار باز بودن سایت، نسخه پشتیبان، به‌روزرسانی امنیتی، تغییرات کوچک و گزارش ماهانه. جزئیات هر پکیج در جدول آمده است.", "What exactly does support include?", "Fixing site issues, automatic uptime checks, backups, security updates, small changes and a monthly report. The details of each package are in the table."),
    f("«رفع ایراد بدون محدودیت» یعنی چه؟", "هر خطا یا خرابی در بخش‌های فعلی سایت، بدون سقف و بدون هزینه اضافه رفع می‌شود.", "What does “unlimited issue fixing” mean?", "Any error or fault in the current parts of the site is fixed with no cap and no extra cost."),
    f("منظور از «تغییرات کوچک» چیست؟", "تغییر متن، عکس یا یک بخش ساده سایت؛ ماهانه ۳، ۸ یا ۱۵ درخواست بسته به پکیج. امکانات یا بخش‌های جدید جداگانه برآورد می‌شود.", "What are “small changes”?", "Changing text, an image or a simple section of the site: 3, 8 or 15 requests a month depending on the package. New features or sections are estimated separately."),
    f("اگر سایت از دسترس خارج شود چه می‌شود؟", "سایت هر ۵ دقیقه به‌صورت خودکار بررسی می‌شود و اگر بالا نیاید، ما فوراً باخبر می‌شویم. رسیدگی اضطراری بسته به پکیج حداکثر ۸، ۴ یا ۲ ساعت طول می‌کشد.", "What happens if the site goes down?", "The site is checked automatically every 5 minutes, and if it does not come up we are alerted immediately. Emergency handling takes at most 8, 4 or 2 hours depending on the package."),
    f("نسخه پشتیبان (بکاپ) چه کاربردی دارد؟", "یک نسخه کامل از فایل‌ها و اطلاعات سایت است که اگر سایت آسیب ببیند یا هک شود، با آن به حالت سالم برمی‌گردد.", "What is a backup for?", "It is a complete copy of the site's files and data, so if the site is damaged or hacked it can be restored to a healthy state."),
    f("سایتم را شما نساخته‌اید؛ پشتیبانی می‌کنید؟", "بله. قبل از شروع، یک بررسی اولیه (۶ میلیون تومان، یک‌بار) انجام می‌شود تا وضعیت کد، امنیت و سرعت مشخص شود.", "You did not build my site; do you support it?", "Yes. Before we start, an initial review (6 million toman, one-time) is done to find out the state of the code, security and speed."),
    f("نحوه پرداخت چگونه است؟", "یک‌ماهه در شروع دوره کامل پرداخت می‌شود. سه‌ماهه و شش‌ماهه ۵۰٪ در شروع و ۵۰٪ در ابتدای ماه دوم.", "How does payment work?", "A 1-month contract is paid in full at the start of the period. 3-month and 6-month contracts are paid 50% at the start and 50% at the beginning of month 2."),
    f("سئو هم جزو پشتیبانی است؟", "سلامت فنی سئو و سرعت بله. سئوی محتوایی و رتبه گرفتن در گوگل جداگانه قیمت‌گذاری می‌شود.", "Is SEO part of support?", "Technical SEO and speed health, yes. Content SEO and ranking on Google are priced separately."),
    f("هزینه هاست و دامنه در پکیج هست؟", "خیر. هزینه دامنه، هاست یا سرور و سرویس‌های جانبی با کارفرماست.", "Are hosting and domain costs in the package?", "No. The domain, hosting or server and third-party services are paid by the client."),
    f("چه روزها و ساعت‌هایی پاسخگو هستید؟", "شنبه تا چهارشنبه، ۹ تا ۱۷. در پکیج طلایی پنجشنبه هم پاسخگوییم و رسیدگی اضطراری حتی در تعطیلات انجام می‌شود.", "Which days and hours do you answer?", "Saturday to Wednesday, 9:00 to 17:00. In the Gold package we also answer on Thursdays, and emergency handling is done even on holidays."),
  ],
};

const faNum = (n: number) => new Intl.NumberFormat("fa-IR").format(n);
const wb = WB.plans.map((p) => p.basePrice), ig = IG.plans.map((p) => p.basePrice);
/** Home page: the questions most visitors ask first. Prices come from packages.ts, so they cannot drift. */
export const FAQ_HOME: Faq[] = [
  f("هزینه طراحی سایت چقدر است؟", `سایت معرفی ${faNum(wb[0])}، سایت شرکتی ${faNum(wb[1])} و سایت فروشگاهی یا رزرو آنلاین ${faNum(wb[2])} میلیون تومان است. این مبلغ یک‌بار و برای کل پروژه است و هزینه دامنه و هاست جداست.`, "How much does a website cost?", `A presentation site is ${wb[0]}, a company site ${wb[1]} and an online store or booking site ${wb[2]} million toman. It is a one-time price for the whole project; domain and hosting are separate.`),
  f("هزینه مدیریت اینستاگرام چقدر است؟", `بسته به پکیج، ماهانه از ${faNum(ig[0])} تا ${faNum(ig[2])} میلیون تومان. قرارداد سه‌ماهه و شش‌ماهه تخفیف دارد. هزینه راه‌اندازی ${faNum(IG.terms.setupAmount)} میلیون تومان است که یک‌بار پرداخت می‌شود و در قرارداد شش‌ماهه رایگان است.`, "How much does Instagram management cost?", `From ${ig[0]} to ${ig[2]} million toman a month, depending on the package. 3 and 6 month contracts are discounted. The setup fee is ${IG.terms.setupAmount} million toman, paid once, and free on a 6-month contract.`),
  f("کار چقدر طول می‌کشد؟", "سایت بسته به پکیج ۱۵، ۲۵ یا ۴۰ روز کاری. راه‌اندازی پیج اینستاگرام حدود ۵ روز کاری. برای لوگو و اپلیکیشن، زمان تحویل بعد از مشخص شدن سفارش در قرارداد نوشته می‌شود.", "How long does the work take?", "A website takes 15, 25 or 40 working days depending on the package. Setting up an Instagram page takes about 5 working days. For logos and apps, the delivery time is written into the contract once the order is clear."),
  f("می‌توانم فقط یک خدمت را سفارش بدهم؟", "بله. هر خدمت جداگانه قابل سفارش است؛ مثلاً فقط لوگو یا فقط پشتیبانی سایتی که از قبل دارید.", "Can I order just one service?", "Yes. Each service can be ordered on its own, for example only a logo, or only support for a site you already have."),
  f("مشاوره اول واقعاً رایگان است؟", "بله. در این جلسه نیاز شما را بررسی می‌کنیم و راهکار و قیمت را می‌گوییم. تصمیم با خودتان است و هزینه‌ای ندارد.", "Is the first consultation really free?", "Yes. We go over your needs and tell you the solution and the price. The decision is yours, and it costs nothing."),
];

export const FAQ: Record<PillarId, Faq[]> = {
  brand: [
    f("قیمت طراحی لوگو چطور مشخص می‌شود؟", "به موارد سفارش بستگی دارد؛ فقط لوگو یا هویت بصری کامل با کارت ویزیت، کاتالوگ و بسته‌بندی. بعد از مشاوره رایگان، قیمت دقیق را قبل از شروع کار اعلام می‌کنیم.", "How is the price set?", "It depends on what you order: only a logo, or a full identity with business cards, a catalogue and packaging. After a free consultation we give you the exact price before work starts."),
    f("لوگو با هویت بصری چه فرقی دارد؟", "لوگو نشان برند شماست. هویت بصری علاوه بر لوگو، رنگ‌ها، فونت‌ها و ظاهر چیزهایی مثل کارت ویزیت، سربرگ و پست‌ها را هم مشخص می‌کند.", "What is the difference between a logo and a brand identity?", "The logo is your brand's mark. The identity also sets the colours, fonts and the look of things like business cards, letterheads and posts."),
    f("می‌توانم فقط لوگو سفارش بدهم؟", "بله. بقیه موارد را هر زمان لازم داشتید، با همان سبک اضافه می‌کنیم.", "Can I order only a logo?", "Yes. We can add the rest in the same style whenever you need it."),
    f("لوگوی فعلی‌ام را بازطراحی می‌کنید؟", "بله. اگر مشتری‌ها لوگوی شما را می‌شناسند، شکل کلی آن حفظ و فقط ساده‌تر و خواناتر می‌شود.", "Can you redesign my current logo?", "Yes. If customers already know your logo, we keep its overall shape and make it simpler and easier to read."),
    f("چند بار می‌توانم طرح را اصلاح کنم؟", "تعداد نوبت‌های اصلاح قبل از شروع توافق و در قرارداد نوشته می‌شود.", "How many revisions can I ask for?", "The number of revision rounds is agreed before we start and written into the contract."),
    f("چقدر طول می‌کشد؟", "به حجم سفارش بستگی دارد. زمان تحویل بعد از مشخص شدن موارد، در قرارداد می‌آید.", "How long does it take?", "It depends on the size of the order. The delivery time goes into the contract once the items are clear."),
  ],
  /** Both sets are shown under their own packages on the website page; the page schema (FAQPage) lists all of them. */
  website: [...FAQ_WEB.build, ...FAQ_WEB.support],
  app: [
    f("قیمت ساخت اپلیکیشن چقدر است؟", "به امکانات آن بستگی دارد. بعد از مشاوره رایگان، فهرست امکانات را می‌نویسیم و قیمت دقیق را قبل از شروع اعلام می‌کنیم.", "How much does an app cost?", "It depends on the features. After a free consultation we write the feature list and give you the exact price before work starts."),
    f("اپلیکیشن لازم دارم یا سایت کافی است؟", "اگر فقط معرفی و فروش آنلاین می‌خواهید، معمولاً سایت کافی است. اپلیکیشن وقتی به کار می‌آید که مشتری یا کارمند شما مرتب با آن کار داشته باشد. در مشاوره همین را بررسی می‌کنیم.", "Do I need an app, or is a website enough?", "If you only want to present and sell online, a website is usually enough. An app pays off when your customers or staff use it regularly. We look at this in the consultation."),
    f("برای اندروید ساخته می‌شود یا آیفون؟", "به کاربرهای شما بستگی دارد. در جلسه مشاوره بررسی می‌کنیم که نسخه تحت وب کافی است یا نسخه اندروید و آیفون هم لازم دارید.", "Is it for Android or iPhone?", "That depends on your users. In the consultation we check whether a web version is enough or you also need Android and iPhone versions."),
    f("می‌شود مرحله به مرحله ساخته شود؟", "بله. می‌توانیم اول بخش‌های اصلی را بسازیم و بقیه امکانات را بعد از استفاده واقعی اضافه کنیم.", "Can it be built in stages?", "Yes. We can build the main parts first and add the rest after real use."),
    f("بعد از راه‌اندازی هم پشتیبانی می‌کنید؟", "بله. شرایط رفع ایراد، به‌روزرسانی و توسعه در قرارداد مشخص می‌شود.", "Do you support it after launch?", "Yes. The terms for fixes, updates and further development are set in the contract."),
  ],
  growth: [
    f("در پکیج‌ها دقیقاً چه کارهایی انجام می‌شود؟", "استراتژی و تقویم محتوایی، سناریو، فیلم‌برداری (در نقره‌ای و طلایی)، تدوین ریلز، طراحی پست و استوری، کپشن و هشتگ، و گزارش ماهانه. تعداد هر مورد در جدول پکیج‌ها آمده است.", "What exactly is done in the packages?", "Content strategy and calendar, scripts, filming (in Silver and Gold), reel editing, post and story design, captions and hashtags, and a monthly report. The quantity of each item is listed in the packages table."),
    f("هزینه راه‌اندازی برای چیست؟", "یک‌بار و فقط در شروع همکاری دریافت می‌شود و شامل بررسی پیج و رقبا، تنظیم پروفایل و بیو، طراحی قالب بصری، کاور هایلایت‌ها و پاسخ‌های آماده (در نقره‌ای و طلایی) است. در قرارداد ۶ ماهه رایگان است.", "What is the setup fee for?", "It is charged once, only at the start of the collaboration, and covers a review of your page and competitors, profile and bio setup, visual template design, highlight covers and ready replies (Silver and Gold). It is free on a 6-month contract."),
    f("بعد از قرارداد، کار کی شروع می‌شود؟", "راه‌اندازی حدود ۵ روز کاری بعد از دریافت اطلاعات کامل، پاسخ پرسشنامه و پرداخت اول طول می‌کشد و انتشار محتوا بعد از آن شروع می‌شود.", "When does the work start after the contract?", "Setup takes about 5 working days after we receive your complete information, the questionnaire answers and the first payment; content publishing starts after that."),
    f("به کامنت‌ها و دایرکت‌ها هم جواب می‌دهید؟", "جواب دادن به کامنت و دایرکت با خود کسب‌وکار است. در پکیج نقره‌ای و طلایی برای سؤالات پرتکرار پاسخ‌های آماده می‌نویسیم تا جواب دادن سریع و یکدست باشد.", "Do you reply to comments and DMs?", "Replying is handled by the business itself. In the Silver and Gold packages we write ready replies for frequent questions so that answering is fast and consistent."),
    f("نحوه پرداخت چگونه است؟", "قرارداد یک‌ماهه در شروع کامل پرداخت می‌شود. قرارداد سه‌ماهه و شش‌ماهه ۵۰٪ در شروع و ۵۰٪ در ابتدای ماه دوم.", "How does payment work?", "A 1-month contract is paid in full at the start. 3-month and 6-month contracts are paid 50% at the start and 50% at the beginning of the second month."),
    f("اگر محتوایی را نپسندم چه می‌شود؟", "برای هر محتوا ۲ نوبت اصلاح در نظر گرفته شده است. سناریوها و محتوای حاوی قیمت یا پیشنهاد قبل از انتشار به تأیید شما می‌رسد.", "What if I do not like a piece of content?", "Each piece includes 2 rounds of revisions. Scripts and any content containing a price or an offer are sent to you for approval before publishing."),
    f("فیلم‌برداری چطور انجام می‌شود؟", "در پکیج نقره‌ای ۱ جلسه و در طلایی ۲ جلسه در محل کسب‌وکار شما، هر جلسه تا ۴ ساعت. در پکیج برنزی راهنمای فیلم‌برداری با موبایل می‌دهیم.", "How does filming work?", "Silver includes 1 session and Gold 2 sessions at your business, each up to 4 hours. Bronze comes with a phone filming guide instead."),
    f("تعداد فالوور را تضمین می‌کنید؟", "خیر. فالوور، لایک یا ویو نمی‌خریم. رشد ارگانیک است و هر ماه معیارهای واقعی (بازدید، ذخیره، ارسال و فالو) را گزارش می‌دهیم.", "Do you guarantee a follower count?", "No. We never buy followers, likes or views. Growth is organic, and every month we report the real metrics (reach, saves, shares and follows)."),
    f("محتوای تخصصی (پزشکی، فنی و…) را چه کسی تأیید می‌کند؟", "محتوای تخصصی فقط بعد از تأیید کارشناس معرفی‌شده از طرف شما منتشر می‌شود.", "Who approves specialised content (medical, technical, etc.)?", "Specialised content is published only after approval by an expert you nominate."),
    f("قرارداد تمدید خودکار دارد؟ لغو چطور است؟", "تمدید خودکار نیست؛ ۷ روز قبل از پایان دوره شرایط تمدید را اعلام می‌کنیم. در قرارداد سه‌ماهه و شش‌ماهه، لغو با اطلاع کتبی ۳۰ روزه ممکن است.", "Does the contract renew automatically? What about cancelling?", "There is no automatic renewal; we announce the renewal terms 7 days before the period ends. On 3-month and 6-month contracts, cancelling is possible with 30 days' written notice."),
    f("برای امضای قرارداد باید حضوری بیاییم؟", "نه. قرارداد را می‌توانید امضا کنید و عکس یا اسکن آن را بفرستید.", "Do we have to come in person to sign the contract?", "No. You can sign the contract and send us a photo or scan of it."),
  ],
  it: [
    f("خدمات پشتیبانی IT به چه کسب‌وکارهایی ارائه می‌شود؟", "این خدمات برای شرکت‌ها، دفاتر و کسب‌وکارهای کوچک و متوسط طراحی شده‌اند. پیش از شروع همکاری، تعداد کاربران، تجهیزات، سرورها و پیچیدگی زیرساخت بررسی می‌شود تا پکیج متناسب پیشنهاد شود."),
    f("پشتیبانی به‌صورت حضوری انجام می‌شود یا غیرحضوری؟", "خدمات به‌صورت ترکیبی ارائه می‌شوند. بسیاری از مشکلات از راه دور قابل بررسی و رفع هستند و مواردی که به حضور کارشناس نیاز داشته باشند، طبق سهمیه قرارداد و با هماهنگی قبلی در محل مشتری انجام می‌شوند."),
    f("آیا پشتیبانی به‌صورت ۲۴ ساعته و هفت روز هفته است؟", "خیر. پشتیبانی پکیج‌های فعلی در ساعات کاری توافق‌شده در قرارداد ارائه می‌شود. پشتیبانی خارج از ساعات کاری یا خدمات اضطراری خارج از برنامه، در صورت امکان و با توافق و هزینه جداگانه قابل بررسی است."),
    f("تفاوت پکیج Basic و Professional چیست؟", "پکیج Basic برای مجموعه‌های کوچک با نیازهای روزمره IT و زیرساخت ساده مناسب است. پکیج Professional علاوه بر پشتیبانی کاربران، خدمات گسترده‌تری برای شبکه سازمانی، سرورها، مجازی‌سازی، VoIP، پایش و مستندسازی ارائه می‌دهد و سقف ساعت و مراجعه بیشتری دارد."),
    f("آیا تعداد درخواست‌های پشتیبانی محدود است؟", "تعداد پیام‌ها یا ثبت درخواست‌ها به‌تنهایی معیار محدودیت نیست؛ اما مجموع زمان انجام کار از سقف ساعات ماهانه پکیج بیشتر نمی‌شود. درخواست‌ها بر اساس اولویت و زمان موردنیاز رسیدگی می‌شوند."),
    f("اگر ساعات پشتیبانی ماهانه تمام شود چه اتفاقی می‌افتد؟", "در صورت پایان سهمیه ماهانه، ادامه خدمات با تأیید مشتری و طبق تعرفه خدمات خارج از پکیج محاسبه می‌شود یا در صورت نیاز، ارتقای پکیج پیشنهاد خواهد شد."),
    f("آیا ساعات استفاده‌نشده به ماه بعد منتقل می‌شوند؟", "خیر. ساعات پشتیبانی و مراجعات حضوری، سهمیه همان ماه هستند و به ماه بعد انتقال داده نمی‌شوند."),
    f("زمان پاسخ‌گویی به درخواست‌ها چقدر است؟", "در پکیج Basic پاسخ اولیه درخواست عادی حداکثر تا یک روز کاری و در Professional حداکثر چهار ساعت کاری است. درخواست اضطراری در Professional، در صورت تأیید سطح فوریت و در ساعات پشتیبانی، حداکثر طی دو ساعت کاری وارد مرحله بررسی اولیه می‌شود. زمان پاسخ اولیه با زمان رفع کامل مشکل متفاوت است."),
    f("آیا با خرید پکیج، راه‌اندازی سرور یا شبکه جدید هم رایگان است؟", "خیر. پکیج‌ها برای پشتیبانی و نگهداری زیرساخت موجود در محدوده قرارداد هستند. راه‌اندازی جدید، توسعه شبکه، نصب سرور، مهاجرت، کابل‌کشی و پروژه‌های مشابه به‌صورت مستقل برآورد و اجرا می‌شوند."),
    f("آیا هزینه خرید تجهیزات و نرم‌افزار در مبلغ پکیج محاسبه شده است؟", "خیر. هزینه سخت‌افزار، قطعات، لایسنس، نرم‌افزارهای تجاری، سرویس‌های شخص ثالث، اینترنت و اقلام مصرفی جداگانه بر عهده مشتری است."),
    f("اگر شرکت بیش از سقف کاربران یا تجهیزات پکیج داشته باشد چه می‌شود؟", "پیش از عقد قرارداد، زیرساخت بررسی می‌شود. در صورت بیشتر بودن تعداد کاربران، دستگاه‌ها، سرورها یا شعب از سقف پکیج، باید محدوده خدمات و هزینه متناسب با شرایط واقعی اصلاح شود."),
    f("آیا خدمات پروژه‌ای را بدون خرید پکیج هم می‌توان سفارش داد؟", "بله. خدماتی مانند طراحی شبکه، راه‌اندازی سرور، مجازی‌سازی، VPN، VoIP، بکاپ، امنیت و پسیو شبکه به‌صورت پروژه‌ای و مستقل از اشتراک قابل سفارش هستند."),
    f("آیا از اطلاعات و فایل‌های شرکت نسخه پشتیبان تهیه می‌کنید؟", "در پکیج‌ها وضعیت اجرای فرایند بکاپ موجود بررسی می‌شود. طراحی یا پیاده‌سازی سامانه بکاپ جدید، افزایش فضای ذخیره‌سازی و اجرای پروژه بازیابی اطلاعات، جزو خدمات پروژه‌ای هستند؛ مگر آنکه در قرارداد به‌صورت مشخص درج شوند."),
    f("آیا امنیت شبکه و اطلاعات شرکت را تضمین می‌کنید؟", "اقدامات امنیتی با هدف کاهش ریسک و اصلاح تنظیمات قابل‌بهبود انجام می‌شوند؛ اما هیچ زیرساختی را نمی‌توان در برابر تمام تهدیدها، خطاهای انسانی یا حوادث، صددرصد ایمن تضمین کرد. محدوده اقدامات امنیتی در قرارداد مشخص می‌شود."),
    f("برای شروع همکاری چه اطلاعاتی لازم است؟", "در مرحله اول، اطلاعاتی مانند تعداد کاربران و سیستم‌ها، تعداد شعب، تعداد سرورها، تجهیزات اصلی شبکه، سرویس‌های حیاتی و مشکلات فعلی دریافت می‌شود. سپس ارزیابی اولیه و پیشنهاد پکیج یا پروژه مناسب ارائه خواهد شد."),
    f("آیا امکان ارتقای پکیج در طول همکاری وجود دارد؟", "بله. در صورت افزایش تعداد کاربران، تجهیزات یا نیازهای پشتیبانی، امکان بررسی و ارتقای پکیج با توافق طرفین وجود دارد."),
    f("آیا قرارداد سه‌ماهه شامل تخفیف است؟", "بله. قرارداد سه‌ماهه با حدود پنج درصد تخفیف نسبت به پرداخت ماهانه ارائه می‌شود. مبلغ و شیوه پرداخت در پیشنهاد رسمی و قرارداد درج خواهد شد."),
    f("آیا اطلاعات دسترسی و رمزهای عبور شرکت محرمانه می‌مانند؟", "اطلاعات دسترسی صرفاً برای انجام خدمات مورد توافق استفاده می‌شوند. دسترسی‌ها باید با مجوز مشتری و از مسیر امن انجام شوند و توصیه می‌شود حساب‌های اختصاصی با حداقل سطح دسترسی لازم ایجاد شوند. رمزهای عبور نباید در پیام‌ها یا مستندات عمومی و ناامن نگهداری شوند."),
  ],
  product: [
    f("چه خدماتی در طراحی محصول هست؟", "طراحی صنعتی، مدل‌سازی و رندر، نمونه‌سازی و پرینت سه‌بعدی.", "What does product design include?", "Industrial design, modelling and rendering, prototyping and 3D printing."),
    f("طراحی محصول از کجا شروع می‌شود؟", "از ایده تا نمونه قابل لمس؛ در جلسه اول ایده و محدودیت‌های شما شنیده می‌شود.", "Where does it start?", "From an idea to something you can hold; in the first call we hear your idea and constraints."),
    f("قیمت پروژه چگونه اعلام می‌شود؟", "کار پروژه‌ای است؛ قیمت پس از جلسه اول و بر اساس دامنه کار اعلام می‌شود.", "How is the price set?", "It is project work; the price is shared after a first call, based on the scope."),
  ],
};

export const FAQ_UI = {
  title: { fa: "سوالات متداول", en: "Frequently asked questions" },
  sub: { fa: "جواب سوال‌هایی که بیشتر از ما پرسیده می‌شود.", en: "Answers to the questions we hear most." },
  list: { fa: "نمایش فهرستی", en: "Show as a list" },
  carousel: { fa: "نمایش اسلایدی", en: "Show as a carousel" },
  of: { fa: "از", en: "of" },
  prev: { fa: "سوال قبلی", en: "Previous question" },
  next: { fa: "سوال بعدی", en: "Next question" },
  moreTitle: { fa: "سوال شما اینجا نبود؟", en: "Your question is not here?" },
  moreText: { fa: "تماس بگیرید یا پیام بدهید تا راهنمایی‌تان کنیم.", en: "Call or message us and we will help." },
  moreButton: { fa: "تماس با ما", en: "Contact us" },
};
