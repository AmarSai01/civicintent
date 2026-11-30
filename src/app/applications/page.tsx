"use client";

import Link from "next/link";
import { ButtonLink, Container, EmptyState, PageHeader, StatusBadge } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { fmtDate, useLocal, useT } from "@/lib/i18n";

export default function ApplicationsPage() {
  const t = useT();
  const local = useLocal();
  const me = useMe();
  const apps = useStore((s) => s.applications);
  const mine = apps.filter((a) => a.applicantId === me.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <PageHeader title={t("applications")} lead="Everything you have applied for, and where it stands now.">
        <ButtonLink href="/services" variant="secondary">
          Start a new application
        </ButtonLink>
      </PageHeader>
      <Container className="py-10">
        {mine.length === 0 ? (
          <EmptyState title="You have not applied for anything yet">
            Pick a service, or just type what you need on the{" "}
            <Link href="/" className="underline underline-offset-4">
              home page
            </Link>
            .
          </EmptyState>
        ) : (
          <ul className="flex flex-col gap-3">
            {mine.map((a) => {
              const svc = serviceBySlug(a.serviceSlug)!;
              return (
                <li key={a.id}>
                  <Link
                    href={`/applications/${a.id}`}
                    data-application={a.id}
                    className="group flex flex-col gap-3 rounded-[var(--radius-card)] chunk bg-paper p-5 transition-transform duration-150 hover:-translate-y-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <p className="text-[1.2rem] font-medium group-hover:underline">{local(svc)}</p>
                      <p className="text-[0.92rem] text-ink-soft">
                        <span className="num">{a.id}</span> · applied {fmtDate(a.createdAt)}
                      </p>
                      {a.remark && <p className="mt-2 text-[0.95rem] text-warn">{a.remark}</p>}
                    </div>
                    <StatusBadge status={a.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </>
  );
}
