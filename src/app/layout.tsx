import { Suspense } from "react";
import type { Metadata } from "next";
import { Instrument_Sans, Hind, DM_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";

const instrument = Instrument_Sans({ subsets: ["latin"], axes: ["wdth"], variable: "--font-instrument" });
const hind = Hind({ subsets: ["devanagari", "latin"], weight: ["400", "500", "600"], variable: "--font-hind" });
const dmMono = DM_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-dm-mono" });

export const metadata: Metadata = {
  title: "CivicIntent — Public services by intent",
  description:
    "Say what you need in English or Hindi. CivicIntent opens the right service, fills the form, attaches your documents, pays the fee and tracks it for you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${instrument.variable} ${hind.variable} ${dmMono.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <Providers>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-ink focus:px-4 focus:py-3 focus:text-sand"
          >
            Skip to main content
          </a>
          <Suspense fallback={<div className="h-[129px] border-b border-line/60" aria-hidden />}>
            <SiteHeader />
          </Suspense>
          <main id="main" className="flex-1">
            <Suspense fallback={<p className="mx-auto max-w-[1200px] px-8 py-16 text-ink-soft">Loading…</p>}>{children}</Suspense>
          </main>
          <SiteFooter />
        </Providers>
      </body>
    </html>
  );
}
