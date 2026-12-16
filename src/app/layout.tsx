import { Suspense } from "react";
import type { Metadata } from "next";
import { Atkinson_Hyperlegible_Next, Atkinson_Hyperlegible_Mono, Anek_Devanagari, Anek_Telugu, Anek_Tamil, Anek_Kannada } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/Providers";
import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { EngineHost } from "@/components/TaskCard";
import { PageMotion } from "@/components/PageMotion";
import { AccessGuard } from "@/components/AccessGuard";
import { AUTHOR_NAME, AUTHOR_URL, SITE_URL } from "@/lib/site";

/* Structured data: tells search engines what this site is and who made it. */
const SITE_JSON_LD = JSON.stringify({
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "CivicIntent",
  url: SITE_URL,
  creator: { "@type": "Person", name: AUTHOR_NAME, url: AUTHOR_URL, sameAs: [AUTHOR_URL] },
}).replace(/</g, "\\u003c");

/* Atkinson Hyperlegible (Braille Institute): every letter is distinct, built for low-vision readers.
   Anek Devanagari / Telugu / Tamil / Kannada render the Indian scripts; the Mono cut is used only for application numbers and amounts. */
const atkinson = Atkinson_Hyperlegible_Next({ subsets: ["latin", "latin-ext"], variable: "--font-atkinson" });
const atkinsonMono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], variable: "--font-atkinson-mono" });
const anekDeva = Anek_Devanagari({ subsets: ["devanagari"], variable: "--font-anek-deva" });
const anekTelugu = Anek_Telugu({ subsets: ["telugu"], variable: "--font-anek-telugu" });
const anekTamil = Anek_Tamil({ subsets: ["tamil"], variable: "--font-anek-tamil" });
const anekKannada = Anek_Kannada({ subsets: ["kannada"], variable: "--font-anek-kannada" });

/* Links in share cards need a full address: the live site on Vercel, or this computer while developing. */
const siteUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000";
const description =
  "Say what you need in English, Hindi, Telugu, Tamil or Kannada. CivicIntent opens the right service, fills the form, attaches your documents and pays the fee, with your approval.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "CivicIntent — Public services by intent", template: "%s · CivicIntent" },
  description,
  applicationName: "CivicIntent",
  authors: [{ name: AUTHOR_NAME, url: AUTHOR_URL }],
  creator: AUTHOR_NAME,
  openGraph: { type: "website", siteName: "CivicIntent", title: "CivicIntent — Every office. One walk.", description, locale: "en_IN" },
  twitter: { card: "summary_large_image", title: "CivicIntent — Every office. One walk.", description },
};

/* Runs before the page is drawn: applies the saved text size and language so nothing jumps after loading.
   Reads the same saved settings the store uses; any problem just leaves the defaults.
   It also hides the page ("booting") until the saved person and language are loaded, so a refresh never shows
   the default citizen page first. Providers removes the class and fades the page in; the timer is a safety net. */
const EARLY_SETTINGS = `document.documentElement.classList.add("booting");setTimeout(function(){document.documentElement.classList.remove("booting")},2500);try{var s=JSON.parse(localStorage.getItem("civicintent-demo-v1")||"{}").state||{};var t=[0.9,1,1.125,1.25].indexOf(s.textScale)>=0?s.textScale:1;document.documentElement.style.setProperty("--text-scale",String(t));if(["en","hi","te","ta","kn"].indexOf(s.lang)>=0)document.documentElement.lang=s.lang;}catch(e){}`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${atkinson.variable} ${atkinsonMono.variable} ${anekDeva.variable} ${anekTelugu.variable} ${anekTamil.variable} ${anekKannada.variable} h-full`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: EARLY_SETTINGS }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
      </head>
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
            <Suspense fallback={<p className="mx-auto max-w-[1200px] px-8 py-16 text-ink-soft">Loading…</p>}>
              <AccessGuard>{children}</AccessGuard>
            </Suspense>
          </main>
          <Suspense>
            <PageMotion />
          </Suspense>
          <SiteFooter />
          <Suspense>
            <EngineHost />
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
