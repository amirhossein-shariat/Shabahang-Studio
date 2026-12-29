/* End-to-end security/flow test against a running server + its database.
 *   DATABASE_URL=... APP_SECRET=... SITE_URL=http://localhost:3077 node --no-warnings tools/e2e.mjs [baseUrl]
 * Needs a freshly migrated DB (it creates its own users with a random suffix). Never run against production. */
import { execFileSync } from "node:child_process";
import { totpAt } from "../src/server/crypto.ts";
import { query } from "../src/server/db.ts";
import { verifyAuditChain } from "../src/server/audit.ts";

const base = process.argv[2] || "http://localhost:3077";
const sfx = Math.random().toString(36).slice(2, 8);
const PW = "Tr0ub4dor&3-" + sfx;
let fails = 0;
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

class Client {
  jar = {};
  async req(path, body, { origin = base, raw = false } = {}) {
    const headers = { cookie: Object.entries(this.jar).map(([k, v]) => `${k}=${v}`).join("; ") };
    if (origin) headers.origin = origin;
    if (body !== undefined && !raw) headers["content-type"] = "application/json";
    const r = await fetch(base + path, { method: body === undefined ? "GET" : "POST", headers, body: body === undefined ? undefined : raw ? body : JSON.stringify(body), redirect: "manual" });
    for (const c of r.headers.getSetCookie?.() ?? []) { const [kv] = c.split(";"); const i = kv.indexOf("="); const k = kv.slice(0, i), v = kv.slice(i + 1); if (v) this.jar[k] = v; else delete this.jar[k]; }
    const j = await r.json().catch(() => ({}));
    return { s: r.status, j, h: r.headers };
  }
}
const mailCode = async (email) => {
  await new Promise((res) => setTimeout(res, 300));
  const r = await query("SELECT body FROM outbox WHERE to_addr = $1 AND body ~ ': [0-9]{6}' ORDER BY id DESC LIMIT 1", [email]);
  return /: (\d{6})\n/.exec(r.rows[0].body)[1];
};
const code = (secret) => totpAt(secret, Math.floor(Date.now() / 30000));

// --- CEO via console CLI, then mandatory TOTP
const ceoName = "ceo" + sfx;
execFileSync("node", ["--no-warnings", "tools/create-user.ts", "--username", ceoName, "--email", `${ceoName}@example.test`, "--name", "CEO Test", "--role", "ceo"], { env: { ...process.env, PASSWORD: PW }, stdio: "pipe" });
const ceo = new Client();
let r = await ceo.req("/api/auth/login", { username: ceoName, password: "wrong" });
ok(r.s === 401 && r.j.error === "invalid", "wrong password -> 401 generic");
r = await ceo.req("/api/auth/login", { username: ceoName, password: PW });
ok(r.s === 200, "CEO login (no TOTP yet) ok");
ok(!!ceo.jar["sid"] || !!ceo.jar["__Host-sid"], "session cookie set");
r = await ceo.req("/api/admin/users");
ok(r.s === 403 && r.j.error === "totp_setup_required", "CEO API blocked until TOTP enabled");
r = await ceo.req("/api/auth/totp", { action: "setup" });
const secret = r.j.secret; ok(r.s === 200 && !!secret, "TOTP setup returns secret");
r = await ceo.req("/api/auth/totp", { action: "enable", code: "000000" });
ok(r.s === 400, "bad TOTP code rejected");
r = await ceo.req("/api/auth/totp", { action: "enable", code: code(secret) });
ok(r.s === 200, "TOTP enabled");
r = await ceo.req("/api/admin/users");
ok(r.s === 200 && Array.isArray(r.j.users), "CEO can list users after TOTP");
// fresh login needs TOTP and refuses replay
const c2 = new Client();
r = await c2.req("/api/auth/login", { username: ceoName, password: PW });
ok(r.s === 401 && r.j.error === "totp_required", "login asks for TOTP");
r = await c2.req("/api/auth/login", { username: ceoName, password: PW, totp: code(secret) });
ok(r.s === 401 && r.j.error === "invalid_totp", "TOTP code reuse (replay) rejected");

// --- client signup -> verify -> pending -> approve -> login
const cu = "cl" + sfx, cmail = `${cu}@example.test`;
const cli = new Client();
r = await cli.req("/api/auth/register", { name: "Client Test", username: cu, email: cmail, password: "123456789" });
ok(r.s === 400, "weak password rejected");
r = await cli.req("/api/auth/register", { name: "Client Test", username: "admin", email: "x@example.test", password: PW });
ok(r.s === 400, "reserved username rejected");
r = await cli.req("/api/auth/register", { name: "Client Test", username: cu, email: cmail, password: PW, role: "ceo" });
ok(r.s === 200, "signup ok (role field ignored)");
r = await cli.req("/api/auth/register", { name: "Dup", username: cu + "x", email: cmail, password: PW, lang: "en" });
ok(r.s === 200 && r.j.ok, "duplicate e-mail not revealed");
ok((await query("SELECT subject FROM outbox WHERE to_addr = $1 ORDER BY id DESC LIMIT 1", [cmail])).rows[0].subject.includes("already"), "owner of a duplicate address is told by e-mail") ;
r = await cli.req("/api/auth/login", { username: cu, password: PW });
ok(r.s === 403 && r.j.error === "email_not_verified", "cannot login before e-mail verified");
const vc = await mailCode(cmail), wrong = vc === "000000" ? "111111" : "000000";
r = await cli.req("/api/auth/verify-email", { email: cmail, code: wrong });
ok(r.s === 400 && r.j.error === "bad_code", "wrong e-mail code rejected");
r = await cli.req("/api/auth/verify-email", { email: cmail, code: vc });
ok(r.s === 200, "e-mail verified with code");
r = await cli.req("/api/auth/login", { username: cu, password: PW });
ok(r.s === 403 && r.j.error === "pending_approval", "login blocked until admin approves");
r = await cli.req("/api/auth/verify-email", { token: "nonsense" });
ok(r.s === 400, "bad verify token rejected");
const list = await ceo.req("/api/admin/users?status=pending&q=" + cu);
const cid = list.j.users?.[0]?.id; ok(!!cid, "pending client visible to CEO");
r = await ceo.req(`/api/admin/users/${cid}`, { action: "approve" });
ok(r.s === 200, "CEO approves client");
r = await cli.req("/api/auth/login", { username: cu, password: PW });
ok(r.s === 200, "client login ok after approval");
r = await cli.req("/api/auth/me"); ok(r.s === 200 && r.j.user.role === "client", "me -> client");

// --- RBAC
for (const p of ["/api/admin/users", "/api/admin/audit", "/api/admin/messages"]) { r = await cli.req(p); ok(r.s === 403, `client forbidden on ${p}`); }
r = await new Client().req("/api/admin/users"); ok(r.s === 401, "anonymous -> 401");
r = await cli.req(`/api/admin/users/${cid}`, { action: "set_role", role: "ceo" }); ok(r.s === 403, "client cannot change role");

// --- CSRF / origin / content-type
r = await cli.req("/api/auth/logout", {}, { origin: "https://evil.example" }); ok(r.s === 403, "foreign Origin rejected");
r = await cli.req("/api/auth/logout", "x=1", { raw: true }); ok(r.s === 415, "non-JSON rejected");
r = await cli.req("/api/auth/me"); ok(r.s === 200, "session survived blocked attempts");

// --- password reset by code (also kills sessions)
r = await new Client().req("/api/auth/forgot", { email: cmail }); ok(r.s === 200, "forgot ok");
const unknown = await new Client().req("/api/auth/forgot", { email: "nobody" + sfx + "@example.test" }); ok(unknown.s === 200, "forgot same answer for unknown e-mail");
const rc = await mailCode(cmail), bad = rc === "000000" ? "111111" : "000000", NEW = "Zebra!Quartz-" + sfx;
for (let i = 0; i < 5; i++) await new Client().req("/api/auth/reset", { email: cmail, code: bad, password: NEW });
r = await new Client().req("/api/auth/reset", { email: cmail, code: rc, password: NEW }); ok(r.s === 400, "code locked after 5 wrong tries");
await new Client().req("/api/auth/forgot", { email: cmail });
const rc2 = await mailCode(cmail);
r = await new Client().req("/api/auth/reset", { email: cmail, code: rc2, password: "short" }); ok(r.s === 400, "weak reset password rejected, code kept");
r = await new Client().req("/api/auth/reset", { email: cmail, code: rc2, password: NEW }); ok(r.s === 200, "reset ok");
r = await new Client().req("/api/auth/reset", { email: cmail, code: rc2, password: NEW + "2" }); ok(r.s === 400, "reset code is single use");
r = await cli.req("/api/auth/me"); ok(r.s === 200 && r.j.user === null, "old sessions revoked after reset");

// --- lockout
const lk = new Client();
for (let i = 0; i < 5; i++) await lk.req("/api/auth/login", { username: cu, password: "bad" + i });
r = await lk.req("/api/auth/login", { username: cu, password: NEW }); ok(r.s === 429 && r.j.error === "locked", "5 failures lock the account+IP (even with right password)");

// --- contact + honeypot
r = await new Client().req("/api/contact", { name: "A", reach: "a@example.test", message: "hello there", service: "website" }); ok(r.s === 200, "contact saved");
const before = (await query("SELECT count(*)::int n FROM contact_messages")).rows[0].n;
r = await new Client().req("/api/contact", { name: "Bot", reach: "b@example.test", message: "spam spam", website: "http://spam" }); 
ok(r.s === 200 && (await query("SELECT count(*)::int n FROM contact_messages")).rows[0].n === before, "honeypot swallowed silently");
r = await ceo.req("/api/admin/messages"); ok(r.s === 200 && r.j.messages.length > 0, "CEO reads messages");

// --- soft delete, audit
r = await ceo.req(`/api/admin/users/${cid}`, { action: "delete" }); ok(r.s === 200, "soft delete");
ok((await query("SELECT 1 FROM users WHERE id=$1", [cid])).rowCount === 1, "row kept after delete");
r = await ceo.req(`/api/admin/users/${cid}`, { action: "restore" }); ok(r.s === 200, "restore");
r = await ceo.req("/api/admin/audit?limit=20"); ok(r.s === 200 && r.j.rows.length > 5, "audit viewable by CEO");
let blocked = false; try { await query("UPDATE audit_log SET action='x' WHERE id=(SELECT min(id) FROM audit_log)"); } catch { blocked = true; }
ok(blocked, "audit_log UPDATE blocked by trigger");
const v = await verifyAuditChain(); ok(v.ok, "audit hash chain intact");

// --- attacker-style probes
r = await new Client().req("/api/auth/login", { username: "' OR 1=1 --", password: "x" }); ok(r.s === 401 || r.s === 429, "SQL injection string in login is just a bad login");
r = await new Client().req("/api/auth/login", { username: { $ne: "" }, password: { $ne: "" } }); ok(r.s === 400, "non-string credentials rejected");
r = await new Client().req("/api/contact", JSON.stringify({ name: "x".repeat(40000), reach: "a" }), { raw: true }); ok(r.s === 415 || r.s === 400, "oversized / bad body rejected");
const forged = new Client(); forged.jar["sid"] = "A".repeat(43); r = await forged.req("/api/auth/me"); ok(r.s === 200 && r.j.user === null, "forged cookie is anonymous");
r = await ceo.req("/api/admin/users/abc", { action: "approve" }); ok(r.s === 400, "non-numeric id rejected");
r = await ceo.req(`/api/admin/users/${cid}`, { action: "drop table" }); ok(r.s === 400, "unknown action rejected");
r = await ceo.req("/api/admin/users/999999999", { action: "approve" }); ok(r.s === 404, "unknown user 404");
const spoof = await fetch(base + "/api/health", { headers: { "x-forwarded-for": "1.2.3.4", "x-real-ip": "5.6.7.8" } }); ok(spoof.status === 200, "spoofed proxy headers do not break anything");

// --- remembered device
const c3 = new Client();
await query("UPDATE users SET totp_last_step = NULL WHERE username_lower = $1", [ceoName]);
r = await c3.req("/api/auth/login", { username: ceoName, password: PW, totp: code(secret), remember: true });
ok(r.s === 200 && !!c3.jar["td"] || r.s === 200 && !!c3.jar["__Host-td"], "device remembered");
delete c3.jar["sid"]; delete c3.jar["__Host-sid"];
r = await c3.req("/api/auth/login", { username: ceoName, password: PW });
ok(r.s === 200, "remembered device skips the authenticator code");
r = await c3.req("/api/auth/login", { username: ceoName, password: "wrong" });
ok(r.s === 401, "remembered device still needs the password");
await c3.req("/api/auth/logout", { all: true });
r = await c3.req("/api/auth/login", { username: ceoName, password: PW });
ok(r.s === 401 && r.j.error === "totp_required", "sign out everywhere forgets the device");

// --- headers
r = await new Client().req("/api/health"); ok(r.s === 200 && r.j.ok, "health ok");
const home = await fetch(base + "/fa"); ok(home.status === 200, "home renders");
ok(!!home.headers.get("content-security-policy"), "CSP header present");
ok(!!home.headers.get("x-content-type-options"), "nosniff header present");

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
