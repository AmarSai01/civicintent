"use client";

import { Container, EmptyState, PageHeader, cx } from "@/components/ui";
import { useMe, useStore } from "@/lib/store";
import { useT } from "@/lib/i18n";

// audit times are stored in UTC (see nowIso in the store); the table shows them in the viewer's own clock
const tone = { ok: "bg-ok-bg text-ok", denied: "bg-bad-bg text-bad", failed: "bg-bad-bg text-bad", retried: "bg-warn-bg text-warn", asked: "bg-info-bg text-ink" };

export default function ActivityPage() {
  const t = useT();
  const me = useMe();
  const audit = useStore((s) => s.audit);
  const people = useStore((s) => s.people);
  const visible = me.role === "admin" ? audit : audit.filter((a) => a.actorId === me.id);

  return (
    <>
      <PageHeader
        title={t("activity")}
        lead={me.role === "admin" ? "Every action on the portal: who did it, how, and whether it was allowed." : "Everything done on your account, by you or by CivicIntent on your behalf."}
      />
      <Container className="py-10">
        {visible.length === 0 ? (
          <EmptyState title="No activity yet">Apply for a service, pay a bill or ask CivicIntent to do something. Every step will be recorded here.</EmptyState>
        ) : (
          <div className="overflow-x-auto rounded-[var(--radius-card)] chunk bg-paper">
            <table className="w-full min-w-[720px] text-left text-[0.95rem]">
              <caption className="sr-only">Activity log</caption>
              <thead className="border-b border-line/70 bg-sand-2/50">
                <tr>
                  {["Time", "Who", "How", "Action", "Detail", "Result"].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visible.map((e) => (
                  <tr key={e.id} className="border-b border-line/40 last:border-0">
                    <td className="num px-4 py-3 whitespace-nowrap text-ink-soft">{new Date(`${e.at}Z`).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</td>
                    <td className="px-4 py-3">
                      {people.find((p) => p.id === e.actorId)?.name} <span className="text-ink-soft">({e.role})</span>
                    </td>
                    <td className="px-4 py-3">{e.source === "intent" ? <span title={e.intent}>CivicIntent</span> : "By hand"}</td>
                    <td className="num px-4 py-3">{e.action}</td>
                    <td className="px-4 py-3">{e.detail}</td>
                    <td className="px-4 py-3">
                      <span className={cx("rounded-full px-2.5 py-0.5 text-[0.85rem] font-medium", tone[e.outcome])}>{e.outcome}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Container>
    </>
  );
}
