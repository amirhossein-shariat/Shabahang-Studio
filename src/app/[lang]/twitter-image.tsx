import { ImageResponse } from "next/og";

export const alt = "Shabahang Studio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Social preview card (Latin text only: no Persian font is bundled here). Shared by Open Graph and Twitter. */
export default async function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", background: "linear-gradient(135deg,#0b0e27 0%,#1a1f5e 60%,#0b0e27 100%)", color: "#f4efe3" }}>
        <svg width="150" height="150" viewBox="0 0 100 100"><path d="M50 2 C53 34 66 47 98 50 C66 53 53 66 50 98 C47 66 34 53 2 50 C34 47 47 34 50 2 Z" fill="#e8c682" /></svg>
        <div style={{ marginTop: 28, fontSize: 92, fontWeight: 800, letterSpacing: 6, color: "#e8c682" }}>SHABAHANG</div>
        <div style={{ marginTop: 6, fontSize: 40, letterSpacing: 18, color: "#c9cdf5" }}>STUDIO</div>
        <div style={{ marginTop: 34, fontSize: 30, color: "#aab0e8" }}>Design · Digital · Branding · Web · Instagram</div>
      </div>
    ),
    size,
  );
}
