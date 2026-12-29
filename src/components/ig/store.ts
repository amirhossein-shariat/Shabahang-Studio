"use client";
/* Browser side of the Instagram workspaces: data from /api/ig, commands sent one at a time (in order), and autosave. */
import { deepEscape, escapeHtml } from "@/lib/ig/safe";
import { today } from "@/lib/ig/model";
import type { IgClient } from "@/lib/ig/model";
import type { IgState } from "@/lib/ig/views";
import type { Command } from "@/lib/ig/actions";

export type Note = { id: number; text: string; link: string | null; sticky: boolean; read: boolean; wid: string | null; at: string };
export type SaveState = "" | "saving" | "saved" | "failed";
type Reply = { ok?: boolean; saved?: boolean; error?: string; toast?: string; created?: string; ask?: { t: string; link: string; dec: boolean }; client?: IgClient; clients?: IgClient[]; notes?: Note[] };

export const newState = (): IgState => { const t = today(); return { cid: "", tab: "sum", item: "", cy: t.jy, cm: t.jm, day: 0, filter: "all", ctab: "strategy", reqFor: "", trash: false, pop: null }; };

export class IgStore {
  clients: IgClient[] = [];
  notes: Note[] = [];
  S: IgState = newState();
  /** the unescaped text of the «notify the customer?» question, as the server sent it */
  popRaw = "";
  loaded = false;
  status: SaveState = "";
  /** data or view changed: the screen must be drawn again */
  onChange: () => void = () => {};
  /** only the save indicator / badges changed: the screen (and what is being typed in it) stays as it is */
  onStatus: () => void = () => {};
  onToast: (t: string) => void = () => {};
  onSignedOut: () => void = () => {};
  bind(on: { change: () => void; status: () => void; toast: (t: string) => void; signedOut: () => void }) {
    this.onChange = on.change; this.onStatus = on.status; this.onToast = on.toast; this.onSignedOut = on.signedOut;
  }
  private chain: Promise<unknown> = Promise.resolve();
  private typing = new Map<string, { wid: string; path: string; value: string; timer: ReturnType<typeof setTimeout> }>();

  private async http(body?: unknown): Promise<Reply> {
    try {
      const r = await fetch("/api/ig", body === undefined ? { credentials: "same-origin" } : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), credentials: "same-origin", keepalive: true });
      if (r.status === 401) this.onSignedOut();
      return { ...(await r.json().catch(() => ({}))), ...(r.ok ? {} : { ok: false }) } as Reply;
    } catch { return { ok: false, error: "network" }; }
  }
  /** Commands run strictly one after another, so a later edit can never be overtaken by an earlier one. */
  private queue<T>(fn: () => Promise<T>): Promise<T> {
    const next = this.chain.then(fn, fn);
    this.chain = next.catch(() => {});
    return next;
  }
  private put(client: IgClient) {
    const c = deepEscape(client), i = this.clients.findIndex((x) => x.id === c.id);
    if (i >= 0) this.clients[i] = c; else this.clients.push(c);
  }

  load = () => this.queue(async () => {
    const r = await this.http();
    if (r.ok) { this.clients = deepEscape(r.clients ?? []); this.notes = r.notes ?? []; this.loaded = true; this.onChange(); }
    return r;
  });

  send(wid: string, cmd: Command): Promise<Reply> {
    return this.queue(async () => {
      const quiet = cmd.a === "seen" || cmd.a === "sseen";
      if (!quiet) { this.status = "saving"; this.onStatus(); }
      const r = await this.http({ wid, cmd });
      if (r.client) this.put(r.client);
      if (!quiet) this.status = r.ok ? "saved" : "failed";
      if (r.ask) { this.popRaw = r.ask.t; this.S.pop = { t: escapeHtml(r.ask.t), link: r.ask.link, dec: r.ask.dec }; }
      if (r.toast) this.onToast(r.toast);
      else if (!r.ok && !quiet) this.onToast(r.error === "state" ? "وضعیت این مورد عوض شده است؛ صفحه به‌روز شد." : r.error === "limit" ? "به سقف مجاز رسیده‌اید." : "ذخیره نشد. اتصال را بررسی کنید.");
      // an autosave must not redraw the screen under the person's fingers
      if (r.ask || (!quiet && cmd.a !== "field") || (cmd.a === "field" && r.ok && r.toast)) this.onChange();
      else this.onStatus();
      return r;
    });
  }

  readNotes(id: number | "all") {
    this.notes = this.notes.map((n) => (id === "all" || n.id === id) && !n.sticky ? { ...n, read: true } : n);
    this.onChange();
    return this.queue(() => this.http({ read: id }));
  }

  /* ---------- autosave ---------- */
  type(wid: string, path: string, value: string) {
    const key = `${wid}|${path}`, old = this.typing.get(key);
    if (old) clearTimeout(old.timer);
    this.typing.set(key, { wid, path, value, timer: setTimeout(() => this.flushOne(key), 700) });
    if (this.status !== "saving") { this.status = "saving"; this.onStatus(); }
  }
  private flushOne(key: string) {
    const p = this.typing.get(key);
    if (!p) return;
    clearTimeout(p.timer);
    this.typing.delete(key);
    void this.send(p.wid, { a: "field", path: p.path, value: p.value }).then((r) => {
      // network trouble: keep the text and try again, unless something newer was typed meanwhile
      if (r.error === "network" && !this.typing.has(key)) this.typing.set(key, { ...p, timer: setTimeout(() => this.flushOne(key), 5000) });
    });
  }
  get unsaved() { return this.typing.size > 0; }
  flush(): Promise<unknown> {
    for (const key of [...this.typing.keys()]) this.flushOne(key);
    return this.chain;
  }
}
