import { latinDigits } from "./codes.ts";

/** An Iranian mobile in any usual spelling becomes 09xxxxxxxxx; other countries need the + form. Null if neither. */
export function cleanPhone(v: unknown): string | null {
  if (typeof v !== "string" || v.length > 30) return null;
  const s = latinDigits(v).replace(/[\s\-()\u200c\u200e\u200f]/g, "");
  const ir = /^(?:\+98|0098|98|0)?(9\d{9})$/.exec(s);
  if (ir) return "0" + ir[1];
  return /^\+(?!98)[1-9]\d{7,14}$/.test(s) ? s : null;
}
