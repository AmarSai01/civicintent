"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/**
 * When the address changes, the new page (#main) rises in over 0.2 s.
 * It starts before the browser paints, so the new page never shows for a frame at full strength first.
 * Only fades in (no fade-out), so moving between pages stays instant. Off for people who prefer reduced motion.
 * Renders nothing; it sits in its own <Suspense> because reading the address must.
 */
export function PageMotion() {
  const path = usePathname();
  const first = useRef(true);

  useLayoutEffect(() => {
    if (first.current) {
      first.current = false; // the first load has its own fade (see Providers)
      return;
    }
    const el = document.getElementById("main");
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // no fill: once it ends, nothing stays on the element (a lasting transform would break fixed-position children)
    el.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 200, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    );
  }, [path]);

  return null;
}
