import { ImageResponse } from "next/og";

export const alt = "KLIN: tell us the job, we'll find the GPUs";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#eef0eb", padding: 72, color: "#18222b" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 44, fontWeight: 700 }}>
          <div style={{ width: 54, height: 54, borderRadius: 12, background: "#e8a33d", display: "flex" }} />
          KLIN
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.02, letterSpacing: -2, maxWidth: 900 }}>Tell us the job. We&apos;ll find the GPUs.</div>
          <div style={{ fontSize: 32, color: "#4a5761", maxWidth: 940 }}>Live GPU prices from 7 clouds, priced plans for your deadline and budget. Rent direct, no fee.</div>
        </div>
        <div style={{ display: "flex", height: 14, background: "#2340a8", borderRadius: 7, width: 280 }} />
      </div>
    ),
    size,
  );
}
