import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { profile, featured } from "./_data/content";

export const alt = `${profile.name} — ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Inlined: ImageResponse can't fetch from the public folder at build time.
const avatar = `data:image/jpeg;base64,${readFileSync(
  join(process.cwd(), "public/toms.jpg"),
).toString("base64")}`;

const INK = "#171717";
const MUTED = "#8a8a86";
const LINE = "rgba(0,0,0,0.07)";

/** The site's square mesh, drawn as lines — Satori has no repeating gradients. */
function Mesh() {
  const step = 72;
  const cols = Math.ceil(size.width / step);
  const rows = Math.ceil(size.height / step);

  return (
    <div style={{ position: "absolute", top: 0, left: 0, width: size.width, height: size.height, display: "flex" }}>
      {Array.from({ length: cols }, (_, i) => (
        <div
          key={`c${i}`}
          style={{
            position: "absolute",
            left: i * step,
            top: 0,
            width: 1,
            height: size.height,
            background: LINE,
            display: "flex",
          }}
        />
      ))}
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={`r${i}`}
          style={{
            position: "absolute",
            left: 0,
            top: i * step,
            width: size.width,
            height: 1,
            background: LINE,
            display: "flex",
          }}
        />
      ))}
    </div>
  );
}

function Corner({ x, y }: { x: "left" | "right"; y: "top" | "bottom" }) {
  return (
    <div
      style={{
        position: "absolute",
        [x]: 26,
        [y]: 26,
        width: 10,
        height: 10,
        borderRadius: 10,
        background: "rgba(0,0,0,0.12)",
        display: "flex",
      }}
    />
  );
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#fbfbfa",
          color: INK,
          padding: 72,
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        <Mesh />
        <Corner x="left" y="top" />
        <Corner x="right" y="top" />
        <Corner x="left" y="bottom" />
        <Corner x="right" y="bottom" />

        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <img
            src={avatar}
            width={92}
            height={92}
            style={{ borderRadius: 92, objectFit: "cover" }}
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <div style={{ fontSize: 26, fontWeight: 600, display: "flex" }}>
              {profile.name}
            </div>
            <div style={{ fontSize: 20, color: MUTED, display: "flex" }}>
              {profile.years} years · {profile.location}
            </div>
          </div>

          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "10px 18px",
              borderRadius: 999,
              border: "1px solid rgba(0,0,0,0.08)",
              background: "rgba(255,255,255,0.8)",
              fontSize: 18,
              color: "#4b5563",
            }}
          >
            <div
              style={{
                width: 9,
                height: 9,
                borderRadius: 9,
                background: "#10b981",
                display: "flex",
              }}
            />
            Open to freelance
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: 82,
              fontWeight: 700,
              letterSpacing: -3,
              lineHeight: 1.05,
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Fullstack &amp;</span>
            <span style={{ color: MUTED }}>Blockchain Engineer</span>
          </div>

          <div
            style={{ marginTop: 26, fontSize: 26, color: "#5f6360", display: "flex" }}
          >
            {profile.tagline}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          {featured.slice(0, 3).map((p) => (
            <div
              key={p.name}
              style={{
                padding: "10px 16px",
                borderRadius: 12,
                border: "1px solid rgba(0,0,0,0.07)",
                background: "#ffffff",
                fontSize: 20,
                color: "#3f3f42",
                display: "flex",
              }}
            >
              {p.name}
            </div>
          ))}

          <div
            style={{ marginLeft: "auto", fontSize: 20, color: MUTED, display: "flex" }}
          >
            portfolio.devtomiwa.site
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
