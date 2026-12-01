"use client";

import { useState } from "react";
import { ButtonLink, Button, Container, EmptyState, Notice, PageHeader, cx } from "@/components/ui";
import { useMe, useStore } from "@/lib/store";
import { fmtDate, inr, useT } from "@/lib/i18n";
import { useUi, type PaymentFilter } from "@/lib/ui";

const filters: { id: PaymentFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "failed", label: "Failed" },
  { id: "month", label: "Last month (Nov 2026)" },
];

export default function PaymentsPage() {
  const t = useT();
  const me = useMe();
  const all = useStore((s) => s.payments);
  const bills = useStore((s) => s.bills);
  const payBill = useStore((s) => s.payBill);
  const filter = useUi((s) => s.paymentFilter);
  const setFilter = useUi((s) => s.setPaymentFilter);
  const openId = useUi((s) => s.openPaymentId);
  const setOpen = useUi((s) => s.setOpenPayment);
  const [msg, setMsg] = useState<string | null>(null);

  const mine = all
    .filter((p) => p.ownerId === me.id)
    .filter((p) => filter === "all" || (filter === "failed" && p.status === "failed") || (filter === "month" && p.at.startsWith("2026-11")))
    .sort((a, b) => b.at.localeCompare(a.at));

  return (
    <>
      <PageHeader title={t("paymentsTitle")} lead={t("paymentsLead")}>
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/bills" variant="secondary">
            {t("bills")}
          </ButtonLink>
          <ButtonLink href="/reports" variant="secondary">
            {t("reportTitle")}
          </ButtonLink>
        </div>
      </PageHeader>
      <Container className="py-10">
        <div role="group" aria-label="Filter payments" className="flex flex-wrap gap-2">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              data-filter={f.id}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
              className={cx("min-h-11 rounded-full border-2 px-4 font-bold cursor-pointer", filter === f.id ? "border-ink bg-ink text-sun" : "border-ink/35 bg-paper hover:border-ink")}
            >
              {f.label}
            </button>
          ))}
        </div>
        {msg && (
          <div className="mt-4">
            <Notice tone="ok">{msg}</Notice>
          </div>
        )}
        {mine.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="No payments match">Try another filter.</EmptyState>
          </div>
        ) : (
          <ul className="mt-6 flex flex-col gap-4">
            {mine.map((p) => {
              const open = openId === p.id;
              const bill = p.kind === "bill" ? bills.find((b) => b.id === p.refId) : undefined;
              const canRetry = p.status === "failed" && bill && !bill.paidOn;
              return (
                <li key={p.id} data-payment={p.id} className="chunk rounded-[var(--radius-card)] bg-paper p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[1.15rem] font-bold">{p.purpose}</p>
                      <p className="text-ink-soft">
                        {fmtDate(p.at)} · <span className="num">{p.id}</span>
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="num text-[1.3rem]">{p.amount ? inr(p.amount) : "Free"}</span>
                      <span className={cx("rounded-full px-3 py-1 text-[0.9rem] font-bold", p.status === "paid" ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}>{p.status === "paid" ? "Paid" : "Failed"}</span>
                      {p.status === "failed" && (
                        <Button variant="secondary" data-why-toggle={p.id} aria-expanded={open} onClick={() => setOpen(open ? null : p.id)} className="min-h-11">
                          Why?
                        </Button>
                      )}
                    </div>
                  </div>
                  {open && p.reason && (
                    <div data-why={p.id} className="mt-4 rounded-2xl bg-bad-bg p-4 text-bad">
                      <p className="font-bold">Why it failed</p>
                      <p className="mt-1">{p.reason}</p>
                      {canRetry ? (
                        <Button
                          className="mt-3"
                          data-pay-again={p.refId}
                          onClick={() => {
                            const r = payBill(p.refId);
                            setMsg(r.ok ? `Paid ${inr(p.amount)}. Reference ${r.value}.` : r.reason);
                          }}
                        >
                          Pay {inr(p.amount)} again
                        </Button>
                      ) : bill?.paidOn ? (
                        <p className="mt-2 font-bold text-ok">Paid later · {bill.paymentRef}</p>
                      ) : null}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </>
  );
}
