/* Housekeeping, run by cron/compose every 10 minutes: retries unsent e-mail, removes expired sessions/tokens, trims old attempts. Never touches the audit log. */
import { pool, query } from "../src/server/db.ts";
import { retryOutbox } from "../src/server/mail.ts";

const sent = await retryOutbox();
const s = await query("DELETE FROM sessions WHERE expires_at < now() - interval '7 days' OR revoked_at < now() - interval '7 days'");
const t = await query("DELETE FROM email_tokens WHERE expires_at < now() - interval '7 days'");
await query("DELETE FROM email_codes WHERE expires_at < now() - interval '7 days'");
await query("DELETE FROM trusted_devices WHERE expires_at < now()");
const a = await query("DELETE FROM attempts WHERE at < now() - interval '30 days'");
console.log(`[maintenance] mail retried ${sent}, sessions ${s.rowCount}, tokens ${t.rowCount}, attempts ${a.rowCount}`);
await pool().end();
