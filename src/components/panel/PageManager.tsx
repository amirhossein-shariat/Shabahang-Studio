"use client";
/* «مدیریت صفحات»: the approved demo editor, stored and published through /api/content. */
import { useEffect, useRef, useState } from "react";
import { mountPages, type CmsState } from "@/lib/demo/pages";

async function api(body?: unknown, query = "") {
  try {
    const r = await fetch("/api/content" + query, body === undefined ? { credentials: "same-origin" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin" });
    return { ...(await r.json().catch(() => ({}))), ok: r.ok };
  } catch { return { ok: false }; }
}

export default function PageManager() {
  const host = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let off: (() => void) | undefined, gone = false;
    void api().then((state) => {
      if (gone || !host.current) return;
      if (!state.ok) return setFailed(true);
      off = mountPages(host.current, { state: state as unknown as CmsState, api, siteHref: (path) => `/fa/${path}` });
    });
    return () => { gone = true; off?.(); };
  }, []);
  return <>{failed && <p className="text-muted">بارگذاری نشد؛ صفحه را تازه کنید.</p>}<div ref={host} /></>;
}
