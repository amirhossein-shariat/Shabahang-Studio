import { env } from "./env.ts";
import { Busy } from "./crypto.ts";

export const SECURITY_HEADERS = { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } as const;

export function json(data: unknown, status = 200, extra: Record<string, string> = {}) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...SECURITY_HEADERS, ...extra } });
}
export const fail = (status: number, code: string, extra: Record<string, unknown> = {}, headers: Record<string, string> = {}) => json({ ok: false, error: code, ...extra }, status, headers);

/** Client IP. Only trusted behind our own reverse proxy (TRUST_PROXY=1): we take the LAST entry, the one our proxy appended. */
export function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (env().trustProxy && xff) return xff.split(",").pop()!.trim().slice(0, 64) || "unknown";
  return "unknown"; // never believe client-supplied headers when we are not behind our own proxy
}

/** CSRF defence for state-changing requests: JSON only, and a browser request must come from our own origin. (Cookies are also SameSite=Lax.) */
export function guardMutation(req: Request): Response | null {
  if (!(req.headers.get("content-type") ?? "").toLowerCase().startsWith("application/json")) return fail(415, "json_required");
  return guardOrigin(req);
}

export function guardOrigin(req: Request): Response | null {
  const origin = req.headers.get("origin");
  const site = req.headers.get("sec-fetch-site");
  if (origin) {
    let ok = false;
    try { const o = new URL(origin); const mine = new URL(env().siteUrl); ok = o.host === mine.host || o.host === req.headers.get("host"); } catch { /* bad origin */ }
    if (!ok) return fail(403, "bad_origin");
  } else if (site && site !== "same-origin" && site !== "none") return fail(403, "bad_origin");
  return null;
}

export async function readJson<T = Record<string, unknown>>(req: Request, maxBytes = 16 * 1024): Promise<T | null> {
  const len = Number(req.headers.get("content-length") ?? 0);
  if (len > maxBytes) return null;
  const text = await req.text();
  if (text.length > maxBytes) return null;
  try { const v = JSON.parse(text); return v && typeof v === "object" && !Array.isArray(v) ? (v as T) : null; } catch { return null; }
}

export const str = (v: unknown, max: number): string | null => (typeof v === "string" && v.trim().length > 0 && v.length <= max ? v.trim() : null);
export const isEmail = (s: string) => s.length <= 254 && /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(s);

/** Wraps a route handler: overload becomes 503, any unexpected error becomes a generic 500 (details only in the server log, never to the client). */
export const safe = <A extends unknown[]>(h: (...a: A) => Promise<Response>) => async (...a: A): Promise<Response> => {
  try { return await h(...a); }
  catch (e) {
    if (e instanceof Busy) return fail(503, "busy", {}, { "Retry-After": "5" });
    console.error("[api]", e);
    return fail(500, "server_error");
  }
};
