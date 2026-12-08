import { env } from "./env.ts";
import { queueMail } from "./mail.ts";

/** Notices to the owner: Telegram (if configured) and e-mail (if configured). Fire-and-forget: a failure here must never break the request. */
export function alertOwner(subject: string, text: string) {
  const e = env();
  if (e.telegram) {
    void fetch(`https://api.telegram.org/bot${e.telegram.token}/sendMessage`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ chat_id: e.telegram.chatId, text: `${subject}\n${text}`.slice(0, 3500) }), signal: AbortSignal.timeout(8000),
    }).catch((err) => console.error("[telegram]", (err as Error).message));
  }
  if (e.ownerEmail) void queueMail(e.ownerEmail, subject, text).catch((err) => console.error("[notify-mail]", err));
}
