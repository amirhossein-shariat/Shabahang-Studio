/**
 * The service pillars and the sub-services inside each. One source for the home cards,
 * the services page, the contact topic list and (later) the admin panel.
 * Names follow how clients search for the work (see docs/memory/naming-research.md).
 */
import type { IconName } from "@/components/ServiceIcon";

export type L = { fa: string; en: string };
export type Sub = { icon: IconName; name: L; text: L };
export type PillarId = "brand" | "website" | "app" | "growth" | "it" | "product";
export type Pillar = {
  id: PillarId;
  enabled: boolean;
  icon: IconName;
  name: L;
  line: L;
  /** Home card text */
  summary: L;
  /** How the work is bought */
  model: L;
  intro: L;
  subs: Sub[];
  /** Service page, around the prices: who it suits, the stages, what the client receives and what we need first */
  page?: { fit: L[]; stepsTitle: L; steps: { name: L; text: L }[]; gets: L[]; needs: L[] };
};

const s = (icon: IconName, faN: string, enN: string, faT: string, enT: string): Sub => ({ icon, name: { fa: faN, en: enN }, text: { fa: faT, en: enT } });

const l = (fa: string, en: string): L => ({ fa, en });
const st = (faN: string, enN: string, faT: string, enT: string) => ({ name: l(faN, enN), text: l(faT, enT) });

/** Order = order on the site: the website service first (most asked for). Every statement here must agree with packages.ts and faq.ts. */
export const PILLARS: Pillar[] = [
  {
    id: "website", enabled: true, icon: "globe",
    name: l("طراحی سایت", "Website Design"),
    line: l("سایت شرکتی، فروشگاهی و نوبت‌دهی آنلاین", "Company sites, online stores and online booking"),
    summary: l("سایت شما را با کدنویسی اختصاصی و بدون قالب آماده می‌سازیم. قیمت هر پکیج مشخص است و بعد از تحویل هم پشتیبانی داریم.", "We build your site with custom code, no ready-made template. Every package has a set price, and we support the site after handover."),
    model: l("پکیج با قیمت ثابت + پشتیبانی ماهانه", "Fixed-price package + monthly support"),
    intro: l("اگر سایت ندارید، برایتان می‌سازیم. اگر دارید و کسی به آن رسیدگی نمی‌کند، پشتیبانی‌اش را به ما بسپارید. قیمت‌ها را همین‌جا می‌بینید و محدوده کار قبل از شروع در قرارداد نوشته می‌شود.", "If you do not have a website, we build one. If you have one and nobody looks after it, hand its support to us. The prices are on this page and the scope is written into the contract before we start."),
    subs: [
      s("globe", "طراحی سایت شرکتی و معرفی", "Company & presentation sites", "معرفی شرکت، خدمات، نمونه‌کارها و راه‌های تماس، با ظاهری هماهنگ با برند شما.", "Your company, services, work and contact details, in a look that matches your brand."),
      s("bag", "طراحی سایت فروشگاهی", "Online stores", "سبد خرید، درگاه پرداخت، کد تخفیف و پیگیری سفارش.", "Cart, payment gateway, discount codes and order tracking."),
      s("calendar", "سایت نوبت‌دهی و رزرو آنلاین", "Booking sites", "مشتری خودش وقت را انتخاب و رزرو می‌کند؛ مناسب کلینیک، سالن و آموزشگاه.", "Customers pick and book a time themselves; good for clinics, salons and schools."),
      s("headset", "پشتیبانی و بازطراحی سایت", "Support & redesign", "نگهداری، امنیت، بکاپ و به‌روزرسانی ماهانه، یا بازطراحی سایتی که قدیمی شده است.", "Monthly upkeep, security, backups and updates, or a redesign of a site that has aged."),
    ],
    page: {
      fit: [
        l("کسب‌وکار کوچکی که یک سایت مرتب برای معرفی خدمات و راه‌های تماس می‌خواهد", "A small business that wants a tidy site for its services and contact details"),
        l("شرکتی که می‌خواهد محصولات، نمونه‌کارها و مقاله‌هایش را آنلاین نشان دهد", "A company that wants to show its products, work and articles online"),
        l("فروشگاه، کلینیک یا سالنی که فروش آنلاین یا نوبت‌دهی اینترنتی لازم دارد", "A shop, clinic or salon that needs online sales or online booking"),
      ],
      stepsTitle: l("مراحل طراحی سایت", "How your website gets built"),
      steps: [
        st("جلسه نیازسنجی رایگان", "Free needs-assessment call", "کسب‌وکار شما، مشتری‌هایتان و کاری که سایت باید انجام دهد را بررسی می‌کنیم.", "We go over your business, your customers and what the site has to do."),
        st("طراحی ظاهر سایت", "Design", "طرح صفحه‌ها را قبل از کدنویسی می‌بینید و تا تأیید شما اصلاح می‌کنیم.", "You see the pages before any code is written, and we revise them with you."),
        st("کدنویسی و ورود محتوا", "Build and content", "سایت و پنل مدیریت ساخته می‌شود و متن و عکس‌های شما در آن قرار می‌گیرد.", "The site and its admin panel are built and your text and photos go in."),
        st("تست", "Testing", "سایت را در موبایل و کامپیوتر از نظر سرعت، فرم‌ها و نمایش درست بررسی می‌کنیم.", "We check speed, forms and display on phones and computers."),
        st("تحویل و آموزش", "Handover and training", "سایت روی دامنه شما بالا می‌آید و کار با پنل را یاد می‌گیرید.", "The site goes live on your domain and we teach you the panel."),
      ],
      gets: [
        l("سایت آماده که در موبایل و کامپیوتر درست نمایش داده می‌شود", "A finished site that displays well on phones and computers"),
        l("پنل مدیریت برای تغییر متن و عکس‌ها، بدون نیاز به برنامه‌نویس", "An admin panel to change text and photos without a developer"),
        l("سئوی فنی، نقشه سایت و گواهی امنیتی SSL", "Technical SEO, a sitemap and an SSL certificate"),
        l("سورس کد سایت، بعد از تسویه", "The site's source code, after final payment"),
        l("ضمانت رفع باگ به مدت ۳، ۶ یا ۱۲ ماه، بسته به پکیج", "A bug-fix warranty of 3, 6 or 12 months, depending on the package"),
      ],
      needs: [
        l("لوگو و رنگ‌های برند؛ اگر ندارید جداگانه طراحی می‌کنیم", "Your logo and brand colours; if you have none, we can design them separately"),
        l("متن معرفی، خدمات یا محصولات و عکس‌های آن‌ها", "Text about you, your services or products, and photos of them"),
        l("چند سایت که ظاهرشان را می‌پسندید", "A few websites whose look you like"),
        l("اطلاعات دامنه و هاست، اگر از قبل دارید", "Domain and hosting details, if you already have them"),
      ],
    },
  },
  {
    id: "brand", enabled: true, icon: "pen",
    name: l("طراحی لوگو و هویت بصری", "Logo & Brand Identity"),
    line: l("لوگو، ست اداری، کاتالوگ و بسته‌بندی", "Logo, stationery, catalogue and packaging"),
    summary: l("لوگو، رنگ و فونت برندتان را طراحی می‌کنیم تا کارت ویزیت، کاتالوگ، بسته‌بندی و سایت شما با هم هماهنگ باشند.", "We design your logo, colours and fonts so your business card, catalogue, packaging and website match."),
    model: l("پروژه‌ای", "Project"),
    intro: l("مشتری قبل از اینکه کار شما را ببیند، ظاهر برندتان را می‌بیند. از طراحی لوگو شروع می‌کنیم و اگر لازم داشته باشید، ست اداری، کاتالوگ و بسته‌بندی را هم با همان سبک طراحی می‌کنیم.", "Customers see how your brand looks before they see your work. We start with the logo and, if you need it, design the stationery, catalogue and packaging in the same style."),
    subs: [
      s("pen", "طراحی لوگو", "Logo design", "لوگوی تازه برای کسب‌وکار جدید یا بازطراحی لوگویی که قدیمی شده است.", "A new logo for a new business, or a redesign of one that has aged."),
      s("palette", "هویت بصری و ست اداری", "Visual identity & stationery", "رنگ‌ها و فونت‌های برند، کارت ویزیت، سربرگ و پاکت.", "Brand colours and fonts, business cards, letterheads and envelopes."),
      s("book", "طراحی کاتالوگ و بروشور", "Catalogues & brochures", "معرفی محصولات و خدمات، آماده برای چاپ یا ارسال به‌صورت PDF.", "Your products and services, ready to print or send as a PDF."),
      s("box", "طراحی بسته‌بندی", "Packaging design", "گرافیک جعبه، لیبل و پاکت محصول.", "Graphics for product boxes, labels and bags."),
      s("play", "لوگو موشن", "Logo animation", "نسخه متحرک لوگو برای ابتدای ویدیوها و شبکه‌های اجتماعی.", "An animated version of the logo for video intros and social media."),
    ],
    page: {
      fit: [
        l("کسب‌وکار تازه‌ای که هنوز لوگو ندارد", "A new business without a logo yet"),
        l("برندی که لوگویش قدیمی شده یا در هر جا یک شکل دیده می‌شود", "A brand whose logo has aged or looks different everywhere"),
        l("تولیدکننده‌ای که برای محصولش کاتالوگ یا بسته‌بندی لازم دارد", "A manufacturer who needs a catalogue or packaging"),
      ],
      stepsTitle: l("مراحل طراحی لوگو و هویت بصری", "How the design work goes"),
      steps: [
        st("مشاوره رایگان", "Free consultation", "درباره کسب‌وکار، مشتری‌ها، رقبا و سلیقه شما صحبت می‌کنیم.", "We talk about your business, customers, competitors and taste."),
        st("پیشنهاد قیمت و قرارداد", "Quote and contract", "موارد سفارش، زمان تحویل، تعداد اصلاحات و مبلغ مشخص می‌شود.", "The items, delivery time, number of revisions and price are agreed."),
        st("طراحی و ارائه", "Design and presentation", "طرح را همراه با چند نمونه کاربرد واقعی، مثل کارت ویزیت، نشانتان می‌دهیم.", "We show you the design with a few real uses, such as a business card."),
        st("اصلاح و تأیید", "Revisions and approval", "نظر شما را اعمال می‌کنیم تا طرح نهایی شود.", "We apply your feedback until the design is final."),
        st("تحویل فایل‌ها", "File delivery", "فایل‌های آماده چاپ و استفاده آنلاین را تحویل می‌گیرید.", "You receive files ready for print and online use."),
      ],
      gets: [
        l("لوگوی نهایی در نسخه رنگی و تک‌رنگ", "The final logo in colour and single-colour versions"),
        l("فایل مناسب چاپ و فایل مناسب سایت و شبکه‌های اجتماعی", "Files for print, and files for web and social media"),
        l("کد رنگ‌ها و نام فونت‌های برند", "Your brand's colour codes and font names"),
        l("فایل نهایی هر مورد دیگری که سفارش داده‌اید", "Final files of everything else you ordered"),
      ],
      needs: [
        l("نام برند به فارسی و انگلیسی", "The brand name in Persian and English"),
        l("توضیح کوتاه درباره کار و مشتری‌هایتان", "A short note about your work and customers"),
        l("چند لوگو یا طرح که می‌پسندید", "A few logos or designs you like"),
        l("لوگو و فایل‌های قبلی، اگر دارید", "Your previous logo and files, if any"),
      ],
    },
  },
  {
    id: "growth", enabled: true, icon: "camera",
    name: l("مدیریت اینستاگرام", "Instagram Management"),
    line: l("سناریو، ریلز، پست و استوری", "Scripts, reels, posts and stories"),
    summary: l("تقویم محتوا، سناریو، تدوین ریلز و طراحی پست و استوری پیج شما با ماست و هر ماه گزارش می‌گیرید.", "We handle your page's content calendar, scripts, reel editing, posts and stories, and you get a monthly report."),
    model: l("پکیج ماهانه", "Monthly package"),
    intro: l("پیجی که منظم محتوا نداشته باشد، کم‌کم فراموش می‌شود. ما برای هر ماه برنامه می‌نویسیم، محتوا را تولید می‌کنیم و نتیجه را گزارش می‌دهیم. تعداد ریلز، پست و استوری هر پکیج از اول مشخص است.", "A page without regular content is slowly forgotten. We plan each month, produce the content and report the results. The number of reels, posts and stories in each package is set from the start."),
    subs: [
      s("calendar", "استراتژی و تقویم محتوا", "Strategy & content calendar", "مشخص می‌کنیم هر ماه چه محتوایی، برای چه کسی و در چه روزی منتشر شود.", "We set what gets published each month, for whom and when."),
      s("film", "ساخت ریلز", "Reels", "سناریو، شات‌لیست و تدوین؛ در پکیج نقره‌ای و طلایی فیلم‌برداری هم با ماست.", "Script, shot list and editing; filming is included in Silver and Gold."),
      s("image", "طراحی پست و استوری", "Posts & stories", "پست تکی و اسلایدی، استوری و استوری موشن با قالب اختصاصی پیج شما.", "Single and carousel posts, stories and motion stories in your page's own templates."),
      s("text", "کپشن، هشتگ و هایلایت", "Captions, hashtags & highlights", "متن همه محتواها و کاور هایلایت‌ها را آماده می‌کنیم.", "We prepare the copy for all content and the highlight covers."),
      s("headset", "پاسخ‌های آماده دایرکت", "Ready replies for DMs", "برای سوال‌های پرتکرار مشتری‌ها جواب آماده می‌نویسیم (نقره‌ای و طلایی).", "We write ready answers to customers' frequent questions (Silver and Gold)."),
      s("activity", "گزارش عملکرد", "Performance reports", "بازدید، ذخیره، ارسال و فالوی واقعی پیج را هر ماه گزارش می‌دهیم.", "Every month we report the page's real reach, saves, shares and follows."),
    ],
    page: {
      fit: [
        l("کسب‌وکاری که پیج دارد ولی وقت تولید محتوا ندارد", "A business with a page but no time to make content"),
        l("برندی که می‌خواهد پیجش ظاهر یکدست و برنامه منظم داشته باشد", "A brand that wants a consistent look and a regular plan"),
        l("کسب‌وکاری که تازه می‌خواهد پیجش را راه بیندازد", "A business that is just starting its page"),
      ],
      stepsTitle: l("کار پیج شما چطور پیش می‌رود؟", "How we run your page"),
      steps: [
        st("مشاوره و انتخاب پکیج", "Consultation and package", "وضعیت پیج را بررسی می‌کنیم و می‌گوییم کدام پکیج کافی است.", "We look at your page and tell you which package is enough."),
        st("راه‌اندازی", "Setup", "در حدود ۵ روز کاری رقبا را بررسی و بیو، قالب پست‌ها و کاور هایلایت‌ها را آماده می‌کنیم.", "In about 5 working days we review competitors and prepare the bio, post templates and highlight covers."),
        st("تقویم و سناریو", "Calendar and scripts", "برنامه ماه و سناریوها را می‌نویسیم و برای تأیید شما می‌فرستیم.", "We write the month's plan and scripts and send them for your approval."),
        st("تولید و انتشار", "Production and publishing", "ریلز، پست و استوری طبق تقویم آماده و منتشر می‌شود.", "Reels, posts and stories are made and published on schedule."),
        st("گزارش", "Report", "آمار پیج را مرور می‌کنیم و برنامه ماه بعد را بر اساس آن می‌چینیم.", "We review the page's numbers and plan the next month from them."),
      ],
      gets: [
        l("تقویم محتوا و سناریوی ریلزها", "The content calendar and reel scripts"),
        l("ریلز تدوین‌شده، پست و استوری به تعداد پکیج", "Edited reels, posts and stories, in the package's quantities"),
        l("کپشن و هشتگ همه محتواها", "Captions and hashtags for all content"),
        l("قالب اختصاصی پست، استوری و کاور ریلز", "Your own post, story and reel-cover templates"),
        l("گزارش منظم عملکرد پیج", "Regular reports on the page"),
      ],
      needs: [
        l("پاسخ پرسشنامه کوتاه ما درباره کسب‌وکارتان", "Answers to our short questionnaire about your business"),
        l("لوگو، عکس محصولات یا محیط کار، اگر دارید", "Your logo and photos of products or your workplace, if you have them"),
        l("یک نفر برای تأیید محتوا و جواب دادن به دایرکت‌ها", "One person to approve content and answer DMs"),
      ],
    },
  },
  {
    id: "app", enabled: true, icon: "layers",
    name: l("طراحی اپلیکیشن", "App Design"),
    line: l("اپلیکیشن و پنل مدیریت اختصاصی", "Custom apps and admin panels"),
    summary: l("اگر نرم‌افزارهای آماده به کارتان نمی‌آید، اپلیکیشن یا پنل مدیریت مخصوص کسب‌وکار خودتان را می‌سازیم.", "If ready-made software does not fit, we build an app or admin panel for your own business."),
    model: l("پروژه‌ای", "Project"),
    intro: l("وقتی سفارش‌ها در دفتر و اکسل و پیام‌رسان پخش شده باشند، پیگیری سخت می‌شود. اپلیکیشن یا پنلی می‌سازیم که با روند کار شما جور باشد، نه اینکه شما خودتان را با آن جور کنید.", "When orders are scattered over notebooks, spreadsheets and messengers, following up gets hard. We build an app or panel that fits how you work, not the other way round."),
    subs: [
      s("layers", "اپلیکیشن اختصاصی", "Custom apps", "برای سفارش گرفتن، رزرو، خدمات به مشتری یا کارهای داخلی مجموعه.", "For taking orders, booking, serving customers or internal work."),
      s("grid", "پنل مدیریت اختصاصی", "Custom admin panels", "مدیریت مشتری‌ها، سفارش‌ها، کارکنان و گزارش‌ها در یک جا.", "Customers, orders, staff and reports in one place."),
      s("headset", "پشتیبانی و توسعه", "Support & development", "رفع ایراد، به‌روزرسانی و اضافه کردن امکانات تازه بعد از راه‌اندازی.", "Fixes, updates and new features after launch."),
    ],
    page: {
      fit: [
        l("مجموعه‌ای که کارهایش با دفتر، اکسل و پیام‌رسان پیش می‌رود", "A team that runs on notebooks, spreadsheets and messengers"),
        l("کسب‌وکاری که نرم‌افزار آماده به روند کارش نمی‌خورد", "A business whose process does not fit ready-made software"),
        l("کسب‌وکاری که می‌خواهد مشتری از اپلیکیشن سفارش بدهد یا نوبت بگیرد", "A business that wants customers to order or book in an app"),
      ],
      stepsTitle: l("مراحل ساخت اپلیکیشن", "How your app gets built"),
      steps: [
        st("مشاوره رایگان و نیازسنجی", "Free consultation", "روند کار فعلی شما و مشکلی که باید حل شود را بررسی می‌کنیم.", "We look at how you work now and the problem to solve."),
        st("فهرست امکانات و قیمت", "Feature list and price", "امکانات، زمان تحویل و مبلغ را می‌نویسیم و در قرارداد می‌آوریم.", "Features, delivery time and price are written into the contract."),
        st("طراحی رابط کاربری", "Interface design", "صفحه‌ها را قبل از برنامه‌نویسی می‌بینید و تأیید می‌کنید.", "You see and approve the screens before programming."),
        st("برنامه‌نویسی و تست", "Programming and testing", "اپلیکیشن ساخته و با کار واقعی مجموعه شما آزمایش می‌شود.", "The app is built and tested against your real work."),
        st("راه‌اندازی و پشتیبانی", "Launch and support", "کار با آن را آموزش می‌دهیم و بعد از راه‌اندازی هم کنارتان هستیم.", "We train you and stay with you after launch."),
      ],
      gets: [
        l("فهرست مکتوب امکانات، قبل از شروع کار", "A written feature list before work starts"),
        l("طرح صفحه‌ها برای تأیید، قبل از برنامه‌نویسی", "Screen designs to approve before programming"),
        l("اپلیکیشن تست‌شده و آماده استفاده", "A tested app, ready to use"),
        l("آموزش کار با آن", "Training on how to use it"),
      ],
      needs: [
        l("توضیح اینکه الان کارها را چطور انجام می‌دهید", "How you do the work today"),
        l("کارهایی که اپلیکیشن باید انجام دهد، حتی به‌صورت کلی", "What the app should do, even roughly"),
        l("نمونه اپلیکیشنی که از کار کردن با آن راضی هستید، اگر سراغ دارید", "An app you enjoy using, if one comes to mind"),
      ],
    },
  },
  {
    id: "it", enabled: false, icon: "server",
    name: { fa: "پشتیبانی IT و شبکه", en: "IT Support & Networks" },
    line: { fa: "سیستم‌هات همیشه سالم و روشن بمونن", en: "Keep your systems healthy and on." },
    summary: { fa: "پشتیبانی کاربران، مانیتورینگ، بکاپ و VoIP با قرارداد ماهانه.", en: "User support, monitoring, backups and VoIP on a monthly contract." },
    model: { fa: "قرارداد ماهانه", en: "Monthly contract" },
    intro: { fa: "دو پکیج پشتیبانی ماهانه (IT Basic و IT Professional) با قرارداد ماهانه یا سه‌ماهه. خدمات پروژه‌ای مثل شبکه‌کشی، سرور و VoIP جدا و بعد از بررسی فنی قیمت می‌خورند.", en: "Two monthly support packages (IT Basic and IT Professional), billed monthly or quarterly. Project work such as cabling, servers and VoIP is priced separately after a technical review." },
    subs: [
      s("users", "پشتیبانی کاربران", "User support", "تلفنی، از راه دور و حضوری، بسته به سطح قرارداد.", "By phone, remote and on-site, depending on the plan."),
      s("activity", "مانیتورینگ شبکه و سیستم‌ها", "Network & system monitoring", "بررسی دوره‌ای یا مداوم سلامت شبکه و سیستم‌ها.", "Periodic or continuous checks of network and system health."),
      s("database", "بکاپ‌گیری و بازیابی", "Backups & recovery", "نظارت بر بکاپ، تست بازیابی و مدیریت کامل.", "Backup oversight, restore tests and full management."),
      s("wifi", "گزارش مصرف اینترنت", "Internet usage reports", "گزارش مصرف و بهینه‌سازی.", "Usage reports and optimisation."),
      s("phone", "VoIP و تلفن سازمانی", "VoIP & office phones", "پشتیبانی و مدیریت داخلی‌ها.", "Support and management of extensions."),
      s("server", "نگهداری زیرساخت", "Infrastructure upkeep", "نگهداری و برنامه‌ریزی ارتقای زیرساخت.", "Maintenance and upgrade planning."),
    ],
  },
  {
    id: "product", enabled: false, icon: "box",
    name: { fa: "طراحی محصول", en: "Product Design" },
    line: { fa: "ایده‌ات رو محصول کن", en: "Turn your idea into a product." },
    summary: { fa: "طراحی صنعتی، مدل‌سازی و رندر، نمونه‌سازی و پرینت سه‌بعدی.", en: "Industrial design, modelling and rendering, prototyping and 3D printing." },
    model: { fa: "پروژه‌ای", en: "Project" },
    intro: { fa: "از ایده تا نمونه قابل لمس.", en: "From an idea to something you can hold." },
    subs: [
      s("box", "طراحی صنعتی", "Industrial design", "طراحی فرم و عملکرد محصول.", "Designing the form and function of a product."),
      s("grid", "مدل‌سازی و رندر", "Modelling & rendering", "مدل سه‌بعدی و تصاویر رندر محصول.", "3D models and product renders."),
      s("layers", "نمونه‌سازی و پرینت سه‌بعدی", "Prototyping & 3D printing", "ساخت نمونه اولیه برای ارزیابی.", "Building a first prototype for evaluation."),
    ],
  },
];

export const SERVICES_UI = {
  inside: l("چه کارهایی انجام می‌دهیم؟", "What we do"),
  how: l("نحوه همکاری", "How it is sold"),
  jump: l("پرش به بخش", "Jump to a section"),
  cta: l("مشاوره رایگان", "Free consultation"),
  /** button / card text for a service with published prices, and for one without */
  seePrices: l("مشاهده پکیج‌ها و قیمت", "See packages and prices"),
  seeMore: l("اطلاعات بیشتر", "Learn more"),
  from: l("شروع قیمت", "From"),
  perMonth: l("میلیون تومان در ماه", "million toman a month"),
  once: l("میلیون تومان", "million toman"),
  fit: l("مناسب چه کسب‌وکارهایی است؟", "Who is it for?"),
  gets: l("چه چیزی تحویل می‌گیرید؟", "What you receive"),
  needs: l("برای شروع چه چیزی لازم داریم؟", "What we need from you"),
  contractNote: l("موارد دقیق هر سفارش در قرارداد نوشته می‌شود.", "The exact items of each order are written into the contract."),
  others: l("خدمات دیگر", "Other services"),
  priceTitle: l("قیمت چطور مشخص می‌شود؟", "How is the price set?"),
  price: {
    brand: l("قیمت به موارد سفارش بستگی دارد؛ فقط لوگو، هویت بصری کامل، کاتالوگ یا بسته‌بندی. بعد از مشاوره رایگان، قیمت دقیق را قبل از شروع کار اعلام می‌کنیم.", "The price depends on what you order: a logo only, a full identity, a catalogue or packaging. After a free consultation we give you the exact price before work starts."),
    app: l("قیمت به امکانات اپلیکیشن بستگی دارد. در مشاوره رایگان نیازتان را می‌شنویم، فهرست امکانات را می‌نویسیم و قیمت دقیق را قبل از شروع کار اعلام می‌کنیم.", "The price depends on the app's features. In a free consultation we hear what you need, write the feature list and give you the exact price before work starts."),
  } as Partial<Record<PillarId, L>>,
};
