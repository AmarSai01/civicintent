"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink, Card, Container, StatusBadge, cx } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { actionWords, fmtDate, inr, outcomeWords, pick, useLocal, useTx } from "@/lib/i18n";

const WAITING = ["submitted", "under-review"];

type Tx = ReturnType<typeof useTx>;

function greeting(tx: Tx) {
  const h = new Date().getHours();
  if (h < 12) return tx("Good morning", "सुप्रभात", "శుభోదయం", "காலை வணக்கம்", "ಶುಭೋದಯ");
  if (h < 17) return tx("Good afternoon", "नमस्ते", "నమస్కారం", "மதிய வணக்கம்", "ಶುಭ ಮಧ್ಯಾಹ್ನ");
  return tx("Good evening", "शुभ संध्या", "శుభ సాయంత్రం", "மாலை வணக்கம்", "ಶುಭ ಸಂಜೆ");
}

function daysSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
}

function Stat({ n, label, tone }: { n: ReactNode; label: string; tone?: "alert" | "good" }) {
  return (
    <div className={cx("chunk rounded-[var(--radius-card)] p-5", tone === "alert" ? "bg-bad-bg" : "bg-paper")}>
      <div className={cx("text-[2.4rem] leading-none font-bold", tone === "alert" && "text-bad", tone === "good" && "text-ok")}>{n}</div>
      <div className="mt-2 font-semibold text-ink-soft">{label}</div>
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-4 inline-flex min-h-11 items-center gap-1 font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
      {children} <ArrowUpRight size={18} aria-hidden />
    </Link>
  );
}

function RulesLink() {
  const tx = useTx();
  return (
    <div className="rounded-[var(--radius-card)] border-2 border-line bg-sand-2 p-5 sm:p-6">
      <h3 className="text-[1.2rem]">{tx("Service rules", "सेवा नियम", "సేవా నియమాలు", "சேவை விதிகள்", "ಸೇವಾ ನಿಯಮಗಳು")}</h3>
      <p className="mt-1 text-ink-soft">
        {tx(
          "What each service asks for: fields, documents and fee.",
          "हर सेवा क्या माँगती है: जानकारी, दस्तावेज़ और फीस।",
          "ప్రతి సేవకు ఏమి కావాలి: వివరాలు, పత్రాలు, ఫీజు.",
          "ஒவ்வொரு சேவைக்கும் என்ன தேவை: விவரங்கள், ஆவணங்கள், கட்டணம்.",
          "ಪ್ರತಿ ಸೇವೆಗೆ ಏನು ಬೇಕು: ವಿವರಗಳು, ದಾಖಲೆಗಳು ಮತ್ತು ಶುಲ್ಕ.",
        )}
      </p>
      <MoreLink href="/services">{tx("See service rules", "सेवा नियम देखें", "సేవా నియమాలు చూడండి", "சேவை விதிகளைப் பார்", "ಸೇವಾ ನಿಯಮಗಳನ್ನು ನೋಡಿ")}</MoreLink>
    </div>
  );
}

function Header({ title, lead }: { title: string; lead: string }) {
  return (
    <div>
      <h2 id="staff" className="text-[2rem] sm:text-[2.4rem]">
        {title}
      </h2>
      <p className="mt-2 text-[1.05rem] text-ink-soft">{lead}</p>
    </div>
  );
}

function OfficerHome() {
  const tx = useTx();
  const local = useLocal();
  const me = useMe();
  const apps = useStore((s) => s.applications);
  const people = useStore((s) => s.people);
  const complaints = useStore((s) => s.complaints);

  const waiting = apps.filter((a) => WAITING.includes(a.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const sentBack = apps.filter((a) => a.status === "needs-fix");
  const town = me.town;
  const openHere = complaints
    .filter((c) => c.status !== "resolved" && people.find((p) => p.id === c.ownerId)?.town === town)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const oldest = waiting[0] ? daysSince(waiting[0].createdAt) : 0;
  const n = waiting.length;

  return (
    <>
      <Header
        title={`${greeting(tx)}, ${local(me).split(" ")[0]}`}
        lead={tx(
          `${town} office · ${n === 0 ? "nothing is" : n === 1 ? "1 application is" : `${n} applications are`} waiting for your decision.`,
          `${town} कार्यालय · ${n === 0 ? "कोई आवेदन प्रतीक्षा में नहीं है।" : `${n} आवेदन आपके निर्णय की प्रतीक्षा में हैं।`}`,
          `${town} కార్యాలయం · ${n === 0 ? "ఏ దరఖాస్తూ వేచి లేదు." : n === 1 ? "1 దరఖాస్తు మీ నిర్ణయం కోసం వేచి ఉంది." : `${n} దరఖాస్తులు మీ నిర్ణయం కోసం వేచి ఉన్నాయి.`}`,
          `${town} அலுவலகம் · ${n === 0 ? "எந்த விண்ணப்பமும் காத்திருக்கவில்லை." : n === 1 ? "1 விண்ணப்பம் உங்கள் முடிவுக்காகக் காத்திருக்கிறது." : `${n} விண்ணப்பங்கள் உங்கள் முடிவுக்காகக் காத்திருக்கின்றன.`}`,
          `${town} ಕಚೇರಿ · ${n === 0 ? "ಯಾವುದೇ ಅರ್ಜಿ ಕಾಯುತ್ತಿಲ್ಲ." : n === 1 ? "1 ಅರ್ಜಿ ನಿಮ್ಮ ನಿರ್ಧಾರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿದೆ." : `${n} ಅರ್ಜಿಗಳು ನಿಮ್ಮ ನಿರ್ಧಾರಕ್ಕಾಗಿ ಕಾಯುತ್ತಿವೆ.`}`,
        )}
      />

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat n={n} label={tx("Waiting for you", "आपकी प्रतीक्षा में", "మీ కోసం వేచి ఉన్నవి", "உங்களுக்காகக் காத்திருப்பவை", "ನಿಮಗಾಗಿ ಕಾಯುತ್ತಿರುವವು")} />
        <Stat
          n={n ? tx(`${oldest} ${oldest === 1 ? "day" : "days"}`, `${oldest} दिन`, `${oldest} ${oldest === 1 ? "రోజు" : "రోజులు"}`, `${oldest} ${oldest === 1 ? "நாள்" : "நாட்கள்"}`, `${oldest} ${oldest === 1 ? "ದಿನ" : "ದಿನಗಳು"}`) : "—"}
          label={tx("Oldest one waiting", "सबसे पुराना इंतज़ार", "ఎక్కువ కాలంగా వేచి ఉన్నది", "நீண்ட நாளாகக் காத்திருப்பது", "ಅತಿ ಹೆಚ್ಚು ಕಾಲದಿಂದ ಕಾಯುತ್ತಿರುವುದು")}
          tone={oldest >= 3 ? "alert" : undefined}
        />
        <Stat n={sentBack.length} label={tx("Sent back, waiting on citizen", "वापस भेजे गए, नागरिक की प्रतीक्षा", "తిరిగి పంపినవి, పౌరుల కోసం వేచి", "திருப்பி அனுப்பியவை, குடிமக்களுக்காகக் காத்திருப்பவை", "ಹಿಂದಕ್ಕೆ ಕಳುಹಿಸಿದವು, ನಾಗರಿಕರಿಗಾಗಿ ಕಾಯುತ್ತಿವೆ")} />
        <Stat n={openHere.length} label={tx(`Open complaints in ${town}`, `${town} में खुली शिकायतें`, `${town}లో తెరిచి ఉన్న ఫిర్యాదులు`, `${town}-இல் திறந்த புகார்கள்`, `${town} ನಲ್ಲಿ ತೆರೆದ ದೂರುಗಳು`)} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <h3 className="text-[1.5rem]">{tx("Next to review", "अगली समीक्षा", "తర్వాత పరిశీలించాల్సినవి", "அடுத்துப் பரிசீலிக்க வேண்டியவை", "ಮುಂದೆ ಪರಿಶೀಲಿಸಬೇಕಾದವು")}</h3>
          <p className="mt-1 text-ink-soft">
            {tx(
              "Oldest first, so no one waits too long.",
              "सबसे पुराने पहले, ताकि किसी को ज़्यादा इंतज़ार न करना पड़े।",
              "పాతవి ముందు, ఎవరూ ఎక్కువ సేపు వేచి ఉండకుండా.",
              "பழையவை முதலில், யாரும் அதிக நேரம் காத்திருக்காமல் இருக்க.",
              "ಹಳೆಯವು ಮೊದಲು, ಯಾರೂ ಹೆಚ್ಚು ಕಾಯದಂತೆ.",
            )}
          </p>
          {n === 0 ? (
            <p className="mt-4 font-semibold">
              {tx(
                "All caught up. No applications are waiting.",
                "सब पूरा। कोई आवेदन प्रतीक्षा में नहीं है।",
                "అన్నీ పూర్తయ్యాయి. ఏ దరఖాస్తూ వేచి లేదు.",
                "அனைத்தும் முடிந்தது. எந்த விண்ணப்பமும் காத்திருக்கவில்லை.",
                "ಎಲ್ಲವೂ ಮುಗಿದಿದೆ. ಯಾವುದೇ ಅರ್ಜಿ ಕಾಯುತ್ತಿಲ್ಲ.",
              )}
            </p>
          ) : (
            <ul className="mt-3 divide-y-2 divide-sand-2">
              {waiting.slice(0, 3).map((a) => {
                const who = people.find((p) => p.id === a.applicantId);
                const svc = serviceBySlug(a.serviceSlug);
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                    <div className="min-w-[14rem] flex-1">
                      <p className="text-[1.1rem] font-semibold">
                        {svc ? local(svc) : ""} · <span className="num">{a.id}</span>
                      </p>
                      <p className="text-[0.95rem] text-ink-soft">
                        {who ? local(who) : ""}, {who?.occupation}, {who?.town} · {tx("sent", "भेजा", "పంపినది", "அனுப்பியது", "ಕಳುಹಿಸಲಾಗಿದೆ")} {fmtDate(a.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                    <ButtonLink href={`/applications/${a.id}`} className="min-h-11 px-5">
                      {tx("Open", "खोलें", "తెరవండి", "திற", "ತೆರೆಯಿರಿ")}
                    </ButtonLink>
                  </li>
                );
              })}
            </ul>
          )}
          <MoreLink href="/officer">
            {tx("Open full review queue", "पूरी समीक्षा सूची खोलें", "పూర్తి పరిశీలన జాబితా తెరవండి", "முழுப் பரிசீலனைப் பட்டியலைத் திற", "ಪೂರ್ಣ ಪರಿಶೀಲನಾ ಸರದಿ ತೆರೆಯಿರಿ")}
            {n > 3 ? ` (${n})` : ""}
          </MoreLink>
        </Card>

        <div className="grid gap-6">
          <Card>
            <h3 className="text-[1.5rem]">{tx(`Complaints in ${town}`, `${town} की शिकायतें`, `${town}లో ఫిర్యాదులు`, `${town}-இல் புகார்கள்`, `${town} ನಲ್ಲಿ ದೂರುಗಳು`)}</h3>
            {openHere.length === 0 ? (
              <p className="mt-2 text-ink-soft">{tx("No open complaints.", "कोई खुली शिकायत नहीं।", "తెరిచి ఉన్న ఫిర్యాదులు లేవు.", "திறந்த புகார்கள் இல்லை.", "ತೆರೆದ ದೂರುಗಳಿಲ್ಲ.")}</p>
            ) : (
              <ul className="mt-2 divide-y-2 divide-sand-2">
                {openHere.slice(0, 3).map((c) => (
                  <li key={c.id} className="py-3">
                    <p className="font-semibold">{c.description}</p>
                    <p className="text-[0.95rem] text-ink-soft">
                      {c.location} · <span className="num">{c.id}</span> · {fmtDate(c.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <MoreLink href="/complaints">{tx("All complaints", "सभी शिकायतें", "అన్ని ఫిర్యాదులు", "அனைத்துப் புகார்களும்", "ಎಲ್ಲಾ ದೂರುಗಳು")}</MoreLink>
          </Card>
        </div>
      </div>
    </>
  );
}

/** Audit times are stored in UTC; show them in the viewer's own clock. */
const localTime = (iso: string) => new Date(`${iso}Z`).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

const outcomeTone = { ok: "bg-ok-bg text-ok", denied: "bg-bad-bg text-bad", failed: "bg-bad-bg text-bad", retried: "bg-warn-bg text-warn", asked: "bg-info-bg text-ink" };

function AdminHome() {
  const tx = useTx();
  const local = useLocal();
  const lang = useStore((s) => s.lang);
  const me = useMe();
  const audit = useStore((s) => s.audit);
  const payments = useStore((s) => s.payments);
  const people = useStore((s) => s.people);

  const saved = audit.reduce((sum, e) => sum + (e.action === "runComplete" ? Number(e.detail.match(/(\d+) clicks saved/)?.[1] ?? 0) : 0), 0);
  const failed = payments.filter((p) => p.status === "failed");
  const blocked = audit.filter((e) => e.outcome === "denied").length;
  const name = (id: string) => {
    const p = people.find((x) => x.id === id);
    return p ? local(p) : id;
  };

  return (
    <>
      <Header
        title={`${greeting(tx)}, ${local(me).split(" ")[0]}`}
        lead={tx(
          "How the portal is doing. You can see everything, but only officers decide.",
          "पोर्टल कैसा चल रहा है। आप सब कुछ देख सकते हैं, पर निर्णय केवल अधिकारी लेते हैं।",
          "పోర్టల్ ఎలా నడుస్తోంది. మీరు అన్నీ చూడగలరు, కానీ నిర్ణయాలు అధికారులు మాత్రమే తీసుకుంటారు.",
          "போர்ட்டல் எப்படிச் செயல்படுகிறது. நீங்கள் எல்லாவற்றையும் பார்க்கலாம், ஆனால் அலுவலர்கள் மட்டுமே முடிவு செய்வார்கள்.",
          "ಪೋರ್ಟಲ್ ಹೇಗೆ ನಡೆಯುತ್ತಿದೆ. ನೀವು ಎಲ್ಲವನ್ನೂ ನೋಡಬಹುದು, ಆದರೆ ಅಧಿಕಾರಿಗಳು ಮಾತ್ರ ನಿರ್ಧರಿಸುತ್ತಾರೆ.",
        )}
      />

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat n={audit.length} label={tx("Actions logged", "दर्ज किए गए काम", "నమోదైన చర్యలు", "பதிவான செயல்கள்", "ದಾಖಲಾದ ಕ್ರಿಯೆಗಳು")} />
        <Stat n={saved} label={tx("Clicks saved by CivicIntent", "CivicIntent से बचे क्लिक", "CivicIntent ఆదా చేసిన క్లిక్‌లు", "CivicIntent சேமித்த கிளிக்குகள்", "CivicIntent ಉಳಿಸಿದ ಕ್ಲಿಕ್‌ಗಳು")} tone={saved > 0 ? "good" : undefined} />
        <Stat n={failed.length} label={
            failed.length === 1
              ? tx("Failed payment", "असफल भुगतान", "విఫలమైన చెల్లింపు", "தோல்வியடைந்த பணம் செலுத்துதல்", "ವಿಫಲವಾದ ಪಾವತಿ")
              : tx("Failed payments", "असफल भुगतान", "విఫలమైన చెల్లింపులు", "தோல்வியடைந்த பணம் செலுத்துதல்கள்", "ವಿಫಲವಾದ ಪಾವತಿಗಳು")
          } tone={failed.length ? "alert" : undefined} />
        <Stat n={blocked} label={
            blocked === 1
              ? tx("Action blocked by permissions", "अनुमति न होने से रोका गया काम", "అనుమతి లేక ఆపిన చర్య", "அனுமதி இல்லாததால் தடுக்கப்பட்ட செயல்", "ಅನುಮತಿ ಇಲ್ಲದೆ ತಡೆಯಲಾದ ಕ್ರಿಯೆ")
              : tx("Actions blocked by permissions", "अनुमति न होने से रोके गए काम", "అనుమతి లేక ఆపిన చర్యలు", "அனுமதி இல்லாததால் தடுக்கப்பட்ட செயல்கள்", "ಅನುಮತಿ ಇಲ್ಲದೆ ತಡೆಯಲಾದ ಕ್ರಿಯೆಗಳು")
          } />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <h3 className="text-[1.5rem]">{tx("Latest activity", "ताज़ा गतिविधि", "తాజా కార్యకలాపాలు", "சமீபத்திய செயல்பாடுகள்", "ಇತ್ತೀಚಿನ ಚಟುವಟಿಕೆ")}</h3>
          <p className="mt-1 text-ink-soft">
            {tx(
              "Who did what, how, and whether it was allowed.",
              "किसने क्या किया, कैसे, और क्या उसकी अनुमति थी।",
              "ఎవరు ఏమి చేశారు, ఎలా, అది అనుమతించబడిందా.",
              "யார் என்ன செய்தார், எப்படி, அது அனுமதிக்கப்பட்டதா.",
              "ಯಾರು ಏನು ಮಾಡಿದರು, ಹೇಗೆ, ಮತ್ತು ಅದಕ್ಕೆ ಅನುಮತಿ ಇತ್ತೇ.",
            )}
          </p>
          {audit.length === 0 ? (
            <p className="mt-4 font-semibold">
              {tx(
                "Nothing yet. Switch to a citizen and ask CivicIntent to do something; every step will show up here.",
                "अभी कुछ नहीं। किसी नागरिक पर जाएँ और CivicIntent से कोई काम करवाएँ; हर कदम यहाँ दिखेगा।",
                "ఇంకా ఏమీ లేదు. ఒక పౌరుడిగా మారి CivicIntentను ఏదైనా పని చేయమని అడగండి; ప్రతి అడుగు ఇక్కడ కనిపిస్తుంది.",
                "இன்னும் எதுவும் இல்லை. ஒரு குடிமகனாக மாறி CivicIntent-இடம் ஏதாவது செய்யச் சொல்லுங்கள்; ஒவ்வொரு படியும் இங்கே தெரியும்.",
                "ಇನ್ನೂ ಏನೂ ಇಲ್ಲ. ನಾಗರಿಕರಾಗಿ ಬದಲಾಯಿಸಿ CivicIntent ಗೆ ಏನಾದರೂ ಮಾಡಲು ಹೇಳಿ; ಪ್ರತಿ ಹಂತ ಇಲ್ಲಿ ಕಾಣಿಸುತ್ತದೆ.",
              )}
            </p>
          ) : (
            <ul className="mt-3 divide-y-2 divide-sand-2">
              {audit.slice(0, 5).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <span className="num w-14 text-ink-soft">{localTime(e.at)}</span>
                  <div className="min-w-[12rem] flex-1">
                    <p className="font-semibold">
                      {name(e.actorId)}{" "}
                      <span className={cx("ml-1 inline-block rounded-full px-2 py-0.5 text-[0.8rem] font-bold whitespace-nowrap", e.source === "intent" ? "bg-aqua" : "bg-sand-2")}>
                        {e.source === "intent" ? tx("via CivicIntent", "CivicIntent से", "CivicIntent ద్వారా", "CivicIntent மூலம்", "CivicIntent ಮೂಲಕ") : tx("by hand", "स्वयं", "స్వయంగా", "நேரடியாக", "ನೇರವಾಗಿ")}
                      </span>
                    </p>
                    <p className="text-[0.95rem] text-ink-soft">
                      {actionWords[e.action] ? pick(actionWords[e.action], lang) : e.action} · {e.detail}
                    </p>
                  </div>
                  <span className={cx("rounded-full px-3 py-1 text-[0.85rem] font-semibold", outcomeTone[e.outcome])}>{pick(outcomeWords[e.outcome], lang)}</span>
                </li>
              ))}
            </ul>
          )}
          <MoreLink href="/activity">{tx("Open full activity log", "पूरा गतिविधि लॉग खोलें", "పూర్తి కార్యకలాపాల లాగ్ తెరవండి", "முழுச் செயல்பாட்டுப் பதிவைத் திற", "ಪೂರ್ಣ ಚಟುವಟಿಕೆ ಲಾಗ್ ತೆರೆಯಿರಿ")}</MoreLink>
        </Card>

        <div className="grid gap-6">
          <Card>
            <h3 className="text-[1.5rem]">{tx("Failed payments", "असफल भुगतान", "విఫలమైన చెల్లింపులు", "தோல்வியடைந்த பணம் செலுத்துதல்கள்", "ವಿಫಲವಾದ ಪಾವತಿಗಳು")}</h3>
            <p className="mt-1 text-ink-soft">{tx("No money was taken in any of these.", "इनमें से किसी में पैसा नहीं कटा।", "వీటిలో దేనిలోనూ డబ్బు తీసుకోబడలేదు.", "இவற்றில் எதிலும் பணம் எடுக்கப்படவில்லை.", "ಇವುಗಳಲ್ಲಿ ಯಾವುದರಲ್ಲೂ ಹಣ ಕಡಿತವಾಗಿಲ್ಲ.")}</p>
            {failed.length === 0 ? (
              <p className="mt-3 font-semibold">{tx("None.", "कोई नहीं।", "ఏవీ లేవు.", "எதுவும் இல்லை.", "ಯಾವುದೂ ಇಲ್ಲ.")}</p>
            ) : (
              <ul className="mt-2 divide-y-2 divide-sand-2">
                {failed.slice(0, 3).map((p) => (
                  <li key={p.id} className="py-3">
                    <p className="font-semibold">
                      <span className="num">{inr(p.amount)}</span> · {p.purpose}
                    </p>
                    <p className="text-[0.95rem] text-ink-soft">
                      {name(p.ownerId)} · <span className="num">{p.id}</span> · {fmtDate(p.at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <MoreLink href="/payments">{tx("All payments", "सभी भुगतान", "అన్ని చెల్లింపులు", "அனைத்துப் பணம் செலுத்துதல்களும்", "ಎಲ್ಲಾ ಪಾವತಿಗಳು")}</MoreLink>
          </Card>
          <RulesLink />
        </div>
      </div>
    </>
  );
}

/** Home section for staff: replaces the citizen "browse by life event" grid with the officer's or admin's own desk. */
export function StaffHome({ role }: { role: "officer" | "admin" }) {
  return (
    <section aria-labelledby="staff" className="py-16">
      <Container>{role === "officer" ? <OfficerHome /> : <AdminHome />}</Container>
    </section>
  );
}
