import type { Locale } from "./index";

export type LoginDict = {
  meta: { title: string; description: string };
  tabs: { login: string; signup: string };
  show: string; hide: string; contact: string;
  login: {
    title: string; sub: string; id: string; idHint: string; password: string;
    forgot: string; forgotHelp: string; submit: string; required: string; notReady: string; toSignup: string; toSignupLink: string; invalid: string;
  };
  signup: {
    title: string; sub: string; name: string; nameHint: string; phone: string; id: string; idHint: string; password: string; confirm: string;
    submit: string; strength: { label: string; weak: string; fair: string; strong: string };
    requiredAll: string; badId: string; short: string; mismatch: string; notReady: string; toLogin: string; toLoginLink: string;
  };
  /** Texts for the real (server) sign-in. */
  live: {
    email: string; emailHint: string; totp: string; totpHint: string; forgotEmail: string; forgotSend: string; forgotSent: string; signupDone: string;
    err: { locked: string; invalidTotp: string; pending: string; notVerified: string; disabled: string; taken: string; badEmail: string; badPhone: string; weak: string; long: string; network: string; generic: string; tooMany: string };
  };
};

const fa: LoginDict = {
  meta: { title: "ورود و ساخت حساب | شباهنگ استودیو", description: "ورود به حساب یا ساخت حساب در شباهنگ استودیو با شناسه و رمز عبور." },
  tabs: { login: "ورود", signup: "ساخت حساب" },
  show: "نمایش رمز", hide: "پنهان کردن رمز", contact: "تماس با ما",
  login: {
    title: "ورود به حساب", sub: "شناسه و رمز عبور خود را وارد کنید.", id: "شناسه‌ی کاربری", idHint: "مثلاً ali.rezaei", password: "رمز عبور",
    forgot: "رمز را فراموش کرده‌اید؟", forgotHelp: "بازنشانی رمز را مدیر شباهنگ انجام می‌دهد. از صفحه‌ی تماس درخواست دهید.",
    submit: "ورود", required: "شناسه و رمز عبور را وارد کنید.", notReady: "سامانه‌ی ورود هنوز فعال نیست. به‌زودی با همین شناسه و رمز وارد می‌شوید.",
    toSignup: "حساب ندارید؟", toSignupLink: "ساخت حساب", invalid: "شناسه یا رمز عبور درست نیست.",
  },
  signup: {
    title: "ساخت حساب", sub: "اطلاعات زیر را کامل کنید.", phone: "شماره‌ی موبایل", name: "نام و نام خانوادگی یا نام شرکت", nameHint: "مثلاً علی رضایی", id: "شناسه‌ی کاربری", idHint: "مثلاً ali.rezaei",
    password: "رمز عبور", confirm: "تکرار رمز عبور", submit: "ساخت حساب",
    strength: { label: "قدرت رمز", weak: "ضعیف", fair: "متوسط", strong: "قوی" },
    requiredAll: "همه‌ی فیلدها را کامل کنید.", badId: "شناسه فقط می‌تواند حروف انگلیسی، عدد، نقطه و خط زیر داشته باشد.",
    short: "رمز عبور باید حداقل ۸ نویسه باشد.", mismatch: "رمز عبور و تکرار آن یکسان نیستند.",
    notReady: "ساخت حساب هنوز فعال نیست. به‌زودی با همین اطلاعات حساب می‌سازید.", toLogin: "حساب دارید؟", toLoginLink: "ورود",
  },
  live: {
    email: "ایمیل", emailHint: "name@example.com", totp: "کد برنامه‌ی احراز هویت", totpHint: "کد ۶ رقمی", forgotEmail: "ایمیل حساب", forgotSend: "ارسال کد بازیابی",
    forgotSent: "اگر این ایمیل در سامانه ثبت شده باشد، لینک بازنشانی رمز برایش فرستاده شد (یک ساعت اعتبار دارد).",
    signupDone: "حساب ساخته شد. لینک تأیید به ایمیل شما فرستاده شد؛ بعد از تأیید، حساب برای فعال‌سازی به تیم شباهنگ می‌رسد.",
    err: { locked: "تلاش‌های ناموفق زیاد بود. ۱۵ دقیقه بعد دوباره امتحان کنید.", invalidTotp: "کد احراز هویت درست نیست.", pending: "حساب شما منتظر فعال‌سازی توسط تیم شباهنگ است.", notVerified: "ابتدا ایمیل خود را با کد ارسالی تأیید کنید.", disabled: "این حساب غیرفعال است.", taken: "این شناسه قبلاً گرفته شده است.", badEmail: "ایمیل معتبر نیست.", badPhone: "شماره‌ی موبایل درست نیست (مثل 09xx xxx xxxx).", weak: "این رمز بسیار رایج یا ضعیف است؛ رمز دیگری انتخاب کنید.", long: "رمز عبور نباید بیش از ۱۲۸ نویسه باشد.", network: "ارتباط با سرور برقرار نشد. دوباره امتحان کنید.", generic: "مشکلی پیش آمد. دوباره امتحان کنید.", tooMany: "درخواست‌ها زیاد بود. کمی بعد دوباره امتحان کنید." },
  },
};

const en: LoginDict = {
  meta: { title: "Sign in & create account | Shabahang Studio", description: "Sign in to your account or create one at Shabahang Studio with an ID and password." },
  tabs: { login: "Sign in", signup: "Create account" },
  show: "Show password", hide: "Hide password", contact: "Contact us",
  login: {
    title: "Sign in to your account", sub: "Enter your ID and password.", id: "User ID", idHint: "e.g. ali.rezaei", password: "Password",
    forgot: "Forgot your password?", forgotHelp: "A Shabahang admin resets passwords. Request it from the contact page.",
    submit: "Sign in", required: "Enter your ID and password.", notReady: "Sign-in is not live yet. Soon you will sign in with this same ID and password.",
    toSignup: "No account?", toSignupLink: "Create one", invalid: "The ID or password is not correct.",
  },
  signup: {
    title: "Create your account", sub: "Fill in the details below.", phone: "Mobile number", name: "Full name or company", nameHint: "e.g. Ali Rezaei", id: "User ID", idHint: "e.g. ali.rezaei",
    password: "Password", confirm: "Repeat password", submit: "Create account",
    strength: { label: "Password strength", weak: "Weak", fair: "Fair", strong: "Strong" },
    requiredAll: "Fill in every field.", badId: "The ID can only contain English letters, digits, dot and underscore.",
    short: "The password must be at least 8 characters.", mismatch: "The password and its repeat do not match.",
    notReady: "Account creation is not live yet. Soon you will create your account with these details.", toLogin: "Already have an account?", toLoginLink: "Sign in",
  },
  live: {
    email: "Email", emailHint: "name@example.com", totp: "Authenticator app code", totpHint: "6-digit code", forgotEmail: "Account email", forgotSend: "Send reset code",
    forgotSent: "If this email is registered, a password reset link has been sent (valid for one hour).",
    signupDone: "Account created. A verification link was sent to your email; after you verify it, the account goes to the Shabahang team for activation.",
    err: { locked: "Too many failed attempts. Try again in 15 minutes.", invalidTotp: "The authentication code is not correct.", pending: "Your account is waiting for activation by the Shabahang team.", notVerified: "Confirm your email with the code we sent first.", disabled: "This account is disabled.", taken: "This ID is already taken.", badEmail: "The email is not valid.", badPhone: "Enter a valid mobile number (outside Iran, start with +).", weak: "This password is too common or weak; choose another.", long: "The password must not exceed 128 characters.", network: "Could not reach the server. Try again.", generic: "Something went wrong. Try again.", tooMany: "Too many requests. Try again shortly." },
  },
};

export const getLoginDict = (l: Locale) => (l === "fa" ? fa : en);
