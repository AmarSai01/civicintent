"use client";

import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ComponentProps, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { pick, statusLabel } from "@/lib/i18n";
import type { AppStatus } from "@/lib/types";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

type Variant = "primary" | "secondary" | "ghost" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-sun hover:bg-ink-strong",
  secondary: "bg-paper text-ink border-2 border-ink hover:bg-sand-2",
  ghost: "text-ink hover:bg-paper",
  danger: "bg-bad text-paper hover:brightness-110",
};

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 text-[1rem] font-semibold transition-[transform,background-color,border-color] duration-150 hover:-translate-y-0.5 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 cursor-pointer";

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }>(
  function Button({ variant = "primary", className, ...props }, ref) {
    return <button ref={ref} className={cx(base, variants[variant], className)} {...props} />;
  },
);

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link className={cx(base, variants[variant], className)} {...props} />;
}

/** Page column. One width for header, page banners, content and footer, so every left and right edge lines up
 * (1200px, and 1400px on screens 1440px and wider). */
export function Container({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cx("mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 hd:max-w-[1400px]", className)}>{children}</div>
  );
}

export function Card({ children, className, ...rest }: ComponentProps<"div">) {
  return (
    <div className={cx("chunk rounded-[var(--radius-card)] bg-paper p-5 sm:p-6", className)} {...rest}>
      {children}
    </div>
  );
}

export function PageHeader({ title, lead, children }: { title: ReactNode; lead?: ReactNode; children?: ReactNode }) {
  return (
    <div className="border-b-[3px] border-ink bg-sand-2/60">
      <Container className="flex flex-col gap-4 py-10 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0 max-w-2xl">
          <h1 className="text-[2.3rem] sm:text-[3rem]">{title}</h1>
          {lead && <p className="mt-3 text-ink-soft">{lead}</p>}
        </div>
        {children}
      </Container>
    </div>
  );
}

const statusTone: Record<AppStatus, string> = {
  draft: "bg-sand-2 text-ink",
  submitted: "bg-info-bg text-ink",
  "under-review": "bg-info-bg text-ink",
  "needs-fix": "bg-warn-bg text-warn",
  approved: "bg-ok-bg text-ok",
  rejected: "bg-bad-bg text-bad",
};

export function StatusBadge({ status }: { status: AppStatus }) {
  const lang = useStore((s) => s.lang);
  return (
    <span className={cx("inline-flex items-center rounded-full px-3 py-1 text-[0.85rem] font-semibold whitespace-nowrap", statusTone[status])}>
      {pick(statusLabel[status], lang)}
    </span>
  );
}

export function Field({
  id,
  label,
  help,
  error,
  children,
}: {
  id: string;
  label: ReactNode;
  help?: ReactNode;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      {children}
      {help && !error && <p className="text-[0.9rem] text-ink-soft">{help}</p>}
      {error && (
        <p className="text-[0.9rem] font-medium text-bad" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export const inputCls =
  "min-h-12 w-full rounded-xl border-2 border-ink/55 bg-paper px-4 py-2.5 text-ink placeholder:text-ink-soft/80 focus:border-ink focus:outline-none focus-visible:outline-3 focus-visible:outline-offset-2";

export function EmptyState({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="rounded-[var(--radius-card)] border-2 border-dashed border-ink/50 bg-paper/60 px-6 py-10 text-center">
      <p className="text-[1.15rem] font-medium">{title}</p>
      {children && <div className="mt-2 text-ink-soft">{children}</div>}
    </div>
  );
}

export function Notice({ tone = "info", children }: { tone?: "info" | "ok" | "warn" | "bad"; children: ReactNode }) {
  const t = { info: "bg-info-bg text-ink", ok: "bg-ok-bg text-ok", warn: "bg-warn-bg text-warn", bad: "bg-bad-bg text-bad" }[tone];
  return (
    // notice-in: slides down softly when it appears, so the eye catches it (globals.css)
    <div role={tone === "bad" ? "alert" : "status"} className={cx("notice-in rounded-xl px-4 py-3", t)}>
      {children}
    </div>
  );
}
