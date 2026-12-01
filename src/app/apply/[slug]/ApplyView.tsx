"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, CreditCard, Sparkles, Upload } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button, ButtonLink, Card, Container, Field, Notice, cx, inputCls } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { docKindLabel } from "@/lib/seed";
import { fieldLabel, inr, pick, useLocal, useT } from "@/lib/i18n";
import type { DocKind, DraftStep } from "@/lib/types";

const steps: { id: DraftStep; label: string }[] = [
  { id: "details", label: "Your details" },
  { id: "documents", label: "Documents" },
  { id: "review", label: "Check" },
  { id: "payment", label: "Pay & submit" },
  { id: "done", label: "Done" },
];

function Stepper({ current }: { current: DraftStep }) {
  const idx = steps.findIndex((s) => s.id === current);
  return (
    <ol className="grid grid-cols-5 gap-2" aria-label="Application steps">
      {steps.map((s, i) => {
        const state = i < idx ? "done" : i === idx ? "current" : "todo";
        return (
          <li key={s.id} aria-current={state === "current" ? "step" : undefined} className="flex flex-col gap-2">
            <span className={cx("h-1.5 rounded-full transition-colors duration-300", state === "todo" ? "bg-line/60" : "bg-ink")} />
            <span className={cx("text-[0.85rem] sm:text-[0.95rem]", state === "current" ? "font-semibold" : "text-ink-soft")}>
              <span className="num mr-1 hidden sm:inline">{i + 1}.</span>
              {s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export default function ApplyPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const svc = serviceBySlug(slug);
  const t = useT();
  const local = useLocal();
  const lang = useStore((s) => s.lang);
  const me = useMe();
  const draft = useStore((s) => s.draft);
  const allDocs = useStore((s) => s.documents);
  const apps = useStore((s) => s.applications);
  const { startDraft, setDraftField, autofillDraft, attachDoc, setDraftStep, payDraft, submitDraft, uploadDoc, clearDraft } = useStore.getState();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState<{ tone: "ok" | "bad" | "info"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (svc && me.role === "citizen" && (!draft || draft.serviceSlug !== slug)) startDraft(slug);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, me.id]);

  if (!svc) notFound();
  if (me.role !== "citizen")
    return (
      <Container className="py-16">
        <Notice tone="warn">Only citizens can apply. Switch account from the top bar.</Notice>
      </Container>
    );
  if (!draft || draft.serviceSlug !== slug) return <Container className="py-16 text-ink-soft">Preparing your form…</Container>;

  const myDocs = allDocs.filter((d) => d.ownerId === me.id);
  const fixing = draft.fixingId ? apps.find((a) => a.id === draft.fixingId) : undefined;

  function go(step: DraftStep) {
    setMessage(null);
    setDraftStep(step);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function validateDetails() {
    const e: Record<string, string> = {};
    for (const f of svc!.fields) if (f.required && !draft!.values[f.key]?.trim()) e[f.key] = "Please fill this in";
    setErrors(e);
    if (Object.keys(e).length) {
      document.getElementById(`f-${Object.keys(e)[0]}`)?.focus();
      return false;
    }
    return true;
  }

  return (
    <Container className="py-10">
      <nav aria-label="Breadcrumb" className="text-[0.92rem] text-ink-soft">
        <Link href={`/services/${svc.slug}`} className="underline underline-offset-4">
          {local(svc)}
        </Link>{" "}
        / Apply
      </nav>
      <h1 className="mt-4 text-[2rem] sm:text-[2.6rem]">
        {fixing ? "Fix and resubmit: " : "Apply: "}
        {local(svc)}
      </h1>
      {fixing?.remark && (
        <div className="mt-4">
          <Notice tone="warn">
            <strong>Officer&apos;s note:</strong> {fixing.remark}
          </Notice>
        </div>
      )}
      <div className="mt-8">
        <Stepper current={draft.step} />
      </div>

      {message && (
        <div className="mt-6">
          <Notice tone={message.tone}>{message.text}</Notice>
        </div>
      )}

      <AnimatePresence mode="wait">
        <motion.div
          key={draft.step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className="mt-8"
          data-step={draft.step}
        >
          {draft.step === "details" && (
            <Card>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-[1.4rem]">Your details</h2>
                <Button
                  variant="secondary"
                  data-action="autofill"
                  onClick={() => {
                    const r = autofillDraft();
                    if (r.ok) setMessage({ tone: "ok", text: r.value.length ? `Filled ${r.value.length} fields from your profile. Please check them.` : "Everything from your profile is already filled." });
                  }}
                >
                  <Sparkles size={18} aria-hidden /> Fill from my profile
                </Button>
              </div>
              <div className="mt-6 grid gap-5 md:grid-cols-2">
                {svc.fields.map((f) => {
                  const id = `f-${f.key}`;
                  const v = draft.values[f.key] ?? "";
                  const common = {
                    id,
                    name: f.key,
                    value: v,
                    "aria-invalid": !!errors[f.key] || undefined,
                    "data-field": f.key,
                  };
                  const onChange = (val: string) => {
                    setDraftField(f.key, val);
                    if (errors[f.key]) setErrors({ ...errors, [f.key]: "" });
                  };
                  return (
                    <div key={f.key} className={f.type === "textarea" ? "md:col-span-2" : undefined}>
                      <Field id={id} label={fieldLabel(f, lang)} error={errors[f.key] || undefined}>
                        {f.type === "select" ? (
                          <select {...common} onChange={(e) => onChange(e.target.value)} className={inputCls}>
                            <option value="">Choose…</option>
                            {f.options!.map((o) => (
                              <option key={o} value={o}>
                                {o.charAt(0).toUpperCase() + o.slice(1)}
                              </option>
                            ))}
                          </select>
                        ) : f.type === "textarea" ? (
                          <textarea {...common} rows={3} onChange={(e) => onChange(e.target.value)} className={inputCls} />
                        ) : (
                          <input {...common} type={f.type} inputMode={f.type === "number" ? "numeric" : undefined} onChange={(e) => onChange(e.target.value)} className={inputCls} />
                        )}
                      </Field>
                    </div>
                  );
                })}
              </div>
              <div className="mt-8 flex justify-end">
                <Button data-action="next" onClick={() => validateDetails() && go("documents")}>
                  {t("next")}
                </Button>
              </div>
            </Card>
          )}

          {draft.step === "documents" && (
            <Card>
              <h2 className="text-[1.4rem]">Documents</h2>
              <p className="mt-1 text-ink-soft">Pick a file from your document locker for each item, or add a new one.</p>
              <div className="mt-6 flex flex-col gap-6">
                {svc.docs.map((k: DocKind) => {
                  const options = myDocs.filter((d) => d.kind === k);
                  return (
                    <fieldset key={k} data-doc={k} className="rounded-xl border border-line/70 p-4">
                      <legend className="px-1 font-medium">{pick(docKindLabel[k], lang)}</legend>
                      {options.length === 0 && <p className="text-ink-soft">No {docKindLabel[k].en.toLowerCase()} in your locker yet.</p>}
                      <div className="flex flex-col gap-2">
                        {options.map((d) => (
                          <label key={d.id} className={cx("flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-3 py-2", draft.docIds[k] === d.id ? "bg-info-bg" : "hover:bg-sand-2/60")}>
                            <input type="radio" name={`doc-${k}`} checked={draft.docIds[k] === d.id} onChange={() => attachDoc(k, d.id)} className="h-5 w-5 accent-[var(--ink)]" />
                            <span className="flex-1">
                              {d.title} <span className="text-[0.85rem] text-ink-soft">· added {d.uploadedOn}</span>
                            </span>
                            {d.quality === "unclear" && <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[0.875rem] font-medium text-warn">May be unclear</span>}
                          </label>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const r = uploadDoc(k, `${docKindLabel[k].en} (new upload)`);
                          if (r.ok) attachDoc(k, r.value.id);
                        }}
                        className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-medium underline decoration-ink/30 underline-offset-4 hover:decoration-ink cursor-pointer"
                      >
                        <Upload size={18} aria-hidden /> Upload a new file
                      </button>
                    </fieldset>
                  );
                })}
              </div>
              <div className="mt-8 flex justify-between gap-3">
                <Button variant="ghost" onClick={() => go("details")}>
                  {t("back")}
                </Button>
                <Button
                  data-action="next"
                  onClick={() => {
                    const missing = svc.docs.filter((k) => !draft.docIds[k]);
                    if (missing.length) setMessage({ tone: "bad", text: `Please choose: ${missing.map((k) => docKindLabel[k].en).join(", ")}` });
                    else go("review");
                  }}
                >
                  {t("next")}
                </Button>
              </div>
            </Card>
          )}

          {draft.step === "review" && (
            <Card>
              <h2 className="text-[1.4rem]">Check everything once</h2>
              <dl className="mt-6 grid gap-x-8 gap-y-4 md:grid-cols-2">
                {svc.fields.map((f) => (
                  <div key={f.key} className="border-b border-line/50 pb-3">
                    <dt className="text-[0.9rem] text-ink-soft">{fieldLabel(f, lang)}</dt>
                    <dd className="mt-0.5 font-medium">{draft.values[f.key] || "—"}</dd>
                  </div>
                ))}
                {svc.docs.map((k) => (
                  <div key={k} className="border-b border-line/50 pb-3">
                    <dt className="text-[0.9rem] text-ink-soft">{pick(docKindLabel[k], lang)}</dt>
                    <dd className="mt-0.5 font-medium">{myDocs.find((d) => d.id === draft.docIds[k])?.title ?? "—"}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-8 flex justify-between gap-3">
                <Button variant="ghost" onClick={() => go("documents")}>
                  {t("back")}
                </Button>
                <Button data-action="next" onClick={() => go("payment")}>
                  {t("next")}
                </Button>
              </div>
            </Card>
          )}

          {draft.step === "payment" && (
            <Card>
              <h2 className="text-[1.4rem]">{svc.fee > 0 ? "Pay the fee and submit" : "Submit your application"}</h2>
              <div className="mt-6 flex flex-col gap-4 rounded-xl bg-sand-2/60 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-ink-soft">{local(svc)} fee</p>
                  <p className="num text-[2rem] font-medium">{svc.fee === 0 ? t("free") : inr(svc.fee)}</p>
                </div>
                {svc.fee > 0 &&
                  (draft.paymentRef ? (
                    <p className="inline-flex items-center gap-2 font-medium text-ok">
                      <Check size={20} aria-hidden /> {t("paid")} · <span className="num">{draft.paymentRef}</span>
                    </p>
                  ) : (
                    <Button
                      data-action="pay"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        setMessage({ tone: "info", text: "Contacting the payment gateway…" });
                        await new Promise((r) => setTimeout(r, 900));
                        const r = payDraft();
                        setBusy(false);
                        setMessage(r.ok ? { tone: "ok", text: `Payment received. Reference ${r.value}.` } : { tone: "bad", text: r.reason });
                      }}
                    >
                      <CreditCard size={18} aria-hidden /> {busy ? "Paying…" : `${t("pay")} ${inr(svc.fee)}`}
                    </Button>
                  ))}
              </div>
              <div className="mt-8 flex justify-between gap-3">
                <Button variant="ghost" onClick={() => go("review")}>
                  {t("back")}
                </Button>
                <Button
                  data-action="submit"
                  disabled={svc.fee > 0 && !draft.paymentRef}
                  onClick={() => {
                    const r = submitDraft();
                    if (!r.ok) setMessage({ tone: "bad", text: r.reason });
                    else setMessage(null);
                  }}
                >
                  {fixing ? "Resubmit application" : t("submit")}
                </Button>
              </div>
            </Card>
          )}

          {draft.step === "done" && (
            <Card className="text-center">
              <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-full bg-ok-bg text-ok">
                <Check size={34} aria-hidden />
              </span>
              <h2 className="mt-4 text-[1.8rem]">{fixing ? "Resubmitted" : "Application submitted"}</h2>
              <p className="mt-2 text-ink-soft">Keep this number to track it. We will also show updates under My applications.</p>
              <p className="num mt-4 text-[1.8rem] font-medium" data-result="application-id">
                {draft.submittedId}
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <ButtonLink href={`/applications/${draft.submittedId}`} onClick={() => clearDraft()}>
                  Track this application
                </ButtonLink>
                <ButtonLink href="/" variant="secondary" onClick={() => clearDraft()}>
                  Back to home
                </ButtonLink>
              </div>
            </Card>
          )}
        </motion.div>
      </AnimatePresence>
    </Container>
  );
}
