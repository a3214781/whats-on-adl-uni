import { ImageResponse } from "next/og";

// The preview card shown when someone shares whatsonadluni.com
export const alt = "What's On Adl Uni: every club event at Adelaide Uni in one place";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "80px", background: "#fbf7f0", color: "#2b2622" }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: "#2f6f62", letterSpacing: 3 }}>WHAT&apos;S ON ADL UNI</div>
        <div style={{ display: "flex", flexDirection: "column", marginTop: 24, fontSize: 92, fontWeight: 800, lineHeight: 1 }}>
          <div style={{ display: "flex" }}>
            <span style={{ background: "#f9cfa8", padding: "0 14px", borderRadius: 10 }}>FREE FOOD</span>
            <span style={{ marginLeft: 22 }}>IS</span>
          </div>
          <div style={{ marginTop: 8 }}>EVERYWHERE.</div>
        </div>
        <div style={{ marginTop: 32, fontSize: 36, color: "#6e645a" }}>Every Adelaide Uni club event in one place.</div>
      </div>
    ),
    size,
  );
}
