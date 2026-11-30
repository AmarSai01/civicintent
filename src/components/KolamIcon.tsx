/**
 * Kolam-style service icons: a few dots joined by one unbroken line.
 * The line redraws when its parent `.group` is hovered (see globals.css).
 */
const kolams = {
  certificates: {
    dots: [[9, 9], [23, 9], [37, 9], [9, 23], [23, 23], [37, 23]],
    d: "M9 9 C16 2 16 30 23 23 S30 2 37 9",
  },
  bills: {
    dots: [[9, 23], [23, 9], [23, 37], [37, 23]],
    d: "M9 23 C9 9 23 9 23 9 S37 9 37 23 S37 37 23 37 S9 37 9 23",
  },
  land: {
    dots: [[9, 37], [23, 23], [37, 9]],
    d: "M9 37 C9 23 23 37 23 23 S37 23 37 9",
  },
  fix: {
    dots: [[23, 9], [9, 30], [37, 30]],
    d: "M23 9 C40 15 40 30 37 30 S9 40 9 30 S6 15 23 9",
  },
  family: {
    dots: [[9, 9], [37, 9], [23, 23], [9, 37], [37, 37]],
    d: "M9 9 C23 9 23 23 23 23 S23 37 9 37 M37 9 C23 9 23 23 23 23 S23 37 37 37",
  },
  senior: {
    dots: [[23, 7], [9, 23], [37, 23], [23, 39]],
    d: "M23 7 C30 16 37 16 37 23 S30 30 23 39 S16 30 9 23 S16 16 23 7",
  },
  transport: {
    dots: [[7, 30], [18, 16], [30, 30], [40, 16]],
    d: "M7 30 C7 16 18 16 18 16 S30 16 30 30 S40 30 40 16",
  },
  business: {
    dots: [[9, 16], [23, 9], [37, 16], [23, 37]],
    d: "M9 16 L23 9 L37 16 C37 30 30 37 23 37 C16 37 9 30 9 16",
  },
  schemes: {
    dots: [[23, 9], [9, 23], [37, 23], [23, 37], [23, 23]],
    d: "M23 9 C37 9 37 23 23 23 C9 23 9 37 23 37 C37 37 37 23 23 23 C9 23 9 9 23 9",
  },
} as const;

export type KolamName = keyof typeof kolams;

export function KolamIcon({ name, size = 48, line = "var(--ink)", dot = "var(--sun-2)" }: { name: KolamName; size?: number; line?: string; dot?: string }) {
  const k = kolams[name];
  return (
    <svg width={size} height={size} viewBox="0 0 46 46" aria-hidden="true" className="shrink-0">
      <g fill={dot}>
        {k.dots.map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3.4" />
        ))}
      </g>
      <path className="kolam-line" d={k.d} stroke={line} strokeWidth="2.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/** Which kolam represents each life-event group of services. */
export const lifeEventKolam: Record<import("@/lib/types").LifeEvent, KolamName> = {
  certificates: "certificates",
  family: "family",
  "home-utilities": "bills",
  "land-farming": "land",
  "senior-welfare": "senior",
  business: "business",
  transport: "transport",
};
