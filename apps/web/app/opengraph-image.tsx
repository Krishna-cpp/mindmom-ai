import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "MindMom — every new mother deserves to be asked, how are you, really?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const fonts = join(process.cwd(), "node_modules", "@fontsource", "cormorant-garamond", "files");
  const [regular, italic] = await Promise.all([
    readFile(join(fonts, "cormorant-garamond-latin-300-normal.woff")),
    readFile(join(fonts, "cormorant-garamond-latin-300-italic.woff")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#21152F",
          fontFamily: "Cormorant Garamond",
          color: "#F8F4FA",
          overflow: "hidden",
        }}
      >
        {/* orb */}
        <div
          style={{
            position: "absolute",
            right: -120,
            top: -60,
            width: 720,
            height: 720,
            borderRadius: 9999,
            background: "radial-gradient(circle at 50% 50%, rgba(181,140,240,0.5), rgba(181,140,240,0) 70%)",
          }}
        />
        <div
          style={{
            position: "absolute",
            right: -60,
            top: 110,
            width: 430,
            height: 430,
            borderRadius: 9999,
            background:
              "radial-gradient(circle at 32% 24%, #F8F4FA 0%, #C8A8ED 32%, #7952A5 72%, #38254B 100%)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 72px", width: "100%" }}>
            <div style={{ display: "flex", alignItems: "center", fontSize: 40 }}>
            <div
              style={{
                width: 34,
                height: 34,
                borderRadius: 9999,
                marginRight: 14,
                background: "radial-gradient(circle at 35% 28%, #F8F4FA, #C8A8ED 35%, #7952A5 75%, #38254B)",
              }}
            />
            Mind<span style={{ color: "#B58CF0" }}>Mom</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 1, letterSpacing: -2 }}>
            <span>Every new mother</span>
            <span>deserves to be asked,</span>
            <span style={{ fontStyle: "italic", color: "#E8BCD5" }}>how are you, really?</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#D8C9EF", fontFamily: "sans-serif" }}>
            Gentle, voice-first check-ins for new mothers in India · English · Hindi · Kannada
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Cormorant Garamond", data: regular, style: "normal", weight: 300 },
        { name: "Cormorant Garamond", data: italic, style: "italic", weight: 300 },
      ],
    },
  );
}
