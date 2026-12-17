import { ImageResponse } from "next/og";

export const alt = "ConserjerIA · Expensas claras y menos trabajo repetido";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", padding: 88, width: "100%", height: "100%", background: "#0f172a", color: "#fff" }}>
      <div style={{ display: "flex", fontSize: 46 }}>Conserjer<span style={{ color: "#60a5fa" }}>IA</span></div>
      <div style={{ display: "flex", fontSize: 72, marginTop: 42 }}>Expensas claras.</div>
      <div style={{ display: "flex", fontSize: 72 }}>Menos trabajo repetido.</div>
      <div style={{ display: "flex", fontSize: 26, marginTop: 36, color: "#bfdbfe" }}>Administración de consorcios · Mendoza, Argentina</div>
    </div>,
    size,
  );
}
