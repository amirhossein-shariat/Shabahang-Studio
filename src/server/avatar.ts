/* Profile photos. The browser sends a small square JPEG (re-drawn on a canvas, so camera data such as location is gone);
 * the server checks the bytes itself and never trusts the request. Older photos are kept; removing only unlinks. */
import { query, tx } from "./db.ts";
import type { SessionUser } from "./auth.ts";
import { mayTalk } from "./messages.ts";

export const MAX_AVATAR = 200 * 1024;
const MAX_SIDE = 640;

/** Width and height read from a JPEG's frame header; null if this is not a well-formed JPEG. */
export function jpegSize(b: Uint8Array): [number, number] | null {
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i + 8 < b.length;) {
    if (b[i] !== 0xff) return null;
    const m = b[i + 1]!;
    if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [(b[i + 7]! << 8) | b[i + 8]!, (b[i + 5]! << 8) | b[i + 6]!];
    const len = (b[i + 2]! << 8) | b[i + 3]!;
    if (len < 2) return null;
    i += 2 + len;
  }
  return null;
}

export async function setAvatar(u: SessionUser, bytes: Uint8Array): Promise<number | "type" | "too_big" | "too_many"> {
  if (!bytes.length || bytes.length > MAX_AVATAR) return "too_big";
  const size = jpegSize(bytes);
  if (!size || size[0] < 1 || size[1] < 1 || size[0] > MAX_SIDE || size[1] > MAX_SIDE) return "type";
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(727003, $1)", [u.id]); // the daily limit cannot be raced
    const n = await c.query<{ n: number }>("SELECT count(*)::int AS n FROM files WHERE owner_id = $1 AND kind = 'avatar' AND created_at > now() - interval '1 day'", [u.id]);
    if (n.rows[0].n >= 10) return "too_many" as const;
    const r = await c.query<{ id: string }>("INSERT INTO files (owner_id, kind, name, mime, size, data) VALUES ($1,'avatar','avatar.jpg','image/jpeg',$2,$3) RETURNING id",
      [u.id, bytes.length, Buffer.from(bytes)]);
    await c.query("UPDATE users SET avatar_file_id = $2 WHERE id = $1", [u.id, r.rows[0].id]);
    return Number(r.rows[0].id);
  });
}

export const removeAvatar = (u: SessionUser) => query("UPDATE users SET avatar_file_id = NULL WHERE id = $1", [u.id]);

/** A photo is visible to its owner, to the studio's managers and to the people who may message its owner. */
export async function readAvatar(u: SessionUser, of: number): Promise<Buffer | null> {
  if (of !== u.id && u.role !== "admin" && u.role !== "ceo" && !(await mayTalk(u, of))) return null;
  const r = await query<{ data: Buffer }>("SELECT f.data FROM users x JOIN files f ON f.id = x.avatar_file_id WHERE x.id = $1 AND f.kind = 'avatar'", [of]);
  return r.rows[0]?.data ?? null;
}
