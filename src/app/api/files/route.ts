import { safe, guardOrigin, json, fail } from "@/server/http";
import { requireUser } from "@/server/auth";
import { saveFile, MAX_FILE, type Kind } from "@/server/files";

/** Raw bytes in the body. The content type and custom headers force a preflight for any other origin. */
export const POST = safe(async (req: Request) => {
  if (req.headers.get("content-type") !== "application/octet-stream") return fail(415, "octet_stream_required");
  const g = guardOrigin(req);
  if (g) return g;
  const u = await requireUser(req);
  if (u instanceof Response) return u;
  if (Number(req.headers.get("content-length") ?? 0) > MAX_FILE) return fail(413, "too_big");
  const kind = req.headers.get("x-file-kind") as Kind;
  if (!["attach", "voice", "receipt"].includes(kind)) return fail(400, "bad_request");
  let name = "file";
  try { name = decodeURIComponent((req.headers.get("x-file-name") ?? "file").slice(0, 600)); } catch { /* keep default */ }
  const r = await saveFile(u, kind, name, new Uint8Array(await req.arrayBuffer()));
  if (typeof r === "string") return fail(r === "too_many" ? 429 : r === "type" ? 415 : 413, r);
  return json({ ok: true, file: r });
});
