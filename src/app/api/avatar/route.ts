import { safe, guardOrigin, json, fail, SECURITY_HEADERS } from "@/server/http";
import { requireUser } from "@/server/auth";
import { setAvatar, removeAvatar, readAvatar, MAX_AVATAR } from "@/server/avatar";

export const dynamic = "force-dynamic";

/** ?u=USER_ID&v=FILE_ID (v only makes a new photo a new address). */
export const GET = safe(async (req: Request) => {
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const of = new URL(req.url).searchParams.get("u") ?? "";
  const data = /^\d{1,15}$/.test(of) ? await readAvatar(u, Number(of)) : null;
  if (!data) return fail(404, "not_found");
  return new Response(new Uint8Array(data), { headers: { ...SECURITY_HEADERS, "Cache-Control": "private, max-age=86400", "content-type": "image/jpeg", "content-disposition": "inline" } });
});

/** Raw JPEG bytes in the body; only ever changes the signed-in person's own photo. */
export const POST = safe(async (req: Request) => {
  if (req.headers.get("content-type") !== "application/octet-stream") return fail(415, "octet_stream_required");
  const g = guardOrigin(req);
  if (g) return g;
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  if (Number(req.headers.get("content-length") ?? 0) > MAX_AVATAR) return fail(413, "too_big");
  const r = await setAvatar(u, new Uint8Array(await req.arrayBuffer()));
  if (typeof r === "string") return fail(r === "too_many" ? 429 : r === "type" ? 415 : 413, r);
  return json({ ok: true, avatar: r });
});

export const DELETE = safe(async (req: Request) => {
  const g = guardOrigin(req);
  if (g) return g;
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  await removeAvatar(u);
  return json({ ok: true });
});
