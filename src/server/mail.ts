import nodemailer from "nodemailer";
import { env } from "./env.ts";
import { query } from "./db.ts";
import { mailHtml } from "./mail-html.ts";

/** Mail goes into the outbox first (nothing is lost), then is sent. Without SMTP settings it stays "queued" and is only logged. */
let transport: ReturnType<typeof nodemailer.createTransport> | null = null;
function tr() {
  const s = env().smtp;
  if (!s) return null;
  transport ??= nodemailer.createTransport({ host: s.host, port: s.port, secure: s.secure, auth: s.user ? { user: s.user, pass: s.pass } : undefined, connectionTimeout: 8000, socketTimeout: 15000 });
  return transport;
}

export async function sendQueued(id: number) {
  const t = tr();
  if (!t) return;
  const r = await query<{ to_addr: string; subject: string; body: string }>("SELECT to_addr, subject, body FROM outbox WHERE id = $1 AND status <> 'sent'", [id]);
  const m = r.rows[0];
  if (!m) return;
  try {
    const from = env().smtp!.from;
    // replies go to the mailbox people actually read, not to the no-reply sender
    const domain = /@([A-Za-z0-9.-]+)/.exec(from)?.[1];
    await t.sendMail({ from: from.includes("<") ? from : { name: "شباهنگ استودیو", address: from }, ...(domain ? { replyTo: `info@${domain}` } : {}), to: m.to_addr, subject: m.subject, text: m.body, html: mailHtml(m.subject, m.body, env().siteUrl) });
    await query("UPDATE outbox SET status='sent', sent_at=now(), tries=tries+1, last_error=NULL WHERE id=$1", [id]);
  } catch (e) {
    await query("UPDATE outbox SET status='failed', tries=tries+1, last_error=$2 WHERE id=$1", [id, String((e as Error).message).slice(0, 500)]);
  }
}

export async function queueMail(to: string, subject: string, body: string) {
  const r = await query<{ id: string }>("INSERT INTO outbox (to_addr, subject, body) VALUES ($1,$2,$3) RETURNING id", [to, subject, body]);
  const id = Number(r.rows[0].id);
  if (tr()) void sendQueued(id).catch((e) => console.error("[mail]", e));
  else console.warn(`[mail] SMTP not configured; message #${id} to ${to} stays queued`);
  return id;
}

/** Retry everything not sent (run by tools/maintenance on a timer). */
export async function retryOutbox(limit = 50) {
  const r = await query<{ id: string }>("SELECT id FROM outbox WHERE status IN ('queued','failed') AND tries < 8 ORDER BY id LIMIT $1", [limit]);
  for (const row of r.rows) await sendQueued(Number(row.id));
  return r.rows.length;
}
