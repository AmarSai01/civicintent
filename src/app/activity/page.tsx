"use client";

import { Container, EmptyState, PageHeader, cx } from "@/components/ui";
import { useMe, useStore } from "@/lib/store";
import { actionWords, outcomeWords, pick, useLocal, useT, useTx } from "@/lib/i18n";

// audit times are stored in UTC (see nowIso in the store); the table shows them in the viewer's own clock
const tone = { ok: "bg-ok-bg text-ok", denied: "bg-bad-bg text-bad", failed: "bg-bad-bg text-bad", retried: "bg-warn-bg text-warn", asked: "bg-info-bg text-ink" };

export default function ActivityPage() {
  const t = useT();
  const tx = useTx();
  const local = useLocal();
  const lang = useStore((s) => s.lang);
  const me = useMe();
  const audit = useStore((s) => s.audit);
  const people = useStore((s) => s.people);
  const name = (id: string) => {
    const p = people.find((x) => x.id === id);
    return p ? local(p) : "";
  };
  const roleName = {
    citizen: tx("citizen", "नागरिक", "పౌర వినియోగదారు", "பொது பயனர்", "ನಾಗರಿಕ"),
    officer: tx("officer", "अधिकारी", "అధికారి", "அலுவலர்", "ಅಧಿಕಾರಿ"),
    admin: tx("admin", "एडमिन", "అడ్మిన్", "நிர்வாகி", "ನಿರ್ವಾಹಕ"),
  };
  const visible = me.role === "admin" ? audit : audit.filter((a) => a.actorId === me.id);

  return (
    <>
      <PageHeader
        title={t("activity")}
        lead={
          me.role === "admin"
            ? tx(
                "Every action on the portal: who did it, how, and whether it was allowed.",
                "पोर्टल पर हर काम: किसने किया, कैसे किया, और क्या उसकी अनुमति थी।",
                "పోర్టల్‌లో ప్రతి చర్య: ఎవరు చేశారు, ఎలా చేశారు, అది అనుమతించబడిందా.",
                "போர்ட்டலில் ஒவ்வொரு செயலும்: யார் செய்தார், எப்படி, அது அனுமதிக்கப்பட்டதா.",
                "ಪೋರ್ಟಲ್‌ನಲ್ಲಿನ ಪ್ರತಿಯೊಂದು ಕ್ರಿಯೆ: ಯಾರು ಮಾಡಿದರು, ಹೇಗೆ, ಮತ್ತು ಅದಕ್ಕೆ ಅನುಮತಿ ಇತ್ತೇ.",
              )
            : tx(
                "Everything done on your account, by you or by CivicIntent on your behalf.",
                "आपके खाते पर हुआ हर काम, आपने किया हो या CivicIntent ने आपकी ओर से।",
                "మీ ఖాతాలో జరిగిన ప్రతి పని, మీరు చేసినా లేదా మీ తరఫున CivicIntent చేసినా.",
                "உங்கள் கணக்கில் நடந்த ஒவ்வொரு செயலும், நீங்கள் செய்தது அல்லது உங்கள் சார்பாக CivicIntent செய்தது.",
                "ನಿಮ್ಮ ಖಾತೆಯಲ್ಲಿ ನಡೆದ ಎಲ್ಲವೂ, ನೀವು ಮಾಡಿದ್ದು ಅಥವಾ ನಿಮ್ಮ ಪರವಾಗಿ CivicIntent ಮಾಡಿದ್ದು.",
              )
        }
      />
      <Container className="py-10">
        {visible.length === 0 ? (
          <EmptyState title={tx("No activity yet", "अभी कोई गतिविधि नहीं", "ఇంకా కార్యకలాపాలు లేవు", "இன்னும் செயல்பாடு எதுவும் இல்லை", "ಇನ್ನೂ ಯಾವುದೇ ಚಟುವಟಿಕೆ ಇಲ್ಲ")}>
            {tx(
              "Apply for a service, pay a bill or ask CivicIntent to do something. Every step will be recorded here.",
              "किसी सेवा के लिए आवेदन करें, बिल भरें या CivicIntent से कोई काम करवाएँ। हर कदम यहाँ दर्ज होगा।",
              "ఏదైనా సేవకు దరఖాస్తు చేయండి, బిల్లు కట్టండి లేదా CivicIntentను ఏదైనా పని చేయమని అడగండి. ప్రతి అడుగు ఇక్కడ నమోదవుతుంది.",
              "ஒரு சேவைக்கு விண்ணப்பியுங்கள், கட்டணம் செலுத்துங்கள் அல்லது CivicIntent-இடம் ஏதாவது செய்யச் சொல்லுங்கள். ஒவ்வொரு படியும் இங்கே பதிவாகும்.",
              "ಸೇವೆಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ, ಬಿಲ್ ಪಾವತಿಸಿ ಅಥವಾ CivicIntent ಗೆ ಏನಾದರೂ ಮಾಡಲು ಹೇಳಿ. ಪ್ರತಿಯೊಂದು ಹಂತವೂ ಇಲ್ಲಿ ದಾಖಲಾಗುತ್ತದೆ.",
            )}
          </EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-card)] chunk bg-paper">
            <table className="w-full min-w-[720px] text-left text-[0.95rem]">
              <caption className="sr-only">{t("activity")}</caption>
              <thead className="border-b border-line/70 bg-sand-2/50">
                <tr>
                  {[
                    tx("Time", "समय", "సమయం", "நேரம்", "ಸಮಯ"),
                    tx("Who", "कौन", "ఎవరు", "யார்", "ಯಾರು"),
                    tx("How", "कैसे", "ఎలా", "எப்படி", "ಹೇಗೆ"),
                    tx("Action", "काम", "చర్య", "செயல்", "ಕ್ರಿಯೆ"),
                    tx("Detail", "विवरण", "వివరాలు", "விவரம்", "ವಿವರ"),
                    tx("Result", "परिणाम", "ఫలితం", "முடிவு", "ಫಲಿತಾಂಶ"),
                  ].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((e) => (
                  <tr key={e.id} className="border-b border-line/40 last:border-0">
                    <td className="num px-4 py-3 whitespace-nowrap text-ink-soft">{new Date(`${e.at}Z`).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</td>
                    <td className="px-4 py-3">
                      {name(e.actorId)} <span className="text-ink-soft">({roleName[e.role]})</span>
                    </td>
                    <td className="px-4 py-3">{e.source === "intent" ? <span title={e.intent}>CivicIntent</span> : tx("By hand", "स्वयं", "స్వయంగా", "நேரடியாக", "ನೇರವಾಗಿ")}</td>
                    <td className="px-4 py-3">{actionWords[e.action] ? pick(actionWords[e.action], lang) : e.action}</td>
                    <td className="px-4 py-3">{e.detail}</td>
                    <td className="px-4 py-3">
                      <span className={cx("rounded-full px-2.5 py-0.5 text-[0.85rem] font-medium", tone[e.outcome])}>{pick(outcomeWords[e.outcome], lang)}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Container>
    </>
  );
}
