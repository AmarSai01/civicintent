"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { ButtonLink, Container, EmptyState, PageHeader, cx } from "@/components/ui";
import { ageOf, useMe } from "@/lib/store";
import { schemes } from "@/lib/seed";
import { checkScheme } from "@/lib/eligibility";
import { useLocal, useT } from "@/lib/i18n";
import { useUi } from "@/lib/ui";
import { bestOf, schemeFacts } from "@/lib/compare";

function Compare() {
  const t = useT();
  const local = useLocal();
  const me = useMe();
  const params = useSearchParams();
  const ids = useUi((s) => s.compareIds);
  const setCompare = useUi((s) => s.setCompare);
  const toggle = useUi((s) => s.toggleCompare);

  useEffect(() => {
    const q = params.get("ids");
    if (q) setCompare(q.split(",").filter((id) => schemes.some((s) => s.id === id)));
  }, [params, setCompare]);

  const input = { age: ageOf(me.dob), occupation: me.occupation, annualIncome: me.annualIncome, landAcres: me.landAcres, gender: me.gender };
  const result = (id: string) => checkScheme(schemes.find((s) => s.id === id)!, input);
  const best = bestOf(ids, (id) => result(id).eligible);
  const cols = [...ids, ...Array(Math.max(0, 3 - ids.length)).fill(null)] as (string | null)[];

  const rows: { label: string; cell: (id: string) => React.ReactNode }[] = [
    { label: "What you get", cell: (id) => schemes.find((s) => s.id === id)!.benefit },
    {
      label: "Can you get it?",
      cell: (id) => {
        const r = result(id);
        return (
          <>
            <span className={cx("inline-flex rounded-full px-3 py-1 text-[0.9rem] font-bold", r.eligible ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}>{r.eligible ? "Yes" : "No"}</span>
            <ul className="mt-2 flex flex-col gap-1 text-[0.95rem]">
              {r.reasons.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </>
        );
      },
    },
    { label: "What you need", cell: (id) => schemeFacts[id].needs },
    { label: "Usually takes", cell: (id) => schemeFacts[id].time },
  ];

  return (
    <>
      <PageHeader title={t("compareTitle")} lead={t("compareLead")}>
        <ButtonLink href="/schemes" variant="secondary">
          {t("schemes")}
        </ButtonLink>
      </PageHeader>
      <Container className="py-10">
        <div role="group" aria-label="Schemes to compare" className="flex flex-wrap gap-2">
          {schemes.map((s) => {
            const on = ids.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                data-compare-pick={s.id}
                aria-pressed={on}
                onClick={() => toggle(s.id)}
                className={cx("min-h-11 rounded-full border-2 px-4 font-bold transition-colors cursor-pointer", on ? "border-ink bg-ink text-sun" : "border-ink/35 bg-paper hover:border-ink")}
              >
                {local(s)}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-ink-soft">{ids.length}/3 selected</p>

        {ids.length === 0 ? (
          <div className="mt-6">
            <EmptyState title="Pick up to 3 schemes to compare">Or ask on the home page: “Compare old age pension, home repair aid and family health cover”.</EmptyState>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <div className="chunk grid min-w-[760px] grid-cols-[180px_repeat(3,minmax(0,1fr))] overflow-hidden rounded-[var(--radius-card)] bg-paper">
              <div className="border-b-[3px] border-ink bg-sun p-4" />
              {cols.map((id, i) => (
                <div key={`h-${i}`} data-compare-col={i} className="border-b-[3px] border-l-2 border-ink border-l-line/60 bg-sun p-4">
                  {id ? (
                    <>
                      <p className="text-[1.15rem] font-bold">{local(schemes.find((s) => s.id === id)!)}</p>
                      {id === best && (
                        <span data-best className="mt-1 inline-block rounded-full bg-ink px-3 py-0.5 text-[0.85rem] font-bold text-sun">
                          Biggest benefit for you
                        </span>
                      )}
                    </>
                  ) : (
                    <p className="text-ink-soft">Pick a scheme</p>
                  )}
                </div>
              ))}
              {rows.map((r) => (
                <div key={r.label} className="contents">
                  <div className="border-b-2 border-line/60 bg-sand/50 p-4 font-bold text-ink-soft">{r.label}</div>
                  {cols.map((id, i) => (
                    <div key={`${r.label}-${i}`} data-compare-cell={`${r.label}-${i}`} className="border-b-2 border-l-2 border-line/60 p-4">
                      {id ? r.cell(id) : null}
                    </div>
                  ))}
                </div>
              ))}
              <div className="p-4" />
              {cols.map((id, i) => (
                <div key={`a-${i}`} className="border-l-2 border-line/60 p-4">
                  {id && result(id).eligible && (
                    <Link href="/schemes" className="inline-flex min-h-11 items-center rounded-2xl bg-ink px-4 font-bold text-sun">
                      Apply
                    </Link>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </Container>
    </>
  );
}

export default function ComparePage() {
  return (
    <Suspense>
      <Compare />
    </Suspense>
  );
}
