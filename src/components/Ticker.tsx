"use client";

import { cx } from "./ui";

/** Small kolam knot used between ticker items. */
function KolamMark({ color }: { color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 46 46" aria-hidden="true" className="shrink-0">
      <g fill={color}>
        <circle cx="9" cy="23" r="4" />
        <circle cx="23" cy="9" r="4" />
        <circle cx="37" cy="23" r="4" />
        <circle cx="23" cy="37" r="4" />
      </g>
      <path d="M9 23C9 9 23 9 23 9s14 0 14 14-14 14-14 14S9 37 9 23" fill="none" stroke={color} strokeWidth="3" />
    </svg>
  );
}

/**
 * Decorative running strip. Pauses on hover/focus; stops entirely under reduced motion.
 * Content is duplicated for a seamless loop and hidden from screen readers (decorative).
 */
export function Ticker({ items, tone = "deep", reverse = false }: { items: string[]; tone?: "deep" | "sun"; reverse?: boolean }) {
  const deep = tone === "deep";
  // Each half of the loop must be wider than the widest screen, or a gap shows before it restarts.
  // ~16 items per half covers 2560px+ screens even for short phrases.
  const repeated = Array.from({ length: Math.max(1, Math.ceil(16 / items.length)) }, () => items).flat();
  const row = repeated.map((t, i) => (
    <span key={`${t}-${i}`} className="inline-flex items-center gap-3.5 px-3.5 py-3 text-[1.05rem] font-bold uppercase tracking-[0.02em] whitespace-nowrap">
      {t}
      <KolamMark color={deep ? "var(--sun)" : "var(--ink)"} />
    </span>
  ));
  return (
    <div
      aria-hidden="true"
      className={cx(
        "ticker overflow-hidden whitespace-nowrap border-y-[3px]",
        deep ? "border-ink-strong bg-ink text-sun" : "border-ink bg-sun text-ink",
      )}
    >
      <div className="ticker-run" style={{ animationDuration: `${repeated.length * 3.2}s`, animationDirection: reverse ? "reverse" : undefined }}>
        <div className="flex shrink-0">{row}</div>
        <div className="flex shrink-0">{row}</div>
      </div>
    </div>
  );
}
