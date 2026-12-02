"use client";

import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Button, Card, Container, EmptyState, Field, Notice, PageHeader, StatusBadge, inputCls } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { fmtDate, useLocal, useT } from "@/lib/i18n";

export default function OfficerPage() {
  const t = useT();
  const local = useLocal();
  const me = useMe();
  const apps = useStore((s) => s.applications);
  const people = useStore((s) => s.people);
  const decide = useStore((s) => s.decide);
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ id: string; ok: boolean; text: string } | null>(null);

  if (me.role === "citizen")
    return (
      <Container className="py-16">
        <Notice tone="warn">This page is for officers. Switch to Anita Nair (officer) from the top bar to review applications.</Notice>
      </Container>
    );

  const canDecide = me.role === "officer";
  const queue = apps.filter((a) => a.status === "submitted" || a.status === "under-review").sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const done = apps.filter((a) => a.history.some((h) => h.by === me.name && ["approved", "rejected", "needs-fix"].includes(h.status)));

  return (
    <>
      <PageHeader title={t("officer")} lead={`${queue.length} applications waiting. Oldest first.`} />
      <Container className="py-10">
        {!canDecide && (
          <div className="mb-6">
            <Notice>You are viewing the queue as an admin. Only officers can approve, send back or reject, so the decision buttons are hidden.</Notice>
          </div>
        )}
        {queue.length === 0 ? (
          <EmptyState title="The queue is empty">New applications will appear here as citizens submit them.</EmptyState>
        ) : (
          <ul className="flex flex-col gap-4">
            {/* a decided application slides out, and the cards below glide up into its place */}
            <AnimatePresence initial={false} mode="popLayout">
            {queue.map((a) => {
              const svc = serviceBySlug(a.serviceSlug)!;
              const who = people.find((p) => p.id === a.applicantId)!;
              return (
                <motion.li
                  key={a.id}
                  layout
                  exit={{ opacity: 0, x: 24, scale: 0.98 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <Card data-review={a.id}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <Link href={`/applications/${a.id}`} className="text-[1.2rem] font-medium underline-offset-4 hover:underline">
                          {local(svc)}
                        </Link>
                        <p className="text-[0.92rem] text-ink-soft">
                          {who.name}, {who.town} · <span className="num">{a.id}</span> · {fmtDate(a.createdAt)}
                        </p>
                      </div>
                      <StatusBadge status={a.status} />
                    </div>
                    {canDecide && (
                    <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
                      <Field id={`r-${a.id}`} label="Reason (needed to send back or reject)">
                        <input id={`r-${a.id}`} className={inputCls} value={remarks[a.id] ?? ""} onChange={(e) => setRemarks({ ...remarks, [a.id]: e.target.value })} />
                      </Field>
                      <div className="flex flex-wrap gap-2">
                        {(
                          [
                            ["approved", "Approve", "primary"],
                            ["needs-fix", "Send back", "secondary"],
                            ["rejected", "Reject", "danger"],
                          ] as const
                        ).map(([d, label, v]) => (
                          <Button
                            key={d}
                            variant={v}
                            data-decision={d}
                            onClick={() => {
                              const r = decide(a.id, d, remarks[a.id]);
                              setMsg({ id: a.id, ok: r.ok, text: r.ok ? `${label}: done` : r.reason });
                            }}
                          >
                            {label}
                          </Button>
                        ))}
                      </div>
                    </div>
                    )}
                    {msg?.id === a.id && !msg.ok && (
                      <div className="mt-3">
                        <Notice tone="bad">{msg.text}</Notice>
                      </div>
                    )}
                  </Card>
                </motion.li>
              );
            })}
            </AnimatePresence>
          </ul>
        )}
        {done.length > 0 && (
          <>
            <h2 className="mt-12 text-[1.4rem]">Decided by you</h2>
            <ul className="mt-4 flex flex-col gap-2">
              <AnimatePresence initial={false}>
              {done.map((a) => (
                <motion.li
                  key={a.id}
                  layout
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.22, ease: [0.2, 0.8, 0.2, 1] }}
                  className="flex items-center justify-between gap-3 rounded-xl bg-paper px-4 py-3"
                >
                  <span>
                    {local(serviceBySlug(a.serviceSlug)!)} · <span className="num text-ink-soft">{a.id}</span>
                  </span>
                  <StatusBadge status={a.status} />
                </motion.li>
              ))}
              </AnimatePresence>
            </ul>
          </>
        )}
      </Container>
    </>
  );
}
