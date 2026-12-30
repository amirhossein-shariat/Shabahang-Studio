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
r = await cli.req("/api/auth/register", { phone: "0912 000 0000", name: "Client Test", username: cu, email: cmail, password: "123456789" });
ok(r.s === 400, "weak password rejected");
r = await cli.req("/api/auth/register", { name: "Client Test", username: cu, email: cmail, password: PW, phone: "12345" }); ok(r.s === 400 && r.j.error === "bad_phone", "a broken mobile number is refused");
r = await cli.req("/api/auth/register", { phone: "0912 000 0000", name: "Client Test", username: "admin", email: "x@example.test", password: PW });
ok(r.s === 400, "reserved username rejected");
r = await cli.req("/api/auth/register", { phone: "0912 000 0000", name: "Client Test", username: cu, email: cmail, password: PW, role: "ceo" });
ok(r.s === 200, "signup ok (role field ignored)");
r = await cli.req("/api/auth/register", { phone: "0912 000 0000", name: "Dup", username: cu + "x", email: cmail, password: PW, lang: "en" });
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
ok(r.s === 200, "confirmed customer signs in before approval (limited)");
r = await cli.req("/api/auth/me"); ok(r.j.user?.status === "pending", "me -> pending");
for (const p of ["/api/projects", "/api/messages", "/api/ig", "/api/finance", "/api/admin/users"]) { r = await cli.req(p); ok(r.s === 403 && ["pending_approval", "forbidden"].includes(r.j.error), `pending customer refused on ${p}`); }
for (const p of ["/api/projects", "/api/messages", "/api/ig", "/api/finance"]) { r = await cli.req(p, {}); ok(r.s === 403, `pending customer cannot write ${p}`); }
{ const up = await fetch(base + "/api/files", { method: "POST", headers: { cookie: Object.entries(cli.jar).map(([k, v]) => `${k}=${v}`).join("; "), origin: base, "content-type": "application/octet-stream", "x-file-kind": "attach", "x-file-name": "a.png" }, body: new Uint8Array([137, 80, 78, 71]) }); ok(up.status === 403, "pending customer cannot upload"); }
r = await cli.req("/api/files/1"); ok(r.s === 403, "pending customer cannot download");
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
r = await new Client().req("/api/contact", { name: "Bot", reach: "b@example.test", message: "spam spam", hp_x7: "http://spam" }); 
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

/* --- Instagram workspaces: who may see and do what --- */
{
  const mk = async (role) => {
    const name = role.slice(0, 2) + "ig" + Math.random().toString(36).slice(2, 8);
    execFileSync("node", ["--no-warnings", "tools/create-user.ts", "--username", name, "--email", `${name}@example.test`, "--name", role === "client" ? "<img src=x onerror=alert(1)>" : "Exec Test", "--role", role], { env: { ...process.env, PASSWORD: PW }, stdio: "pipe" });
    await query("DELETE FROM attempts");
    const c = new Client();
    const x = await c.req("/api/auth/login", { username: name, password: PW });
    ok(x.s === 200, `${role} test user logs in`);
    if (role !== "client") { const s = (await c.req("/api/auth/totp", { action: "setup" })).j.secret; await c.req("/api/auth/totp", { action: "enable", code: code(s) }); }
    c.id = Number((await query("SELECT id FROM users WHERE username_lower = $1", [name])).rows[0].id);
    return c;
  };
  const boss = new Client();
  await query("UPDATE users SET totp_last_step = NULL WHERE username_lower = $1", [ceoName]);
  await query("DELETE FROM attempts");
  await boss.req("/api/auth/login", { username: ceoName, password: PW, totp: code(secret) });
  const A = await mk("client"), B = await mk("client"), S1 = await mk("staff"), S2 = await mk("staff");

  let x = await A.req("/api/ig/packages"); ok(x.s === 403, "client cannot open package admin");
  x = await S1.req("/api/ig/packages", { action: "create", clientId: A.id, plan: "gold", months: 1, startDate: "1405-10-1" }); ok(x.s === 403, "staff cannot create a package");
  x = await new Client().req("/api/ig"); ok(x.s === 401, "anonymous cannot read workspaces");
  x = await boss.req("/api/ig/packages", { action: "create", clientId: A.id, plan: "silver", months: 3, startDate: "1405-10-1", staff: [S1.id] }); ok(x.s === 200, "CEO activates package A");
  x = await boss.req("/api/ig/packages", { action: "create", clientId: A.id, plan: "silver", months: 3, startDate: "1405-10-1" }); ok(x.s === 409, "no second active package per client");
  x = await boss.req("/api/ig/packages", { action: "create", clientId: B.id, plan: "bronze", months: 1, startDate: "1405-10-1", staff: [S2.id] }); ok(x.s === 200, "CEO activates package B");

  const ws = async (c) => (await c.req("/api/ig")).j.clients;
  const wa = (await ws(A))[0].id, wb = (await ws(B))[0].id;
  ok((await ws(A)).length === 1 && (await ws(B)).length === 1, "each client sees only their own");
  ok((await ws(S1)).map((w) => w.id).join() === wa, "executor sees only assigned clients");
  ok((await ws(boss)).length >= 2, "CEO sees all");
  const run = (c, wid, cmd) => c.req("/api/ig", { wid, cmd });
  x = await run(S1, wb, { a: "igadd", f: { kind: "reel", title: "x", date: "1405-10-5" } }); ok(x.s === 404, "executor cannot touch another client");
  x = await run(B, wa, { a: "seen", k: "cal" }); ok(x.s === 404, "client cannot touch another client");
  x = await run(A, wa, { a: "igadd", f: { kind: "reel", title: "x", date: "1405-10-5" } }); ok(x.s === 403, "client cannot create content");
  x = await run(A, wa, { a: "field", path: "obon", value: false }); ok(x.s === 403, "client cannot edit fields");

  x = await run(S1, wa, { a: "igadd", f: { kind: "reel", title: "<script>t</script>", date: "1405-10-5" } }); ok(x.s === 200 && !!x.j.created, "executor adds content");
  const item = x.j.created;
  ok((await ws(A))[0].items.length === 0, "draft is invisible to the client");
  await run(S1, wa, { a: "field", path: `it:${item}:script`, value: "SCRIPT-1" });
  x = await run(S1, wa, { a: "field", path: `it:${item}:st`, value: "published" }); ok(x.s === 409, "status cannot be set as a field");
  x = await run(S1, wa, { a: "field", path: "sg:__proto__:x", value: "1" }); ok(x.s === 409, "odd field path rejected");
  x = await run(S1, wa, { a: "igtag", id: item, k: "special" }); ok(x.s === 200, "tag added");
  x = await run(A, wa, { a: "igapprove", id: item }); ok(x.s === 409, "cannot approve a draft");
  x = await run(S1, wa, { a: "igsendreview", id: item }); ok(x.s === 200 && x.j.ask, "sent for approval");
  await run(S1, wa, { a: "notify", f: { t: x.j.ask.t, link: x.j.ask.link, sticky: true } });
  await run(S1, wa, { a: "field", path: `it:${item}:script`, value: "SECRET-UNSENT" });
  await run(S1, wa, { a: "ignoteadd", id: item, f: { note: "SECRET-NOTE" } });
  await run(S1, wa, { a: "field", path: "sg:goal", value: "SECRET-STRATEGY" });
  let raw = JSON.stringify((await A.req("/api/ig")).j);
  ok(raw.includes("SCRIPT-1") && !raw.includes("SECRET"), "client gets the sent version only: no unsent edits, notes or unsent strategy");
  ok((await ws(S1))[0].items[0].script === "SECRET-UNSENT", "executor keeps the working text");
  let mine = (await A.req("/api/ig")).j.notes; ok(mine.some((n) => n.sticky && !n.read), "sticky notification waits for a decision");
  x = await run(S1, wa, { a: "igready", id: item }); ok(x.s === 409, "tagged content in review cannot become ready");
  x = await run(A, wa, { a: "igreqsend", id: item, f: { note: "change it" } }); ok(x.s === 200, "client asks for a revision");
  x = await run(A, wa, { a: "igreqsend", id: item, f: { note: "again" } }); ok(x.s === 409, "no second revision while not in review");
  ok((await S1.req("/api/ig")).j.notes.some((n) => n.link === `cal|${item}`), "executor is notified");
  ok((await S2.req("/api/ig")).j.notes.every((n) => n.wid !== wa), "other executor gets nothing");
  x = await run(S1, wa, { a: "igsendreview", id: item }); ok(x.s === 200, "resent");
  x = await run(A, wa, { a: "igapprove", id: item }); ok(x.s === 200 && x.j.client.items[0].st === "approved", "client approves the script");
  x = await run(S1, wa, { a: "igready", id: item }); ok(x.j.client.items[0].st === "approved", "tagged content still needs the final approval");
  await run(S1, wa, { a: "igsendfinal", id: item }); await run(A, wa, { a: "igapprove", id: item });
  x = await run(S1, wa, { a: "igready", id: item }); ok(x.j.client.items[0].st === "ready", "ready after final approval");
  x = await run(S1, wa, { a: "igfladd", id: item, f: { name: "f", url: "javascript:alert(1)" } }); ok(x.j.client.items[0].files.length === 0, "javascript: link refused");
  x = await run(S1, wa, { a: "igpublish", id: item, f: { url: "javascript:alert(1)" } }); ok(x.j.client.items[0].pub.url === "", "javascript: publish link dropped");
  await run(S1, wa, { a: "igitemdel", id: item });
  ok((await ws(A))[0].items.length === 0 && (await ws(S1))[0].items[0].removed === true, "delete is soft");
  x = await run(S1, wa, { a: "igrestore", id: item }); ok(x.s === 200, "restore works");
  ok((await query("SELECT count(*)::int n FROM ig_history WHERE workspace_id = $1", [wa])).rows[0].n > 5, "previous versions are kept");

  // strategy round trip
  x = await run(A, wa, { a: "igsgok", i: 0 }); ok(x.s === 409, "cannot decide on a strategy that was not sent");
  await run(S1, wa, { a: "igstratsend" });
  x = await run(A, wa, { a: "igsgno", i: 0, f: {} }); ok(x.j.client.strat.sec[0].st === "review", "rejection needs a reason");
  x = await run(A, wa, { a: "igsgno", i: 0, f: { fb: "why" } }); ok(x.j.client.strat.sec[0].st === "rejected", "client rejects a section");

  x = await S1.req("/api/ig", { wid: wa, cmd: { a: "igadd" } }, { origin: "https://evil.example" }); ok(x.s === 403, "foreign Origin rejected on commands");
  x = await boss.req("/api/ig/packages", { action: "end", id: Number(wa) }); ok(x.s === 200, "CEO ends package");
  ok((await ws(A)).length === 0 && (await ws(S1)).length === 0, "ended package closes access");
  ok((await A.req("/api/ig")).j.notes.every((n) => n.wid !== wa), "its notifications disappear too");
  ok((await query("SELECT 1 FROM ig_workspaces WHERE id = $1", [wa])).rowCount === 1, "data kept after ending");
  ok((await verifyAuditChain()).ok, "audit chain still intact");

  /* --- projects: who may see and change what --- */
  await query("DELETE FROM attempts");
  x = await A.req("/api/projects/admin"); ok(x.s === 403, "client cannot open project admin");
  x = await S1.req("/api/projects/admin", { action: "create", clientId: A.id, title: "x", service: "brand" }); ok(x.s === 403, "staff cannot create a project");
  x = await boss.req("/api/projects/admin", { action: "create", clientId: A.id, title: "Logo A", service: "brand", staff: [S1.id] }); ok(x.s === 200 && !!x.j.id, "CEO creates a project");
  const pa = x.j.id;
  const pb = (await boss.req("/api/projects/admin", { action: "create", clientId: B.id, title: "Site B", service: "website", staff: [S2.id] })).j.id;
  const projs = async (c) => (await c.req("/api/projects")).j.projects;
  ok((await projs(A)).map((p) => p.id).join() === pa && (await projs(B)).map((p) => p.id).join() === pb, "each client sees only their own project");
  ok((await projs(S1)).map((p) => p.id).join() === pa, "executor sees only assigned projects");
  ok((await new Client().req("/api/projects")).s === 401, "anonymous cannot read projects");
  const prun = (c, pid, cmd) => c.req("/api/projects", { pid, cmd });
  x = await prun(S1, pb, { a: "reportAdd", t: "no" }); ok(x.s === 404, "executor cannot touch another project");
  x = await prun(B, pa, { a: "rate", stars: 5 }); ok(x.s === 404, "client cannot touch another project");
  const stage = (await projs(A))[0].stages[0].id;
  x = await prun(A, pa, { a: "stageToggle", id: stage }); ok(x.s === 403, "client cannot change stages");
  x = await prun(S1, pa, { a: "stageToggle", id: stage }); ok(x.s === 200 && x.j.project.stages[0].done, "executor marks a stage done");
  await prun(S1, pa, { a: "reportAdd", t: "SECRET-INTERNAL", vis: false });
  await prun(S1, pa, { a: "reportAdd", t: "visible report", vis: true });
  let seen = JSON.stringify((await A.req("/api/projects")).j);
  ok(seen.includes("visible report") && !seen.includes("SECRET-INTERNAL"), "internal reports never reach the client");
  x = await prun(S1, pa, { a: "deliveryAdd", t: "draft 1", url: "javascript:alert(1)" }); ok(x.s === 400, "javascript: delivery link refused");
  x = await prun(S1, pa, { a: "deliveryAdd", t: "draft 1", url: "https://t.me/c/1/2" }); ok(x.s === 200, "delivery sent");
  const dv = x.j.project.deliveries[0].id;
  x = await prun(S1, pa, { a: "approve", id: dv }); ok(x.s === 403, "executor cannot approve for the client");
  x = await prun(A, pa, { a: "rate", stars: 5 }); ok(x.s === 409, "cannot rate before approval");
  x = await prun(A, pa, { a: "edit", id: dv, t: "" }); ok(x.s === 409 || x.s === 400, "edit request needs a note");
  x = await prun(A, pa, { a: "approve", id: dv }); ok(x.s === 200 && x.j.project.deliveries[0].st === "ok", "client approves");
  x = await prun(A, pa, { a: "approve", id: dv }); ok(x.s === 409, "cannot approve twice");
  x = await prun(A, pa, { a: "rate", stars: 4, t: "good" }); ok(x.s === 200, "client rates");
  x = await prun(S1, pa, { a: "eventAdd", date: "1405-13-1", t: "bad" }); ok(x.s === 400, "impossible calendar date refused");
  x = await prun(S1, pa, { a: "eventAdd", date: "1405-10-9", t: "meeting" }); ok(x.s === 200, "calendar item added");
  const ev = x.j.project.events[0].id;
  x = await prun(A, pa, { a: "eventDel", id: ev }); ok(x.s === 403, "client cannot delete calendar items");
  x = await prun(A, pa, { a: "eventComment", id: ev, t: "ok" }); ok(x.s === 200 && x.j.project.events[0].comments[0].from === "client", "client comments on the calendar");
  ok((await S1.req("/api/ig")).j.notes.some((n) => n.link === `project|${pa}`), "executor is notified about the project");
  ok((await S2.req("/api/ig")).j.notes.every((n) => n.link !== `project|${pa}`), "other executor is not");
  ok((await query("SELECT count(*)::int n FROM project_history WHERE project_id = $1", [pa])).rows[0].n >= 6, "previous project versions are kept");

  /* --- messages: who may write to whom --- */
  const bossId = Number((await query("SELECT id FROM users WHERE username_lower = $1", [ceoName])).rows[0].id);
  const say = (c, to, body) => c.req("/api/messages", { to, body });
  ok((await say(A, B.id, "hi")).s === 403, "client cannot write to another client");
  ok((await say(A, S2.id, "hi")).s === 403, "client cannot write to an unassigned executor");
  ok((await say(S1, B.id, "hi")).s === 403, "executor cannot write to an unassigned client");
  ok((await say(S1, S2.id, "hi")).s === 403, "executors do not write to each other");
  ok((await say(A, S1.id, "hello from A")).s === 200, "client writes to assigned executor");
  ok((await say(A, bossId, "order please")).s === 200, "client writes to the CEO");
  let th = await S1.req(`/api/messages?with=${A.id}`); ok(th.s === 200 && th.j.messages.length === 1 && th.j.messages[0].body === "hello from A", "executor reads the thread");
  ok((await A.req(`/api/messages?with=${S1.id}`)).j.messages[0].seen === true, "sender sees it was read");
  ok((await B.req(`/api/messages?with=${A.id}`)).s === 403, "a third person cannot open the thread");
  ok(!JSON.stringify((await B.req("/api/messages")).j).includes("Exec Test") || (await B.req("/api/messages")).j.contacts.every((c) => c.id !== S1.id), "client does not see other clients' executors");
  ok((await S1.req("/api/messages?watch=1")).s === 403 && (await A.req("/api/messages?watch=1")).s === 403, "only the CEO may monitor");
  th = await boss.req(`/api/messages?watch=1&a=${A.id}&b=${S1.id}`); ok(th.s === 200 && th.j.messages.length === 1, "CEO monitors read-only");
  ok((await boss.req(`/api/messages?watch=1&a=${A.id}&b=${bossId}`)).s === 404, "monitoring covers only client-executor threads");
  ok((await A.req("/api/messages", { to: S1.id, body: "x" }, { origin: "https://evil.example" })).s === 403, "foreign Origin cannot send");
  let kept = false; try { await query("DELETE FROM messages"); } catch { kept = true; }
  ok(kept, "messages cannot be deleted, even in the database");

  /* --- files: type from the bytes, access only for the two sides --- */
  const up = async (c, kind, bytes, { origin = base } = {}) => {
    const r = await fetch(base + "/api/files", { method: "POST", headers: { cookie: Object.entries(c.jar).map(([k, v]) => `${k}=${v}`).join("; "), origin, "content-type": "application/octet-stream", "x-file-kind": kind, "x-file-name": encodeURIComponent("../رسید<x>.png") }, body: bytes });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  const get = (c, id, h = {}) => fetch(`${base}/api/files/${id}`, { headers: { cookie: Object.entries(c.jar).map(([k, v]) => `${k}=${v}`).join("; "), ...h } });
  const png = Buffer.concat([Buffer.from([0x89]), Buffer.from("PNG\r\n\x1a\n0000")]);
  ok((await up(A, "attach", Buffer.from("<script>alert(1)</script>"))).s === 415, "a disguised file is refused by content");
  ok((await up(A, "attach", Buffer.alloc(3 * 1024 * 1024 + 1))).s === 413, "too large a file is refused");
  ok((await up(A, "attach", png, { origin: "https://evil.example" })).s === 403, "foreign Origin cannot upload");
  const f = await up(A, "attach", png); ok(f.s === 200 && !/[<>/]/.test(f.j.file.name), "picture uploaded, name cleaned");
  ok((await say(S1, A.id, "x")).s === 200 && (await S1.req("/api/messages", { to: A.id, file: f.j.file.id })).s === 403, "nobody can send another person's file");
  ok((await A.req("/api/messages", { to: S1.id, file: f.j.file.id })).s === 200, "attachment sent");
  ok((await A.req("/api/messages", { to: bossId, file: f.j.file.id })).s === 403, "a file is sent only once");
  let d = await get(S1, f.j.file.id); ok(d.status === 200 && d.headers.get("content-type") === "image/png" && d.headers.get("x-content-type-options") === "nosniff", "other side downloads it");
  ok((await get(B, f.j.file.id)).status === 404 && (await get(S2, f.j.file.id)).status === 404, "third parties cannot download it");
  ok((await fetch(`${base}/api/files/${f.j.file.id}`)).status === 401, "signed-out cannot download");
  d = await get(A, f.j.file.id, { range: "bytes=1-3" }); ok(d.status === 206 && (await d.text()) === "PNG", "byte ranges work (audio on iPhone)");

  /* --- money: the customer pays, the studio approves; bank accounts are the CEO's alone --- */
  const fin = (c, body) => c.req("/api/finance", body);
  ok((await fin(S1)).s === 403, "executor has no access to money");
  ok((await fin(A, { account: { a: "add" } })).s === 403, "customer cannot add a bank account");
  x = await fin(boss, { account: { a: "add" } }); ok(x.s === 200 && x.j.accounts.length === 1 && x.j.defaults["0"] === x.j.accounts[0].id, "CEO adds the first card, it becomes the default");
  const acc = x.j.accounts[0].id;
  ok((await fin(boss, { account: { a: "save", id: acc, field: "card", value: "6037-0000" } })).j.accounts[0].card === "6037-0000", "card saved");
  ok((await fin(boss, { account: { a: "save", id: acc, field: "on", value: "x" } })).s === 400, "only the known fields can change");
  ok((await fin(boss, { account: { a: "toggle", id: acc } })).s === 409, "the last active card cannot be switched off");
  const invoice = { title: "پکیج آزمایشی", terms: "inst", methods: ["پل", "پایا"], accountId: null, lines: [{ t: "طراحی", amt: 10 }], units: [{ label: "پیش‌پرداخت", amount: 4, due: "۱۴۰۵/۱۰/۱۰" }, { label: "تسویه", amount: 6, due: "۱۴۰۵/۱۱/۱۰" }] };
  ok((await fin(A, { create: { client: A.id, invoice } })).s === 403, "customer cannot issue invoices");
  ok((await fin(boss, { create: { client: S1.id, invoice } })).s === 404, "invoices go to customers only");
  ok((await fin(boss, { create: { client: A.id, invoice: { ...invoice, lines: [{ t: "x", amt: -5 }] } } })).s === 400, "negative amounts refused");
  x = await fin(boss, { create: { client: A.id, invoice } }); ok(x.s === 200 && x.j.invoices.length === 1, "invoice issued");
  const inv = x.j.invoices[0], [u1, u2] = inv.units.map((u) => u.id);
  x = await fin(A); ok(x.j.invoices.length === 1 && x.j.accounts[0].card === "6037-0000" && x.j.clients.length === 0, "customer sees own invoice and account");
  ok((await fin(B)).j.invoices.length === 0, "another customer sees nothing");
  ok((await fin(B, { id: inv.id, cmd: { a: "pay", unit: u1, method: "پل", track: "1", file: f.j.file.id } })).s === 404, "another customer cannot pay it");
  ok((await fin(A, { id: inv.id, cmd: { a: "pay", unit: u1, method: "پل", track: "1", file: f.j.file.id } })).s === 400, "a chat attachment is not a receipt");
  const rc = await up(A, "receipt", png), other = await up(B, "receipt", png);
  ok((await fin(A, { id: inv.id, cmd: { a: "pay", unit: u1, method: "پل", track: "1", file: other.j.file.id } })).s === 400, "nobody can use another person's receipt");
  ok((await fin(A, { id: inv.id, cmd: { a: "pay", unit: u1, method: "ساتنا", track: "1", file: rc.j.file.id } })).s === 400, "a method that is not allowed is refused");
  ok((await fin(A, { id: inv.id, cmd: { a: "approve", unit: u1 } })).s === 403, "customer cannot approve");
  x = await fin(A, { id: inv.id, cmd: { a: "pay", unit: u1, method: "پل", track: "123", file: rc.j.file.id } }); ok(x.s === 200 && x.j.invoices[0].units[0].st === "pending", "payment recorded");
  ok((await get(boss, rc.j.file.id)).status === 200 && (await get(S1, rc.j.file.id)).status === 404 && (await get(B, rc.j.file.id)).status === 404, "only the studio's managers and the payer see the receipt");
  ok((await fin(boss, { id: inv.id, cmd: { a: "reject", unit: u1, reason: "" } })).s === 400, "rejection needs a reason");
  x = await fin(boss, { id: inv.id, cmd: { a: "reject", unit: u1, reason: "ناخوانا" } }); ok(x.s === 200 && x.j.invoices[0].units[0].reason === "ناخوانا", "rejected with a reason");
  ok((await fin(A, { id: inv.id, cmd: { a: "pay", unit: u1, method: "پایا", track: "124", file: rc.j.file.id } })).s === 200, "paid again after rejection");
  ok((await fin(boss, { id: inv.id, cmd: { a: "approve", unit: u1 } })).s === 200, "approved");
  ok((await fin(boss, { id: inv.id, cmd: { a: "approve", unit: u1 } })).s === 409, "not twice");
  ok((await fin(boss, { id: inv.id, cmd: { a: "settle", unit: u2 } })).s === 409, "instalments cannot be marked collected without a receipt");
  x = await fin(boss, { id: inv.id, cmd: { a: "method", m: "کارت‌به‌کارت" } }); ok(x.s === 200 && x.j.invoices[0].methods[0] === "کارت‌به‌کارت", "allowed methods change");
  ok((await A.req("/api/ig")).j.notes.some((n) => n.link === "finance|"), "customer is notified");
  ok((await query("SELECT count(*)::int n FROM finance_history WHERE target = $1", [`invoice:${inv.id}`])).rows[0].n >= 4, "earlier invoice versions are kept");
  x = await fin(boss, { remove: inv.id }); ok(x.s === 200 && x.j.invoices.length === 0 && (await query("SELECT count(*)::int n FROM client_invoices")).rows[0].n === 1, "removal only hides");

  /* --- the owner's invoice tool: CEO only, numbers never reused --- */
  const own = async (c, method, path, body) => {
    const r = await fetch(base + "/api/owner/" + path, { method, headers: { cookie: Object.entries(c.jar).map(([k, v]) => `${k}=${v}`).join("; "), origin: base, "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    return { s: r.status, j: await r.json().catch(() => ({})) };
  };
  ok((await own(A, "GET", "invoices")).s === 403 && (await own(S1, "GET", "settings")).s === 403, "only the CEO opens the invoice tool");
  let o = await own(boss, "PUT", "invoices", { items: [], client: "test" }); ok(o.s === 200 && o.j.id === "0001" && o.j.customerName === "" && !("client" in o.j), "first invoice is number 1, only known fields stored");
  o = await own(boss, "PUT", "invoices", { ...o.j, customerName: "changed" }); ok(o.s === 200 && o.j.number === 1 && o.j.customerName === "changed", "editing keeps the number");
  await own(boss, "DELETE", "invoices/0001");
  ok((await own(boss, "GET", "invoices")).j.length === 0, "removed from the list");
  ok((await own(boss, "PUT", "invoices", { items: [] })).j.number === 2, "a number is never reused");
  ok((await own(boss, "GET", "contacts")).j === null && (await own(boss, "PUT", "contacts", [{ name: "x" }])).s === 200 && (await own(boss, "GET", "contacts")).j.length === 1, "contacts are stored");

  /* --- profile photo and «online» --- */
  {
    const hdr = (c, extra = {}) => ({ cookie: Object.entries(c.jar).map(([k, v]) => `${k}=${v}`).join("; "), origin: base, ...extra });
    const jpeg = (w, h) => new Uint8Array([0xff, 0xd8, 0xff, 0xc0, 0, 11, 8, h >> 8, h & 255, w >> 8, w & 255, 1, 1, 17, 0, 0xff, 0xd9]);
    const put = (c, bytes, extra) => fetch(base + "/api/avatar", { method: "POST", headers: hdr(c, { "content-type": "application/octet-stream", ...extra }), body: bytes });
    const see = (c, id) => fetch(`${base}/api/avatar?u=${id}`, { headers: hdr(c) });
    ok((await put(A, new TextEncoder().encode("<svg onload=alert(1)>"))).status === 415, "a photo must really be a JPEG");
    ok((await put(A, jpeg(5000, 5000))).status === 415, "oversized pictures are refused");
    ok((await put(A, new Uint8Array(300 * 1024))).status === 413, "heavy photos are refused");
    ok((await put(A, jpeg(400, 400), { origin: "https://evil.example" })).status === 403, "foreign Origin cannot set a photo");
    ok((await put(A, jpeg(400, 400))).status === 200, "photo saved");
    const r = await see(A, A.id); ok(r.status === 200 && r.headers.get("content-type") === "image/jpeg", "owner sees the photo");
    ok((await see(S1, A.id)).status === 200 && (await see(boss, A.id)).status === 200, "linked executor and CEO see it");
    ok((await see(B, A.id)).status === 404 && (await fetch(`${base}/api/avatar?u=${A.id}`)).status === 401, "strangers and signed-out visitors do not");
    ok((await A.req("/api/auth/me")).j.user.avatar > 0, "own account knows its photo");
    const contact = async () => (await S1.req("/api/messages")).j.contacts.find((c) => c.id === A.id);
    await query("UPDATE users SET last_active_at = NULL WHERE id = $1", [A.id]);
    ok((await contact()).online === false && (await contact()).avatar > 0, "offline until the panel reports");
    await query("UPDATE sessions SET last_seen_at = now() - interval '10 minutes' WHERE user_id = $1", [A.id]);
    ok((await A.req("/api/presence", {})).s === 200, "presence reported");
    ok((await query("SELECT count(*)::int n FROM sessions WHERE user_id = $1 AND revoked_at IS NULL AND last_seen_at > now() - interval '5 minutes'", [A.id])).rows[0].n === 0, "presence does not keep an idle session alive");
    ok((await contact()).online === true, "shown online");
    const listed = async () => (await boss.req("/api/admin/users")).j.users.find((c) => c.id === A.id);
    ok((await listed()).online === true, "shown online in the accounts list");
    await query("UPDATE users SET last_active_at = now() - interval '3 minutes' WHERE id = $1", [A.id]);
    ok((await contact()).online === false, "goes offline by itself");
    ok((await listed()).online === false, "offline in the accounts list too");
    ok((await fetch(base + "/api/avatar", { method: "DELETE", headers: hdr(A) })).status === 200 && (await see(A, A.id)).status === 404, "photo removed");
    ok((await query("SELECT count(*)::int n FROM files WHERE owner_id = $1 AND kind = 'avatar'", [A.id])).rows[0].n === 1, "the old photo is kept");
  }

  ok((await boss.req("/api/content")).s === 404 && (await query("SELECT to_regclass('content_releases') AS t")).rows[0].t === null, "page management is gone");

  x = await boss.req("/api/projects/admin", { action: "delete", id: Number(pa) }); ok(x.s === 200, "CEO removes a project");
  ok((await projs(A)).length === 0 && (await projs(S1)).length === 0, "removed project is closed to both");
  ok((await A.req("/api/ig")).j.notes.every((n) => n.link !== `project|${pa}`), "its notifications disappear");
  ok((await say(A, S1.id, "still there?")).s === 403, "no more messages once nothing links them");
  x = await boss.req("/api/projects/admin", { action: "restore", id: Number(pa) }); ok(x.s === 200 && (await projs(A)).length === 1, "project can be restored");
  ok((await verifyAuditChain()).ok, "audit chain intact after projects");
}

console.log(fails ? `\n${fails} FAILED` : "\nALL PASSED");
process.exit(fails ? 1 : 0);
