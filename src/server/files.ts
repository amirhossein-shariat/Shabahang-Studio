/* Uploaded files. The type comes from the bytes themselves (never from the browser), and every download is checked. */
import { query, tx } from "./db.ts";
import type { SessionUser } from "./auth.ts";

export const MAX_FILE = 3 * 1024 * 1024;
const QUOTA = 100 * 1024 * 1024;
export type Kind = "attach" | "voice" | "receipt";

/** Recognised formats only: pictures, PDF, and the audio containers browsers record. */
export function sniff(b: Uint8Array, kind: Kind): string | null {
  const at = (o: number, s: string) => [...s].every((c, i) => b[o + i] === c.charCodeAt(0));
  if (kind === "voice") {
    if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) return "audio/webm";
    if (at(0, "OggS")) return "audio/ogg";
    if (at(4, "ftyp")) return "audio/mp4";
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && at(1, "PNG")) return "image/png";
  if (at(0, "RIFF") && at(8, "WEBP")) return "image/webp";
  if (at(0, "GIF8")) return "image/gif";
  if (at(0, "%PDF-")) return "application/pdf";
  return null;
}

export const cleanName = (s: string) => s.replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069\\/"<>|:*?]/g, "").trim().slice(-120) || "file";

export async function saveFile(u: SessionUser, kind: Kind, name: string, bytes: Uint8Array): Promise<{ id: number; name: string } | "type" | "too_big" | "too_many" | "full"> {
  if (!bytes.length || bytes.length > MAX_FILE) return "too_big";
  const mime = sniff(bytes, kind);
  if (!mime) return "type";
  const clean = cleanName(name);
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(727003, $1)", [u.id]); // limits cannot be raced
    const q = await c.query<{ n: number; total: string }>(
      "SELECT count(*) FILTER (WHERE created_at > now() - interval '1 hour')::int AS n, COALESCE(sum(size),0)::bigint AS total FROM files WHERE owner_id = $1", [u.id]);
    if (q.rows[0].n >= 40) return "too_many" as const;
    if (Number(q.rows[0].total) + bytes.length > QUOTA) return "full" as const;
    const r = await c.query<{ id: string }>("INSERT INTO files (owner_id, kind, name, mime, size, data) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
      [u.id, kind, clean, mime, bytes.length, Buffer.from(bytes)]);
    return { id: Number(r.rows[0].id), name: clean };
  });
}

/** $1 = file, $2 = user, $3 = role. Owner; the two sides of the message that carries it; the CEO (who oversees threads); admin for receipts. */
const ACCESS = `f.id = $1 AND (f.owner_id = $2 OR $3 = 'ceo' OR ($3 = 'admin' AND f.kind = 'receipt')
  OR EXISTS (SELECT 1 FROM messages m WHERE m.file_id = f.id AND $2::bigint IN (m.u1, m.u2)))`;

export async function readFile(u: SessionUser, id: number): Promise<{ name: string; mime: string; data: Buffer } | null> {
  const r = await query<{ name: string; mime: string; data: Buffer }>(`SELECT f.name, f.mime, f.data FROM files f WHERE ${ACCESS}`, [id, u.id, u.role]);
  return r.rows[0] ?? null;
}
