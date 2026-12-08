/** Server settings from environment variables only (never from the repository). Validated once, at first use. */
type Env = {
  production: boolean;
  databaseUrl: string;
  /** Used to encrypt TOTP secrets and sign nothing else; at least 32 characters. */
  appSecret: string;
  siteUrl: string;
  /** Behind our own reverse proxy (Caddy): trust the client IP it puts in X-Forwarded-For. */
  trustProxy: boolean;
  smtp: { host: string; port: number; user?: string; pass?: string; from: string; secure: boolean } | null;
  /** Where "new sign-up", "new contact message" notices go. */
  ownerEmail: string | null;
  telegram: { token: string; chatId: string } | null;
};

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;
  const e = process.env;
  const production = e.NODE_ENV === "production";
  const need = (k: string) => {
    const v = e[k];
    if (!v) throw new Error(`Missing environment variable ${k}`);
    return v;
  };
  const appSecret = need("APP_SECRET");
  if (appSecret.length < 32) throw new Error("APP_SECRET must be at least 32 characters (use: openssl rand -base64 48)");
  const smtp = e.SMTP_HOST
    ? { host: e.SMTP_HOST, port: Number(e.SMTP_PORT || 587), user: e.SMTP_USER, pass: e.SMTP_PASS, from: e.SMTP_FROM || need("OWNER_EMAIL"), secure: e.SMTP_SECURE === "1" }
    : null;
  cached = {
    production,
    databaseUrl: need("DATABASE_URL"),
    appSecret,
    siteUrl: (e.SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
    trustProxy: e.TRUST_PROXY === "1",
    smtp,
    ownerEmail: e.OWNER_EMAIL || null,
    telegram: e.TELEGRAM_BOT_TOKEN && e.TELEGRAM_CHAT_ID ? { token: e.TELEGRAM_BOT_TOKEN, chatId: e.TELEGRAM_CHAT_ID } : null,
  };
  return cached;
}
