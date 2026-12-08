/* Creates (or promotes) an account from the server console. This is how the FIRST CEO is made: elevated roles can never come from the web form.
 *   DATABASE_URL=... APP_SECRET=... node tools/create-user.ts --username owner --email me@example.com --name "Full Name" --role ceo
 * The password is read from the PASSWORD env var or typed at the prompt (hidden). Two-factor is set up at first sign-in (mandatory for staff/admin/ceo). */
import { createInterface } from "node:readline";
import { parseArgs } from "node:util";
import { hashPassword } from "../src/server/crypto.ts";
import { passwordProblem, validUsername } from "../src/server/auth.ts";
import { pool, query } from "../src/server/db.ts";
import { audit } from "../src/server/audit.ts";

const { values: a } = parseArgs({ options: { username: { type: "string" }, email: { type: "string" }, name: { type: "string" }, role: { type: "string", default: "ceo" } } });
if (!a.username || !a.email || !a.name || !["client", "staff", "admin", "ceo"].includes(a.role!)) { console.error("usage: --username X --email Y --name Z [--role ceo|admin|staff|client]"); process.exit(1); }
if (!validUsername(a.username) && a.role !== "ceo") { console.error("invalid or reserved username"); process.exit(1); }
if (!/^[A-Za-z0-9._]{3,32}$/.test(a.username)) { console.error("username: 3-32 chars, letters digits . _"); process.exit(1); }

async function ask(q: string): Promise<string> {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  const mute = (rl as unknown as { _writeToOutput: (s: string) => void });
  const orig = mute._writeToOutput.bind(rl);
  return new Promise((res) => { process.stdout.write(q); mute._writeToOutput = (s: string) => { if (s.includes("\n") || s.includes("\r")) orig(s); }; rl.question("", (v) => { rl.close(); process.stdout.write("\n"); res(v); }); });
}
const pw = process.env.PASSWORD ?? (await ask("Password (min 8): "));
const bad = passwordProblem(pw, a.username);
if (bad) { console.error("password rejected:", bad); process.exit(1); }
const hash = await hashPassword(pw);
const r = await query<{ id: string }>(
  `INSERT INTO users (username, username_lower, email, email_lower, email_verified_at, display_name, password_hash, role, status)
   VALUES ($1,$2,$3,$4, now(), $5, $6, $7, 'active')
   ON CONFLICT (username_lower) DO UPDATE SET role = EXCLUDED.role, status = 'active', password_hash = EXCLUDED.password_hash, must_change_password = FALSE, deleted_at = NULL, updated_at = now()
   RETURNING id`, [a.username, a.username.toLowerCase(), a.email, a.email.toLowerCase(), a.name, hash, a.role]);
await audit({ action: "console_user_upsert", target: `user:${r.rows[0].id}`, meta: { role: a.role } });
console.log(`OK: ${a.username} (${a.role}) is active. Sign in and set up two-factor right away.`);
await pool().end();
