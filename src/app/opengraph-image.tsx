import { ImageResponse } from "next/og";

export const alt = "Dalil: a bilingual support assistant that cites its sources";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ink = "#15171b";
const paper = "#f6f6f3";
const accent = "#0b6b57";
const muted = "#5f6570";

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
          padding: "64px 72px",
          background: paper,
          color: ink,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width="64" height="64" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="8" fill={ink} />
            <path
              d="M12.4 8.6l8.3 9.1c1.25 1.37.3 3.55-1.55 3.55H9.6"
              fill="none"
              stroke={paper}
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="20.6" y="7.6" width="4" height="4" rx="1" fill="#39b38f" />
          </svg>
          <span style={{ fontSize: 40, fontWeight: 700 }}>Dalil</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 900 }}>
            Support answers in Arabic and English, with a source for every fact.
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 28, color: muted }}>
            <span>Starter costs USD 12 per month</span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 40,
                height: 40,
                borderRadius: 8,
                background: "#e2f0eb",
                color: accent,
                fontSize: 24,
                fontWeight: 700,
              }}
            >
              1
            </span>
            <span style={{ color: ink }}>Nilora Cloud</span>
          </div>
        </div>

        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: muted }}>
          <span>Next.js · Vercel AI SDK · Gemini with automatic failover</span>
          <span>Open source</span>
        </div>
      </div>
    ),
    size,
  );
}
