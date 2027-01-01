import type { Locale } from "./index";

export type AboutDict = {
  meta: { title: string; description: string };
  kicker: string; title: string; intro: string;
  name: { title: string; text: string };
  what: { title: string; text: string; link: string };
  steps: { title: string; items: { name: string; text: string }[] };
  promise: { title: string; items: { name: string; text: string }[] };
  cta: string;
};

export type ContactDict = {
  meta: { title: string; description: string };
  kicker: string; title: string; intro: string;
  channels: { title: string; phone: string; call: string; telegram: string; bale: string; email: string; hours: string; hoursValue: string };
  form: {
    title: string; name: string; reach: string; reachHint: string; service: string; message: string; submit: string; sent: string;
    services: string[]; opened: string; fallback: string; required: string;
    subject: string; bodyName: string; bodyReach: string; bodyService: string;
  };
};

const aboutFa: AboutDict = {
  meta: { title: "درباره ما | شباهنگ استودیو", description: "شباهنگ استودیو سایت، لوگو و محتوای اینستاگرام برای کسب‌وکارها می‌سازد. با روش کار، قرارداد، ضمانت رفع باگ و تعهدهای ما به مشتری آشنا شوید." },
  kicker: "درباره ما",
  title: "درباره شباهنگ استودیو",
  intro: "ما برای کسب‌وکارها سایت، لوگو و محتوای اینستاگرام می‌سازیم. طراحی و برنامه‌نویسی در یک تیم انجام می‌شود و برای هر سوالی با همان تیم صحبت می‌کنید.",
  name: { title: "چرا «شباهنگ»؟", text: "شباهنگ نام ستاره‌ای است که پیش از سپیده صبح در آسمان دیده می‌شود. ستاره لوگو و رنگ طلایی این سایت از همین نام آمده است." },
  what: { title: "چه کارهایی انجام می‌دهیم؟", text: "طراحی سایت، لوگو و هویت بصری، مدیریت اینستاگرام و اپلیکیشن اختصاصی. می‌توانید فقط یکی را سفارش بدهید یا همه را به ما بسپارید.", link: "مشاهده خدمات و قیمت‌ها" },
  steps: {
    title: "چطور کار می‌کنیم؟",
    items: [
      { name: "اول گوش می‌دهیم", text: "در جلسه اول درباره کسب‌وکار، هدف و بودجه شما صحبت می‌کنیم. این جلسه رایگان است." },
      { name: "قرارداد می‌نویسیم", text: "شرح خدمات، زمان‌بندی، مبلغ، مراحل پرداخت و تعداد اصلاحات روی کاغذ می‌آید." },
      { name: "مرحله به مرحله پیش می‌رویم", text: "طرح‌ها و پیشرفت کار را می‌بینید و هر مرحله با تأیید شما جلو می‌رود." },
      { name: "بعد از تحویل هم هستیم", text: "سایت ضمانت رفع باگ دارد و برای نگهداری و به‌روزرسانی هم پشتیبانی ماهانه داریم." },
    ],
  },
  promise: {
    title: "تعهد ما به شما",
    items: [
      { name: "هزینه پنهان نداریم", text: "مبلغ و محدوده کار قبل از شروع مشخص است. اگر امکان یا صفحه تازه‌ای بخواهید، اول قیمتش را می‌گوییم." },
      { name: "خطای کد با ماست", text: "خطاهای کد ما در دوره ضمانت (۳، ۶ یا ۱۲ ماه، بسته به پکیج) رایگان رفع می‌شود." },
      { name: "وعده غیرواقعی نمی‌دهیم", text: "فالوور نمی‌خریم و رتبه اول گوگل را تضمین نمی‌کنیم. کاری را که انجام شده و نتیجه واقعی‌اش را گزارش می‌دهیم." },
    ],
  },
  cta: "درخواست مشاوره رایگان",
};

const aboutEn: AboutDict = {
  meta: { title: "About | Shabahang Studio", description: "Shabahang Studio makes websites, logos and Instagram content for businesses. Read how we work, our contract, bug-fix warranty and promises to clients." },
  kicker: "About",
  title: "About Shabahang Studio",
  intro: "We make websites, logos and Instagram content for businesses. Design and programming happen in one team, and that same team answers your questions.",
  name: { title: "Why “Shabahang”?", text: "Shabahang is a Persian name for the star seen just before dawn. The star in our logo and the gold on this site come from that name." },
  what: { title: "What do we do?", text: "Websites, logos and brand identity, Instagram management and custom apps. Order just one, or hand us all of it.", link: "See services and prices" },
  steps: {
    title: "How do we work?",
    items: [
      { name: "We listen first", text: "In the first call we talk about your business, goal and budget. It is free." },
      { name: "We write a contract", text: "Scope, schedule, price, payment stages and number of revisions are put on paper." },
      { name: "We go stage by stage", text: "You see the designs and progress, and each stage moves on with your approval." },
      { name: "We stay after handover", text: "Websites come with a bug-fix warranty, and monthly support covers upkeep and updates." },
    ],
  },
  promise: {
    title: "Our promise to you",
    items: [
      { name: "No hidden costs", text: "The price and scope are set before we start. If you want a new feature or page, we tell you its price first." },
      { name: "Errors in our code are on us", text: "We fix errors in our code free during the warranty (3, 6 or 12 months, depending on the package)." },
      { name: "No unrealistic promises", text: "We do not buy followers or guarantee first place on Google. We report the work done and its real results." },
    ],
  },
  cta: "Get a free consultation",
};

const contactFa: ContactDict = {
  meta: { title: "تماس با ما | شباهنگ استودیو", description: "برای مشاوره رایگان طراحی سایت، لوگو، اینستاگرام یا اپلیکیشن با شباهنگ استودیو تماس بگیرید: تلفن، تلگرام، بله، ایمیل و فرم درخواست؛ ۹ تا ۲۱." },
  kicker: "تماس با ما",
  title: "مشاوره رایگان بگیرید",
  intro: "زنگ بزنید، در تلگرام یا بله پیام بدهید، یا فرم را پر کنید تا با شما تماس بگیریم.",
  channels: {
    title: "راه‌های ارتباطی", phone: "تلفن", call: "تماس", telegram: "تلگرام", bale: "بله (با همین شماره)", email: "ایمیل",
    hours: "ساعت پاسخ‌گویی", hoursValue: "۹ تا ۲۱",
  },
  form: {
    title: "فرم درخواست مشاوره", name: "نام و نام خانوادگی", reach: "شماره تماس", reachHint: "موبایل یا ایمیل", service: "موضوع", message: "توضیح کوتاه (اختیاری)", submit: "ارسال درخواست",
    sent: "درخواست شما ثبت شد. به‌زودی با شما تماس می‌گیریم.",
    services: ["هنوز مطمئن نیستم"],
    opened: "ارسال از سایت انجام نشد. پیام شما در برنامه ایمیل آماده است؛ آن را ارسال کنید.",
    fallback: "اگر برنامه ایمیل باز نشد، همین متن را به این نشانی بفرستید:", required: "نام و شماره تماس را وارد کنید.",
    subject: "درخواست مشاوره", bodyName: "نام", bodyReach: "راه تماس", bodyService: "موضوع",
  },
};

const contactEn: ContactDict = {
  meta: { title: "Contact | Shabahang Studio", description: "Contact Shabahang Studio for a free consultation about a website, logo, Instagram or app: phone, Telegram, Bale, email or the form, 9:00 to 21:00." },
  kicker: "Contact",
  title: "Get a free consultation",
  intro: "Call, message us on Telegram or Bale, or fill in the form and we will get back to you.",
  channels: {
    title: "Ways to reach us", phone: "Phone", call: "Call", telegram: "Telegram", bale: "Bale (same number)", email: "Email",
    hours: "Response hours", hoursValue: "9:00 to 21:00",
  },
  form: {
    title: "Consultation request", name: "Your name", reach: "How to reach you", reachHint: "Phone or email", service: "Topic", message: "A short note (optional)", submit: "Send request",
    sent: "Your request was received. We will get back to you soon.",
    services: ["Not sure yet"],
    opened: "The site could not send it. Your message is ready in your mail app; please send it from there.",
    fallback: "If your mail app did not open, send this text to:", required: "Enter your name and how to reach you.",
    subject: "Consultation request", bodyName: "Name", bodyReach: "Contact", bodyService: "Topic",
  },
};

const about = { fa: aboutFa, en: aboutEn }, contact = { fa: contactFa, en: contactEn };
export const getAboutDict = (l: Locale) => about[l];
export const getContactDict = (l: Locale) => contact[l];
