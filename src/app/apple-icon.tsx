import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#15171b" }}>
        <svg width="180" height="180" viewBox="0 0 32 32">
          <path
            d="M12.4 8.6l8.3 9.1c1.25 1.37.3 3.55-1.55 3.55H9.6"
            fill="none"
            stroke="#f6f6f3"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="20.6" y="7.6" width="4" height="4" rx="1" fill="#39b38f" />
        </svg>
      </div>
    ),
    size,
  );
}
