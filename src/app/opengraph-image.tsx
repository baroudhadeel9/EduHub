import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt =
  "EduHub Gaza | إديو هب غزة — Free Coworking, Solar Power & High-Speed Study Sanctuary";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

function getLogoDataUrl(): string | null {
  try {
    const logoBuffer = readFileSync(join(process.cwd(), "public", "images", "logo-footer.png"));
    return `data:image/png;base64,${logoBuffer.toString("base64")}`;
  } catch {
    return null;
  }
}

export default function OpenGraphImage() {
  const logoSrc = getLogoDataUrl();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #091226 0%, #0c2340 58%, #064e3b 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          {logoSrc ? (
            // Satori / ImageResponse requires native <img> with inline data URI
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoSrc}
              alt="EduHub Gaza"
              width={210}
              height={74}
              style={{ objectFit: "contain" }}
            />
          ) : (
            <div style={{ fontSize: 36, fontWeight: 800, color: "#ffffff" }}>
              EduHub Gaza
            </div>
          )}

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: 999,
              backgroundColor: "rgba(16, 185, 129, 0.16)",
              border: "1px solid rgba(167, 243, 208, 0.35)",
              color: "#a7f3d0",
              fontSize: 20,
              fontWeight: 700,
            }}
          >
            100% Free Non-Profit Hub • Gaza Strip
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18, maxWidth: 980 }}>
          <div
            style={{
              fontSize: 58,
              fontWeight: 900,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              color: "#ffffff",
            }}
          >
            A Lifeline for Education &amp; Digital Work in the Heart of Gaza
          </div>
          <div
            style={{
              fontSize: 26,
              lineHeight: 1.4,
              color: "#cbd5e1",
              fontWeight: 500,
            }}
          >
            Equipping university students &amp; freelancers with continuous solar electricity,
            100 Mbps fiber internet, free study seats, and hands-on workshops.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255, 255, 255, 0.14)",
            paddingTop: 24,
            width: "100%",
          }}
        >
          <div style={{ display: "flex", gap: 28, fontSize: 21, fontWeight: 700, color: "#6ee7b7" }}>
            <span>Continuous Solar Power</span>
            <span style={{ color: "rgba(255,255,255,0.3)" }}>•</span>
            <span>100 Mbps Fiber</span>
            <span style={{ color: "rgba(255,255,255,0.3)" }}>•</span>
            <span>Free Workshops</span>
          </div>
          <div style={{ fontSize: 22, fontWeight: 700, color: "#94a3b8" }}>
            gazaeduhub.com
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
