"use client";

import type { ReactNode } from "react";
import { Container, PageHeader } from "./ui";
import { useStore } from "@/lib/store";
import { useTx } from "@/lib/i18n";

/** Shared frame for the About, Help and Accessibility pages: a header, then readable sections. */
export function InfoPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  const tx = useTx();
  const lang = useStore((s) => s.lang);
  return (
    <>
      <PageHeader title={title} lead={lead} />
      <Container className="py-10">
        {lang !== "en" && (
          <p className="mb-6 max-w-3xl rounded-xl border-2 border-dashed border-ink/40 px-4 py-3 text-ink-soft" lang={lang}>
            {tx("", "यह पेज अभी अंग्रेज़ी में है।", "ఈ పేజీ ప్రస్తుతం ఇంగ్లీషులో ఉంది.", "இந்தப் பக்கம் தற்போது ஆங்கிலத்தில் உள்ளது.", "ಈ ಪುಟ ಸದ್ಯಕ್ಕೆ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿದೆ.")}
          </p>
        )}
        <div lang="en" className="flex max-w-3xl flex-col gap-8">
          {children}
        </div>
      </Container>
    </>
  );
}

export function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-[1.5rem]">{title}</h2>
      <div className="mt-2 flex flex-col gap-3 text-[1.05rem] leading-relaxed">{children}</div>
    </section>
  );
}
