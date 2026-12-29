/* Storage and publishing for «مدیریت صفحات» (CEO only, checked in the route). The public site is rebuilt by
   deploy/auto-update.sh when a new release appears. */
import { query, tx } from "./db.ts";
import { audit } from "./audit.ts";
import type { SessionUser } from "./auth.ts";
import { BASE_DATA, buildContentModel, type SiteData, type Source } from "@/data/content-model";
import { RELEASE } from "@/data/published";
import { diff, merge, same } from "@/data/patch";
import { applyContent, customPages, BadContent, type CustomEntry } from "@/lib/publish";

export type Work = { sources: Record<string, Source>; custom: CustomEntry[] };
type Release = { id: string; at: Date; patch: Record<string, unknown>; custom: CustomEntry[] };

const latest = async () => (await query<Release>("SELECT id, at, patch, custom FROM content_releases ORDER BY id DESC LIMIT 1")).rows[0];
const dataOf = (patch: Record<string, unknown> | undefined) =>
  Object.fromEntries(Object.entries(BASE_DATA).map(([k, v]) => [k, patch && k in patch ? merge(v, patch[k]) : v])) as unknown as SiteData;

export async function contentState() {
  const [rel, draft, versions] = await Promise.all([
    latest(),
    query<{ data: Work }>("SELECT data FROM content_draft WHERE id = 1"),
    query<{ id: string; at: Date; note: string; changes: number }>("SELECT id, at, note, changes FROM content_versions ORDER BY id DESC LIMIT 30"),
  ]);
  return {
    model: buildContentModel(dataOf(rel?.patch)), custom: rel?.custom ?? [], draft: draft.rows[0]?.data ?? null,
    versions: versions.rows.map((v) => ({ id: Number(v.id), at: v.at, note: v.note, changes: v.changes })),
    release: rel ? { id: Number(rel.id), at: rel.at } : null, live: RELEASE,
  };
}

const workOk = (w: unknown): w is Work => !!w && typeof w === "object" && !!(w as Work).sources && typeof (w as Work).sources === "object" && Array.isArray((w as Work).custom);

export async function saveDraft(w: unknown) {
  if (!workOk(w)) return false;
  await query("INSERT INTO content_draft (id, data) VALUES (1, $1) ON CONFLICT (id) DO UPDATE SET data = $1, updated_at = now()", [JSON.stringify(w)]);
  return true;
}

export async function saveVersion(u: SessionUser, ip: string, note: unknown, changes: unknown, data: unknown) {
  if (!workOk(data) || typeof note !== "string" || !note.trim()) return false;
  await tx(async (c) => {
    await c.query("INSERT INTO content_versions (actor_id, note, changes, data) VALUES ($1,$2,$3,$4)", [u.id, note.slice(0, 120), Math.max(0, Math.min(100000, Number(changes) || 0)), JSON.stringify(data)]);
    await audit({ actorId: u.id, action: "صفحه‌ها: ذخیره‌ی نسخه", target: "content", ip }, c);
  });
  return true;
}

export const version = async (id: number) => (await query<{ data: Work }>("SELECT data FROM content_versions WHERE id = $1", [id])).rows[0]?.data;

/** Turns the saved draft into a release. Returns the release number, or why nothing was published. */
export async function publish(u: SessionUser, ip: string): Promise<{ release: number } | { error: string }> {
  return tx(async (c) => {
    await c.query("SELECT pg_advisory_xact_lock(727006, 0)");
    const rel = (await c.query<Release>("SELECT id, at, patch, custom FROM content_releases ORDER BY id DESC LIMIT 1")).rows[0];
    const draft = (await c.query<{ data: Work }>("SELECT data FROM content_draft WHERE id = 1 FOR UPDATE")).rows[0]?.data;
    if (!draft) return { error: "تغییری برای انتشار نیست." };
    const current = dataOf(rel?.patch), before = buildContentModel(current);
    let next: SiteData, pages;
    try {
      next = applyContent({ ...before.sources, ...draft.sources }, current);
      pages = customPages(draft.custom);
    } catch (e) {
      if (e instanceof BadContent) return { error: e.message };
      return { error: "ساختار پیش‌نویس نامعتبر است." };
    }
    const patch: Record<string, unknown> = {};
    for (const k of Object.keys(BASE_DATA) as (keyof SiteData)[]) { const d = diff(BASE_DATA[k], next[k]); if (d !== undefined) patch[k] = d; }
    const custom = draft.custom.filter((x) => !x.removed);
    if (same(patch, rel?.patch ?? {}) && same(custom, rel?.custom ?? [])) return { error: "تغییری برای انتشار نیست." };
    const r = await c.query<{ id: string }>("INSERT INTO content_releases (actor_id, patch, pages, custom) VALUES ($1,$2,$3,$4) RETURNING id", [u.id, JSON.stringify(patch), JSON.stringify(pages), JSON.stringify(custom)]);
    const id = Number(r.rows[0].id);
    // what was on the site before is kept as a version, so it can always be brought back
    await c.query("INSERT INTO content_versions (actor_id, note, changes, data) VALUES ($1,$2,0,$3)", [u.id, `پیش از انتشار شماره‌ی ${id}`, JSON.stringify({ sources: before.sources, custom: rel?.custom ?? [] })]);
    await c.query("DELETE FROM content_draft WHERE id = 1");
    await audit({ actorId: u.id, action: "صفحه‌ها: انتشار روی سایت", target: `release:${id}`, ip }, c);
    return { release: id };
  });
}
