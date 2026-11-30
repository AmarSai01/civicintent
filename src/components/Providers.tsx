"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { useStore } from "@/lib/store";

export function Providers({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const lang = useStore((s) => s.lang);
  const textScale = useStore((s) => s.textScale);

  useEffect(() => {
    Promise.resolve(useStore.persist.rehydrate()).finally(() => setReady(true));
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang === "hi" ? "hi" : "en";
    document.documentElement.style.setProperty("--text-scale", String(textScale));
  }, [lang, textScale]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="contents" data-hydrated={ready}>
        {children}
      </div>
    </MotionConfig>
  );
}
