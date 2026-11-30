"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, X } from "lucide-react";
import { cx } from "./ui";

export type RunStepState = "todo" | "now" | "ok" | "failed";

export interface RunStep {
  id: string;
  /** Plan line, e.g. "Fill the form from your profile" */
  label: string;
  state: RunStepState;
}

/**
 * Live progress display for an intent run. Purely presentational:
 * the intent engine decides the word, detail and step states.
 * One word flips in per real step; it never loops on its own.
 */
export function FlipBoard({
  said,
  word,
  detail,
  steps,
  tone = "normal",
  approval,
  onAgain,
}: {
  said: string;
  word: string;
  detail?: string;
  steps: RunStep[];
  tone?: "normal" | "done" | "problem";
  approval?: { label: string; onYes: () => void; onNo: () => void };
  onAgain?: () => void;
}) {
  return (
    <section
      aria-label="Task progress"
      className="grid overflow-hidden rounded-[28px] border-[3px] border-ink bg-sun md:grid-cols-[1.35fr_1fr]"
      style={{ boxShadow: "0 8px 0 var(--ink)" }}
    >
      <div className="border-b-[3px] border-ink p-6 md:border-r-[3px] md:border-b-0 md:p-7">
        <p className="font-mono text-[0.85rem]">You said: “{said}”</p>
        <div className="relative mt-2 h-[clamp(5.2rem,11vw,9.5rem)] overflow-hidden" aria-live="polite" aria-atomic="true">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.p
              key={word}
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "-100%" }}
              transition={{ duration: 0.42, ease: [0.2, 0.8, 0.2, 1] }}
              className={cx(
                "absolute inset-0 m-0 text-[clamp(4.6rem,11vw,9.5rem)] leading-none font-bold tracking-[-0.05em] uppercase",
                tone === "done" ? "text-bad" : "text-ink",
              )}
              style={{ fontStretch: "75%" }}
            >
              {word}
            </motion.p>
          </AnimatePresence>
        </div>
        {detail && <p className="mt-2 min-h-7 text-[1.05rem]">{detail}</p>}
        {approval && (
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={approval.onYes} className="min-h-12 cursor-pointer rounded-2xl border-[2.5px] border-ink bg-ink px-5 font-bold text-sun">
              {approval.label}
            </button>
            <button type="button" onClick={approval.onNo} className="min-h-12 cursor-pointer rounded-2xl border-[2.5px] border-ink bg-paper px-5 font-bold text-ink">
              Not now
            </button>
          </div>
        )}
        {onAgain && (
          <button type="button" onClick={onAgain} className="mt-3 min-h-11 cursor-pointer rounded-2xl border-[2.5px] border-ink bg-paper px-4 font-bold">
            Run again
          </button>
        )}
      </div>
      <ol className="flex flex-col gap-2.5 bg-paper p-6">
        {steps.map((s, i) => (
          <li key={s.id} className={cx("flex items-center gap-3 text-[1rem] transition-opacity", s.state === "todo" ? "opacity-50" : "opacity-100", s.state === "now" && "font-bold")}>
            <span
              className={cx(
                "grid h-7 w-7 shrink-0 place-items-center rounded-full border-[2.5px] border-ink text-[0.8rem] font-bold",
                s.state === "ok" && "bg-ink text-sun",
                s.state === "now" && "bg-sun",
                s.state === "failed" && "border-bad bg-bad text-paper",
              )}
              aria-hidden
            >
              {s.state === "ok" ? <Check size={15} /> : s.state === "failed" ? <X size={15} /> : i + 1}
            </span>
            <span>
              {s.label}
              <span className="sr-only"> — {s.state === "ok" ? "done" : s.state === "now" ? "in progress" : s.state === "failed" ? "failed" : "waiting"}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
