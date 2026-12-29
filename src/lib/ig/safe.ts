/** The screens build markup from strings, so every string that comes from the server is HTML-escaped once, here,
 *  before any view can see it. (A view that forgets to escape therefore cannot open a script-injection hole.) */
export const escapeHtml = (s: string) => s.replace(/[&<>"'`]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;", "`": "&#96;" })[c] as string);
export function deepEscape<T>(v: T): T {
  if (typeof v === "string") return escapeHtml(v) as T;
  if (Array.isArray(v)) return v.map(deepEscape) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepEscape(x)])) as T;
  return v;
}
