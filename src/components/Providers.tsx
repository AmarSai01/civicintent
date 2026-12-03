"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { useStore } from "@/lib/store";
import { startSync } from "@/lib/sync";

export function Providers({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const lang = useStore((s) => s.lang);
  const textScale = useStore((s) => s.textScale);

  useEffect(() => {
    Promise.resolve(useStore.persist.rehydrate()).finally(() => {
      setReady(true);
      // after this browser's saved state is in place: connect to the shared database, if one is set up
      startSync();
    });
  }, []);

  useEffect(() => {
    // before the saved settings load, the store holds defaults: leave what the early script set
    if (!ready) return;
    // saved person and language are in place: show the page with a short fade (see "booting" in globals.css)
    const root = document.documentElement;
    if (root.classList.contains("booting")) {
      root.classList.remove("booting");
      root.classList.add("booted");
    }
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
