/* The profile picture, prepared in the browser: the person picks the square, we send only that (camera data is not kept). */

/** Reads a picture upright and keeps it at a size a phone can move around smoothly. */
export async function loadPhoto(file: Blob, max = 2048): Promise<HTMLCanvasElement> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
  const g = c.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); // transparent pictures get a white background, not black
  g.imageSmoothingQuality = "high";
  g.drawImage(img, 0, 0, c.width, c.height);
  img.close();
  return c;
}

/** Cuts the chosen square (in picture pixels) out as a small JPEG. */
export async function cropPhoto(src: HTMLCanvasElement, x: number, y: number, size: number, side = 400): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = c.height = Math.max(1, Math.round(Math.min(side, size)));
  const g = c.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.imageSmoothingQuality = "high";
  g.drawImage(src, x, y, size, size, 0, 0, c.width, c.height);
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/jpeg", 0.85));
}
