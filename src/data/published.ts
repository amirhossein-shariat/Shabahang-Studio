/**
 * Content published from the CEO's «مدیریت صفحات». published.json is `{}` in the repository; the server's deploy script
 * writes the latest release there before building (see deploy/auto-update.sh and docs/memory/admin-panel.md).
 * A release is a PATCH over the texts in the code, so later code changes to untouched texts still come through.
 */
import raw from "./published.json";
import { merge } from "./patch";

type Release = { release?: number; date?: string; patch?: Record<string, unknown>; pages?: CustomPage[] };
export type CustomPage = { slug: string; title: { fa: string; en: string }; desc: { fa: string; en: string }; blocks: { h: { fa: string; en: string }; p: { fa: string; en: string } }[] };

const file = raw as unknown as Release;
export const RELEASE = file.release ?? 0;
export const RELEASE_DATE = file.date ?? "";
export const CUSTOM_PAGES: CustomPage[] = file.pages ?? [];
/** true when the published content differs from the code for this key */
export const isPublished = (key: string) => !!file.patch && key in file.patch;
export const published = <T>(key: string, base: T): T => (isPublished(key) ? (merge(base, file.patch![key]) as T) : base);
