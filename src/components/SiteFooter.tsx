"use client";

import Link from "next/link";
import { useStore } from "@/lib/store";
import { Container } from "./ui";

export function SiteFooter() {
  const reset = useStore((s) => s.resetDemo);
  return (
    <footer className="mt-20 border-t border-line/60 bg-sand-2/60">
      <Container className="flex flex-col gap-4 py-8 text-[0.9rem] text-ink-soft sm:flex-row sm:items-center sm:justify-between">
        <p>CivicIntent is a demonstration portal. All people, services, departments and numbers are fictional.</p>
        <div className="flex items-center gap-4">
          <Link href="/engine" className="underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
            How the engine works
          </Link>
          <button
            type="button"
            onClick={() => {
              if (confirm("Reset all demo data to the starting state?")) reset();
            }}
            className="min-h-11 rounded-lg px-3 underline decoration-ink/30 underline-offset-4 hover:decoration-ink cursor-pointer"
          >
            Reset demo data
          </button>
        </div>
      </Container>
    </footer>
  );
}
