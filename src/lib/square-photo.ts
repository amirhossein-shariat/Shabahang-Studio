/** Cuts the middle square out of a picture and returns it as a small JPEG (in the browser; camera data is not kept). */
export async function squarePhoto(file: Blob, side = 400): Promise<Blob> {
  const img = await createImageBitmap(file, { imageOrientation: "from-image" });
  const cut = Math.min(img.width, img.height), out = Math.min(side, cut);
  const c = document.createElement("canvas");
  c.width = c.height = out;
  const g = c.getContext("2d");
  if (!g) throw new Error("no canvas");
  g.fillStyle = "#fff"; g.fillRect(0, 0, out, out); // transparent pictures get a white background, not black
  g.imageSmoothingQuality = "high";
  g.drawImage(img, (img.width - cut) / 2, (img.height - cut) / 2, cut, cut, 0, 0, out, out);
  img.close();
  return new Promise((ok, no) => c.toBlob((b) => (b ? ok(b) : no(new Error("no image"))), "image/jpeg", 0.85));
}
