import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "MindMom — every new mother deserves to be asked, how are you, really?";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  const dir = join(process.cwd(), "public", "fonts");
  const [regular, italic] = await Promise.all([
    readFile(join(dir, "InstrumentSerif-Regular.ttf")),
    readFile(join(dir, "InstrumentSerif-Italic.ttf")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "#F6F1EA",
          fontFamily: "Instrument Serif",
          color: "#2A1B2E",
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
            background: "radial-gradient(circle at 50% 50%, rgba(242,181,155,0.55), rgba(242,181,155,0) 70%)",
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
              "radial-gradient(circle at 32% 24%, #FFF1E6 0%, #F2B59B 32%, #D9785A 72%, #9C7FB6 100%)",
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
                background: "radial-gradient(circle at 35% 28%, #FFF1E6, #F2B59B 35%, #D9785A 75%, #9C7FB6)",
              }}
            />
            Mind<span style={{ fontStyle: "italic" }}>Mom</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 88, lineHeight: 1, letterSpacing: -2 }}>
            <span>Every new mother</span>
            <span>deserves to be asked,</span>
            <span style={{ fontStyle: "italic", color: "#A3472A" }}>how are you, really?</span>
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#5C4A5E", fontFamily: "Instrument Serif" }}>
            Gentle, voice-first check-ins for new mothers in India · English · Hindi · Kannada
          </div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Instrument Serif", data: regular, style: "normal", weight: 400 },
        { name: "Instrument Serif", data: italic, style: "italic", weight: 400 },
      ],
    },
  );
}
