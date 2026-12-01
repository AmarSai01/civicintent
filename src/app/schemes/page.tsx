"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import { Button, ButtonLink, Card, Container, Field, PageHeader, cx, inputCls } from "@/components/ui";
import { ageOf, useMe, useStore } from "@/lib/store";
import { schemes } from "@/lib/seed";
import { checkScheme, type EligibilityInput } from "@/lib/eligibility";
import { useLocal, useT } from "@/lib/i18n";

const occupations = ["farmer", "salaried", "self-employed", "retired", "student", "homemaker"] as const;

export default function SchemesPage() {
  const t = useT();
  const local = useLocal();
  const me = useMe();
  const lang = useStore((s) => s.lang);
  const fromProfile = (): EligibilityInput => ({ age: ageOf(me.dob), occupation: me.occupation, annualIncome: me.annualIncome, landAcres: me.landAcres, gender: me.gender });
  const [input, setInput] = useState<EligibilityInput>(fromProfile);
  const [forUser, setForUser] = useState(me.id);
  if (forUser !== me.id) {
    setForUser(me.id);
    setInput(fromProfile());
  }

  const results = useMemo(() => schemes.map((s) => checkScheme(s, input)).sort((a, b) => Number(b.eligible) - Number(a.eligible)), [input]);
  const count = results.filter((r) => r.eligible).length;
  const num = (v: string) => (v === "" ? undefined : Number(v));

  return (
    <>
      <PageHeader title={t("schemes")} lead="Answer five questions and see every scheme you can get, with the reason for each.">
        <ButtonLink href="/schemes/compare" variant="secondary">
          {t("compareTitle")}
        </ButtonLink>
      </PageHeader>
      <Container className="grid gap-8 py-10 lg:grid-cols-[360px_1fr]">
        <Card className="h-fit lg:sticky lg:top-24" data-form="eligibility">
          <h2 className="text-[1.3rem]">About you</h2>
          <p className="mt-1 text-[0.92rem] text-ink-soft">Filled from your profile. Change anything to try other answers.</p>
          <div className="mt-5 flex flex-col gap-4">
            <Field id="e-age" label="Age">
              <input id="e-age" type="number" inputMode="numeric" className={inputCls} value={input.age ?? ""} onChange={(e) => setInput({ ...input, age: num(e.target.value) })} />
            </Field>
            <Field id="e-occ" label="Occupation">
              <select id="e-occ" className={inputCls} value={input.occupation ?? ""} onChange={(e) => setInput({ ...input, occupation: (e.target.value || undefined) as EligibilityInput["occupation"] })}>
                <option value="">Choose…</option>
                {occupations.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="e-inc" label="Yearly family income (₹)">
              <input id="e-inc" type="number" inputMode="numeric" className={inputCls} value={input.annualIncome ?? ""} onChange={(e) => setInput({ ...input, annualIncome: num(e.target.value) })} />
            </Field>
            <Field id="e-land" label="Land you own (acres)">
              <input id="e-land" type="number" inputMode="decimal" className={inputCls} value={input.landAcres ?? ""} onChange={(e) => setInput({ ...input, landAcres: num(e.target.value) })} />
            </Field>
            <Field id="e-gender" label="Gender">
              <select id="e-gender" className={inputCls} value={input.gender ?? ""} onChange={(e) => setInput({ ...input, gender: (e.target.value || undefined) as EligibilityInput["gender"] })}>
                <option value="">Prefer not to say</option>
                <option value="female">Female</option>
                <option value="male">Male</option>
                <option value="other">Other</option>
              </select>
            </Field>
            <Button variant="ghost" onClick={() => setInput(fromProfile())}>
              Reset to my profile
            </Button>
          </div>
        </Card>
        <div>
          <p className="text-[1.15rem] font-medium" aria-live="polite">
            You can get {count} of {schemes.length} schemes
          </p>
          <ul className="mt-4 flex flex-col gap-3">
            {results.map(({ scheme, eligible, reasons }) => (
              <li key={scheme.id} data-scheme={scheme.id} data-eligible={eligible}>
                <Card className={cx(!eligible && "opacity-75")}>
                  <div className="flex items-start gap-3">
                    {eligible ? <CheckCircle2 className="mt-1 shrink-0 text-ok" aria-label="Eligible" /> : <XCircle className="mt-1 shrink-0 text-ink-soft" aria-label="Not eligible" />}
                    <div className="flex-1">
                      <h3 className="text-[1.2rem]">{local(scheme)}</h3>
                      <p className="mt-1">{scheme.benefit}</p>
                      <ul className="mt-3 flex flex-wrap gap-2">
                        {reasons.map((r) => (
                          <li key={r} className="rounded-full bg-sand-2 px-3 py-1 text-[0.85rem]">
                            {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          {lang !== "en" && <p className="mt-4 text-[0.95rem] text-ink-soft">{t("englishOnlyNote")}</p>}
        </div>
      </Container>
    </>
  );
}
