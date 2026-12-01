import { ImageResponse } from "next/og";

export const alt = "CivicIntent: Every office. One walk. A small isometric town with a path joining its offices.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#0d3b3b";
const SUN = "#ffd23f";

/** Polygons for one isometric office block (top, left and right faces). Plain function: the image renderer only accepts real SVG elements. */
function block({ x, y, w, h, top, left, right }: { x: number; y: number; w: number; h: number; top: string; left: string; right: string }) {
  const d = w / 2;
  const p = { stroke: INK, strokeWidth: 4, strokeLinejoin: "round" as const };
  return [
    <polygon key="t" points={`${x},${y - h} ${x + w},${y - h - d} ${x + 2 * w},${y - h} ${x + w},${y - h + d}`} fill={top} {...p} />,
    <polygon key="l" points={`${x},${y - h} ${x + w},${y - h + d} ${x + w},${y + d} ${x},${y}`} fill={left} {...p} />,
    <polygon key="r" points={`${x + w},${y - h + d} ${x + 2 * w},${y - h} ${x + 2 * w},${y} ${x + w},${y + d}`} fill={right} {...p} />,
  ];
}

const TICKER = "INCOME CERTIFICATE · ELECTRICITY BILL · WATER CONNECTION";
const WORDS = `${TICKER}CivicIntentEvery office.One walk.Say what you need. It does the rest.`;

/** Atkinson Hyperlegible (the site's font) for just the letters used here. If it can't be fetched, the image still renders with the default font. */
async function atkinson(weight: number) {
  try {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible+Next:wght@${weight}&text=${encodeURIComponent(WORDS)}`)).text();
    const url = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** The picture shown when the link is shared on WhatsApp, LinkedIn, X or email. */
export default async function OpenGraphImage() {
  const [regular, bold] = await Promise.all([atkinson(400), atkinson(800)]);
  const fonts = [
    ...(regular ? [{ name: "Atkinson", data: regular, weight: 400 as const, style: "normal" as const }] : []),
    ...(bold ? [{ name: "Atkinson", data: bold, weight: 800 as const, style: "normal" as const }] : []),
  ];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#d9f2ec", color: INK, fontFamily: fonts.length ? "Atkinson" : "sans-serif" }}>
        <div style={{ display: "flex", height: 64, background: INK, color: SUN, alignItems: "center", paddingLeft: 48, fontSize: 26, fontWeight: 800, letterSpacing: 3, whiteSpace: "nowrap" }}>
          {TICKER}
        </div>
        <div style={{ display: "flex", flex: 1 }}>
          <div style={{ display: "flex", flexDirection: "column", padding: "52px 0 0 64px", width: 660 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 22 }}>
              <div style={{ display: "flex", width: 88, height: 88, borderRadius: 24, background: INK, alignItems: "center", justifyContent: "center" }}>
                <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke={SUN} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 21h18" />
                  <path d="M4 10h16" />
                  <path d="M12 3 3.5 8h17z" />
                  <path d="M6 10v8M10 10v8M14 10v8M18 10v8" />
                  <path d="M4 18h16" />
                </svg>
              </div>
              <div style={{ display: "flex", fontSize: 52, fontWeight: 800 }}>
                Civic<span style={{ color: "#0d7364" }}>Intent</span>
              </div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", marginTop: 54, fontSize: 98, fontWeight: 800, lineHeight: 1.02, letterSpacing: -2 }}>
              <span>Every office.</span>
              <span>One walk.</span>
            </div>
            <div style={{ display: "flex", marginTop: 30, fontSize: 32, color: "#2a4d4d" }}>Say what you need. It does the rest.</div>
          </div>
          <svg width="540" height="566" viewBox="0 0 540 566">
            <polygon points="20,330 270,205 520,330 270,455" fill="#c3e9df" stroke="#8cc7b9" strokeWidth={3} />
            {block({ x: 70, y: 330, w: 50, h: 70, top: SUN, left: "#e0a800", right: "#c99700" })}
            {block({ x: 220, y: 260, w: 50, h: 130, top: "#7fd6c2", left: "#4fb8a1", right: "#3a9c87" })}
            {block({ x: 350, y: 310, w: 50, h: 80, top: "#ff5d73", left: "#e04a60", right: "#c43c51" })}
            <path d="M60 400 C 150 370, 190 430, 270 390 S 400 340, 470 300" fill="none" stroke={INK} strokeWidth={6} strokeLinecap="round" />
            <circle cx="470" cy="300" r="16" fill="#ff5d73" stroke={INK} strokeWidth={5} />
          </svg>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
