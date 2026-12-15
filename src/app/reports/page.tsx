"use client";

import { Button, ButtonLink, Container, EmptyState, PageHeader } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { fmtDate, inr, statusLabel, useT, useTx } from "@/lib/i18n";
import { useUi } from "@/lib/ui";
import { buildReport, monthName, reportCsv } from "@/lib/report";

export default function ReportsPage() {
  const t = useT();
  const tx = useTx();
  const me = useMe();
  const lang = useStore((s) => s.lang);
  const payments = useStore((s) => s.payments);
  const applications = useStore((s) => s.applications);
  const month = useUi((s) => s.reportMonth);
  const setMonth = useUi((s) => s.setReportMonth);

  const months = Array.from(
    new Set([...payments.filter((p) => p.ownerId === me.id).map((p) => p.at.slice(0, 7)), ...applications.filter((a) => a.applicantId === me.id).map((a) => a.createdAt.slice(0, 7))]),
  ).sort().reverse();
  const r = buildReport(me.id, month, payments, applications);

  function download(name: string, type: string, text: string) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  return (
    <>
      <PageHeader title={t("reportTitle")} lead={t("reportLead")}>
        <ButtonLink href="/payments" variant="secondary">
          {t("paymentsTitle")}
        </ButtonLink>
      </PageHeader>
      <Container className="py-10 print:py-0">
        <div className="flex flex-wrap items-end gap-3 print:hidden">
          <label className="flex flex-col gap-1.5 font-bold">
            {tx("Month", "महीना", "నెల", "மாதம்", "ತಿಂಗಳು")}
            <select id="report-month" value={month} onChange={(e) => setMonth(e.target.value)} className="min-h-12 rounded-xl border-2 border-ink/55 bg-paper px-4 font-bold">
              {(months.includes(month) ? months : [month, ...months]).map((m) => (
                <option key={m} value={m}>
                  {monthName(m, lang)}
                </option>
              ))}
            </select>
          </label>
          <Button data-download="pdf" onClick={() => window.print()}>
            {tx("Download PDF", "PDF डाउनलोड करें", "PDF డౌన్‌లోడ్", "PDF பதிவிறக்கம்", "PDF ಡೌನ್‌ಲೋಡ್")}
          </Button>
          <Button data-download="csv" variant="secondary" onClick={() => download(`civicintent-${month}.csv`, "text/csv", reportCsv(r))}>
            {tx("Download CSV", "CSV डाउनलोड करें", "CSV డౌన్‌లోడ్", "CSV பதிவிறக்கம்", "CSV ಡೌನ್‌ಲೋಡ್")}
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 print:hidden">
          {[
            ["Paid", tx("Paid", "भुगतान", "చెల్లించినది", "செலுத்தியது", "ಪಾವತಿಸಿದ್ದು"), inr(r.paidTotal)],
            ["Payments", tx("Payments", "भुगतान संख्या", "చెల్లింపులు", "பணம் செலுத்துதல்கள்", "ಪಾವತಿಗಳು"), String(r.paidCount)],
            ["Failed", tx("Failed", "असफल", "విఫలమైనవి", "தோல்வியடைந்தவை", "ವಿಫಲವಾದವು"), String(r.failedCount)],
            ["Applications", tx("Applications", "आवेदन", "దరఖాస్తులు", "விண்ணப்பங்கள்", "ಅರ್ಜಿಗಳು"), String(r.apps.length)],
          ].map(([id, label, value]) => (
            <div key={id} data-tile={id} className="chunk rounded-[var(--radius-card)] bg-paper p-4">
              <p className="font-bold text-ink-soft">{label}</p>
              <p className="num text-[2rem]">{value}</p>
            </div>
          ))}
        </div>

        {r.payments.length + r.apps.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={`${tx("Nothing in", "कुछ नहीं:", "ఏమీ లేదు:", "எதுவும் இல்லை:", "ಏನೂ ಇಲ್ಲ:")} ${monthName(month, lang)}`}>{tx("Pick another month.", "कोई दूसरा महीना चुनें।", "మరో నెల ఎంచుకోండి.", "வேறு மாதத்தைத் தேர்ந்தெடுக்கவும்.", "ಬೇರೆ ತಿಂಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ.")}</EmptyState>
          </div>
        ) : (
          <article data-report className="mt-8 max-w-3xl rounded-[var(--radius-card)] bg-paper p-6 sm:p-8" style={{ boxShadow: "0 0 0 2px var(--ink), 0 10px 0 var(--ink)" }}>
            <h2 className="text-[1.6rem]">CivicIntent · {monthName(month, lang)}</h2>
            <p className="text-ink-soft">
              {me.name} · {me.town} · {tx("generated", "बनाया गया", "తయారైంది", "உருவாக்கப்பட்டது", "ರಚಿಸಲಾಗಿದೆ")} {fmtDate(new Date().toISOString())}
            </p>
            {r.byPurpose.length > 0 && (
              <>
                <h3 className="mt-5 text-[1.15rem]">{tx("Where the money went", "पैसा कहाँ गया", "డబ్బు ఎక్కడికి వెళ్ళింది", "பணம் எங்கே சென்றது", "ಹಣ ಎಲ್ಲಿಗೆ ಹೋಯಿತು")}</h3>
                <ul className="mt-2 flex flex-col gap-2">
                  {r.byPurpose.map((b) => (
                    <li key={b.label}>
                      <div className="flex justify-between text-[0.98rem]">
                        <span>{b.label}</span>
                        <span className="num">{inr(b.amount)}</span>
                      </div>
                      <div className="mt-1 h-3 overflow-hidden rounded-full bg-sand-2">
                        <div className="h-full rounded-full bg-ink-2" style={{ width: `${Math.max(2, Math.round((b.amount / r.paidTotal) * 100))}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <h3 className="mt-6 text-[1.15rem]">{tx("Everything this month", "इस महीने का सब कुछ", "ఈ నెలలో అన్నీ", "இந்த மாதம் அனைத்தும்", "ಈ ತಿಂಗಳ ಎಲ್ಲವೂ")}</h3>
            <div className="mt-2 overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-[0.98rem]">
              <thead>
                <tr className="border-b-2 border-line">
                  <th className="py-2 pr-3">{tx("Date", "तारीख", "తేదీ", "தேதி", "ದಿನಾಂಕ")}</th>
                  <th className="py-2 pr-3">{tx("Item", "विवरण", "వివరం", "விவரம்", "ವಿವರ")}</th>
                  <th className="py-2 pr-3">{tx("Amount", "राशि", "మొత్తం", "தொகை", "ಮೊತ್ತ")}</th>
                  <th className="py-2">{tx("Status", "स्थिति", "స్థితి", "நிலை", "ಸ್ಥಿತಿ")}</th>
                </tr>
              </thead>
              <tbody>
                {r.payments.map((p) => (
                  <tr key={p.id} className="border-b border-line/60">
                    <td className="py-2 pr-3">{fmtDate(p.at)}</td>
                    <td className="py-2 pr-3">{p.purpose}</td>
                    <td className="num py-2 pr-3">{inr(p.amount)}</td>
                    <td className="py-2">{p.status === "paid" ? tx("Paid", "भुगतान हुआ", "చెల్లించబడింది", "செலுத்தப்பட்டது", "ಪಾವತಿಸಲಾಗಿದೆ") : tx("Failed", "असफल", "విఫలమైంది", "தோல்வி", "ವಿಫಲ")}</td>
                  </tr>
                ))}
                {r.apps.map((a) => (
                  <tr key={a.id} className="border-b border-line/60">
                    <td className="py-2 pr-3">{fmtDate(a.createdAt)}</td>
                    <td className="py-2 pr-3">{serviceBySlug(a.serviceSlug)?.name} · {tx("application", "आवेदन", "దరఖాస్తు", "விண்ணப்பம்", "ಅರ್ಜಿ")}</td>
                    <td className="num py-2 pr-3">{a.id}</td>
                    <td className="py-2">{statusLabel[a.status][lang] ?? statusLabel[a.status].en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>
          </article>
        )}
      </Container>
    </>
  );
}
