import { query } from "@/server/db";
import { overLimit, record } from "@/server/auth";
import { audit } from "@/server/audit";
import { alertOwner } from "@/server/notify";
import { clientIp, fail, guardMutation, json, readJson, str, safe } from "@/server/http";

export const dynamic = "force-dynamic";

/** Contact form. The message is saved first (never lost), then the owner is told. */
async function postHandler(req: Request) {
  const bad = guardMutation(req); if (bad) return bad;
  const ip = clientIp(req);
  if (await overLimit("contact", ip, 5, 3600)) return fail(429, "too_many_requests", {}, { "Retry-After": "3600" });
  const b = await readJson(req, 12 * 1024); if (!b) return fail(400, "bad_request");
  if (typeof b.hp_x7 === "string" && b.hp_x7) { // trap field filled: pretend success, but leave a trace
    await record("contact", null, ip, false);
    await audit({ actorId: null, action: "contact_trapped", target: str(b.reach, 200) ?? undefined, ip });
    return json({ ok: true });
  }
  const name = str(b.name, 100), reach = str(b.reach, 200), message = typeof b.message === "string" ? b.message.trim().slice(0, 4000) : "";
  const service = typeof b.service === "string" ? b.service.slice(0, 100) : null;
  if (!name || !reach) return fail(400, "required");
  await record("contact", null, ip, true);
  const r = await query<{ id: string }>("INSERT INTO contact_messages (name, reach, service, message, lang, ip) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [name, reach, service, message || "(بدون متن)", b.lang === "en" ? "en" : "fa", ip]);
  alertOwner(`پیام جدید از فرم تماس: ${name}`, `راه تماس: ${reach}\nموضوع: ${service ?? "-"}\n\n${message}\n\n(شماره‌ی پیام: ${r.rows[0].id})`);
  return json({ ok: true });
}

export const POST = safe(postHandler);
