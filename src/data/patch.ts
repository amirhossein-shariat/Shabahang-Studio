/** The smallest description of "what changed" between two content trees, and how to apply it. */
type Obj = Record<string, unknown>;
const isObj = (x: unknown): x is Obj => !!x && typeof x === "object" && !Array.isArray(x);
const ids = (a: unknown[]) => a.every((x) => isObj(x) && typeof x.id === "string") ? a.map((x) => (x as Obj).id).join("|") : null;

export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((x, i) => same(x, b[i]));
  if (isObj(a) && isObj(b)) return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((k) => same(a[k], b[k]));
  return false;
}
/** undefined = no change. Objects are compared key by key, lists of fixed things (with ids, same order) item by item, other lists as a whole. */
export function diff(base: unknown, next: unknown): unknown {
  if (same(base, next)) return undefined;
  if (isObj(base) && isObj(next)) {
    const out: Obj = {};
    for (const k of new Set([...Object.keys(base), ...Object.keys(next)])) if (!same(base[k], next[k])) out[k] = next[k] === undefined ? null : diff(base[k], next[k]);
    return out;
  }
  if (Array.isArray(base) && Array.isArray(next) && base.length && ids(base) !== null && ids(base) === ids(next)) {
    const by: Obj = {};
    base.forEach((b, i) => { const d = diff(b, next[i]); if (d !== undefined) by[(b as Obj).id as string] = d; });
    return { $byId: by };
  }
  return next;
}
export function merge(base: unknown, patch: unknown): unknown {
  if (patch === undefined) return base;
  if (isObj(patch) && isObj(patch.$byId) && Array.isArray(base)) return base.map((b) => (isObj(b) ? merge(b, (patch.$byId as Obj)[b.id as string]) : b));
  if (isObj(patch) && isObj(base)) {
    const out: Obj = { ...base };
    for (const [k, v] of Object.entries(patch)) { if (v === null) delete out[k]; else out[k] = merge(base[k], v); }
    return out;
  }
  return patch;
}
