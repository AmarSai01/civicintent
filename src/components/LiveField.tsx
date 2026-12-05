"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Lock, Mail } from "lucide-react";
import { cx } from "./ui";

/** How far away (px) the mouse starts to be "near" a field. */
const REACH = 70;

/** A text box that notices you: as the mouse comes near, it rises and its icon waves hello;
    once you click in, the border turns dashed and the icon turns coral (styles: .live in globals.css).
    Only on devices with a mouse; with reduced motion only the colours change. */
export function LiveField({ icon, className, children }: { icon: "mail" | "lock"; className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const mark = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    let near = false;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const r = el.getBoundingClientRect();
        // distance from the mouse to the box's edge (0 when over it)
        const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
        const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
        const k = Math.max(0, 1 - Math.hypot(dx, dy) / REACH);
        el.style.setProperty("--near", k.toFixed(2));
        const now = k > 0.15;
        if (now && !near && !el.contains(document.activeElement)) {
          // restart the wave each time the mouse arrives
          mark.current?.classList.remove("live-wave");
          void mark.current?.offsetWidth;
          mark.current?.classList.add("live-wave");
        }
        near = now;
        el.classList.toggle("is-near", now);
      });
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
    };
  }, []);

  const Icon = icon === "mail" ? Mail : Lock;
  return (
    <div ref={box} className={cx("live", className)}>
      <span ref={mark} className="live-icon" aria-hidden onAnimationEnd={(e) => e.currentTarget.classList.remove("live-wave")}>
        <Icon size={20} />
      </span>
      {children}
    </div>
  );
}
