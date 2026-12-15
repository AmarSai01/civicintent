"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/access";
import { ArrowRight, Mic } from "lucide-react";
import { useMe, useStore } from "@/lib/store";
import { speechLang, useT } from "@/lib/i18n";
import type { Lang } from "@/lib/types";
import { startIntent } from "@/engine/civic/run";
import { cx } from "./ui";

export const examplePrompts: Record<Lang, string>[] = [
  {
    en: "Apply for an income certificate and pay the fee",
    hi: "आय प्रमाण पत्र के लिए आवेदन करो और फीस भरो",
    te: "ఆదాయ ధృవీకరణ పత్రానికి దరఖాస్తు చేసి ఫీజు కట్టు",
    ta: "வருமானச் சான்றிதழுக்கு விண்ணப்பித்து கட்டணம் செலுத்து",
    kn: "ಆದಾಯ ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಶುಲ್ಕ ಪಾವತಿಸು",
  },
  { en: "Pay my electricity bill", hi: "मेरा बिजली का बिल भर दो", te: "నా కరెంటు బిల్లు కట్టు", ta: "என் மின் கட்டணத்தைச் செலுத்து", kn: "ನನ್ನ ವಿದ್ಯುತ್ ಬಿಲ್ ಪಾವತಿಸು" },
  {
    en: "Why was my application sent back? Fix it",
    hi: "मेरा आवेदन क्यों लौटाया गया? ठीक कर दो",
    te: "నా దరఖాస్తు ఎందుకు తిరిగి వచ్చింది? సరిచేయి",
    ta: "என் விண்ணப்பம் ஏன் திருப்பி அனுப்பப்பட்டது? சரி செய்",
    kn: "ನನ್ನ ಅರ್ಜಿಯನ್ನು ಯಾಕೆ ಹಿಂದಕ್ಕೆ ಕಳುಹಿಸಲಾಯಿತು? ಸರಿಪಡಿಸು",
  },
  { en: "Which schemes can I get?", hi: "मुझे कौन सी योजनाएँ मिल सकती हैं?", te: "నాకు ఏ పథకాలు వస్తాయి?", ta: "எனக்கு எந்தத் திட்டங்கள் கிடைக்கும்?", kn: "ನನಗೆ ಯಾವ ಯೋಜನೆಗಳು ಸಿಗುತ್ತವೆ?" },
];


/** Staff get examples for their own job, so every chip runs something they are allowed to do. */
const staffPrompts: Record<"officer" | "admin", Record<Lang, string>[]> = {
  officer: [
    { en: "Approve Ravi Kumar's application", hi: "रवि कुमार का आवेदन स्वीकृत करो", te: "రవి కుమార్ దరఖాస్తును ఆమోదించు", ta: "ரவி குமாரின் விண்ணப்பத்தை அங்கீகரி", kn: "ರವಿ ಕುಮಾರ್ ಅವರ ಅರ್ಜಿಯನ್ನು ಅನುಮೋದಿಸು" },
    { en: "Open the review queue", hi: "समीक्षा सूची खोलो", te: "పరిశీలన జాబితా తెరువు", ta: "பரிசீலனைப் பட்டியலைத் திற", kn: "ಪರಿಶೀಲನಾ ಸರದಿಯನ್ನು ತೆರೆ" },
    { en: "Show my activity", hi: "मेरी गतिविधि दिखाओ", te: "నా కార్యకలాపాలు చూపించు", ta: "என் செயல்பாடுகளைக் காட்டு", kn: "ನನ್ನ ಚಟುವಟಿಕೆ ತೋರಿಸು" },
  ],
  admin: [
    { en: "Show the activity log", hi: "गतिविधि लॉग दिखाओ", te: "కార్యకలాపాల లాగ్ చూపించు", ta: "செயல்பாட்டுப் பதிவைக் காட்டு", kn: "ಚಟುವಟಿಕೆ ಲಾಗ್ ತೋರಿಸು" },
    { en: "Open the review queue", hi: "समीक्षा सूची खोलो", te: "పరిశీలన జాబితా తెరువు", ta: "பரிசீலனைப் பட்டியலைத் திற", kn: "ಪರಿಶೀಲನಾ ಸರದಿಯನ್ನು ತೆರೆ" },
  ],
};

type SR = {
  lang: string;
  interimResults: boolean;
  onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

/** The request box: hands the sentence to the intent engine (understand → plan → approve → run). */
export function IntentBar({ size = "lg", id = "intent", autoFocus = false, onSubmitted }: { size?: "lg" | "md"; id?: string; autoFocus?: boolean; onSubmitted?: () => void }) {
  const t = useT();
  const lang = useStore((s) => s.lang);
  const role = useMe().role;
  const prompts = role === "citizen" ? examplePrompts : staffPrompts[role];
  const router = useRouter();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<"" | "voiceNoSpeech" | "voiceDenied" | "voiceFailed" | "voiceUnsupported">("");
  const inputRef = useRef<HTMLInputElement>(null);
  const recRef = useRef<SR | null>(null);

  // stop the microphone if the box goes away mid-sentence
  useEffect(() => () => recRef.current?.abort(), []);

  function run(q: string) {
    recRef.current?.stop();
    // only a logged-in person can have the engine act for them
    if (useAuth.getState().status !== "in") {
      router.push("/login");
      return;
    }
    void startIntent(q);
    onSubmitted?.();
  }

  function listen() {
    // a second tap stops listening (and keeps what was heard so far)
    if (recRef.current) {
      recRef.current.stop();
      return;
    }
    const W = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const Ctor = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    setVoiceNote("");
    if (!Ctor) {
      setVoiceNote("voiceUnsupported");
      return;
    }
    const rec = new Ctor();
    rec.lang = speechLang[lang];
    rec.interimResults = true; // words appear in the box while the person is still speaking
    let heard = "";
    rec.onresult = (e) => {
      heard = Array.from(e.results, (r) => r[0].transcript).join("");
      setText(heard);
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      setVoiceNote(e.error === "no-speech" ? "voiceNoSpeech" : e.error === "not-allowed" || e.error === "service-not-allowed" ? "voiceDenied" : "voiceFailed");
    };
    rec.onend = () => {
      if (recRef.current === rec) recRef.current = null;
      setListening(false);
      if (heard) inputRef.current?.focus();
    };
    recRef.current = rec;
    setListening(true);
    try {
      rec.start();
    } catch {
      recRef.current = null;
      setListening(false);
      setVoiceNote("voiceFailed");
    }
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
      <label htmlFor={id} className={cx("mb-2.5 block font-medium", big ? "text-[1.15rem]" : "text-[1rem]")}>
        {t("intentLabel")}
      </label>
      <div
        className={cx(
          "chunk flex flex-col gap-2 rounded-[var(--radius-card)] border-2 bg-paper p-2 transition-colors sm:flex-row sm:flex-wrap sm:items-center",
          listening ? "border-bad ring-4 ring-bad/25" : "border-ink",
          big && "sm:p-2.5",
        )}
      >
        <input
          ref={inputRef}
          id={id}
          autoFocus={autoFocus}
          name="intent"
          autoComplete="off"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setVoiceNote("");
          }}
          placeholder={listening ? t("speakNow") : t("intentPlaceholder")}
          className={cx("min-h-14 min-w-0 flex-1 rounded-xl bg-transparent px-3 sm:min-w-[10rem] text-ink placeholder:text-ink-soft/80 focus:outline-none", big ? "text-[1.15rem]" : "text-[1rem]")}
        />
        <div className="flex min-w-0 flex-wrap gap-2 sm:ml-auto sm:shrink-0">
          <button
            type="button"
            onClick={listen}
            aria-pressed={listening}
            aria-label={listening ? t("listening") : undefined}
            title={listening ? t("listening") : undefined}
            className={cx(
              "inline-flex min-h-14 flex-1 basis-auto items-center justify-center gap-2 rounded-xl px-4 font-semibold transition-colors sm:flex-none cursor-pointer",
              listening ? "bg-bad text-paper" : "bg-sand-2 text-ink hover:bg-sand",
            )}
          >
            {listening ? (
              <>
                <span aria-hidden className="relative grid h-5 w-5 place-items-center">
                  <span className="absolute inset-0 rounded-full bg-paper/40 motion-safe:animate-ping" />
                  <Mic size={20} className="relative" />
                </span>
                {t("listeningShort")}
              </>
            ) : (
              <>
                <Mic aria-hidden size={20} />
                {t("speak")}
              </>
            )}
          </button>
          <button type="submit" className="inline-flex min-h-14 flex-[2] basis-auto items-center justify-center text-center gap-2 rounded-xl bg-coral px-6 font-bold text-ink-strong transition-transform hover:-translate-y-0.5 active:translate-y-px sm:flex-none cursor-pointer">
            {t("doIt")}
            <ArrowRight aria-hidden size={20} />
          </button>
        </div>
      </div>
      <p role="status" className={cx("text-[0.95rem] font-medium", (listening || voiceNote) && "mt-2", voiceNote ? "text-bad" : "text-ink-soft")}>
        {listening ? (
          <span className="inline-flex items-center gap-2">
            <span aria-hidden className="h-2.5 w-2.5 rounded-full bg-bad motion-safe:animate-pulse" />
            {t("listening")}
          </span>
        ) : (
          voiceNote && t(voiceNote)
        )}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2" aria-label="Examples">
        {prompts.map((p) => (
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
