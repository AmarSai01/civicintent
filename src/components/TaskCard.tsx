"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, Volume2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { speechLang } from "@/lib/i18n";
import { say, type Text } from "@/engine/core";
import { answerAsk, approvePlan, chooseClarify, closeCard, resumeRun, setNavigator, stopRun, useRun } from "@/engine/civic/run";
import { cx } from "./ui";
import type { Lang } from "@/lib/types";
import type { ParsedIntent } from "@/engine/civic/rules";

const L = {
  understanding: { en: "Understanding…", hi: "समझ रहे हैं…", te: "అర్థం చేసుకుంటోంది…", ta: "புரிந்துகொள்கிறது…", kn: "ಅರ್ಥಮಾಡಿಕೊಳ್ಳುತ್ತಿದೆ…" },
  plan: { en: "Here's my plan", hi: "मेरी योजना", te: "నా ప్రణాళిక", ta: "என் திட்டம்", kn: "ನನ್ನ ಕಾರ್ಯಯೋಜನೆ" },
  youSaid: { en: "You said", hi: "आपने कहा", te: "మీరు చెప్పింది", ta: "நீங்கள் சொன்னது", kn: "ನೀವು ಹೇಳಿದ್ದು" },
  willDo: { en: "I'll do {n} things for you:", hi: "मैं आपके लिए {n} काम करूँगा:", te: "మీ కోసం {n} పనులు చేస్తాను:", ta: "உங்களுக்காக {n} வேலைகள் செய்வேன்:", kn: "ನಿಮಗಾಗಿ {n} ಕೆಲಸಗಳನ್ನು ಮಾಡುತ್ತೇನೆ:" },
  askFirst: { en: "I'll ask you first", hi: "पहले आपसे पूछूँगा", te: "ముందు మిమ్మల్ని అడుగుతాను", ta: "முதலில் உங்களிடம் கேட்பேன்", kn: "ಮೊದಲು ನಿಮ್ಮನ್ನು ಕೇಳುತ್ತೇನೆ" },
  yesGo: { en: "Yes, go ahead", hi: "हाँ, आगे बढ़ें", te: "సరే, కొనసాగించండి", ta: "சரி, தொடருங்கள்", kn: "ಸರಿ, ಮುಂದುವರಿಸಿ" },
  cancel: { en: "No, cancel", hi: "नहीं, रद्द करें", te: "వద్దు, రద్దు చేయండి", ta: "வேண்டாம், ரத்து செய்", kn: "ಬೇಡ, ರದ್ದುಮಾಡಿ" },
  working: { en: "Working on it", hi: "काम चल रहा है", te: "పని జరుగుతోంది", ta: "வேலை நடக்கிறது", kn: "ಕೆಲಸ ನಡೆಯುತ್ತಿದೆ" },
  stop: { en: "Stop", hi: "रोकें", te: "ఆపండి", ta: "நிறுத்து", kn: "ನಿಲ್ಲಿಸಿ" },
  question: { en: "One question first", hi: "पहले एक सवाल", te: "ముందు ఒక ప్రశ్న", ta: "முதலில் ஒரு கேள்வி", kn: "ಮೊದಲು ಒಂದು ಪ್ರಶ್ನೆ" },
  yes: { en: "Yes", hi: "हाँ", te: "అవును", ta: "ஆம்", kn: "ಹೌದು" },
  notNow: { en: "Not now", hi: "अभी नहीं", te: "ఇప్పుడు వద్దు", ta: "இப்போது வேண்டாம்", kn: "ಈಗ ಬೇಡ" },
  stopped: { en: "Stopped", hi: "रोक दिया", te: "ఆపివేయబడింది", ta: "நிறுத்தப்பட்டது", kn: "ನಿಲ್ಲಿಸಲಾಗಿದೆ" },
  stoppedMsg: { en: "I stopped where you asked. Everything done so far is saved.", hi: "आपके कहने पर रोक दिया। अब तक का काम सहेजा गया है।", te: "మీరు చెప్పిన చోట ఆపాను. ఇప్పటివరకు చేసినది భద్రంగా ఉంది.", ta: "நீங்கள் சொன்ன இடத்தில் நிறுத்தினேன். இதுவரை செய்தது சேமிக்கப்பட்டது.", kn: "ನೀವು ಹೇಳಿದಲ್ಲಿ ನಿಲ್ಲಿಸಿದೆ. ಇಲ್ಲಿಯವರೆಗೆ ಮಾಡಿದ್ದೆಲ್ಲ ಉಳಿಸಲಾಗಿದೆ." },
  declined: { en: "Okay, I've stopped", hi: "ठीक है, रोक दिया", te: "సరే, ఆపాను", ta: "சரி, நிறுத்தினேன்", kn: "ಸರಿ, ನಿಲ್ಲಿಸಿದೆ" },
  declinedMsg: { en: "Nothing was paid or sent. Everything so far is saved, so you can continue later.", hi: "कुछ भी भुगतान या भेजा नहीं गया। अब तक का काम सहेजा गया है।", te: "ఏదీ చెల్లించలేదు, పంపలేదు. ఇప్పటివరకు చేసినది భద్రంగా ఉంది.", ta: "எதுவும் செலுத்தப்படவில்லை, அனுப்பப்படவில்லை. இதுவரை செய்தது சேமிக்கப்பட்டது.", kn: "ಏನನ್ನೂ ಪಾವತಿಸಿಲ್ಲ, ಕಳುಹಿಸಿಲ್ಲ. ಇಲ್ಲಿಯವರೆಗಿನದೆಲ್ಲ ಉಳಿಸಲಾಗಿದೆ, ನಂತರ ಮುಂದುವರಿಸಬಹುದು." },
  resume: { en: "Continue from here", hi: "यहीं से आगे बढ़ें", te: "ఇక్కడి నుండి కొనసాగించండి", ta: "இங்கிருந்து தொடரவும்", kn: "ಇಲ್ಲಿಂದ ಮುಂದುವರಿಸಿ" },
  close: { en: "Close", hi: "बंद करें", te: "మూసివేయండి", ta: "மூடு", kn: "ಮುಚ್ಚಿ" },
  done: { en: "Done", hi: "हो गया", te: "పూర్తయింది", ta: "முடிந்தது", kn: "ಮುಗಿದಿದೆ" },
  saved: { en: "clicks saved. You said one sentence instead of {m} clicks.", hi: "क्लिक बचे। {m} क्लिक की जगह एक वाक्य।", te: "క్లిక్‌లు ఆదా. {m} క్లిక్‌లకు బదులు ఒక్క వాక్యం.", ta: "கிளிக்குகள் சேமிப்பு. {m} கிளிக்குகளுக்குப் பதில் ஒரு வாக்கியம்.", kn: "ಕ್ಲಿಕ್‌ಗಳು ಉಳಿದವು. {m} ಕ್ಲಿಕ್‌ಗಳ ಬದಲು ನೀವು ಒಂದೇ ವಾಕ್ಯ ಹೇಳಿದಿರಿ." },
  another: { en: "Do something else", hi: "कोई और काम", te: "ఇంకో పని", ta: "வேறு வேலை", kn: "ಬೇರೆ ಕೆಲಸ ಮಾಡಿ" },
  replay: { en: "Replay how it was done →", hi: "देखें यह कैसे हुआ →", te: "ఇది ఎలా జరిగిందో మళ్ళీ చూడండి →", ta: "இது எப்படி நடந்தது என்று மீண்டும் பாருங்கள் →", kn: "ಇದು ಹೇಗೆ ನಡೆಯಿತು ಎಂದು ಮತ್ತೆ ನೋಡಿ →" },
  how: { en: "See every step in the activity log →", hi: "गतिविधि में हर कदम देखें →", te: "కార్యకలాపాల్లో ప్రతి అడుగు చూడండి →", ta: "செயல்பாட்டில் ஒவ்வொரு படியையும் பாருங்கள் →", kn: "ಚಟುವಟಿಕೆ ಲಾಗ್‌ನಲ್ಲಿ ಪ್ರತಿ ಹಂತ ನೋಡಿ →" },
  denied: { en: "Not allowed", hi: "अनुमति नहीं", te: "అనుమతి లేదు", ta: "அனுமதி இல்லை", kn: "ಅನುಮತಿ ಇಲ್ಲ" },
  deniedMsg: { en: "Your role can't do this step. Nothing was changed, and this attempt was recorded.", hi: "आपकी भूमिका यह कदम नहीं कर सकती। कुछ नहीं बदला, और यह कोशिश दर्ज हुई।", te: "మీ పాత్రకు ఈ అడుగు అనుమతి లేదు. ఏదీ మారలేదు, ఈ ప్రయత్నం నమోదైంది.", ta: "உங்கள் பங்கிற்கு இந்தப் படிக்கு அனுமதி இல்லை. எதுவும் மாறவில்லை, இந்த முயற்சி பதிவானது.", kn: "ನಿಮ್ಮ ಪಾತ್ರಕ್ಕೆ ಈ ಹಂತ ಮಾಡಲು ಅನುಮತಿ ಇಲ್ಲ. ಏನೂ ಬದಲಾಗಿಲ್ಲ, ಮತ್ತು ಈ ಪ್ರಯತ್ನವನ್ನು ದಾಖಲಿಸಲಾಗಿದೆ." },
  failed: { en: "I couldn't finish", hi: "पूरा नहीं कर सका", te: "పూర్తి చేయలేకపోయాను", ta: "முடிக்க முடியவில்லை", kn: "ಮುಗಿಸಲು ಆಗಲಿಲ್ಲ" },
  tryAgain: { en: "Try this step again", hi: "यह कदम फिर से", te: "ఈ అడుగు మళ్ళీ", ta: "இந்தப் படியை மீண்டும்", kn: "ಈ ಹಂತವನ್ನು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ" },
  quick: { en: "Quick question", hi: "छोटा सा सवाल", te: "చిన్న ప్రశ్న", ta: "ஒரு சிறிய கேள்வி", kn: "ಒಂದು ಸಣ್ಣ ಪ್ರಶ್ನೆ" },
  nothing: { en: "Nothing to do", hi: "करने को कुछ नहीं", te: "చేయాల్సింది ఏమీ లేదు", ta: "செய்ய எதுவும் இல்லை", kn: "ಮಾಡಲು ಏನೂ ಇಲ್ಲ" },
  notSure: { en: "I'm not sure", hi: "मैं समझ नहीं पाया", te: "నాకు అర్థం కాలేదు", ta: "எனக்குப் புரியவில்லை", kn: "ನನಗೆ ಖಚಿತವಿಲ್ಲ" },
  readAloud: { en: "Read aloud", hi: "पढ़कर सुनाएँ", te: "చదివి వినిపించు", ta: "படித்துக் காட்டு", kn: "ಗಟ್ಟಿಯಾಗಿ ಓದಿ" },
  via: { en: "Understood with {s}", hi: "{s} से समझा", te: "{s} ద్వారా అర్థమైంది", ta: "{s} மூலம் புரிந்தது", kn: "{s} ಮೂಲಕ ಅರ್ಥಮಾಡಿಕೊಂಡಿದೆ" },
} satisfies Record<string, Text>;

const fill = (t: string, k: string, v: string | number) => t.replace(`{${k}}`, String(v));

/** Which helper understood the request, in words a citizen or judge can read. */
const sourceName = (p: ParsedIntent) => (p.source === "groq" ? "Groq" : p.source === "gemini" ? (p.model?.includes("lite") ? "Gemini Lite" : "Gemini") : "rules");

function speak(text: string, lang: Lang) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = speechLang[lang];
  u.rate = 0.95;
  window.speechSynthesis.speak(u);
}

export function EngineHost() {
  const router = useRouter();
  useEffect(() => setNavigator((r) => router.push(r)), [router]);
  return <TaskCard />;
}

function TaskCard() {
  const lang = useStore((s) => s.lang);
  const r = useRun();
  const t = (x: Text) => say(x, lang);
  const open = r.phase !== "idle";

  // keep page content clear of the card on large screens
  useEffect(() => {
    document.body.dataset.engineOpen = String(open);
  }, [open]);

  // read aloud the important moments
  useEffect(() => {
    if (!r.readAloud) return;
    if (r.phase === "plan" && r.plan) speak(`${fill(t(L.willDo), "n", r.plan.steps.length)} ${r.plan.steps.map((s, i) => `${i + 1}. ${t(s.label)}.`).join(" ")}`, lang);
    else if (r.phase === "asking" && r.ask) speak(t(r.ask), lang);
    else if (r.phase === "running" && r.plan && r.current >= 0) speak(t(r.plan.steps[r.current].label), lang);
    else if (r.phase === "done") speak(`${t(L.done)}. ${r.resultId ?? ""} ${r.resultText ?? ""}`, lang);
    else if (r.phase === "clarify" && r.clarify) speak(t(r.clarify.question), lang);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [r.phase, r.current, r.readAloud]);

  const title =
    r.phase === "understanding" ? L.understanding
    : r.phase === "plan" ? L.plan
    : r.phase === "running" ? L.working
    : r.phase === "asking" ? L.question
    : r.phase === "paused" ? L.stopped
    : r.phase === "declined" ? L.declined
    : r.phase === "done" ? L.done
    : r.phase === "denied" ? L.denied
    : r.phase === "failed" ? L.failed
    : r.phase === "clarify" ? L.quick
    // understood the request, but there is nothing to act on (bill already paid, nothing to fix…)
    : r.parsed && r.parsed.goal !== "unknown" ? L.nothing
    : L.notSure;

  const steps = r.plan?.steps ?? [];
  const saved = r.plan ? Math.max(0, r.plan.manualClicks - steps.length) : 0;
  const btn = "flex min-h-14 w-full items-center justify-center rounded-xl border-[2.5px] border-ink px-4 text-[1.05rem] font-bold cursor-pointer transition-transform hover:-translate-y-0.5";

  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          key="taskcard"
          role="dialog"
          aria-modal="false"
          aria-label={t(title)}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-x-2 bottom-2 z-50 max-h-[60vh] overflow-y-auto rounded-[var(--radius-card)] border-[3px] border-ink bg-paper sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-[440px] hd:right-5 hd:bottom-auto hd:top-[148px] hd:w-[420px] hd:max-h-[calc(100vh-170px)]"
          style={{ boxShadow: "0 8px 0 var(--ink)" }}
        >
          <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b-[3px] border-ink bg-sun px-4 py-3">
            <h2 className="min-w-0 text-[1.1rem] leading-tight" aria-live="polite">{t(title)}</h2>
            {/* the buttons keep their size; a long title wraps instead of squeezing them */}
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                aria-pressed={r.readAloud}
                onClick={() => r.setReadAloud(!r.readAloud)}
                className={cx("inline-flex min-h-10 items-center gap-1.5 rounded-xl border-2 border-ink px-2.5 text-[0.9rem] font-bold whitespace-nowrap cursor-pointer", r.readAloud ? "bg-ink text-sun" : "bg-paper")}
              >
                <Volume2 size={17} aria-hidden /> {t(L.readAloud)}
              </button>
              <button type="button" onClick={closeCard} aria-label={t(L.close)} className="inline-grid min-h-10 min-w-10 place-items-center rounded-xl border-2 border-ink bg-paper cursor-pointer">
                <X size={18} aria-hidden />
              </button>
            </div>
          </div>

          <div className="p-5" aria-live="polite">
            {r.text && (
              <p className="mb-3 text-[0.98rem] text-ink-soft">
                {t(L.youSaid)}: “{r.text}”
              </p>
            )}

            {r.word && ["running", "asking", "done"].includes(r.phase) && (
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.p
                  key={t(r.word)}
                  initial={{ y: 18, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -18, opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className={cx("mb-3 text-[2.6rem] leading-none font-extrabold uppercase tracking-[-0.02em]", r.phase === "done" && "text-bad", r.retrying && "text-warn")}
                >
                  {t(r.word)}
                </motion.p>
              </AnimatePresence>
            )}

            {r.phase === "understanding" && <p className="text-[1.15rem] font-bold">…</p>}

            {r.phase === "clarify" && r.clarify && (
              <>
                <p className="mb-3 text-[1.2rem] font-bold">{t(r.clarify.question)}</p>
                <div className="flex flex-col gap-2.5">
                  {r.clarify.options.map((o, i) => (
                    <button key={i} type="button" onClick={() => chooseClarify(i)} className="min-h-14 rounded-xl border-[2.5px] border-ink bg-paper px-4 py-2.5 text-left font-bold hover:bg-sun cursor-pointer">
                      {t(o.label)}
                    </button>
                  ))}
                </div>
              </>
            )}

            {r.phase === "plan" && <p className="mb-3 text-[1.25rem] font-bold">{fill(t(L.willDo), "n", steps.length)}</p>}

            {steps.length > 0 && r.phase !== "clarify" && (
              <ol className="flex flex-col gap-2.5">
                {steps.map((s, i) => {
                  const st = r.states[i] ?? "todo";
                  return (
                    <li key={i} className={cx("flex items-start gap-3 text-[1.02rem] leading-snug", r.phase !== "plan" && st === "todo" && "opacity-55", st === "now" && "font-bold")}>
                      <span
                        aria-hidden
                        className={cx(
                          "mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-[2.5px] border-ink text-[0.85rem] font-bold",
                          st === "ok" && "bg-ink text-sun",
                          st === "now" && "bg-sun",
                          st === "failed" && "border-bad bg-bad text-paper",
                        )}
                      >
                        {st === "ok" ? <Check size={15} /> : st === "failed" ? <X size={15} /> : i + 1}
                      </span>
                      <span>
                        {t(s.label)}
                        {r.phase === "plan" && s.confirm && <span className="block text-[0.9rem] font-bold text-warn">{t(L.askFirst)}</span>}
                        {st === "ok" && r.checks[i] && <span className="block text-[0.88rem] text-ok">✓ {t(r.checks[i]!)}</span>}
                      </span>
                    </li>
                  );
                })}
              </ol>
            )}

            {r.phase === "asking" && r.ask && <p className="mt-4 text-[1.25rem] font-bold">{t(r.ask)}</p>}
            {r.message && ["running", "failed", "error"].includes(r.phase) && (
              <p className={cx("mt-4 rounded-xl px-4 py-3 text-[1rem]", r.phase === "running" ? "bg-warn-bg text-warn" : "bg-bad-bg text-bad")}>{t(r.message)}</p>
            )}
            {r.phase === "denied" && <p className="mt-4 rounded-xl bg-bad-bg px-4 py-3 font-bold text-bad">{t(L.deniedMsg)}</p>}
            {(r.phase === "paused" || r.phase === "declined") && <p className="mt-4 text-[1.1rem] font-bold">{t(r.phase === "paused" ? L.stoppedMsg : L.declinedMsg)}</p>}

            {r.phase === "done" && (
              <>
                {r.resultId && <p className="num mt-4 text-[1.5rem]">{r.resultId}</p>}
                {r.resultText && (
                  <p data-result-text className="mt-4 rounded-xl border-2 border-ink bg-sun/35 px-4 py-3 text-[1.05rem] font-bold">
                    {r.resultText}
                  </p>
                )}
                <div className="mt-4 flex items-baseline gap-3 rounded-xl bg-ink px-4 py-3 text-paper">
                  <b className="text-[2.4rem] leading-none text-sun">{saved}</b>
                  <span className="text-[0.98rem]">{fill(t(L.saved), "m", r.plan?.manualClicks ?? 0)}</span>
                </div>
              </>
            )}

            {r.parsed && r.phase === "plan" && (
              <p className="mt-4 text-[0.88rem] text-ink-soft">{fill(t(L.via), "s", sourceName(r.parsed))} · {Math.round(r.parsed.confidence * 100)}%</p>
            )}

            <div className="mt-5 flex flex-col gap-2.5">
              {r.phase === "plan" && (
                <>
                  <button type="button" className={cx(btn, "bg-ink text-sun")} onClick={approvePlan}>{t(L.yesGo)}</button>
                  <button type="button" className={cx(btn, "bg-paper")} onClick={closeCard}>{t(L.cancel)}</button>
                </>
              )}
              {r.phase === "running" && <button type="button" className={cx(btn, "bg-paper")} onClick={stopRun}>{t(L.stop)}</button>}
              {r.phase === "asking" && (
                <>
                  <button type="button" className={cx(btn, "bg-ink text-sun")} onClick={() => answerAsk(true)}>{t(L.yes)}</button>
                  <button type="button" className={cx(btn, "bg-paper")} onClick={() => answerAsk(false)}>{t(L.notNow)}</button>
                </>
              )}
              {(r.phase === "paused" || r.phase === "declined") && (
                <>
                  <button type="button" className={cx(btn, "bg-ink text-sun")} onClick={resumeRun}>{t(L.resume)}</button>
                  <button type="button" className={cx(btn, "bg-paper")} onClick={closeCard}>{t(L.close)}</button>
                </>
              )}
              {r.phase === "failed" && (
                <>
                  <button type="button" className={cx(btn, "bg-ink text-sun")} onClick={resumeRun}>{t(L.tryAgain)}</button>
                  <button type="button" className={cx(btn, "bg-paper")} onClick={closeCard}>{t(L.close)}</button>
                </>
              )}
              {(r.phase === "denied" || r.phase === "error") && <button type="button" className={cx(btn, "bg-paper")} onClick={closeCard}>{t(L.close)}</button>}
              {r.phase === "denied" && <Link href="/how-it-works" onClick={closeCard} className="mt-1 font-bold underline underline-offset-4">{t(L.replay)}</Link>}
              {r.phase === "done" && (
                <>
                  <button type="button" className={cx(btn, "bg-ink text-sun")} onClick={closeCard}>{t(L.another)}</button>
                  <Link href="/how-it-works" onClick={closeCard} className="mt-1 font-bold underline underline-offset-4">{t(L.replay)}</Link>
                  <Link href="/activity" onClick={closeCard} className="font-bold underline underline-offset-4">{t(L.how)}</Link>
                </>
              )}
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
