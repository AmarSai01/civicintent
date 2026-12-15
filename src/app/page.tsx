"use client";

import Link from "next/link";
import { AlertTriangle, ArrowUpRight, Lock, Receipt } from "lucide-react";
import { IntentBar } from "@/components/IntentBar";
import { IsoTown } from "@/components/IsoTown";
import { StaffHome } from "@/components/StaffHome";
import { KolamIcon, lifeEventKolam } from "@/components/KolamIcon";
import { Ticker } from "@/components/Ticker";
import { Card, Container, StatusBadge, cx } from "@/components/ui";
import { useMe, useStore, serviceBySlug } from "@/lib/store";
import { lifeEvents, services } from "@/lib/seed";
import { fmtDate, inr, useLocal, useT, useTx } from "@/lib/i18n";
import { useAuth } from "@/lib/access";
import { ButtonLink } from "@/components/ui";


const tickerServices = {
  en: ["Income certificate", "Electricity bill", "Water connection", "Land record", "Birth certificate", "Senior citizen card", "Trade licence"],
  hi: ["आय प्रमाण पत्र", "बिजली का बिल", "पानी कनेक्शन", "भूमि अभिलेख", "जन्म प्रमाण पत्र", "वरिष्ठ नागरिक कार्ड", "व्यापार लाइसेंस"],
  te: ["ఆదాయ ధృవీకరణ పత్రం", "కరెంటు బిల్లు", "నీటి కనెక్షన్", "భూమి రికార్డు", "జనన ధృవీకరణ పత్రం", "వృద్ధుల కార్డు", "వ్యాపార లైసెన్స్"],
  ta: ["வருமானச் சான்றிதழ்", "மின் கட்டணம்", "குடிநீர் இணைப்பு", "நிலப் பதிவேடு", "பிறப்புச் சான்றிதழ்", "மூத்த குடிமக்கள் அட்டை", "வணிக உரிமம்"],
  kn: ["ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ", "ವಿದ್ಯುತ್ ಬಿಲ್", "ನೀರಿನ ಸಂಪರ್ಕ", "ಭೂ ದಾಖಲೆ", "ಜನನ ಪ್ರಮಾಣಪತ್ರ", "ಹಿರಿಯ ನಾಗರಿಕರ ಕಾರ್ಡ್", "ವ್ಯಾಪಾರ ಪರವಾನಗಿ"],
};
const tickerSteps = {
  en: ["Say it", "We plan the path", "You approve", "It gets done", "Every step recorded"],
  hi: ["बस कहिए", "हम रास्ता बनाते हैं", "आप मंज़ूरी देते हैं", "काम हो जाता है", "हर कदम दर्ज"],
  te: ["చెప్పండి", "మేము దారి వేస్తాం", "మీరు అనుమతిస్తారు", "పని పూర్తవుతుంది", "ప్రతి అడుగు నమోదు"],
  ta: ["சொல்லுங்கள்", "நாங்கள் வழி அமைக்கிறோம்", "நீங்கள் ஒப்புதல் தருகிறீர்கள்", "வேலை முடிகிறது", "ஒவ்வொரு படியும் பதிவு"],
  kn: ["ಹೇಳಿ", "ನಾವು ದಾರಿ ರೂಪಿಸುತ್ತೇವೆ", "ನೀವು ಅನುಮೋದಿಸುತ್ತೀರಿ", "ಕೆಲಸ ಮುಗಿಯುತ್ತದೆ", "ಪ್ರತಿ ಹಂತ ದಾಖಲು"],
};

function ForYou() {
  const t = useT();
  const me = useMe();
  const local = useLocal();
  const apps = useStore((s) => s.applications);
  const bills = useStore((s) => s.bills);

  const mine = apps.filter((a) => a.applicantId === me.id);
  const needsFix = mine.filter((a) => a.status === "needs-fix");
  const open = mine.filter((a) => ["submitted", "under-review"].includes(a.status));
  const due = bills.filter((b) => b.ownerId === me.id && !b.paidOn).sort((a, b) => a.dueOn.localeCompare(b.dueOn));

  return (
    <Card className="h-full">
      <p className="text-ink-soft">
        {t("namaste")}, {local(me).split(" ")[0]}
      </p>
      <h2 className="mt-1 text-[1.5rem]">{t("waiting")}</h2>
      <ul className="mt-4 flex flex-col divide-y divide-line/60">
        {needsFix.map((a) => (
          <li key={a.id} className="py-3">
            <Link href={`/applications/${a.id}`} className="group flex items-start gap-3">
              <AlertTriangle className="mt-0.5 shrink-0 text-warn" size={20} aria-hidden />
              <span className="flex-1">
                <span className="font-semibold group-hover:underline">
                  {serviceBySlug(a.serviceSlug) && local(serviceBySlug(a.serviceSlug)!)} {t("needsFix")}
                </span>
                <span className="block text-[0.9rem] text-ink-soft">{a.remark}</span>
              </span>
            </Link>
          </li>
        ))}
        {due.slice(0, 2).map((b) => (
          <li key={b.id} className="py-3">
            <Link href="/bills" className="group flex items-start gap-3">
              <Receipt className="mt-0.5 shrink-0" size={20} aria-hidden />
              <span className="flex-1">
                <span className="font-semibold group-hover:underline">
                  {t(b.kind === "property-tax" ? "billTax" : b.kind === "water" ? "billWater" : "billElectricity")} <span className="num">{inr(b.amount)}</span>
                </span>
                <span className="block text-[0.9rem] text-ink-soft">
                  {t("due")} {fmtDate(b.dueOn)}
                </span>
              </span>
            </Link>
          </li>
        ))}
        {open.map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-3 py-3">
            <Link href={`/applications/${a.id}`} className="font-semibold hover:underline">
              {serviceBySlug(a.serviceSlug) && local(serviceBySlug(a.serviceSlug)!)}
            </Link>
            <StatusBadge status={a.status} />
          </li>
        ))}
        {needsFix.length + due.length + open.length === 0 && <li className="py-3 text-ink-soft">{t("allCaughtUp")}</li>}
      </ul>
    </Card>
  );
}

/** Before logging in: what each kind of account can do, and the way in. */
/** Visitors: say up front that running a request needs a login, instead of jumping to the login page. */
function LoginHint() {
  const tx = useTx();
  return (
    <p className="mt-3 flex items-start gap-2.5 rounded-xl bg-sand-2 px-4 py-3 text-[0.98rem]">
      <Lock size={18} aria-hidden className="mt-1 shrink-0 text-bad" />
      <span>
        <Link href="/login" className="font-bold underline decoration-ink/40 underline-offset-4 hover:decoration-ink">
          {tx("Log in", "लॉग इन", "లాగిన్", "உள்நுழைந்து", "ಲಾಗಿನ್ ಆಗಿ")}
        </Link>{" "}
        {tx(
          "to run a request. You can try these after logging in.",
          "करके अनुरोध चलाएँ। लॉग इन के बाद आप इन्हें आज़मा सकते हैं।",
          "చేసి అభ్యర్థనను నడపండి. లాగిన్ అయ్యాక వీటిని ప్రయత్నించవచ్చు.",
          "கோரிக்கையை இயக்குங்கள். உள்நுழைந்த பிறகு இவற்றை முயலலாம்.",
          "ವಿನಂತಿಯನ್ನು ನಡೆಸಿ. ಲಾಗಿನ್ ಆದ ನಂತರ ಇವುಗಳನ್ನು ಪ್ರಯತ್ನಿಸಬಹುದು.",
        )}
      </span>
    </p>
  );
}

function LoginInvite() {
  const tx = useTx();
  return (
    <section aria-labelledby="login-invite" className="py-16">
      <Container>
        <div className="chunk flex flex-col gap-5 rounded-[var(--radius-card)] bg-paper p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 id="login-invite" className="text-[2rem] sm:text-[2.4rem]">
              {tx("Log in to get started", "शुरू करने के लिए लॉग इन करें", "మొదలుపెట్టడానికి లాగిన్ అవ్వండి", "தொடங்க உள்நுழையுங்கள்", "ಪ್ರಾರಂಭಿಸಲು ಲಾಗಿನ್ ಮಾಡಿ")}
            </h2>
            <p className="mt-2 text-[1.05rem] text-ink-soft">
              {tx(
                "Citizens apply, pay and report problems. Officers review applications. Admins watch payments and the activity log. Each one sees only their own dashboard.",
                "नागरिक आवेदन, भुगतान और शिकायत करते हैं। अधिकारी आवेदनों की जाँच करते हैं। एडमिन भुगतान और गतिविधि लॉग देखते हैं। हर कोई सिर्फ़ अपना डैशबोर्ड देखता है।",
                "పౌరులు దరఖాస్తు, చెల్లింపు, ఫిర్యాదు చేస్తారు. అధికారులు దరఖాస్తులు పరిశీలిస్తారు. అడ్మిన్ చెల్లింపులు, కార్యకలాపాల లాగ్ చూస్తారు. ఎవరికి వారి డాష్‌బోర్డ్ మాత్రమే కనిపిస్తుంది.",
                "குடிமக்கள் விண்ணப்பிக்கிறார்கள், செலுத்துகிறார்கள், புகார் செய்கிறார்கள். அலுவலர்கள் விண்ணப்பங்களைச் சரிபார்க்கிறார்கள். நிர்வாகி கட்டணங்களையும் செயல்பாட்டுப் பதிவையும் பார்க்கிறார். ஒவ்வொருவருக்கும் தங்கள் டாஷ்போர்டு மட்டுமே.",
                "ನಾಗರಿಕರು ಅರ್ಜಿ ಸಲ್ಲಿಸುತ್ತಾರೆ, ಪಾವತಿಸುತ್ತಾರೆ ಮತ್ತು ಸಮಸ್ಯೆಗಳನ್ನು ತಿಳಿಸುತ್ತಾರೆ. ಅಧಿಕಾರಿಗಳು ಅರ್ಜಿಗಳನ್ನು ಪರಿಶೀಲಿಸುತ್ತಾರೆ. ನಿರ್ವಾಹಕರು ಪಾವತಿಗಳು ಮತ್ತು ಚಟುವಟಿಕೆ ಲಾಗ್ ಅನ್ನು ನೋಡುತ್ತಾರೆ. ಪ್ರತಿಯೊಬ್ಬರಿಗೂ ಅವರದೇ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮಾತ್ರ.",
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/login">{tx("Log in", "लॉग इन", "లాగిన్", "உள்நுழை", "ಲಾಗಿನ್ ಮಾಡಿ")}</ButtonLink>
            <ButtonLink href="/how-it-works" variant="secondary">
              {tx("See how it works", "देखें यह कैसे काम करता है", "ఇది ఎలా పనిచేస్తుందో చూడండి", "இது எப்படி வேலை செய்கிறது என்று பாருங்கள்", "ಇದು ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ ನೋಡಿ")}
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
}

export default function Home() {
  const local = useLocal();
  const t = useT();
  const lang = useStore((s) => s.lang);
  const role = useMe().role;
  const status = useAuth((s) => s.status);
  return (
    <>
      <Ticker items={tickerServices[lang]} />

      <section>
        <Container className="grid grid-cols-1 items-center gap-6 py-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start lg:py-9 hd:grid-cols-[minmax(0,0.95fr)_minmax(0,1.15fr)]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-paper px-3.5 py-1.5 text-[0.95rem] font-semibold">
              <KolamIcon name="bills" size={18} />
              {t("heroBadge")}
            </p>
            <h1
              className={cx(
                "mt-4 leading-[1.05]",
                // Tamil, Kannada and Telugu words are long: a smaller size keeps every word whole on its line
                lang === "ta" || lang === "kn" ? "text-[2rem] sm:text-[2.7rem] lg:text-[2.9rem]" : lang === "te" ? "text-[2.3rem] sm:text-[3.1rem] lg:text-[3.4rem]" : "text-[2.7rem] sm:text-[3.6rem] lg:text-[3.9rem]",
              )}
            >
              {t("heroTitle")}
            </h1>
            <p className="mt-4 max-w-xl text-[1.1rem] text-ink-soft">{t("heroLead")}</p>
            <div className="mt-6">
              <IntentBar />
              {status === "out" && <LoginHint />}
            </div>
          </div>
          <IsoTown className="w-full lg:-mt-2" />
        </Container>
      </section>

      <Ticker items={tickerSteps[lang]} tone="sun" reverse />

      {status !== "in" ? (
        <LoginInvite />
      ) : role !== "citizen" ? (
        <StaffHome role={role} />
      ) : (
      <section aria-labelledby="events" className="py-16">
        <Container className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div>
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 id="events" className="text-[2rem] sm:text-[2.4rem]">
                  {t("browseTitle")}
                </h2>
                <p className="mt-2 text-ink-soft">{t("kolamHint")}</p>
              </div>
              <Link href="/services" className="hidden min-h-11 shrink-0 items-center gap-1 font-semibold whitespace-nowrap underline decoration-ink/30 underline-offset-4 hover:decoration-ink sm:inline-flex">
                {t("allServices")} ({services.length}) <ArrowUpRight size={18} aria-hidden />
              </Link>
            </div>
            <ul className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
              {lifeEvents.map((ev) => {
                const list = services.filter((s) => s.lifeEvent === ev.id);
                return (
                  <li key={ev.id}>
                    <Link
                      href={`/services?event=${ev.id}`}
                      className="chunk group flex h-full flex-col gap-3 rounded-[var(--radius-card)] bg-paper p-5 transition-transform duration-150 hover:-translate-y-1"
                    >
                      <KolamIcon name={lifeEventKolam[ev.id]} size={50} />
                      <span className="text-[1.2rem] font-semibold">{local(ev)}</span>
                      <span className="text-[0.92rem] text-ink-soft">{list.map((s) => local(s)).join(" · ")}</span>
                    </Link>
                  </li>
                );
              })}
              <li className="xl:col-span-2">
                <Link
                  href="/schemes"
                  className="group flex h-full flex-col justify-between gap-3 rounded-[var(--radius-card)] bg-ink p-5 text-paper transition-transform duration-150 hover:-translate-y-1"
                  style={{ boxShadow: "0 6px 0 var(--ink-strong)" }}
                >
                  <KolamIcon name="schemes" size={50} line="var(--sun)" dot="var(--aqua)" />
                  <span className="text-[1.2rem] font-semibold">{t("schemeCta")}</span>
                  <span className="inline-flex items-center gap-1 text-[0.95rem] text-sun">
                    {t("checkEligibility")} <ArrowUpRight size={18} aria-hidden />
                  </span>
                </Link>
              </li>
            </ul>
          </div>
          <div className="lg:self-start lg:pt-[5.5rem]">
            <ForYou />
          </div>
        </Container>
      </section>
      )}

      <section aria-labelledby="how" className="-mb-20 border-t-[3px] border-ink bg-sand-2 py-16">
        <Container>
          <h2 id="how" className="text-[2rem] sm:text-[2.4rem]">
            {t("howTitle")}
          </h2>
          <ol className="mt-8 grid gap-5 md:grid-cols-4">
            {(
              [
                ["how1t", "how1b"],
                ["how2t", "how2b"],
                ["how3t", "how3b"],
                ["how4t", "how4b"],
              ] as const
            ).map(([tk, bk], i) => (
              <li key={tk} className="chunk rounded-[var(--radius-card)] bg-paper p-5">
                <span className="inline-grid h-9 w-9 place-items-center rounded-full bg-sun text-[1rem] font-bold">{i + 1}</span>
                <h3 className="mt-3 text-[1.25rem]">{t(tk)}</h3>
                <p className="mt-2 text-[0.95rem] text-ink-soft">{t(bk)}</p>
              </li>
            ))}
          </ol>
        </Container>
      </section>
    </>
  );
}
