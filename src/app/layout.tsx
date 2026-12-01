import { Suspense } from "react";
import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Atkinson_Hyperlegible_Mono, Anek_Devanagari, Anek_Telugu, Anek_Tamil } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { EngineHost } from "@/components/TaskCard";

/* Atkinson Hyperlegible (Braille Institute): every letter is distinct, built for low-vision readers.
   Anek Devanagari / Telugu / Tamil render the Indian scripts; the Mono cut is used only for application numbers and amounts. */
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson" });
const atkinsonMono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], variable: "--font-atkinson-mono" });
const anekDeva = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-anek-deva" });
const anekTelugu = Anek_Telugu({ subsets: ["telugu"], variable: "--font-anek-telugu" });
const anekTamil = Anek_Tamil({ subsets: ["tamil"], variable: "--font-anek-tamil" });

export const metadata: Metadata = {
  title: "CivicIntent — Public services by intent",
  description:
    "Say what you need in English or Hindi. CivicIntent opens the right service, fills the form, attaches your documents, pays the fee and tracks it for you.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} ${atkinsonMono.variable} ${anekDeva.variable} ${anekTelugu.variable} ${anekTamil.variable} h-full`}>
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
          <Suspense>
            <EngineHost />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
