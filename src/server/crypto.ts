import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";
import { env } from "./env.ts";

/* ---------- passwords: scrypt (OWASP-approved: N=2^16, r=8, p=2), parameters stored with the hash so they can be raised later ---------- */
const N = 1 << 16, R = 8, P = 2, KEYLEN = 32;
/** Password hashing is deliberately heavy (64 MB, ~100 ms). To stop a flood of logins from exhausting memory/CPU, at most 3 run at once and at most 30 wait; beyond that we answer "busy" (HTTP 503). */
const MAX_PARALLEL = 3, MAX_WAITING = 30;
let running = 0;
const waiting: (() => void)[] = [];
export class Busy extends Error { constructor() { super("busy"); } }
async function slot<T>(fn: () => Promise<T>): Promise<T> {
  if (running >= MAX_PARALLEL) {
    if (waiting.length >= MAX_WAITING) throw new Busy();
    await new Promise<void>((go) => waiting.push(go));
  } else running++;
  try { return await fn(); } finally { const next = waiting.shift(); if (next) next(); else running--; }
}
const scrypt = (pw: string, salt: Buffer, n: number, r: number, p: number) =>
  slot(() => new Promise<Buffer>((res, rej) => scryptCb(pw, salt, KEYLEN, { N: n, r, p, maxmem: 256 * 1024 * 1024 } as ScryptOptions, (e, k) => (e ? rej(e) : res(k)))));

export async function hashPassword(pw: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(pw.normalize("NFKC"), salt, N, R, P);
  return `scrypt$${N}$${R}$${P}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(pw: string, stored: string): Promise<boolean> {
  const [alg, n, r, p, salt, key] = stored.split("$");
  if (alg !== "scrypt" || !key) return false;
  const want = Buffer.from(key, "base64");
  const got = await scrypt(pw.normalize("NFKC"), Buffer.from(salt, "base64"), Number(n), Number(r), Number(p));
  return got.length === want.length && timingSafeEqual(got, want);
}

/** Verify against a throwaway hash so "unknown user" costs the same time as "wrong password". */
let dummy: Promise<string> | null = null;
export async function burnPasswordTime(pw: string) {
  dummy ??= hashPassword("dummy-password-for-timing");
  await verifyPassword(pw, await dummy);
}

/* ---------- tokens ---------- */
export const newToken = () => randomBytes(32).toString("base64url");
export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/* ---------- secrets at rest: AES-256-GCM with a key derived from APP_SECRET ---------- */
const key = () => createHmac("sha256", env().appSecret).update("shabahang:secrets:v1").digest();
export function seal(plain: string): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return `v1.${iv.toString("base64")}.${c.getAuthTag().toString("base64")}.${enc.toString("base64")}`;
}
export function unseal(sealed: string): string {
  const [v, iv, tag, enc] = sealed.split(".");
  if (v !== "v1") throw new Error("bad sealed value");
  const d = createDecipheriv("aes-256-gcm", key(), Buffer.from(iv, "base64"));
  d.setAuthTag(Buffer.from(tag, "base64"));
  return Buffer.concat([d.update(Buffer.from(enc, "base64")), d.final()]).toString("utf8");
}

/* ---------- TOTP (RFC 6238, SHA-1, 6 digits, 30 s) for authenticator apps. No SMS involved. ---------- */
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export function base32(buf: Buffer): string {
  let bits = 0, v = 0, out = "";
  for (const b of buf) { v = (v << 8) | b; bits += 8; while (bits >= 5) { out += B32[(v >>> (bits - 5)) & 31]; bits -= 5; } }
  if (bits > 0) out += B32[(v << (5 - bits)) & 31];
  return out;
}
export function unbase32(s: string): Buffer {
  let bits = 0, v = 0; const out: number[] = [];
  for (const ch of s.replace(/=+$/, "").toUpperCase()) { const i = B32.indexOf(ch); if (i < 0) continue; v = (v << 5) | i; bits += 5; if (bits >= 8) { out.push((v >>> (bits - 8)) & 255); bits -= 8; } }
  return Buffer.from(out);
}
export const newTotpSecret = () => base32(randomBytes(20));
export function totpAt(secretB32: string, step: number): string {
  const msg = Buffer.alloc(8); msg.writeBigUInt64BE(BigInt(step));
  const h = createHmac("sha1", unbase32(secretB32)).update(msg).digest();
  const o = h[h.length - 1] & 15;
  const code = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(code % 1_000_000).padStart(6, "0");
}
/** Returns the accepted step (for replay protection) or null. Accepts the previous/next 30 s window for clock drift. */
export function checkTotp(secretB32: string, code: string, lastStep: number | null, now = Date.now()): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const cur = Math.floor(now / 30_000);
  for (const s of [cur, cur - 1, cur + 1]) {
    if (lastStep !== null && s <= lastStep) continue;
    const want = Buffer.from(totpAt(secretB32, s)), got = Buffer.from(code);
    if (timingSafeEqual(want, got)) return s;
  }
  return null;
}
export const otpauthUrl = (secret: string, account: string) => `otpauth://totp/${encodeURIComponent("Shabahang Studio")}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent("Shabahang Studio")}&algorithm=SHA1&digits=6&period=30`;
