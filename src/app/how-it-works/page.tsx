"use client";

import Link from "next/link";
import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { Button, ButtonLink, Container, PageHeader, cx } from "@/components/ui";
import { useAuth } from "@/lib/access";
import { useMe, useStore } from "@/lib/store";
import { startIntent } from "@/engine/civic/run";
import type { AuditEntry, Role } from "@/lib/types";

/* ---------------- page graph (same pages the engine plans over) ---------------- */
const NODES: Record<string, [number, number, string]> = {
  home: [470, 46, "Home"],
  documents: [250, 92, "Documents"],
  services: [130, 170, "Services"],
  service: [80, 290, "Service page"],
  apply: [130, 410, "Application form"],
  bills: [340, 196, "Bills"],
  payments: [300, 318, "Payment history"],
  reports: [420, 420, "Monthly report"],
  schemes: [570, 196, "Schemes"],
  compare: [600, 318, "Compare schemes"],
  applications: [770, 120, "My applications"],
  application: [850, 220, "One application"],
  complaints: [790, 318, "Complaints"],
  officer: [800, 420, "Review queue"],
  activity: [600, 430, "Activity"],
};
const MENU = ["home", "documents", "services", "bills", "schemes", "applications", "complaints", "officer", "activity"];
const INNER: [string, string][] = [
  ["services", "service"],
  ["service", "apply"],
  ["bills", "payments"],
  ["bills", "reports"],
  ["payments", "reports"],
  ["schemes", "compare"],
  ["applications", "application"],
  ["officer", "application"],
];
const keyOf = (node: string) => node.trim().split(":")[0];

const STAGES = [
  ["Understand", "Gemini, or the rule parser as backup, turns the sentence into a goal and details."],
  ["Plan", "A recipe lists the steps. The page graph adds the shortest way to each page."],
  ["Permission", "Every step is checked against your role before anything runs."],
  ["Run", "Steps act on the real pages. Paying or sending asks you first. A failure retries once."],
  ["Verify", "Each step checks that its result really happened."],
  ["Audit", "Every step is written to the activity log."],
] as const;

/* Each role gets requests from its own job. The last one in each list is something that role may not do,
   so the permission check can be seen blocking it. */
const TRY: Record<Role, string[]> = {
  citizen: [
    "Why did my electricity payment fail?",
    "Compare old age pension, home repair aid and family health cover",
    "Prepare my report of last month's payments and applications",
    "Apply for an income certificate and pay the fee",
    "Approve my own residence certificate",
  ],
  officer: ["Approve Ravi Kumar's application", "Open the review queue", "Show my activity", "Pay my electricity bill"],
  admin: ["Show the activity log", "Open the payment history", "Open the review queue", "Approve KR-2026-004402"],
};

/** The opening line of the page: the general idea for visitors, each role's own part once logged in. */
const LEAD: Record<Role | "visitor", string> = {
  visitor: "Say what you need in one sentence. The engine plans the shortest way through the site, checks you are allowed, asks before anything costs money, does the work and records every step.",
  citizen: "Ask for a service in your own words. You see the plan, say yes before paying or sending, and every step is recorded. Replay any of your runs below.",
  officer: "Ask the engine to open your queue, approve an application or ask a citizen for a fix. It checks your role on every step and records it. Replay your runs below.",
  admin: "You see every run by everyone. Watch payments, complaints and the full activity log, and replay any run below to see exactly what happened.",
};

/** Shown to visitors before they log in: just to read, nothing runs. */
const PREVIEW = [
  { role: "Citizen", tone: "bg-aqua text-ink-strong", asks: ["Apply for an income certificate and pay the fee", "Why did my electricity payment fail?"] },
  { role: "Officer", tone: "bg-coral text-ink-strong", asks: ["Approve Ravi Kumar's application", "Open the review queue"] },
  { role: "Admin", tone: "bg-ink text-sun", asks: ["Show the activity log", "Open the payment history"] },
];

/** Each role's own part, in three short steps. */
const ROLE_STEPS: Record<Role, string[]> = {
  citizen: ["Say what you need: apply, pay a bill, compare schemes, report a problem.", "Read the plan and say “Yes” before anything is paid or sent.", "It fills the form, attaches documents and pays. You get the result."],
  officer: ["Ask to open the review queue or a citizen's application.", "Approve it, or ask the citizen to fix something. You must be an officer to decide.", "Your decision is recorded and the citizen sees it at once."],
  admin: ["Ask to open the activity log, payments or the review queue.", "See every run by every person, with time, role and result.", "Admins can watch but cannot approve applications: try it and see the check block it."],
};

const CHECKS: { need: string; how: string; href: string; where: string }[] = [
  { need: "Understand intent", how: "English, Hindi, Telugu, Tamil and Kannada, typed or spoken. Gemini with a rule-based backup.", href: "/", where: "Home request box" },
  { need: "Turn intent into actions", how: "A goal becomes steps you can read before you say yes.", href: "/", where: "The plan card" },
  { need: "Check permissions", how: "Role check on every step. A citizen cannot approve applications.", href: "/officer", where: "Review queue" },
  { need: "Shortest workflow", how: "Shortest path over the page graph, with clicks saved shown at the end.", href: "#graph", where: "Page graph above" },
  { need: "Run across the app", how: "Forms, uploads, payments, complaints, comparisons and reports.", href: "/services", where: "Services" },
  { need: "Check the result", how: "Each step has its own check, shown with a tick.", href: "#pipeline", where: "Verify stage" },
  { need: "Handle failure", how: "Payment gateway timeout, retry once, then explain it in plain words.", href: "/payments", where: "Payment history" },
  { need: "Recover or ask", how: "Asks “Which bill?” or “Which Ravi Kumar?” when unclear. Stop and continue anytime.", href: "/bills", where: "Bills" },
  { need: "Auditable history", how: "Every step logged with time, role, source and result.", href: "/activity", where: "Activity" },
  { need: "The brief's own examples", how: "Compare three options, find why a payment failed, report from last month's data.", href: "/schemes/compare", where: "Compare · Payments · Reports" },
];

/* ---------------- turn audit entries back into runs ---------------- */
type Run = {
  id: string;
  intent: string;
  at: string;
  role: string;
  entries: AuditEntry[];
  status: "done" | "denied" | "failed" | "stopped";
  route: string[];
  manual: number | null;
  out: string[];
};

const STEP_SKIP = new Set(["understood", "planned", "navigate", "runComplete", "askClarification", "clarified"]);

function toRuns(audit: AuditEntry[]): Run[] {
  const groups = new Map<string, AuditEntry[]>();
  // the log is newest first; walk it backwards so each run reads in the order it happened
  for (let i = audit.length - 1; i >= 0; i--) {
    const e = audit[i];
    if (e.runId) groups.set(e.runId, [...(groups.get(e.runId) ?? []), e]);
  }
  return [...groups].map(([id, entries]) => {
    const find = (a: string) => entries.find((e) => e.action === a);
    const understood = find("understood");
    const planned = find("planned");
    const complete = find("runComplete");
    const denied = entries.find((e) => e.outcome === "denied");
    const steps = entries.filter((e) => !STEP_SKIP.has(e.action));
    const failed = steps.filter((e) => e.outcome === "failed");
    const retried = steps.filter((e) => e.outcome === "retried");
    const asked = steps.filter((e) => e.outcome === "asked");
    const done = steps.filter((e) => e.outcome === "ok");

    const route: string[] = [];
    for (const n of entries.filter((e) => e.action === "navigate")) {
      for (const k of n.detail.split("→").map(keyOf)) if (NODES[k] && route.at(-1) !== k) route.push(k);
    }
    const manual = Number(planned?.detail.match(/needs (\d+) clicks/)?.[1]) || null;
    const status: Run["status"] = complete ? "done" : denied ? "denied" : failed.length ? "failed" : "stopped";

    const out = [
      understood ? understood.detail : "Logged before this page existed.",
      planned ? planned.detail.replace(/ \(a person needs \d+ clicks\)/, "").replace(/: /, ":\n").replace(/ · /g, "\n") : "–",
      denied ? `✗ ${denied.detail}` : `✓ allowed for ${entries[0].role}`,
      denied ? "Nothing ran." : [route.length ? `Route: ${route.map((k) => NODES[k][2]).join(" → ")}` : "Stayed on this page", asked.length ? `Asked you ${asked.length}×` : "", retried.length ? `Retried ${retried.length}×` : ""].filter(Boolean).join("\n"),
      denied ? "–" : [`✓ ${done.length} checked`, retried.length ? `↻ ${retried.length} fixed by retry` : "", failed.length ? `✗ ${failed.length} failed: ${failed.at(-1)!.detail}` : ""].filter(Boolean).join("\n"),
      `${entries.length} log entries${complete ? `\n${complete.detail}` : ""}`,
    ];
    return { id, intent: entries[0].intent ?? "", at: entries[0].at, role: entries[0].role, entries, status, route, manual, out };
  }).sort((a, b) => b.at.localeCompare(a.at));
}

const statusTone: Record<Run["status"], string> = { done: "bg-ok-bg text-ok", denied: "bg-bad-bg text-bad", failed: "bg-bad-bg text-bad", stopped: "bg-warn-bg text-warn" };
const outcomeTone: Record<AuditEntry["outcome"], string> = { ok: "bg-ok-bg text-ok", denied: "bg-bad-bg text-bad", failed: "bg-bad-bg text-bad", retried: "bg-warn-bg text-warn", asked: "bg-info-bg text-ink" };

/* ---------------- page ---------------- */
function HowItWorks() {
  const audit = useStore((s) => s.audit);
  const me = useMe();
  const signedIn = useAuth((s) => s.status) === "in";
  // same rule as the Activity page: the admin sees every run, everyone else only their own; visitors none
  const runs = useMemo(
    () => (signedIn ? toRuns(me.role === "admin" ? audit : audit.filter((a) => a.actorId === me.id)) : []),
    [audit, me.id, me.role, signedIn],
  );
  const params = useSearchParams();
  const [picked, setPicked] = useState<string | null>(params.get("run"));
  const run = runs.find((r) => r.id === picked) ?? runs[0];
  const reduce = useReducedMotion();
  const [tick, setTick] = useState(6);

  // replay: light the stages up one by one
  const [lastRun, setLastRun] = useState<string | undefined>(undefined);
  if (run?.id !== lastRun) {
    setLastRun(run?.id);
    setTick(reduce ? 6 : 0);
  }
  useEffect(() => {
    if (tick >= 6) return;
    const t = setTimeout(() => setTick((n) => n + 1), 800);
    return () => clearTimeout(t);
  }, [tick]);

  const blockedAt = run?.status === "denied" ? 2 : run?.status === "failed" ? 4 : -1;
  const shownRows = run ? (tick >= 6 ? run.entries.length : Math.ceil((run.entries.length * tick) / 6)) : 0;

  return (
    <>
      <PageHeader title="How it works" lead={LEAD[signedIn ? me.role : "visitor"]} />
      <Container className="py-10">
        {/* try it */}
        <section aria-labelledby="try" className="chunk rounded-[var(--radius-card)] bg-paper p-5 sm:p-6">
          {signedIn ? (
            <>
              <h2 id="try" className="text-[1.4rem]">
                Try a request
              </h2>
              <ol className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3">
                {ROLE_STEPS[me.role].map((step, i) => (
                  <li key={step} className="flex gap-2.5 rounded-xl bg-sand-2/60 p-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink text-[0.9rem] font-bold text-sun">{i + 1}</span>
                    <span className="text-[0.98rem]">{step}</span>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-ink-soft">The engine runs it on the real pages. Come back here afterwards to watch its route on the graph.</p>
              <ul className="mt-3 flex flex-wrap gap-2">
                {TRY[me.role].map((q) => (
                  <li key={q}>
                    <button type="button" onClick={() => void startIntent(q)} className="min-h-11 cursor-pointer rounded-full border-2 border-ink/35 bg-paper px-4 text-left font-bold hover:border-ink">
                      {q}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 id="try" className="text-[1.4rem]">
                  Log in to try a request
                </h2>
                <p className="text-ink-soft">Here is what each role can ask for. Log in to run them and see your own runs here.</p>
              </div>
              <ButtonLink href="/login?next=/how-it-works" className="shrink-0">
                Log in
              </ButtonLink>
            </div>
          )}
          {!signedIn && (
            <ul aria-label="Example requests by role" className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
              {PREVIEW.map((r) => (
                <li key={r.role}>
                  <span className={cx("inline-block rounded-full px-3 py-0.5 text-[0.85rem] font-bold", r.tone)}>{r.role}</span>
                  <ul className="mt-2 flex flex-col gap-2">
                    {r.asks.map((q) => (
                      <li key={q} className="rounded-xl border-2 border-dashed border-ink/35 bg-sand/40 px-3.5 py-2.5 text-[0.98rem]">
                        “{q}”
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* graph: always shown; a run's route lights up on it */}
        <section id="graph" aria-labelledby="graph-h" className="mt-10 scroll-mt-40">
          <h2 id="graph-h" className="text-[1.4rem]">
            The page graph
          </h2>
          <p className="max-w-3xl text-ink-soft">Every page is a box. People move through the menu (solid lines) and buttons inside pages (dashed). The engine works out the shortest route and does the work on each page.</p>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="chunk rounded-[var(--radius-card)] bg-paper p-3 sm:p-5">
              <p className="mb-2 rounded-xl bg-sand-2/60 px-3 py-2 font-bold">
                {run ? (
                  <>
                    Route for “{run.intent}”
                  </>
                ) : signedIn ? (
                  "Try a request above. Its route lights up here."
                ) : (
                  "Log in and make a request to watch the engine draw its route here."
                )}
              </p>
              <PageGraph route={run && tick >= 3 ? run.route : []} />
              <p className="mt-2 flex flex-wrap gap-4 text-[0.88rem] text-ink-soft">
                <span>— menu</span>
                <span>- - - button inside a page</span>
                <span className="font-bold text-ink">
                  <span aria-hidden="true" className="text-coral">━</span> engine&apos;s route
                </span>
              </p>
            </div>
            <div className="flex flex-col gap-4">
              <div className="chunk rounded-[var(--radius-card)] bg-paper p-5">
                <p className="font-bold text-ink-soft">A person would need</p>
                <p className="num text-[3rem] leading-none">{run?.manual ?? "–"}</p>
                <p className="text-ink-soft">clicks{run ? "" : " (shown after a request)"}</p>
              </div>
              <div className="rounded-[var(--radius-card)] bg-ink p-5 text-paper">
                <p className="font-bold text-aqua">With CivicIntent</p>
                <p className="num text-[3rem] leading-none text-sun">1</p>
                <p>sentence, plus “Yes” before anything that costs money or sends something.</p>
              </div>
            </div>
          </div>
        </section>

        {signedIn && !run && (
          <p className="mt-8 rounded-[var(--radius-card)] border-2 border-dashed border-ink/40 p-6 text-[1.1rem]">
            No engine runs yet. Try one of the requests above, then come back to see how it was done.
          </p>
        )}
        {run && (
          <>
            {/* pick a run */}
            <section aria-labelledby="runs" className="mt-10">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 id="runs" className="text-[1.4rem]">
                    {me.role === "admin" ? "Runs from the activity log" : "Runs from your activity log"}
                  </h2>
                  <p className="text-ink-soft">
                    {runs.length} so far{me.role === "admin" ? ", by everyone" : ""}, newest first.
                  </p>
                </div>
                <Button variant="secondary" onClick={() => setTick(reduce ? 6 : 0)}>
                  ▶ Replay
                </Button>
              </div>
              <ul className="mt-4 flex gap-3 overflow-x-auto pb-3">
                {runs.slice(0, 12).map((r) => (
                  <li key={r.id} className="shrink-0">
                    <button
                      type="button"
                      aria-pressed={r.id === run.id}
                      onClick={() => setPicked(r.id)}
                      className={cx(
                        "flex w-[260px] cursor-pointer flex-col gap-1 rounded-xl border-2 p-3 text-left",
                        r.id === run.id ? "border-ink bg-ink text-paper" : "border-ink/30 bg-paper hover:border-ink",
                      )}
                    >
                      <span className="line-clamp-2 font-bold">“{r.intent}”</span>
                      <span className="flex items-center gap-2 text-[0.88rem]">
                        <span className="num">{new Date(`${r.at}Z`).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false })}</span>
                        <span className={cx("rounded-full px-2 py-0.5 font-bold", statusTone[r.status])}>{r.status}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            {/* pipeline */}
            <section id="pipeline" aria-labelledby="stages" className="mt-8 scroll-mt-40">
              <h2 id="stages" className="text-[1.4rem]">
                The six stages
              </h2>
              <p className="text-ink-soft">“{run.intent}”</p>
              <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 hd:grid-cols-6">
                {STAGES.map(([title, what], i) => {
                  const state = i < tick ? (i === blockedAt ? "bad" : i > blockedAt && blockedAt >= 0 && i < 5 ? "skip" : "done") : i === tick ? "now" : "todo";
                  return (
                    <motion.li
                      key={title}
                      animate={{ y: state === "now" ? -4 : 0 }}
                      className={cx(
                        "flex flex-col rounded-[var(--radius-card)] border-[2.5px] bg-paper p-4",
                        state === "now" ? "border-coral shadow-[0_6px_0_var(--ink)]" : state === "bad" ? "border-bad bg-bad-bg" : "border-transparent shadow-[0_5px_0_var(--ink)]",
                        state === "todo" || state === "skip" ? "opacity-80" : "",
                      )}
                    >
                      <span className={cx("grid h-8 w-8 place-items-center rounded-full text-[0.95rem] font-bold", state === "done" ? "bg-ink text-sun" : state === "now" ? "bg-coral text-ink-strong" : state === "bad" ? "bg-bad text-paper" : "bg-sand-2")}>
                        {state === "done" ? "✓" : state === "bad" ? "✗" : i + 1}
                      </span>
                      <h3 className="mt-2 text-[1.15rem]">{title}</h3>
                      <p className="text-[0.92rem] leading-snug text-ink-soft">{what}</p>
                      <p className={cx("num mt-3 min-h-14 rounded-xl bg-sand/50 p-2.5 text-[0.82rem] leading-snug break-words whitespace-pre-wrap transition-opacity", i <= tick ? "opacity-100" : "opacity-0")}>
                        {state === "skip" ? "Skipped" : run.out[i]}
                      </p>
                    </motion.li>
                  );
                })}
              </ol>
            </section>

            {/* audit */}
            <section aria-labelledby="audit-h" className="mt-10">
              <h2 id="audit-h" className="text-[1.4rem]">
                Audit trail for this run
              </h2>
              <p className="text-ink-soft">
                Straight from the{" "}
                <Link href="/activity" className="font-bold underline underline-offset-4">
                  activity log
                </Link>
                .
              </p>
              <div className="chunk mt-4 overflow-x-auto rounded-[var(--radius-card)] bg-paper">
                <table className="w-full min-w-[640px] text-left text-[0.95rem]">
                  <thead className="border-b border-line/70 bg-sand-2/50">
                    <tr>
                      {["Time", "Step", "Detail", "Result"].map((h) => (
                        <th key={h} scope="col" className="px-4 py-3">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {run.entries.slice(0, shownRows).map((e) => (
                      <motion.tr key={e.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="border-b border-line/40 last:border-0">
                        <td className="num px-4 py-2.5 whitespace-nowrap text-ink-soft">{new Date(`${e.at}Z`).toLocaleTimeString("en-IN", { hour12: false })}</td>
                        <td className="num px-4 py-2.5">{e.action}</td>
                        <td className="px-4 py-2.5 break-words">{e.detail}</td>
                        <td className="px-4 py-2.5">
                          <span className={cx("rounded-full px-2.5 py-0.5 text-[0.85rem] font-bold", outcomeTone[e.outcome])}>{e.outcome}</span>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* checklist */}
        <section aria-labelledby="brief" className="mt-12">
          <h2 id="brief" className="text-[1.4rem]">
            What the brief asked for
          </h2>
          <p className="text-ink-soft">Each ability in SNH-WD-05, and where to see it working.</p>
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {CHECKS.map((c) => (
              <li key={c.need} className="chunk grid grid-cols-[2rem_minmax(0,1fr)] gap-3 rounded-[var(--radius-card)] bg-paper p-4">
                <span aria-hidden="true" className="grid h-8 w-8 place-items-center rounded-full bg-ink font-bold text-sun">
                  ✓
                </span>
                <div>
                  <p className="font-bold">{c.need}</p>
                  <p className="text-[0.95rem] text-ink-soft">{c.how}</p>
                  <Link href={c.href} className="mt-1 inline-flex min-h-11 items-center font-bold text-ink-2 underline underline-offset-4">
                    See it: {c.where} →
                  </Link>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-6 rounded-xl border-[2.5px] border-ink bg-sun p-4 font-bold">
            Gemini only reads the sentence and fills in what you want. Choosing pages, checking permissions and doing the work is plain code, so it stays predictable. With no internet or no API key, the rule parser takes over in all four languages.
          </p>
        </section>
      </Container>
    </>
  );
}

function PageGraph({ route }: { route: string[] }) {
  const reduce = useReducedMotion();
  const line = (a: string, b: string) => ({ x1: NODES[a][0], y1: NODES[a][1], x2: NODES[b][0], y2: NODES[b][1] });
  const menuEdges: [string, string][] = [];
  for (let i = 0; i < MENU.length; i++) for (let j = i + 1; j < MENU.length; j++) if (MENU[i] === "home" || j === i + 1) menuEdges.push([MENU[i], MENU[j]]);
  const d = route.map((k, i) => `${i ? "L" : "M"}${NODES[k][0]},${NODES[k][1]}`).join(" ");
  return (
    <svg viewBox="0 0 940 470" role="img" aria-label={route.length ? `Engine route: ${route.map((k) => NODES[k][2]).join(", then ")}` : "Site page graph"} className="h-auto w-full">
      {menuEdges.map(([a, b]) => (
        <line key={a + b} {...line(a, b)} stroke="var(--line)" strokeWidth={1.6} opacity={0.6} />
      ))}
      {INNER.map(([a, b]) => (
        <line key={a + b} {...line(a, b)} stroke="var(--line)" strokeWidth={1.6} strokeDasharray="5 5" />
      ))}
      {route.length > 1 && (
        <motion.path key={d} d={d} fill="none" stroke="var(--coral)" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: reduce ? 1 : 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.9, ease: "easeInOut" }} />
      )}
      {Object.entries(NODES).map(([k, [x, y, label]]) => {
        const w = label.length * 8.4 + 28;
        const end = route.at(-1) === k;
        const on = route.includes(k);
        return (
          <g key={k}>
            <rect x={x - w / 2} y={y - 19} width={w} height={38} rx={14} fill={end ? "var(--ink)" : on ? "var(--coral)" : MENU.includes(k) ? "var(--sun)" : "var(--paper)"} stroke="var(--ink)" strokeWidth={2.5} />
            <text x={x} y={y + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={end ? "var(--sun)" : "var(--ink)"}>
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default function HowItWorksPage() {
  return (
    <Suspense>
      <HowItWorks />
    </Suspense>
  );
}
