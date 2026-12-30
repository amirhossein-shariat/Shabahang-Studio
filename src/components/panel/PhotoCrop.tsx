"use client";
/* Choosing which part of a picture goes in the round avatar: drag to move, pinch / wheel / slider to zoom (as in Telegram). */
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { cropPhoto } from "@/lib/square-photo";
import { btn, btnGold } from "./ui";

type View = { x: number; y: number; z: number }; // centre of the circle in picture pixels, and zoom (1 = as much as fits)

export default function PhotoCrop({ picture, onCancel, onDone }: { picture: HTMLCanvasElement; onCancel: () => void; onDone: (b: Blob) => void }) {
  const stage = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const view = useRef<View>({ x: picture.width / 2, y: picture.height / 2, z: 1 });
  const points = useRef(new Map<number, { x: number; y: number }>());
  const move = useRef<(dx: number, dy: number, z?: number, at?: { x: number; y: number }) => void>(() => {});
  const cancel = useRef(onCancel);
  useEffect(() => { cancel.current = onCancel; });

  const short = Math.min(picture.width, picture.height);
  const maxZoom = Math.max(1, Math.min(5, short / 80));

  useEffect(() => {
    const canvas = stage.current!;
    let w = 0, h = 0, d = 0;
    const draw = () => {
      const g = canvas.getContext("2d");
      if (!g) return;
      const v = view.current, k = (d * v.z) / short;
      g.clearRect(0, 0, w, h);
      g.drawImage(picture, w / 2 - v.x * k, h / 2 - v.y * k, picture.width * k, picture.height * k);
      g.fillStyle = "rgba(4,5,16,.72)"; // everything outside the circle is dimmed
      g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h / 2, d / 2, 0, Math.PI * 2); g.fill("evenodd");
      g.strokeStyle = "rgba(246,227,176,.9)"; g.lineWidth = 2;
      g.beginPath(); g.arc(w / 2, h / 2, d / 2, 0, Math.PI * 2); g.stroke();
      canvas.dataset.view = `${Math.round(v.x)},${Math.round(v.y)},${v.z.toFixed(2)}`;
    };
    // moves by screen pixels and zooms around `at`, never letting the circle leave the picture
    move.current = (dx, dy, z, at) => {
      const v = view.current, k = (d * v.z) / short;
      const nz = Math.max(1, Math.min(maxZoom, z ?? v.z)), nk = (d * nz) / short;
      const ax = (at?.x ?? w / 2) - w / 2, ay = (at?.y ?? h / 2) - h / 2;
      const half = short / nz / 2;
      const clamp = (n: number, size: number) => Math.max(half, Math.min(size - half, n));
      view.current = { x: clamp(v.x + ax / k - ax / nk - dx / nk, picture.width), y: clamp(v.y + ay / k - ay / nk - dy / nk, picture.height), z: nz };
      setZoom(nz); draw();
    };
    const size = () => {
      const r = canvas.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
      w = r.width; h = r.height; d = Math.max(100, Math.min(w, h) - 32);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.getContext("2d")?.setTransform(dpr, 0, 0, dpr, 0, 0);
      draw();
    };
    size();
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = canvas.getBoundingClientRect();
      move.current(0, 0, view.current.z * Math.exp(-e.deltaY / 400), { x: e.clientX - r.left, y: e.clientY - r.top });
    };
    const key = (e: KeyboardEvent) => {
      const step: Record<string, [number, number, number]> = { ArrowLeft: [20, 0, 1], ArrowRight: [-20, 0, 1], ArrowUp: [0, 20, 1], ArrowDown: [0, -20, 1], "+": [0, 0, 1.15], "=": [0, 0, 1.15], "-": [0, 0, 1 / 1.15] };
      if (e.key === "Escape") return cancel.current();
      const s = step[e.key];
      if (s && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); move.current(s[0], s[1], view.current.z * s[2]); }
    };
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    canvas.addEventListener("wheel", wheel, { passive: false });
    window.addEventListener("keydown", key);
    window.addEventListener("resize", size);
    return () => { document.body.style.overflow = before; canvas.removeEventListener("wheel", wheel); window.removeEventListener("keydown", key); window.removeEventListener("resize", size); };
  }, [picture, short, maxZoom]);

  const at = (e: React.PointerEvent) => { const r = e.currentTarget.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const drag = (e: React.PointerEvent) => {
    const old = points.current.get(e.pointerId);
    if (!old) return;
    const now = at(e), other = [...points.current].find(([id]) => id !== e.pointerId)?.[1];
    points.current.set(e.pointerId, now);
    if (!other) return move.current(now.x - old.x, now.y - old.y);
    // two fingers: the spread zooms, the midpoint moves
    const was = Math.hypot(old.x - other.x, old.y - other.y), is = Math.hypot(now.x - other.x, now.y - other.y);
    move.current((now.x - old.x) / 2, (now.y - old.y) / 2, was > 0 ? view.current.z * (is / was) : undefined, { x: (now.x + other.x) / 2, y: (now.y + other.y) / 2 });
  };
  const lift = (e: React.PointerEvent) => { points.current.delete(e.pointerId); };

  const done = async () => {
    const v = view.current, side = short / v.z;
    onDone(await cropPhoto(picture, v.x - side / 2, v.y - side / 2, side));
  };

  // on <body>: a blurred card would otherwise trap a fixed layer inside itself
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="تنظیم عکس" className="fixed inset-0 z-[80] flex flex-col bg-[#05060f] pb-[env(safe-area-inset-bottom)] text-text">
      <p className="px-4 pt-4 text-center text-sm text-muted">عکس را بکشید و بزرگ یا کوچک کنید.</p>
      <canvas ref={stage} data-crop className="min-h-0 w-full flex-1 cursor-grab touch-none select-none active:cursor-grabbing"
        onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); points.current.set(e.pointerId, at(e)); }} onPointerMove={drag} onPointerUp={lift} onPointerCancel={lift} />
      <div className="mx-auto w-full max-w-md px-6 pb-4 pt-2">
        <input type="range" dir="ltr" aria-label="بزرگ‌نمایی" min={1} max={maxZoom} step={0.01} value={zoom} onChange={(e) => move.current(0, 0, Number(e.target.value))} className="w-full accent-[#e8c682]" />
        <div className="mt-3 flex justify-between gap-3">
          <button type="button" className={btn + " flex-1 !py-3"} onClick={onCancel}>انصراف</button>
          <button type="button" autoFocus className={btnGold + " flex-1 !py-3"} onClick={() => void done()}>تأیید</button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
