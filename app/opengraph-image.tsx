import { ImageResponse } from "next/og";
import { profile } from "./_data/content";
import { sha256, toBits } from "./_story/sha256";

export const alt = `${profile.name}, ${profile.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const PAPER = "#ffffff";
const INK = "#000000";
const CELL = 30;

/** The site's opening frame: the fingerprint of the default message. */
export default function OpengraphImage() {
  const bits = toBits(sha256("hello tomiwa"));
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 64px",
          background: PAPER,
          color: INK,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", width: 540 }}>
          <div style={{ display: "flex", flexDirection: "column", fontSize: 108, fontWeight: 600, letterSpacing: -6, lineHeight: 0.95 }}>
            {profile.name.split(" ").map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div style={{ display: "flex", marginTop: 36, fontSize: 32, lineHeight: 1.35 }}>
            {profile.role}
          </div>
          <div style={{ display: "flex", marginTop: 40, fontSize: 24, background: INK, color: "#fff", padding: "14px 24px", borderRadius: 999, alignSelf: "flex-start" }}>
            Send a message through my work
          </div>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", width: CELL * 16, height: CELL * 16 }}>
          {bits.map((b, i) => (
            <div key={i} style={{ width: CELL, height: CELL, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: b ? 24 : 4, height: b ? 24 : 4, background: INK }} />
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
