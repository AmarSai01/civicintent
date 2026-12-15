"use client";

import { ButtonLink, Container } from "@/components/ui";
import { useTx } from "@/lib/i18n";

/** Shown for any address that does not exist on the site. */
export default function NotFound() {
  const tx = useTx();
  return (
    <Container className="grid grid-cols-1 items-center gap-8 py-16 md:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] md:py-24">
      <div>
        <p className="num font-bold text-ink-2">404 · {tx("wrong turn", "गलत मोड़", "తప్పు మలుపు", "தவறான திருப்பம்", "ತಪ್ಪು ತಿರುವು")}</p>
        <h1 className="mt-2 text-[2.4rem] leading-[1.05] sm:text-[3.2rem]">
          {tx("This road doesn't lead to an office.", "यह रास्ता किसी दफ़्तर तक नहीं जाता।", "ఈ దారి ఏ కార్యాలయానికీ వెళ్ళదు.", "இந்தச் சாலை எந்த அலுவலகத்துக்கும் செல்லாது.", "ಈ ರಸ್ತೆ ಯಾವುದೇ ಕಚೇರಿಗೆ ಹೋಗುವುದಿಲ್ಲ.")}
        </h1>
        <p className="mt-4 max-w-xl text-[1.1rem] text-ink-soft">
          {tx(
            "The page you asked for isn't here. It may have moved, or the address has a typo.",
            "आपने जो पेज माँगा वह यहाँ नहीं है। शायद वह हट गया है या पते में गलती है।",
            "మీరు అడిగిన పేజీ ఇక్కడ లేదు. అది మారి ఉండవచ్చు, లేదా చిరునామాలో తప్పు ఉండవచ్చు.",
            "நீங்கள் கேட்ட பக்கம் இங்கே இல்லை. அது மாறியிருக்கலாம், அல்லது முகவரியில் பிழை இருக்கலாம்.",
            "ನೀವು ಕೇಳಿದ ಪುಟ ಇಲ್ಲಿ ಇಲ್ಲ. ಅದು ಸ್ಥಳಾಂತರಗೊಂಡಿರಬಹುದು, ಅಥವಾ ವಿಳಾಸದಲ್ಲಿ ತಪ್ಪಿರಬಹುದು.",
          )}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <ButtonLink href="/">{tx("Go to home", "होम पर जाएँ", "హోమ్‌కి వెళ్ళండి", "முகப்புக்குச் செல்லவும்", "ಮುಖಪುಟಕ್ಕೆ ಹೋಗಿ")}</ButtonLink>
          <ButtonLink href="/services" variant="secondary">
            {tx("All services", "सभी सेवाएँ", "అన్ని సేవలు", "அனைத்துச் சேவைகள்", "ಎಲ್ಲಾ ಸೇವೆಗಳು")}
          </ButtonLink>
        </div>
      </div>
      <svg viewBox="0 0 220 170" aria-hidden="true" className="mx-auto w-full max-w-[420px]">
        <polygon points="10,110 110,60 210,110 110,160" fill="var(--sand-2)" stroke="var(--line)" strokeWidth={1.5} />
        <path d="M40 120 C 80 100, 90 130, 130 110 S 175 70, 190 60" fill="none" stroke="var(--ink)" strokeWidth={3} strokeDasharray="2 7" strokeLinecap="round" />
        <circle cx="40" cy="120" r="7" fill="var(--coral)" stroke="var(--ink)" strokeWidth={2} />
        <g transform="translate(150 22)">
          <rect width="56" height="26" rx="13" fill="var(--sun)" stroke="var(--ink)" strokeWidth={2} />
          <text x="28" y="18" textAnchor="middle" fontSize="14" fontWeight={800} fill="var(--ink)">
            ?
          </text>
        </g>
      </svg>
    </Container>
  );
}
