import { safe, fail, SECURITY_HEADERS } from "@/server/http";
import { requireUser } from "@/server/auth";
import { readFile } from "@/server/files";

export const GET = safe(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  const { id } = await ctx.params;
  const f = /^\d{1,15}$/.test(id) ? await readFile(u, Number(id)) : null;
  if (!f) return fail(404, "not_found");
  const headers: Record<string, string> = {
    ...SECURITY_HEADERS,
    "content-type": f.mime,
    "content-disposition": `${f.mime === "application/pdf" ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    "accept-ranges": "bytes",
  };
  // Safari only plays audio from a server that answers byte ranges
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  const size = f.data.length;
  if (m && (m[1] || m[2])) {
    const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
    const end = m[1] && m[2] ? Math.min(size - 1, Number(m[2])) : size - 1;
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "content-range": `bytes */${size}` } });
    return new Response(new Uint8Array(f.data.subarray(start, end + 1)), { status: 206, headers: { ...headers, "content-range": `bytes ${start}-${end}/${size}` } });
  }
  return new Response(new Uint8Array(f.data), { headers });
});
