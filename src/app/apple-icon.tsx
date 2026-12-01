import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon for phones: the building logo on the brand's deep teal. */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0d3b3b" }}>
        <svg width="120" height="120" viewBox="0 0 24 24" fill="none" stroke="#ffd23f" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18" />
          <path d="M4 10h16" />
          <path d="M12 3 3.5 8h17z" />
          <path d="M6 10v8M10 10v8M14 10v8M18 10v8" />
          <path d="M4 18h16" />
        </svg>
      </div>
    ),
    size,
  );
}
