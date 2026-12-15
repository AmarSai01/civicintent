"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import type { Lang } from "@/lib/types";

const PINS: Record<string, Record<Lang, string>> = {
  revenue: { en: "Revenue", hi: "राजस्व", te: "రెవెన్యూ", ta: "வருவாய்", kn: "ಕಂದಾಯ" },
  water: { en: "Water board", hi: "जल बोर्ड", te: "జల మండలి", ta: "குடிநீர் வாரியம்", kn: "ಜಲ ಮಂಡಳಿ" },
  transport: { en: "Transport", hi: "परिवहन", te: "రవాణా", ta: "போக்குவரத்து", kn: "ಸಾರಿಗೆ" },
  municipal: { en: "Municipal", hi: "नगर पालिका", te: "పురపాలిక", ta: "நகராட்சி", kn: "ನಗರಸಭೆ" },
  you: { en: "You", hi: "आप", te: "మీరు", ta: "நீங்கள்", kn: "ನೀವು" },
  done: { en: "Done ✓", hi: "हो गया ✓", te: "పూర్తి ✓", ta: "முடிந்தது ✓", kn: "ಮುಗಿದಿದೆ ✓" },
};

/** Isometric block: top, left and right faces. */
function Block({ x, y, w, h, top, left, right }: { x: number; y: number; w: number; h: number; top: string; left: string; right: string }) {
  const dx = w,
    dy = w / 2;
  const s = { stroke: "var(--ink)", strokeWidth: 2, strokeLinejoin: "round" as const };
  return (
    <g>
      <polygon points={`${x},${y - h} ${x + dx},${y - h - dy} ${x + 2 * dx},${y - h} ${x + dx},${y - h + dy}`} fill={top} {...s} />
      <polygon points={`${x},${y - h} ${x + dx},${y - h + dy} ${x + dx},${y + dy} ${x},${y}`} fill={left} {...s} />
      <polygon points={`${x + dx},${y - h + dy} ${x + 2 * dx},${y - h} ${x + 2 * dx},${y} ${x + dx},${y + dy}`} fill={right} {...s} />
      {[0, 1, 2].map((k) => (
        <rect key={k} x={x + dx + 8 + k * (dx / 3.4)} y={y - h + dy + 14 - k * (dx / 6.8)} width={6} height={11} fill="var(--ink)" opacity={0.3} />
      ))}
    </g>
  );
}

function Pin({ x, y, w, label, tone = "light" }: { x: number; y: number; w: number; label: string; tone?: "light" | "dark" | "sun" }) {
  const fill = tone === "dark" ? "var(--ink)" : tone === "sun" ? "var(--sun)" : "#fff";
  const text = tone === "dark" ? "#fff" : "var(--ink)";
  // the pin grows to fit its word, so Telugu, Tamil and Kannada labels never spill out
  const ref = useRef<SVGTextElement>(null);
  const [width, setWidth] = useState(w);
  useLayoutEffect(() => {
    const b = ref.current?.getBBox();
    if (b) setWidth(Math.max(w, Math.ceil(b.width) + 22));
  }, [label, w]);
  return (
    <g transform={`translate(${x},${y})`}>
      <rect x={-4} y={-16} width={width} height={24} rx={12} fill={fill} stroke="var(--ink)" strokeWidth={tone === "dark" ? 0 : 2} />
      <text ref={ref} x={width / 2 - 4} y={1} textAnchor="middle" fill={text} fontSize={13.5} fontWeight={700}>
        {label}
      </text>
    </g>
  );
}

const KOLAM_ROUTE =
  "M110 405 C150 380 190 380 220 360 C250 340 290 400 330 395 C370 390 400 350 430 340 C470 325 520 320 525 295 C530 270 470 265 430 250 C390 235 350 225 330 205 C310 185 380 160 420 150";

/**
 * The hero town. With `progress` null the walker idles around the route;
 * with a number (0–1) it walks to that point — the intent engine drives this.
 */
export function IsoTown({ progress = null, className }: { progress?: number | null; className?: string }) {
  const lang = useStore((s) => s.lang);
  const pathRef = useRef<SVGPathElement>(null);
  const walkerRef = useRef<SVGGElement>(null);
  const target = useRef<number | null>(progress);

  useEffect(() => {
    target.current = progress;
  }, [progress]);

  useEffect(() => {
    const path = pathRef.current,
      walker = walkerRef.current;
    if (!path || !walker) return;
    const L = path.getTotalLength();
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Speeds are per second, not per frame, so the walker moves the same on 60 Hz and 144 Hz screens.
    const WALK_SECONDS = 10; // one idle walk from You to Done
    const REST_SECONDS = 1.5; // pause at Done before starting again
    let t = 0.6,
      rest = 0,
      last = 0,
      raf = 0;
    const place = (v: number) => {
      const p = path.getPointAtLength(L * Math.min(1, Math.max(0, v)));
      walker.setAttribute("transform", `translate(${p.x},${p.y})`);
    };
    const tick = (now: number) => {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
      last = now;
      const goal = target.current;
      if (goal !== null) t += (goal - t) * (reduce ? 1 : 1 - Math.pow(0.025, dt));
      else if (!reduce) {
        if (rest > 0) {
          rest -= dt;
          if (rest <= 0) t = 0;
        } else {
          t += dt / WALK_SECONDS;
          if (t >= 1) {
            t = 1;
            rest = REST_SECONDS;
          }
        }
      }
      place(t);
      raf = requestAnimationFrame(tick);
    };
    place(t);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const dots: [number, number][] = [];
  for (let r = 0; r < 7; r++)
    for (let c = 0; c < 7; c++) {
      const gy = 230 + (c + r) * 20;
      if (gy <= 470) dots.push([320 + (c - r) * 40, gy]);
    }

  return (
    <svg viewBox="0 0 640 490" className={className} role="img" aria-label="Map of a small town with four public offices. A walker follows one dotted path from You to Done, visiting each office.">
      <polygon points="40,345 320,205 600,345 320,485" fill="var(--sand-2)" stroke="var(--line)" strokeWidth={1.5} />
      <g fill="var(--ink)" opacity={0.3}>
        {dots.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={2.6} />
        ))}
      </g>
      <Block x={160} y={335} w={44} h={70} top="var(--sun)" left="#e0b21f" right="#c79a10" />
      <Block x={360} y={285} w={40} h={96} top="var(--aqua)" left="#5fbfa9" right="#47a690" />
      <Block x={478} y={250} w={34} h={58} top="var(--coral)" left="#e64a60" right="#c93a4f" />
      <Block x={255} y={195} w={38} h={80} top="#ffffff" left="#e3ece9" right="#c9d8d4" />
      <path ref={pathRef} d={KOLAM_ROUTE} fill="none" stroke="var(--ink)" strokeWidth={4} strokeLinecap="round" />
      <g ref={walkerRef}>
        <circle r={11} fill="var(--coral)" stroke="var(--ink)" strokeWidth={3} />
        <circle r={4.5} cy={-21} fill="var(--ink)" />
      </g>
      <Pin x={150} y={268} w={74} label={PINS.revenue[lang]} />
      <Pin x={350} y={180} w={100} label={PINS.water[lang]} />
      <Pin x={492} y={178} w={86} label={PINS.transport[lang]} />
      <Pin x={232} y={100} w={86} label={PINS.municipal[lang]} />
      <Pin x={70} y={438} w={48} label={PINS.you[lang]} tone="dark" />
      <Pin x={400} y={118} w={70} label={PINS.done[lang]} tone="sun" />
    </svg>
  );
}
