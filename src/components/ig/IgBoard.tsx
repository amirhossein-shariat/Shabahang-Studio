"use client";

import { useEffect, useRef } from "react";
import { igStaffDash, igClients, igClientView, igAwaitCard, igDashBoxes, igPopup, igPack, igBindTabs, type IgCtx } from "@/lib/ig/views";
import { keyOf, parseKey, markSeen, markSeenS, itemOf, today, nf, type IgClient } from "@/lib/ig/model";
import type { Command } from "@/lib/ig/actions";
import type { IgStore } from "./store";

export type IgView = "home" | "clients" | "ig";
type El = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/* Half-written boxes that are only sent with a button (a note, a reason, a new title) survive re-renders and reloads. */
const DRAFT = "[data-ignew],[data-igfb],[data-igreq],[data-ignote],[data-igpopnote]";
const draftKey = (uid: number, c: IgStore, el: HTMLElement) => `igd:${uid}:${c.S.cid}:${c.S.item}:${el.dataset.ignew ?? el.dataset.igfb ?? el.dataset.ignote ?? (el.hasAttribute("data-igreq") ? "req" : "pop")}`;
const drafts = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

export default function IgBoard({ store, view, role, userId, version, onView }: { store: IgStore; view: IgView; role: "staff" | "client"; userId: number; version: number; onView: (v: IgView) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const shown = useRef("");

  // draw
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const S = store.S, c: IgCtx = { D: { clients: store.clients }, role, S };
    let html: string;
    if (role === "staff") html = (view === "home" ? igStaffDash(c) : igClients(c)) + igPopup(c);
    else if (view === "ig") html = igClientView(c);
    else {
      const p = igPack(c);
      html = `<h2 class="mb-4 text-2xl font-black">پیشخوان</h2>${p ? `<div class="mb-5 rounded-2xl border border-white/[0.15] bg-[#161b4a]/35 p-5"><p class="font-black">${p.title}</p><p class="mt-1 text-sm text-muted">${nf.format(p.left)} روز تا پایان قرارداد</p></div>` : ""}${igAwaitCard(c)}${igDashBoxes(c)}`;
    }
    const where = `${view}|${S.cid}|${S.tab}|${S.ctab}|${role === "staff" ? S.item : ""}`;
    root.classList.toggle("pn-view", where !== shown.current); // entrance animation only on navigation
    shown.current = where;
    const focused = document.activeElement instanceof HTMLElement && root.contains(document.activeElement) ? document.activeElement.getAttribute("data-igp") : null;
    root.innerHTML = html;
    root.querySelectorAll<El>(DRAFT).forEach((el) => { const v = drafts.get(draftKey(userId, store, el)); if (v !== null && el.tagName !== "SELECT") el.value = v; });
    if (focused) root.querySelector<El>(`[data-igp="${CSS.escape(focused)}"]`)?.focus({ preventScroll: true });
    igBindTabs(root);
    // what the person is looking at now counts as seen
    const cl = current(store, role);
    if (cl) {
      const copy = structuredClone(cl);
      if (role === "client" && view === "ig" && ["cal", "rep", "strategy", "reply"].includes(tabOf(store, cl))) {
        markSeen(copy, tabOf(store, cl));
        if (JSON.stringify(copy) !== JSON.stringify(cl)) void store.send(cl.id, { a: "seen", k: tabOf(store, cl) });
      }
      if (role === "staff" && view === "clients" && S.cid) {
        markSeenS(copy, S.tab);
        const it = S.item ? itemOf(copy, S.item) : undefined;
        if (it) it.ss = true;
        if (JSON.stringify(copy) !== JSON.stringify(cl)) void store.send(cl.id, { a: "sseen", k: S.tab, id: S.item || undefined });
      }
    }
  }, [store, view, role, userId, version]);

  // listen
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const S = store.S;
    const redraw = () => store.onChange();
    const val = (sel: string) => root.querySelector<El>(sel)?.value.trim() ?? "";
    const forget = (sels: string[]) => sels.forEach((s) => root.querySelectorAll<El>(s).forEach((el) => { drafts.set(draftKey(userId, store, el), ""); el.value = ""; }));

    async function server(cmd: Command, fields: string[] = []) {
      const cl = current(store, role);
      if (!cl) return;
      const keys = fields.flatMap((s) => [...root!.querySelectorAll<El>(s)].map((el) => draftKey(userId, store, el)));
      const r = await store.send(cl.id, cmd);
      if (r.ok && r.saved) { keys.forEach((k) => drafts.set(k, "")); forget(fields); }
      if (r.created) { S.item = r.created; S.ed = true; }
      redraw();
    }

    async function act(el: HTMLElement) {
      const a = el.dataset.act ?? "", id = el.dataset.id ?? "";
      if (!a.startsWith("ig")) return;
      if (store.unsaved) await store.flush();
      switch (a) {
        case "igopen": S.ed = false; S.cid = el.dataset.cid || store.clients[0]?.id || ""; S.item = id; S.tab = el.dataset.tab ?? "sum"; onView("clients"); return redraw();
        case "igback": S.cid = ""; S.item = ""; return redraw();
        case "igtab": S.tab = id; S.item = ""; S.day = 0; return redraw();
        case "igctab": S.ctab = id; S.item = ""; S.day = 0; S.reqFor = ""; return redraw();
        case "igcal": { let m = S.cm + Number(el.dataset.d), y = S.cy; if (m > 12) { m = 1; y++; } if (m < 1) { m = 12; y--; } S.cm = m; S.cy = y; S.day = 0; S.item = ""; return redraw(); }
        case "igday": S.day = S.day === Number(el.dataset.d) ? 0 : Number(el.dataset.d); S.item = ""; S.reqFor = ""; return redraw();
        case "igedit": S.ed = !S.ed; return redraw();
        case "igitem": S.ed = false; S.item = id; window.scrollTo(0, 0); return redraw();
        case "igitemback": S.ed = false; S.item = ""; S.reqFor = ""; return redraw();
        case "igcopen": { const x = store.clients[0]?.items.find((i) => i.id === id); if (x) { const p = parseKey(x.date); S.cy = p.y; S.cm = p.m; S.day = p.d; } S.item = id; S.ctab = "cal"; onView("ig"); return redraw(); }
        case "igjump": { S.ctab = el.dataset.tab ?? "strategy"; S.item = ""; if (S.ctab === "cal") { const j = today(); S.cy = j.jy; S.cm = j.jm; S.day = j.jd; } onView("ig"); return redraw(); }
        case "igfilter": S.filter = id; return redraw();
        case "igtrash": S.trash = !S.trash; return redraw();
        case "igacc": { // one shutter open at a time, without re-drawing
          const open = S.item !== id; S.item = open ? id : ""; if (!open) S.reqFor = "";
          root!.querySelectorAll<HTMLElement>("[data-act=igacc]").forEach((b) => { const on = open && b.dataset.id === id; b.setAttribute("aria-expanded", String(on)); const pn = root!.querySelector<HTMLElement>(`#acc-${CSS.escape(b.dataset.id ?? "")}`); pn?.toggleAttribute("data-open", on); pn?.toggleAttribute("inert", !on); b.lastElementChild?.classList.toggle("rotate-45", on); b.parentElement?.classList.toggle("border-gold/50", on); b.parentElement?.classList.toggle("border-white/10", !on); });
          return;
        }
        case "igreq": S.reqFor = id; return redraw();
        case "igreqcancel": S.reqFor = ""; return redraw();
        case "igreqsend": return server({ a, id, f: { note: val("[data-igreq]") } }, ["[data-igreq]"]).then(() => { S.reqFor = ""; });
        case "igsgok": case "igsgno": case "igrepok": case "igrepno": {
          const key = `${a.startsWith("igsg") ? "sg" : "rp"}:${el.dataset.i}`;
          if (a.endsWith("no") && S.reqFor !== key) { S.reqFor = key; return redraw(); }
          const sel = `[data-igfb="${key}"]`, fb = val(sel);
          if (!a.endsWith("no") || fb) S.reqFor = "";
          return server({ a, i: Number(el.dataset.i), f: { fb } }, [sel]);
        }
        case "igadd": return server({ a, f: { kind: val("[data-ignew=kind]"), title: val("[data-ignew=title]"), date: keyOf(S.cy, S.cm, S.day) } }, ["[data-ignew=title]"]);
        case "igpublish": return server({ a, id, f: { url: val("[data-ignew=url]") } }, ["[data-ignew=url]"]);
        case "igveradd": return server({ a, id, f: { ver: val("[data-ignew=ver]") } }, ["[data-ignew=ver]"]);
        case "igfladd": return server({ a, id, f: { name: val("[data-ignew=flname]"), url: val("[data-ignew=flurl]") } }, ["[data-ignew=flname]", "[data-ignew=flurl]"]);
        case "ignoteadd": return server({ a, id, f: { note: val(`[data-ignote="${id}"]`) } }, [`[data-ignote="${id}"]`]);
        case "ignotedel": return server({ a, id, f: { nid: el.dataset.nid } });
        case "igckadd": return server({ a, f: { title: val("[data-ignew=ck]") } }, ["[data-ignew=ck]"]);
        case "igrepdel": return server({ a, i: Number(id) });
        case "igpopsend": {
          const p = S.pop; if (!p) return;
          const sticky = p.dec && root!.querySelector<HTMLInputElement>("[name=igpopk]:checked")?.value === "sticky";
          const note = val("[data-igpopnote]"), t = store.popRaw;
          S.pop = null; forget(["[data-igpopnote]"]);
          return server({ a: "notify", f: { t, link: p.link, note, sticky } });
        }
        case "igpopskip": S.pop = null; forget(["[data-igpopnote]"]); store.onToast("اعلانی ارسال نشد."); return redraw();
        default: return server({ a, id: id || S.item || undefined, i: el.dataset.i === undefined ? undefined : Number(el.dataset.i), k: el.dataset.k, d: el.dataset.d === undefined ? undefined : Number(el.dataset.d), to: el.dataset.to === undefined ? undefined : Number(el.dataset.to) });
      }
    }

    let busy = false;
    const onClick = (e: Event) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("[data-act]");
      if (!el || !root.contains(el) || busy) return;
      busy = true; // a double click must not add or send twice
      void act(el).finally(() => { busy = false; });
    };
    const onEdit = (e: Event) => {
      const el = e.target as El;
      if (el.matches(DRAFT)) { if (el.tagName !== "SELECT") drafts.set(draftKey(userId, store, el), el.value); return; }
      const path = el.dataset.igp, cl = current(store, role);
      if (!path || !cl) return;
      const [k, , b] = path.split(":");
      const check = el instanceof HTMLInputElement && el.type === "checkbox";
      const dated = k === "date" || (k === "sh" && b === "date");
      const sum = k === "sg" && (path.includes(":pil:") && path.endsWith(":p") || path.includes(":rh:"));
      if (check || dated || sum) { // saved when the choice is made, then re-drawn (totals, codes, progress)
        if (e.type !== "change") return;
        void store.flush().then(() => server({ a: "field", path, value: check ? (el as HTMLInputElement).checked : el.value }));
      } else if (e.type === "input") store.type(cl.id, path, el.value);
      else void store.flush();
    };
    const leave = () => { void store.flush(); };
    root.addEventListener("click", onClick);
    root.addEventListener("input", onEdit);
    root.addEventListener("change", onEdit);
    window.addEventListener("pagehide", leave);
    return () => { leave(); root.removeEventListener("click", onClick); root.removeEventListener("input", onEdit); root.removeEventListener("change", onEdit); window.removeEventListener("pagehide", leave); };
  }, [store, role, userId, onView]);

  return <div ref={ref} data-panel-root />;
}

function current(store: IgStore, role: "staff" | "client"): IgClient | undefined {
  return role === "client" ? store.clients[0] : store.clients.find((x) => x.id === store.S.cid);
}
function tabOf(store: IgStore, cl: IgClient): string {
  const t = store.S.ctab;
  return t === "setup" && !cl.ob.enabled ? "strategy" : t;
}
