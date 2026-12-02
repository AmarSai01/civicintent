"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { ButtonLink, Card, Container, StatusBadge, cx } from "@/components/ui";
import { serviceBySlug, useMe, useStore } from "@/lib/store";
import { fmtDate, inr } from "@/lib/i18n";

const WAITING = ["submitted", "under-review"];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function daysSince(iso: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));
}

function Stat({ n, label, tone }: { n: ReactNode; label: string; tone?: "alert" | "good" }) {
  return (
    <div className={cx("chunk rounded-[var(--radius-card)] p-5", tone === "alert" ? "bg-bad-bg" : "bg-paper")}>
      <div className={cx("text-[2.4rem] leading-none font-bold", tone === "alert" && "text-bad", tone === "good" && "text-ok")}>{n}</div>
      <div className="mt-2 font-semibold text-ink-soft">{label}</div>
    </div>
  );
}

function MoreLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="mt-4 inline-flex min-h-11 items-center gap-1 font-semibold underline decoration-ink/30 underline-offset-4 hover:decoration-ink">
      {children} <ArrowUpRight size={18} aria-hidden />
    </Link>
  );
}

function RulesLink() {
  return (
    <div className="rounded-[var(--radius-card)] border-2 border-line bg-sand-2 p-5 sm:p-6">
      <h3 className="text-[1.2rem]">Service rules</h3>
      <p className="mt-1 text-ink-soft">What each service asks for: fields, documents and fee.</p>
      <MoreLink href="/services">See service rules</MoreLink>
    </div>
  );
}

function Header({ title, lead }: { title: string; lead: string }) {
  return (
    <div>
      <h2 id="staff" className="text-[2rem] sm:text-[2.4rem]">
        {title}
      </h2>
      <p className="mt-2 text-[1.05rem] text-ink-soft">{lead}</p>
    </div>
  );
}

function OfficerHome() {
  const me = useMe();
  const apps = useStore((s) => s.applications);
  const people = useStore((s) => s.people);
  const complaints = useStore((s) => s.complaints);

  const waiting = apps.filter((a) => WAITING.includes(a.status)).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const sentBack = apps.filter((a) => a.status === "needs-fix");
  const town = me.town;
  const openHere = complaints
    .filter((c) => c.status !== "resolved" && people.find((p) => p.id === c.ownerId)?.town === town)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const oldest = waiting[0] ? daysSince(waiting[0].createdAt) : 0;
  const n = waiting.length;

  return (
    <>
      <Header title={`${greeting()}, ${me.name.split(" ")[0]}`} lead={`${town} office · ${n === 0 ? "nothing is" : n === 1 ? "1 application is" : `${n} applications are`} waiting for your decision.`} />

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat n={n} label="Waiting for you" />
        <Stat n={n ? `${oldest} ${oldest === 1 ? "day" : "days"}` : "—"} label="Oldest one waiting" tone={oldest >= 3 ? "alert" : undefined} />
        <Stat n={sentBack.length} label="Sent back, waiting on citizen" />
        <Stat n={openHere.length} label={`Open complaints in ${town}`} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <h3 className="text-[1.5rem]">Next to review</h3>
          <p className="mt-1 text-ink-soft">Oldest first, so no one waits too long.</p>
          {n === 0 ? (
            <p className="mt-4 font-semibold">All caught up. No applications are waiting.</p>
          ) : (
            <ul className="mt-3 divide-y-2 divide-sand-2">
              {waiting.slice(0, 3).map((a) => {
                const who = people.find((p) => p.id === a.applicantId);
                const svc = serviceBySlug(a.serviceSlug);
                return (
                  <li key={a.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-4">
                    <div className="min-w-[14rem] flex-1">
                      <p className="text-[1.1rem] font-semibold">
                        {svc?.name} · <span className="num">{a.id}</span>
                      </p>
                      <p className="text-[0.95rem] text-ink-soft">
                        {who?.name}, {who?.occupation}, {who?.town} · sent {fmtDate(a.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={a.status} />
                    <ButtonLink href={`/applications/${a.id}`} className="min-h-11 px-5">
                      Open
                    </ButtonLink>
                  </li>
                );
              })}
            </ul>
          )}
          <MoreLink href="/officer">Open full review queue{n > 3 ? ` (${n})` : ""}</MoreLink>
        </Card>

        <div className="grid gap-6">
          <Card>
            <h3 className="text-[1.5rem]">Complaints in {town}</h3>
            {openHere.length === 0 ? (
              <p className="mt-2 text-ink-soft">No open complaints.</p>
            ) : (
              <ul className="mt-2 divide-y-2 divide-sand-2">
                {openHere.slice(0, 3).map((c) => (
                  <li key={c.id} className="py-3">
                    <p className="font-semibold">{c.description}</p>
                    <p className="text-[0.95rem] text-ink-soft">
                      {c.location} · <span className="num">{c.id}</span> · {fmtDate(c.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <MoreLink href="/complaints">All complaints</MoreLink>
          </Card>
          <RulesLink />
        </div>
      </div>
    </>
  );
}

/** Plain words for the engine's action names, so the admin reads "Paid a fee", not "payFee". */
const actionWords: Record<string, string> = {
  understood: "Understood the request",
  askClarification: "Asked which one was meant",
  clarified: "Got an answer",
  planned: "Planned the steps",
  navigate: "Opened pages",
  startApplication: "Started an application",
  fillDetails: "Filled the form",
  autofillFromProfile: "Filled the form from profile",
  attachDocuments: "Attached documents",
  attachDocument: "Attached a document",
  uploadDocument: "Uploaded a document",
  reviewApplication: "Checked the application",
  payFee: "Paid the fee",
  submitApplication: "Submitted an application",
  payBill: "Paid a bill",
  readRemark: "Read the officer's note",
  replaceDocument: "Replaced a document",
  resubmit: "Resubmitted an application",
  checkSchemes: "Checked schemes",
  fileComplaint: "Filed a complaint",
  updateComplaint: "Updated a complaint",
  decideApplication: "Decided on an application",
  showPage: "Opened a page",
  runComplete: "Finished the task",
};

/** Audit times are stored in UTC; show them in the viewer's own clock. */
const localTime = (iso: string) => new Date(`${iso}Z`).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false });

const outcomeTone = { ok: "bg-ok-bg text-ok", denied: "bg-bad-bg text-bad", failed: "bg-bad-bg text-bad", retried: "bg-warn-bg text-warn", asked: "bg-info-bg text-ink" };
const outcomeLabel = { ok: "Done", denied: "Blocked", failed: "Failed", retried: "Retried", asked: "Asked" };

function AdminHome() {
  const me = useMe();
  const audit = useStore((s) => s.audit);
  const payments = useStore((s) => s.payments);
  const people = useStore((s) => s.people);

  const saved = audit.reduce((sum, e) => sum + (e.action === "runComplete" ? Number(e.detail.match(/(\d+) clicks saved/)?.[1] ?? 0) : 0), 0);
  const failed = payments.filter((p) => p.status === "failed");
  const blocked = audit.filter((e) => e.outcome === "denied").length;
  const name = (id: string) => people.find((p) => p.id === id)?.name ?? id;

  return (
    <>
      <Header title={`${greeting()}, ${me.name.split(" ")[0]}`} lead="How the portal is doing. You can see everything, but only officers decide." />

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat n={audit.length} label="Actions logged" />
        <Stat n={saved} label="Clicks saved by CivicIntent" tone={saved > 0 ? "good" : undefined} />
        <Stat n={failed.length} label={failed.length === 1 ? "Failed payment" : "Failed payments"} tone={failed.length ? "alert" : undefined} />
        <Stat n={blocked} label={blocked === 1 ? "Action blocked by permissions" : "Actions blocked by permissions"} />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)] lg:items-start">
        <Card>
          <h3 className="text-[1.5rem]">Latest activity</h3>
          <p className="mt-1 text-ink-soft">Who did what, how, and whether it was allowed.</p>
          {audit.length === 0 ? (
            <p className="mt-4 font-semibold">Nothing yet. Switch to a citizen and ask CivicIntent to do something; every step will show up here.</p>
          ) : (
            <ul className="mt-3 divide-y-2 divide-sand-2">
              {audit.slice(0, 5).map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <span className="num w-14 text-ink-soft">{localTime(e.at)}</span>
                  <div className="min-w-[12rem] flex-1">
                    <p className="font-semibold">
                      {name(e.actorId)}{" "}
                      <span className={cx("ml-1 inline-block rounded-full px-2 py-0.5 text-[0.8rem] font-bold whitespace-nowrap", e.source === "intent" ? "bg-aqua" : "bg-sand-2")}>
                        {e.source === "intent" ? "via CivicIntent" : "by hand"}
                      </span>
                    </p>
                    <p className="text-[0.95rem] text-ink-soft">
                      {actionWords[e.action] ?? e.action} · {e.detail}
                    </p>
                  </div>
                  <span className={cx("rounded-full px-3 py-1 text-[0.85rem] font-semibold", outcomeTone[e.outcome])}>{outcomeLabel[e.outcome]}</span>
                </li>
              ))}
            </ul>
          )}
          <MoreLink href="/activity">Open full activity log</MoreLink>
        </Card>

        <div className="grid gap-6">
          <Card>
            <h3 className="text-[1.5rem]">Failed payments</h3>
            <p className="mt-1 text-ink-soft">No money was taken in any of these.</p>
            {failed.length === 0 ? (
              <p className="mt-3 font-semibold">None.</p>
            ) : (
              <ul className="mt-2 divide-y-2 divide-sand-2">
                {failed.slice(0, 3).map((p) => (
                  <li key={p.id} className="py-3">
                    <p className="font-semibold">
                      <span className="num">{inr(p.amount)}</span> · {p.purpose}
                    </p>
                    <p className="text-[0.95rem] text-ink-soft">
                      {name(p.ownerId)} · <span className="num">{p.id}</span> · {fmtDate(p.at)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
            <MoreLink href="/payments">All payments</MoreLink>
          </Card>
          <RulesLink />
        </div>
      </div>
    </>
  );
}

/** Home section for staff: replaces the citizen "browse by life event" grid with the officer's or admin's own desk. */
export function StaffHome({ role }: { role: "officer" | "admin" }) {
  return (
    <section aria-labelledby="staff" className="py-16">
      <Container>{role === "officer" ? <OfficerHome /> : <AdminHome />}</Container>
    </section>
  );
}
