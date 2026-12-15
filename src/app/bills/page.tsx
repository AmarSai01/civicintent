"use client";

import { useState } from "react";
import { Check, Droplets, Landmark, Zap } from "lucide-react";
import { Button, ButtonLink, Card, Container, EmptyState, Notice, PageHeader, cx } from "@/components/ui";
import { useMe, useStore } from "@/lib/store";
import { fmtDate, inr, pick, useT } from "@/lib/i18n";
import type { Bill, Localized } from "@/lib/types";

const meta: Record<Bill["kind"], { label: Localized; Icon: typeof Zap }> = {
  electricity: { label: { en: "Electricity", hi: "बिजली", te: "కరెంటు", ta: "மின்சாரம்", kn: "ವಿದ್ಯುತ್" }, Icon: Zap },
  water: { label: { en: "Water", hi: "पानी", te: "నీరు", ta: "குடிநீர்", kn: "ನೀರು" }, Icon: Droplets },
  "property-tax": { label: { en: "Property tax", hi: "संपत्ति कर", te: "ఆస్తి పన్ను", ta: "சொத்து வரி", kn: "ಆಸ್ತಿ ತೆರಿಗೆ" }, Icon: Landmark },
};

/** Paid in the last few seconds (by the button or by CivicIntent): the card glows green and the tick pops once. */
function justPaid(paidOn?: string) {
  return !!paidOn && Date.now() - Date.parse(`${paidOn}Z`) < 4000;
}

/** The "Paid" line. Decides once, when it first appears, whether the bill was paid just now. */
function PaidLine({ paidOn, paymentRef, label }: { paidOn: string; paymentRef?: string; label: string }) {
  const [fresh] = useState(() => justPaid(paidOn));
  return (
    <p className="inline-flex items-center gap-2 font-medium text-ok">
      <span className={cx("inline-grid h-6 w-6 place-items-center rounded-full bg-ok text-paper", fresh && "tick-pop")}>
        <Check size={16} aria-hidden />
      </span>
      {label} · <span className="num">{paymentRef}</span>
    </p>
  );
}

export default function BillsPage() {
  const t = useT();
  const me = useMe();
  const lang = useStore((s) => s.lang);
  const bills = useStore((s) => s.bills);
  const payBill = useStore((s) => s.payBill);
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);
  const mine = bills.filter((b) => b.ownerId === me.id).sort((a, b) => Number(!!a.paidOn) - Number(!!b.paidOn) || a.dueOn.localeCompare(b.dueOn));

  return (
    <>
      <PageHeader title={t("bills")} lead="Electricity, water and property tax in one place. Pay in one tap; the receipt is saved for you.">
        <div className="flex flex-wrap gap-2">
          <ButtonLink href="/payments" variant="secondary">
            {t("paymentsTitle")}
          </ButtonLink>
          <ButtonLink href="/reports" variant="secondary">
            {t("reportTitle")}
          </ButtonLink>
        </div>
      </PageHeader>
      <Container className="py-10">
        {mine.length === 0 ? (
          <EmptyState title="No bills linked to your account" />
        ) : (
          <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {mine.map((b) => {
              const m = meta[b.kind];
              return (
                <li key={b.id}>
                  <Card key={b.paidOn ? "paid" : "due"} className={cx("flex h-full flex-col", justPaid(b.paidOn) && "paid-glow")} data-bill={b.kind}>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sand-2">
                        <m.Icon size={22} aria-hidden />
                      </span>
                      <div>
                        <h2 className="text-[1.2rem]">{pick(m.label, lang)}</h2>
                        <p className="text-[0.88rem] text-ink-soft">{b.provider}</p>
                      </div>
                    </div>
                    <p className="num mt-5 text-[2rem] font-medium">{inr(b.amount)}</p>
                    <p className="text-[0.92rem] text-ink-soft">
                      {b.period} · account <span className="num">{b.accountNo}</span>
                    </p>
                    <div className="mt-auto pt-5">
                      {b.paidOn ? (
                        <PaidLine paidOn={b.paidOn} paymentRef={b.paymentRef} label={t("paid")} />
                      ) : (
                        <>
                          <p className="mb-3 text-[0.95rem]">
                            {t("due")} <strong>{fmtDate(b.dueOn)}</strong>
                          </p>
                          <Button
                            className="w-full"
                            data-action="pay-bill"
                            disabled={busy === b.id}
                            onClick={async () => {
                              setBusy(b.id);
                              await new Promise((r) => setTimeout(r, 800));
                              const r = payBill(b.id);
                              setBusy(null);
                              setMsg({ id: b.id, ok: r.ok, text: r.ok ? `Paid. Reference ${r.value}.` : r.reason });
                            }}
                          >
                            {busy === b.id ? "Paying…" : `${t("pay")} ${inr(b.amount)}`}
                          </Button>
                        </>
                      )}
                      {msg?.id === b.id && !msg.ok && (
                        <div className="mt-3">
                          <Notice tone="bad">{msg.text}</Notice>
                        </div>
                      )}
                    </div>
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </>
  );
}
