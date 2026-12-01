"use client";

import { Button, ButtonLink, Container, EmptyState, PageHeader } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { fmtDate, inr, statusLabel, useT } from "@/lib/i18n";
import { useUi } from "@/lib/ui";
import { buildReport, monthName, reportCsv } from "@/lib/report";

export default function ReportsPage() {
  const t = useT();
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
            Month
            <select id="report-month" value={month} onChange={(e) => setMonth(e.target.value)} className="min-h-12 rounded-2xl border-2 border-ink/55 bg-paper px-4 font-bold">
              {(months.includes(month) ? months : [month, ...months]).map((m) => (
                <option key={m} value={m}>
                  {monthName(m)}
                </option>
              ))}
            </select>
          </label>
          <Button data-download="pdf" onClick={() => window.print()}>
            Download PDF
          </Button>
          <Button data-download="csv" variant="secondary" onClick={() => download(`civicintent-${month}.csv`, "text/csv", reportCsv(r))}>
            Download CSV
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4 print:hidden">
          {[
            ["Paid", inr(r.paidTotal)],
            ["Payments", String(r.paidCount)],
            ["Failed", String(r.failedCount)],
            ["Applications", String(r.apps.length)],
          ].map(([label, value]) => (
            <div key={label} data-tile={label} className="chunk rounded-[var(--radius-card)] bg-paper p-4">
              <p className="font-bold text-ink-soft">{label}</p>
              <p className="num text-[2rem]">{value}</p>
            </div>
          ))}
        </div>

        {r.payments.length + r.apps.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={`Nothing in ${monthName(month)}`}>Pick another month.</EmptyState>
          </div>
        ) : (
          <article data-report className="mt-8 max-w-3xl rounded-md bg-paper p-6 sm:p-8" style={{ boxShadow: "0 0 0 2px var(--ink), 0 10px 0 var(--ink)" }}>
            <h2 className="text-[1.6rem]">CivicIntent · {monthName(month)}</h2>
            <p className="text-ink-soft">
              {me.name} · {me.town} · generated {fmtDate(new Date().toISOString())}
            </p>
            {r.byPurpose.length > 0 && (
              <>
                <h3 className="mt-5 text-[1.15rem]">Where the money went</h3>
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
            <h3 className="mt-6 text-[1.15rem]">Everything this month</h3>
            <table className="mt-2 w-full text-left text-[0.98rem]">
              <thead>
                <tr className="border-b-2 border-line">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Item</th>
                  <th className="py-2 pr-3">Amount</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {r.payments.map((p) => (
                  <tr key={p.id} className="border-b border-line/60">
                    <td className="py-2 pr-3">{fmtDate(p.at)}</td>
                    <td className="py-2 pr-3">{p.purpose}</td>
                    <td className="num py-2 pr-3">{inr(p.amount)}</td>
                    <td className="py-2">{p.status === "paid" ? "Paid" : "Failed"}</td>
                  </tr>
                ))}
                {r.apps.map((a) => (
                  <tr key={a.id} className="border-b border-line/60">
                    <td className="py-2 pr-3">{fmtDate(a.createdAt)}</td>
                    <td className="py-2 pr-3">{serviceBySlug(a.serviceSlug)?.name} · application</td>
                    <td className="num py-2 pr-3">{a.id}</td>
                    <td className="py-2">{statusLabel[a.status][lang] ?? statusLabel[a.status].en}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        )}
      </Container>
    </>
  );
}
