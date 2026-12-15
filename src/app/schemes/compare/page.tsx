"use client";

import Link from "next/link";
import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { ButtonLink, Container, EmptyState, PageHeader, cx } from "@/components/ui";
import { ageOf, useMe } from "@/lib/store";
import { schemes } from "@/lib/seed";
import { checkScheme } from "@/lib/eligibility";
import { useLocal, useT, useTx } from "@/lib/i18n";
import { useUi } from "@/lib/ui";
import { bestOf, schemeFacts } from "@/lib/compare";

function Compare() {
  const t = useT();
  const tx = useTx();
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

  const rows: { id: string; label: string; cell: (id: string) => React.ReactNode }[] = [
    { id: "What you get", label: tx("What you get", "क्या मिलेगा", "మీకు ఏమి వస్తుంది", "உங்களுக்கு என்ன கிடைக்கும்", "ನಿಮಗೆ ಏನು ಸಿಗುತ್ತದೆ"), cell: (id) => schemes.find((s) => s.id === id)!.benefit },
    {
      id: "Can you get it?",
      label: tx("Can you get it?", "क्या आपको मिलेगा?", "మీకు వస్తుందా?", "உங்களுக்குக் கிடைக்குமா?", "ನಿಮಗೆ ಸಿಗುತ್ತದೆಯೇ?"),
      cell: (id) => {
        const r = result(id);
        return (
          <>
            <span className={cx("inline-flex rounded-full px-3 py-1 text-[0.9rem] font-bold", r.eligible ? "bg-ok-bg text-ok" : "bg-bad-bg text-bad")}>{r.eligible ? tx("Yes", "हाँ", "అవును", "ஆம்", "ಹೌದು") : tx("No", "नहीं", "లేదు", "இல்லை", "ಇಲ್ಲ")}</span>
            <ul className="mt-2 flex flex-col gap-1 text-[0.95rem]">
              {r.reasons.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </>
        );
      },
    },
    { id: "What you need", label: tx("What you need", "क्या चाहिए", "మీకు ఏమి కావాలి", "உங்களுக்கு என்ன தேவை", "ನಿಮಗೆ ಏನು ಬೇಕು"), cell: (id) => schemeFacts[id].needs },
    { id: "Usually takes", label: tx("Usually takes", "आमतौर पर समय", "సాధారణంగా పట్టే సమయం", "வழக்கமாக ஆகும் நேரம்", "ಸಾಮಾನ್ಯವಾಗಿ ಬೇಕಾಗುವ ಸಮಯ"), cell: (id) => schemeFacts[id].time },
  ];

  return (
    <>
      <PageHeader title={t("compareTitle")} lead={t("compareLead")}>
        <ButtonLink href="/schemes" variant="secondary">
          {t("schemes")}
        </ButtonLink>
      </PageHeader>
      <Container className="py-10">
        <div role="group" aria-label={tx("Schemes to compare", "तुलना के लिए योजनाएँ", "పోల్చాల్సిన పథకాలు", "ஒப்பிட வேண்டிய திட்டங்கள்", "ಹೋಲಿಸಬೇಕಾದ ಯೋಜನೆಗಳು")} className="flex flex-wrap gap-2">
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
        <p className="mt-3 text-ink-soft">{ids.length}/3 {tx("selected", "चुनी गईं", "ఎంచుకున్నారు", "தேர்ந்தெடுக்கப்பட்டன", "ಆಯ್ಕೆಮಾಡಲಾಗಿದೆ")}</p>

        {ids.length === 0 ? (
          <div className="mt-6">
            <EmptyState title={tx("Pick up to 3 schemes to compare", "तुलना के लिए 3 तक योजनाएँ चुनें", "పోల్చడానికి 3 వరకు పథకాలు ఎంచుకోండి", "ஒப்பிட 3 திட்டங்கள் வரை தேர்ந்தெடுக்கவும்", "ಹೋಲಿಸಲು 3 ಯೋಜನೆಗಳವರೆಗೆ ಆಯ್ಕೆಮಾಡಿ")}>Or ask on the home page: “Compare old age pension, home repair aid and family health cover”.</EmptyState>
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
                          {tx("Biggest benefit for you", "आपके लिए सबसे बड़ा लाभ", "మీకు అతిపెద్ద లాభం", "உங்களுக்கு மிகப்பெரிய பலன்", "ನಿಮಗೆ ಅತಿ ದೊಡ್ಡ ಲಾಭ")}
                        </span>
                      )}
                    </>
                  ) : (
                    <p className="text-ink-soft">{tx("Pick a scheme", "योजना चुनें", "పథకం ఎంచుకోండి", "திட்டத்தைத் தேர்ந்தெடுக்கவும்", "ಒಂದು ಯೋಜನೆ ಆಯ್ಕೆಮಾಡಿ")}</p>
                  )}
                </div>
              ))}
              {rows.map((r) => (
                <div key={r.id} className="contents">
                  <div className="border-b-2 border-line/60 bg-sand/50 p-4 font-bold text-ink-soft">{r.label}</div>
                  {cols.map((id, i) => (
                    <div key={`${r.id}-${i}`} data-compare-cell={`${r.id}-${i}`} className="border-b-2 border-l-2 border-line/60 p-4">
                      {id ? r.cell(id) : null}
                    </div>
                  ))}
                </div>
              ))}
              <div className="p-4" />
              {cols.map((id, i) => (
                <div key={`a-${i}`} className="border-l-2 border-line/60 p-4">
                  {id && result(id).eligible && (
                    <Link href="/schemes" className="inline-flex min-h-11 items-center rounded-xl bg-ink px-4 font-bold text-sun">
                      {tx("Apply", "आवेदन करें", "దరఖాస్తు చేయండి", "விண்ணப்பிக்கவும்", "ಅರ್ಜಿ ಸಲ್ಲಿಸಿ")}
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
