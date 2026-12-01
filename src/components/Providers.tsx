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
    // before the saved settings load, the store holds defaults: leave what the early script set
    if (!ready) return;
    document.documentElement.lang = lang;
    document.documentElement.style.setProperty("--text-scale", String(textScale));
  }, [ready, lang, textScale]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="contents" data-hydrated={ready}>
        {children}
      </div>
    </MotionConfig>
  );
}
