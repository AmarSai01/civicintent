"use client";

import Link from "next/link";
import { useMe, useStore } from "@/lib/store";
import { accessTo, useAuth } from "@/lib/access";
import { useTx } from "@/lib/i18n";
import { AUTHOR_NAME, AUTHOR_URL } from "@/lib/site";
import type { Lang } from "@/lib/types";
import { Container, cx } from "./ui";

const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: "en", label: "EN", name: "English" },
  { id: "hi", label: "हिं", name: "हिन्दी" },
  { id: "te", label: "తె", name: "తెలుగు" },
  { id: "ta", label: "த", name: "தமிழ்" },
  { id: "kn", label: "ಕ", name: "ಕನ್ನಡ" },
];

export const REPO_URL = "https://github.com/AmarSai01/civicintent";

const link = "inline-flex min-h-11 items-center text-paper underline decoration-aqua/50 underline-offset-4 hover:decoration-sun";

export function SiteFooter() {
  const tx = useTx();
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const reset = useStore((s) => s.resetDemo);
  const failNext = useStore((s) => s.gatewayFailNext);
  const setFailNext = useStore((s) => s.setGatewayFailNext);
  const signedIn = useAuth((s) => s.status) === "in";
  const role = useMe().role;

  const allColumns: { title: string; links: [string, string][] }[] = [
    {
      title: tx("Use the portal", "पोर्टल का उपयोग", "పోర్టల్ వాడండి", "போர்ட்டலைப் பயன்படுத்துங்கள்", "ಪೋರ್ಟಲ್ ಬಳಸಿ"),
      links: [
        ["/services", tx("Services", "सेवाएँ", "సేవలు", "சேவைகள்", "ಸೇವೆಗಳು")],
        ["/bills", tx("Pay a bill", "बिल भरें", "బిల్లు చెల్లించండి", "கட்டணம் செலுத்துங்கள்", "ಬಿಲ್ ಪಾವತಿಸಿ")],
        ["/schemes", tx("Schemes", "योजनाएँ", "పథకాలు", "திட்டங்கள்", "ಯೋಜನೆಗಳು")],
        ["/complaints", tx("Report a problem", "समस्या बताएँ", "సమస్యను తెలియజేయండి", "பிரச்சினையைத் தெரிவிக்கவும்", "ಸಮಸ್ಯೆಯನ್ನು ತಿಳಿಸಿ")],
      ],
    },
    {
      title: tx("Understand it", "इसे समझें", "దీన్ని అర్థం చేసుకోండి", "இதைப் புரிந்துகொள்ளுங்கள்", "ಇದನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಿ"),
      links: [
        ["/how-it-works", tx("How it works", "यह कैसे काम करता है", "ఇది ఎలా పనిచేస్తుంది", "இது எப்படி வேலை செய்கிறது", "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ")],
        ["/about", tx("About CivicIntent", "CivicIntent के बारे में", "CivicIntent గురించి", "CivicIntent பற்றி", "CivicIntent ಬಗ್ಗೆ")],
        ["/activity", tx("Activity log", "गतिविधि लॉग", "కార్యకలాపాల లాగ్", "செயல்பாட்டுப் பதிவு", "ಚಟುವಟಿಕೆ ಲಾಗ್")],
      ],
    },
    {
      title: tx("Help", "सहायता", "సహాయం", "உதவி", "ಸಹಾಯ"),
      links: [
        ["/help", tx("Help and questions", "सहायता और प्रश्न", "సహాయం, ప్రశ్నలు", "உதவி, கேள்விகள்", "ಸಹಾಯ ಮತ್ತು ಪ್ರಶ್ನೆಗಳು")],
        ["/accessibility", tx("Accessibility", "सुलभता", "సులభ వినియోగం", "அணுகல்தன்மை", "ಪ್ರವೇಶಸಾಧ್ಯತೆ")],
        [REPO_URL, tx("Source code", "सोर्स कोड", "సోర్స్ కోడ్", "மூலக் குறியீடு", "ಮೂಲ ಕೋಡ್")],
      ],
    },
  ];

  // another role's pages are left out; visitors still see them (they lead to the login page)
  const columns = allColumns
    .map((c) => ({ ...c, links: c.links.filter(([href]) => href.startsWith("https://") || accessTo(href, signedIn ? role : null) !== "not-yours") }))
    .filter((c) => c.links.length > 0);

  return (
    <footer className="mt-20 bg-ink text-paper">
      <Container className="py-10">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-[1.3fr_repeat(3,minmax(0,1fr))]">
          <div>
            <p className="flex items-center gap-2.5 text-[1.3rem] font-bold">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-strong ring-2 ring-aqua/40">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--sun)" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 21h18M4 10h16M12 3 3.5 8h17zM6 10v8M10 10v8M14 10v8M18 10v8M4 18h16" />
                </svg>
              </span>
              <span>
                Civic<span className="text-aqua">Intent</span>
              </span>
            </p>
            <p className="mt-3 max-w-sm text-[0.95rem] text-sand">
              {tx(
                "Every office. One walk. A demonstration portal: all people, services, departments and numbers are fictional.",
                "हर दफ़्तर, एक ही रास्ता। यह एक प्रदर्शन पोर्टल है: सभी लोग, सेवाएँ, विभाग और नंबर काल्पनिक हैं।",
                "ప్రతి కార్యాలయం, ఒకే దారి. ఇది ప్రదర్శన పోర్టల్: వ్యక్తులు, సేవలు, శాఖలు, సంఖ్యలు అన్నీ కల్పితం.",
                "ஒவ்வொரு அலுவலகமும், ஒரே வழி. இது ஒரு செயல்விளக்க போர்ட்டல்: மக்கள், சேவைகள், துறைகள், எண்கள் அனைத்தும் கற்பனையானவை.",
                "ಪ್ರತಿ ಕಚೇರಿ. ಒಂದೇ ನಡಿಗೆ. ಇದು ಪ್ರದರ್ಶನಕ್ಕಾಗಿ ಇರುವ ಪೋರ್ಟಲ್: ಎಲ್ಲಾ ಜನರು, ಸೇವೆಗಳು, ಇಲಾಖೆಗಳು ಮತ್ತು ಸಂಖ್ಯೆಗಳು ಕಾಲ್ಪನಿಕ.",
              )}
            </p>
            <p className="mt-2 max-w-sm text-[0.95rem] text-sand">
              {tx("Open source under the MIT licence.", "MIT लाइसेंस के तहत ओपन सोर्स।", "MIT లైసెన్స్ కింద ఓపెన్ సోర్స్.", "MIT உரிமத்தின் கீழ் திறந்த மூலம்.", "MIT ಪರವಾನಗಿಯಡಿ ಮುಕ್ತ ಮೂಲ.")}
            </p>
            <p className="mt-2 max-w-sm text-[0.95rem] text-sand">
              {tx("Designed and built by", "डिज़ाइन और निर्माण:", "రూపకల్పన, నిర్మాణం:", "வடிவமைத்து உருவாக்கியவர்:", "ವಿನ್ಯಾಸ ಮತ್ತು ನಿರ್ಮಾಣ:")}{" "}
              <a href={AUTHOR_URL} target="_blank" rel="author noopener noreferrer" lang="en" className="font-bold text-paper underline decoration-aqua/50 underline-offset-4 hover:decoration-sun">
                {AUTHOR_NAME}
                <span className="sr-only"> (GitHub, {tx("opens in a new tab", "नए टैब में खुलता है", "కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది", "புதிய தாவலில் திறக்கும்", "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ")})</span>
              </a>
            </p>
          </div>
          {columns.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <p className="font-bold text-sun">{c.title}</p>
              <ul className="mt-1">
                {c.links.map(([href, label]) => (
                  <li key={href}>
                    {href.startsWith("https://") ? (
                      <a href={href} target="_blank" rel="noopener noreferrer" className={cx(link, "gap-2")}>
                        <svg width="18" height="18" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" className="shrink-0">
                          <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
                        </svg>
                        {label}
                        <span className="sr-only"> (GitHub, {tx("opens in a new tab", "नए टैब में खुलता है", "కొత్త ట్యాబ్‌లో తెరుచుకుంటుంది", "புதிய தாவலில் திறக்கும்", "ಹೊಸ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ತೆರೆಯುತ್ತದೆ")})</span>
                      </a>
                    ) : (
                      <Link href={href} className={link}>
                        {label}
                      </Link>
                    )}
                  </li>
                ))}
                {c.title === allColumns[2].title && (
                  <li className="mt-1">
                    <div role="group" aria-label={tx("Language", "भाषा", "భాష", "மொழி", "ಭಾಷೆ")} className="flex flex-wrap gap-1.5">
                      {LANGS.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          lang={l.id}
                          aria-label={l.name}
                          aria-pressed={lang === l.id}
                          onClick={() => setLang(l.id)}
                          className={cx("min-h-11 min-w-11 cursor-pointer rounded-xl border-2 px-2.5 font-bold", lang === l.id ? "border-sun bg-sun text-ink" : "border-aqua/50 bg-transparent text-paper hover:border-sun")}
                        >
                          {l.label}
                        </button>
                      ))}
                    </div>
                  </li>
                )}
              </ul>
            </nav>
          ))}
        </div>

        {signedIn && (
        <div className="mt-8 flex flex-col gap-2 border-t-2 border-aqua/30 pt-4 text-[0.92rem] text-sand sm:flex-row sm:items-center sm:justify-between">
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2" title="Demo control: the next payment times out once, so you can see the engine retry">
            <input type="checkbox" className="h-5 w-5 accent-[var(--sun)]" checked={failNext} onChange={(e) => setFailNext(e.target.checked)} />
            {tx("Demo: next payment fails once", "डेमो: अगला भुगतान एक बार असफल होगा", "డెమో: తదుపరి చెల్లింపు ఒకసారి విఫలమవుతుంది", "டெமோ: அடுத்த பணம் செலுத்துதல் ஒருமுறை தோல்வியடையும்", "ಡೆಮೊ: ಮುಂದಿನ ಪಾವತಿ ಒಮ್ಮೆ ವಿಫಲವಾಗುತ್ತದೆ")}
          </label>
          <button
            type="button"
            onClick={() => {
              if (confirm("Reset all demo data to the starting state?")) reset();
            }}
            className="min-h-11 cursor-pointer self-start rounded-xl underline decoration-aqua/50 underline-offset-4 hover:decoration-sun sm:self-auto"
          >
            {tx("Reset demo data", "डेमो डेटा रीसेट करें", "డెమో డేటాను రీసెట్ చేయండి", "டெமோ தரவை மீட்டமைக்கவும்", "ಡೆಮೊ ಡೇಟಾವನ್ನು ಮರುಹೊಂದಿಸಿ")}
          </button>
        </div>
        )}
      </Container>
    </footer>
  );
}
