"use client";

import { use } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Wrench } from "lucide-react";
import { Button, Card, Container, EmptyState, Notice, StatusBadge, cx } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { docKindLabel } from "@/lib/seed";
import { fieldLabel, fmtDate, inr, pick, statusLabel, useLocal } from "@/lib/i18n";
import type { DocKind } from "@/lib/types";

export default function ApplicationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();
  const local = useLocal();
  const lang = useStore((s) => s.lang);
  const me = useMe();
  const app = useStore((s) => s.applications.find((a) => a.id === id));
  const docs = useStore((s) => s.documents);
  const people = useStore((s) => s.people);

  const canSee = app && (app.applicantId === me.id || me.role !== "citizen");
  if (!app || !canSee)
    return (
      <Container className="py-16">
        <EmptyState title="We could not find that application">
          Check the number, or see{" "}
          <Link className="underline underline-offset-4" href="/applications">
            My applications
          </Link>
          .
        </EmptyState>
      </Container>
    );

  const svc = serviceBySlug(app.serviceSlug)!;
  const applicant = people.find((p) => p.id === app.applicantId);

  return (
    <Container className="py-10">
      <nav aria-label="Breadcrumb" className="text-[0.92rem] text-ink-soft">
        <Link href={me.role === "officer" ? "/officer" : "/applications"} className="underline underline-offset-4">
          {me.role === "officer" ? "Review queue" : "My applications"}
        </Link>{" "}
        / <span className="num">{app.id}</span>
      </nav>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-[2rem] sm:text-[2.6rem]">{local(svc)}</h1>
        <StatusBadge status={app.status} />
      </div>

      {app.status === "needs-fix" && (
        <div className="mt-6 rounded-2xl" data-remark>
          <Notice tone="warn">
            <p className="font-semibold">The officer sent this back for a fix</p>
            <p className="mt-1">{app.remark}</p>
            {me.id === app.applicantId && (
              <Button
                className="mt-4"
                data-action="fix"
                onClick={() => {
                  const r = useStore.getState().startDraft(app.serviceSlug, app.id);
                  if (r.ok) router.push(`/apply/${app.serviceSlug}`);
                }}
              >
                <Wrench size={18} aria-hidden /> Fix and resubmit
              </Button>
            )}
          </Notice>
        </div>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <Card>
          <h2 className="text-[1.3rem]">Details</h2>
          <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
            <div>
              <dt className="text-[0.9rem] text-ink-soft">Applicant</dt>
              <dd className="font-medium">{applicant?.name}</dd>
            </div>
            <div>
              <dt className="text-[0.9rem] text-ink-soft">Fee</dt>
              <dd className="font-medium">
                {app.fee === 0 ? "Free" : inr(app.fee)} {app.paymentRef && <span className="num text-[0.9rem] text-ink-soft">· {app.paymentRef}</span>}
              </dd>
            </div>
            {svc.fields.map((f) => (
              <div key={f.key}>
                <dt className="text-[0.9rem] text-ink-soft">{fieldLabel(f, lang)}</dt>
                <dd className="font-medium">{app.values[f.key] || "—"}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-6 text-[1.1rem]">Documents</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {(Object.entries(app.docIds) as [DocKind, string][]).map(([k, docId]) => {
              const d = docs.find((x) => x.id === docId);
              return (
                <li key={k} className="flex flex-wrap items-center gap-2">
                  <span className="text-ink-soft">{pick(docKindLabel[k], lang)}:</span>
                  <span className="font-medium">{d?.title ?? "Removed"}</span>
                  {d?.quality === "unclear" && <span className="rounded-full bg-warn-bg px-2 py-0.5 text-[0.875rem] font-medium text-warn">Unclear</span>}
                </li>
              );
            })}
          </ul>
        </Card>
        <Card>
          <h2 className="text-[1.3rem]">Timeline</h2>
          <ol className="mt-4 flex flex-col">
            {[...app.history].reverse().map((h, i) => (
              <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
                <span className={cx("mt-1.5 h-3 w-3 shrink-0 rounded-full", i === 0 ? "bg-ink" : "bg-line")} aria-hidden />
                <div>
                  <p className="font-medium">{pick(statusLabel[h.status], lang)}</p>
                  <p className="text-[0.9rem] text-ink-soft">
                    {fmtDate(h.at)} · {h.by}
                  </p>
                  {h.note && <p className="mt-1 text-[0.95rem]">{h.note}</p>}
                </div>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </Container>
  );
}
