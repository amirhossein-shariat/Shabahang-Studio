"use client";
/* «پیام‌ها»: threads and bubbles. The CEO also sees customer ↔ executor threads, read-only. */
import { useCallback, useEffect, useRef, useState } from "react";
import { card, input, nf, faWhen, call, draft, upload, Avatar, Badge, Empty, Head, Icon } from "./ui";

export type Contact = { id: number; name: string; role: "client" | "staff" | "admin" | "ceo"; unread: number; last: string | null; avatar: number | null; online: boolean };
type ChatMsg = { id: number; from: number; body: string; at: string; seen: boolean; file: { id: number; name: string; mime: string } | null };
type Watched = { a: number; aName: string; b: number; bName: string };
type Reply = { contacts: Contact[]; messages: ChatMsg[]; watched: Watched[] };

const ROLE_FA = { client: "کارفرما", staff: "مجری", admin: "ادمین", ceo: "مدیرعامل" } as const;
const ROLE_CLS = { client: "text-muted", staff: "text-[#b8aeff]", admin: "text-[#b8aeff]", ceo: "text-gold" } as const;
const Who = ({ name, role }: { name: string; role: Contact["role"] }) => (<span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1"><span className="font-bold">{name}</span><span className={"rounded-full border border-current px-2 text-[10px] " + ROLE_CLS[role]}>{ROLE_FA[role]}</span></span>);

/** The CEO's oversight covers customer ↔ executor threads; both sides are told so. */
const watchable = (me: Contact["role"], other: Contact["role"]) => (me === "client" && (other === "staff" || other === "admin")) || (other === "client" && (me === "staff" || me === "admin"));

/** Web and Telegram links become tappable; everything else stays plain text. */
const Body = ({ text }: { text: string }) => (<p className="whitespace-pre-wrap break-words" dir="auto">{text.split(/(https?:\/\/[^\s]+)/g).map((s, i) => (i % 2 ? <a key={i} href={s} target="_blank" rel="noreferrer noopener" className="break-all text-gold underline" dir="ltr">{s}</a> : s))}</p>);

/** Pictures show in the bubble, voice notes play there, other files download. */
const Attachment = ({ file }: { file: NonNullable<ChatMsg["file"]> }) => {
  const src = `/api/files/${file.id}`;
  if (file.mime.startsWith("audio/")) return <audio controls preload="metadata" src={src} className="mt-1 h-10 w-56 max-w-full" />;
  if (file.mime.startsWith("image/")) return (
    <a href={src} target="_blank" rel="noreferrer">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={file.name} className="mt-1 max-h-56 rounded-xl" />
    </a>
  );
  return <a href={src} className="mt-1 block text-xs text-gold-light">📎 {file.name}</a>;
};

/** One grey tick = sent, two green ticks = seen by the other side. */
const Ticks = ({ seen }: { seen: boolean }) => (
  <span className={"inline-flex shrink-0 items-center " + (seen ? "text-emerald-400" : "text-white/45")} aria-label={seen ? "دیده شد" : "ارسال شد"} title={seen ? "دیده شد" : "ارسال شد"}>
    <svg viewBox="0 0 22 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="h-3 w-[18px]" aria-hidden="true">{seen ? <><path d="m1 6.5 4 4L13 1.5" /><path d="m9 9.5 1 1 11-9" /></> : <path d="m5 6.5 4 4 8-9" />}</svg>
  </span>
);

export default function Messages({ userId, role, onContacts, startWith }: { userId: number; role: Contact["role"]; onContacts: (c: Contact[]) => void; startWith: number }) {
  const ceo = role === "ceo";
  const [tab, setTab] = useState<"staff" | "client" | "watch">(ceo && !startWith ? "client" : "staff");
  const [contacts, setContacts] = useState<Contact[] | null>(null);
  const [watched, setWatched] = useState<Watched[]>([]);
  const [sel, setSel] = useState(startWith);
  const [pair, setPair] = useState<Watched | null>(null);
  const [msgs, setMsgs] = useState<ChatMsg[]>([]);
  const watch = ceo && tab === "watch";

  const list = (contacts ?? []).filter((c) => !ceo || (tab === "client" ? c.role === "client" : c.role !== "client"));
  const cur = list.find((c) => c.id === sel) ?? (ceo && sel ? undefined : list[0]) ?? list[0];
  const curId = watch ? 0 : cur?.id ?? 0;

  const url = watch ? `/api/messages?watch=1${pair ? `&a=${pair.a}&b=${pair.b}` : ""}` : `/api/messages${curId ? `?with=${curId}` : ""}`;
  const request = useRef(0);
  const load = useCallback(async () => {
    const mine = ++request.current;
    const r = await call<Reply>(url);
    if (!r.ok || mine !== request.current) return; // a slower answer for another thread is ignored
    if (r.watched) setWatched(r.watched); else { setContacts(r.contacts); onContacts(r.contacts); }
    setMsgs(r.messages);
  }, [url, onContacts]);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const poll = setInterval(() => { if (document.visibilityState === "visible") void load(); }, 6000);
    return () => { clearTimeout(first); clearInterval(poll); };
  }, [load]);

  const box = useRef<HTMLDivElement>(null);
  const lastId = msgs.at(-1)?.id ?? 0;
  useEffect(() => { const el = box.current; if (el) el.scrollTop = el.scrollHeight; }, [lastId, curId, pair]);

  const sub = ceo ? (tab === "staff" ? "گفت‌وگوهای شما با مجریان" : tab === "client" ? "پیام‌های شما با کارفرمایان" : "همه گفت‌وگوهای مجریان و کارفرمایان (فقط خواندنی)") : undefined;
  const pick = (fn: () => void) => { setMsgs([]); fn(); };
  const thread = watch ? !!pair : !!cur;

  return (
    <section className="pn-view">
      <Head title="پیام‌ها" sub={sub} />
      {ceo && (
        <div className="mb-4 !grid gap-1 rounded-2xl border border-white/10 bg-black/20 p-1 sm:!grid-cols-3">
          {([["staff", "گفت‌وگو با مجریان"], ["client", "گفت‌وگو با کارفرمایان"], ["watch", "نظارت: مجریان و کارفرمایان"]] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={tab === k} onClick={() => pick(() => { setTab(k); setSel(0); setPair(null); })} className={"rounded-xl px-3 py-2 text-sm font-bold " + (tab === k ? "bg-gold/15 text-gold-light" : "text-muted")}>{l}</button>)}
        </div>
      )}
      {contacts === null && !watch ? <p className="text-muted">…</p> : (watch ? watched.length === 0 : list.length === 0) ? <Empty>گفت‌وگویی وجود ندارد.</Empty> : (
        <div className="grid gap-5 md:grid-cols-[17rem_minmax(0,1fr)]">
          <div className="flex max-h-56 flex-col gap-2 overflow-y-auto md:max-h-[32rem]">
            {watch ? watched.map((w) => <button key={`${w.a}-${w.b}`} type="button" onClick={() => pick(() => setPair(w))} className={"rounded-xl border px-4 py-3 text-start text-sm " + (pair?.a === w.a && pair?.b === w.b ? "border-gold/60 bg-gold/10" : "border-white/10")}>{w.aName} ⟷ {w.bName}</button>)
              : list.map((c) => <button key={c.id} type="button" onClick={() => pick(() => setSel(c.id))} className={"flex w-full shrink-0 items-center justify-between gap-2 rounded-xl border px-4 py-3 text-start text-sm " + (c.id === curId ? "border-gold/60 bg-gold/10" : "border-white/10")}><span className="flex min-w-0 items-center gap-3"><Avatar id={c.id} name={c.name} photo={c.avatar} online={c.online} size="h-10 w-10 text-sm" /><Who name={c.name} role={c.role} /></span><Badge n={c.id === curId ? 0 : c.unread} /></button>)}
          </div>
          {!thread ? <Empty>یک گفت‌وگو را انتخاب کنید.</Empty> : (
            <div className={card + " flex min-h-[15rem] flex-col md:min-h-[24rem]"}>
              <div className="mb-3 flex flex-wrap items-center gap-2 border-b border-white/10 pb-3 text-sm">{watch && pair ? <><Who name={pair.aName} role="client" /> ⟷ <Who name={pair.bName} role="staff" /></> : cur && <><Avatar id={cur.id} name={cur.name} photo={cur.avatar} online={cur.online} size="h-10 w-10 text-sm" /><span className="flex flex-col gap-0.5"><Who name={cur.name} role={cur.role} /><span className={"text-[11px] " + (cur.online ? "text-emerald-400" : "text-muted")}>{cur.online ? "آنلاین" : "آفلاین"}</span></span></>}</div>
              <div ref={box} className="max-h-[50svh] flex-1 space-y-2 overflow-y-auto">
                {msgs.length === 0 && <p className="py-8 text-center text-sm text-muted">هنوز پیامی نیست.</p>}
                {msgs.map((m) => {
                  const mine = watch ? m.from === pair?.a : m.from === userId;
                  return (
                    <div key={m.id} className={"flex " + (mine ? "justify-start" : "justify-end")}>
                      <div className={"max-w-[82%] rounded-2xl px-4 py-2 text-sm " + (mine && !watch ? "border border-gold/30 bg-gold/15" : "border border-white/10 bg-white/[0.06]")}>
                        <Body text={m.body} />
                        {m.file && <Attachment file={m.file} />}
                        <p className="mt-1 flex items-center gap-1.5 text-[10px] text-muted">{faWhen(m.at)}{mine && !watch && <Ticks seen={m.seen} />}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
              {watch ? <p className="mt-4 rounded-xl border border-white/10 p-3 text-center text-xs text-muted">این گفت‌وگو فقط برای نظارت است.</p> : cur && (<>
                <Composer key={cur.id} k={`msg:${userId}:${cur.id}`} to={cur.id} sent={load} />
                {watchable(role, cur.role) && <p className="mt-1 text-[11px] text-muted">مدیرعامل هم برای پیگیری کیفیت می‌تواند این گفت‌وگو را ببیند.</p>}
              </>)}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

const why = (e?: string) => (e === "too_many_requests" ? "کمی صبر کنید و دوباره بفرستید." : "ارسال نشد؛ دوباره امتحان کنید.");

function Composer({ k, to, sent }: { k: string; to: number; sent: () => Promise<void> }) {
  const [t, set] = useState(() => draft.get(k));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [seconds, setSeconds] = useState(-1); // -1 = not recording
  const rec = useRef<MediaRecorder | null>(null);
  const keep = useRef(false);

  async function send() {
    const body = t.trim();
    if (!body || busy) return;
    setBusy(true); setError("");
    const r = await call("/api/messages", { to, body });
    setBusy(false);
    if (r.ok) { set(""); draft.set(k, ""); await sent(); }
    else setError(why(r.error) + " متن شما نگه داشته شده است.");
  }
  async function sendFile(blob: Blob, name: string, kind: "attach" | "voice") {
    setBusy(true); setError("");
    const f = await upload(blob, name, kind);
    if ("error" in f) setError(f.error);
    else { const r = await call("/api/messages", { to, file: f.id }); if (r.ok) await sent(); else setError(why(r.error)); }
    setBusy(false);
  }
  async function record() {
    setError("");
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") return setError("این مرورگر ضبط صدا را پشتیبانی نمی‌کند.");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const parts: Blob[] = [];
      const m = new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      m.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
      m.onstop = () => {
        stream.getTracks().forEach((x) => x.stop());
        setSeconds(-1);
        if (keep.current && parts.length) void sendFile(new Blob(parts, { type: m.mimeType }), "voice", "voice");
      };
      keep.current = false; rec.current = m; m.start(); setSeconds(0);
    } catch { setError("دسترسی میکروفون داده نشد."); }
  }
  const stop = (send: boolean) => { keep.current = send; if (rec.current?.state === "recording") rec.current.stop(); };
  const recording = seconds >= 0;
  useEffect(() => {
    if (!recording) return;
    const i = setInterval(() => setSeconds((s) => s + 1), 1000);
    const max = setTimeout(() => stop(true), 120_000); // two minutes at most
    return () => { clearInterval(i); clearTimeout(max); };
  }, [recording]);
  useEffect(() => () => { keep.current = false; if (rec.current?.state === "recording") rec.current.stop(); }, []);

  const round = "flex h-10 w-10 shrink-0 items-center justify-center rounded-full disabled:opacity-40";
  return (
    <>
      <div className="mt-4 flex items-end gap-2 rounded-3xl border border-white/10 bg-white/[0.04] p-2">
        {recording ? (<>
          <button type="button" onClick={() => stop(false)} aria-label="لغو ضبط" className={round + " text-muted"}><Icon k="x" /></button>
          <p role="status" className="min-h-10 flex-1 py-2.5 text-sm"><i aria-hidden="true" className="me-2 inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-red-400" />در حال ضبط… {nf.format(Math.floor(seconds / 60))}:{nf.format(seconds % 60).padStart(2, "۰")}</p>
          <button type="button" onClick={() => stop(true)} aria-label="ارسال پیام صوتی" className={round + " bg-gold text-midnight"}><Icon k="send" className="h-4 w-4 -scale-x-100" /></button>
        </>) : (<>
          <label className={round + " cursor-pointer text-muted transition hover:text-gold"} aria-label="پیوست"><Icon k="clip" />
            <input type="file" accept="image/*,application/pdf" className="hidden" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void sendFile(f, f.name, "attach"); }} /></label>
          <textarea rows={Math.min(5, t.split("\n").length)} maxLength={4000} value={t} aria-label="متن پیام" placeholder="پیام…" onChange={(e) => { set(e.target.value); draft.set(k, e.target.value); }}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(); } }}
            className={input + " !border-0 !bg-transparent min-h-10 flex-1 resize-none"} />
          {t.trim()
            ? <button type="button" onClick={() => void send()} disabled={busy} aria-label="ارسال" className={round + " bg-gold text-midnight"}><Icon k="send" className="h-4 w-4 -scale-x-100" /></button>
            : <button type="button" onClick={() => void record()} disabled={busy} aria-label="پیام صوتی" className={round + " bg-gold text-midnight"}><Icon k="mic" /></button>}
        </>)}
      </div>
      <p className="mt-2 text-[11px] text-muted">{error ? <span className="text-amber">{error}</span> : busy ? "در حال ارسال…" : `پیوست تا ۳ مگابایت · پیام صوتی تا ۲ دقیقه${t.length > 3500 ? " · " + nf.format(4000 - t.length) + " نویسه مانده" : ""}`}</p>
    </>
  );
}
