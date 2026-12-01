"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Mic } from "lucide-react";
import { useStore } from "@/lib/store";
import { speechLang, useT } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { services } from "@/lib/seed";
import { cx } from "./ui";

export const examplePrompts: Record<Lang, string>[] = [
  {
    en: "Apply for an income certificate and pay the fee",
    hi: "आय प्रमाण पत्र के लिए आवेदन करो और फीस भरो",
    te: "ఆదాయ ధృవీకరణ పత్రానికి దరఖాస్తు చేసి ఫీజు కట్టు",
    ta: "வருமானச் சான்றிதழுக்கு விண்ணப்பித்து கட்டணம் செலுத்து",
  },
  { en: "Pay my electricity bill", hi: "मेरा बिजली का बिल भर दो", te: "నా కరెంటు బిల్లు కట్టు", ta: "என் மின் கட்டணத்தைச் செலுத்து" },
  {
    en: "Why was my application sent back? Fix it",
    hi: "मेरा आवेदन क्यों लौटाया गया? ठीक कर दो",
    te: "నా దరఖాస్తు ఎందుకు తిరిగి వచ్చింది? సరిచేయి",
    ta: "என் விண்ணப்பம் ஏன் திருப்பி அனுப்பப்பட்டது? சரி செய்",
  },
  { en: "Which schemes can I get?", hi: "मुझे कौन सी योजनाएँ मिल सकती हैं?", te: "నాకు ఏ పథకాలు వస్తాయి?", ta: "எனக்கு எந்தத் திட்டங்கள் கிடைக்கும்?" },
];


/** Telugu/Tamil word stems per service, so inflected forms (e.g. పత్రానికి, சான்றிதழுக்கு) still match. */
const indicStems: Record<string, string[]> = {
  "income-certificate": ["ఆదాయ", "வருமான"],
  "residence-certificate": ["నివాస", "இருப்பிட"],
  "birth-certificate": ["జనన", "பிறப்பு"],
  "senior-citizen-card": ["వృద్ధుల", "மூத்த குடிமக்கள்"],
  "water-connection": ["నీటి కనెక్షన్", "குடிநீர் இணைப்பு"],
  "trade-licence": ["వ్యాపార", "வணிக"],
  "land-record-copy": ["భూమి", "நிலப்"],
  "learner-permit": ["డ్రైవింగ్", "ஓட்டுநர்"],
  "ration-card-update": ["రేషన్", "குடும்ப அட்டை"],
};

/** The request box: matches the sentence to the right page (the intent engine replaces this). */
export function IntentBar({ size = "lg" }: { size?: "lg" | "md" }) {
  const t = useT();
  const lang = useStore((s) => s.lang);
  const router = useRouter();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  function run(q: string) {
    const s = q.toLowerCase();
    if (/reject|sent back|fix|लौटा|ठीक|తిరిగి|సరిచే|திருப்பி|சரி செய்/.test(s)) return router.push("/applications");
    if (/bill|बिल|బిల్లు|மின் கட்டண|குடிநீர் கட்டண|சொத்து வரி/.test(s)) return router.push("/bills");
    if (/scheme|योजना|योजनाएँ|పథక|திட்ட/.test(s)) return router.push("/schemes");
    if (/complain|शिकायत|ఫిర్యాదు|புகார்/.test(s)) return router.push("/complaints");
    const svc = services.find(
      (x) =>
        x.keywords.some((k) => s.includes(k.toLowerCase())) ||
        s.includes(x.name.toLowerCase()) ||
        (indicStems[x.slug] ?? []).some((stem) => s.includes(stem)),
    );
    if (svc) return router.push(`/services/${svc.slug}`);
    router.push(`/services?q=${encodeURIComponent(q)}`);
  }

  function listen() {
    type SR = { lang: string; interimResults: boolean; onresult: (e: { results: { 0: { transcript: string } }[] }) => void; onend: () => void; start: () => void };
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!Ctor) {
      alert("Voice input is not supported in this browser. Please type instead.");
      return;
    }
    const rec = new Ctor();
    rec.lang = speechLang[lang];
    rec.interimResults = false;
    rec.onresult = (e) => setText(e.results[0][0].transcript);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  const big = size === "lg";
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (text.trim()) run(text.trim());
      }}
      className="w-full"
    >
      <label htmlFor="intent" className={cx("mb-2.5 block font-medium", big ? "text-[1.15rem]" : "text-[1rem]")}>
        {t("intentLabel")}
      </label>
      <div className={cx("chunk flex flex-col gap-2 rounded-[20px] border-2 border-ink bg-paper p-2 sm:flex-row sm:flex-wrap sm:items-center", big && "sm:p-2.5")}>
        <input
          ref={inputRef}
          id="intent"
          name="intent"
          autoComplete="off"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("intentPlaceholder")}
          className={cx("min-h-14 min-w-0 flex-1 rounded-xl bg-transparent px-3 sm:min-w-[10rem] text-ink placeholder:text-ink-soft/80 focus:outline-none", big ? "text-[1.15rem]" : "text-[1rem]")}
        />
        <div className="flex shrink-0 gap-2 sm:ml-auto">
          <button
            type="button"
            onClick={listen}
            aria-pressed={listening}
            className={cx(
              "inline-flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl px-4 font-semibold transition-colors sm:flex-none cursor-pointer",
              listening ? "bg-bad text-paper" : "bg-sand-2 text-ink hover:bg-sand",
            )}
          >
            <Mic aria-hidden size={20} />
            {listening ? "…" : t("speak")}
          </button>
          <button type="submit" className="inline-flex min-h-14 flex-[2] items-center justify-center gap-2 rounded-2xl bg-coral px-6 font-bold text-ink transition-transform hover:-translate-y-0.5 active:translate-y-px sm:flex-none cursor-pointer">
            {t("doIt")}
            <ArrowRight aria-hidden size={20} />
          </button>
        </div>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Examples">
        {examplePrompts.map((p) => (
          <li key={p.en}>
            <button
              type="button"
              onClick={() => {
                setText(p[lang]);
                inputRef.current?.focus();
              }}
              className="min-h-11 rounded-full border-2 border-transparent bg-paper/80 px-4 text-left text-[0.92rem] transition-colors hover:border-ink hover:bg-paper cursor-pointer"
            >
              {p[lang]}
            </button>
          </li>
        ))}
      </ul>
    </form>
  );
}
