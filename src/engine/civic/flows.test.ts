/**
 * End-to-end engine tests on the real CivicIntent manifest and the real app store:
 * the same plans and actions the website runs, without the browser.
 */
import { beforeEach, describe, expect, it } from "vitest";
import { deniedSteps, plan, runPlan, type ActionContext, type Plan, type RunHooks } from "../core";
import { civicManifest } from "./manifest";
import { useStore } from "@/lib/store";

const S = () => useStore.getState();
const role = () => S().people.find((p) => p.id === S().userId)!.role;

function run(p: Plan, answer = true) {
  const audit: { action: string; outcome: string; detail: string }[] = [];
  const ctx: ActionContext = { lang: "en", go: async () => {}, touch: async () => {}, wait: async () => {}, isStopped: () => false };
  const hooks: RunHooks = {
    ctx,
    role: role(),
    ask: async () => answer,
    emit: () => {},
    audit: (action, detail, outcome) => void audit.push({ action, detail, outcome }),
  };
  return runPlan(civicManifest(), p, hooks).then((result) => ({ result, audit }));
}

function planFor(goal: string, slots: Record<string, string> = {}, from = "home") {
  return plan(civicManifest(), goal, slots, from);
}
function mustPlan(goal: string, slots: Record<string, string> = {}, from = "home"): Plan {
  const p = planFor(goal, slots, from);
  if ("error" in p) throw new Error(`plan error: ${p.error.en}`);
  if ("clarify" in p) throw new Error(`plan asked: ${p.clarify.question.en}`);
  return p;
}

beforeEach(() => {
  S().resetDemo();
  S().setUser("u-meera");
});

describe("citizen: apply for a service", () => {
  it("plans open → fill → attach → check → pay → submit, and saves the clicks it replaces", () => {
    const p = mustPlan("apply_service", { service: "income-certificate" });
    // the same 6 steps the task card shows: opening the form starts the application
    expect(p.steps.map((s) => s.action)).toEqual(["navigate", "fillDetails", "attachDocuments", "reviewApplication", "payFee", "submitApplication"]);
    expect(p.steps.find((s) => s.action === "payFee")?.confirm).toBeDefined(); // paying always asks first
    expect(p.manualClicks).toBeGreaterThan(p.steps.length);
  });

  it("runs end to end: the application is submitted with a paid fee", async () => {
    const before = S().applications.length;
    const { result } = await run(mustPlan("apply_service", { service: "income-certificate" }));
    expect(result).toBe("done");
    const app = S().applications.find((a) => a.serviceSlug === "income-certificate" && a.applicantId === "u-meera" && a.status === "submitted");
    expect(S().applications).toHaveLength(before + 1);
    expect(app?.paymentRef).toMatch(/^PAY-/);
  });

  it("recovers from a payment gateway failure by retrying once, and records both attempts", async () => {
    S().setGatewayFailNext(true);
    const { result, audit } = await run(mustPlan("apply_service", { service: "income-certificate" }));
    expect(result).toBe("done");
    expect(audit.filter((a) => a.action === "payFee").map((a) => a.outcome)).toEqual(["asked", "failed", "retried", "ok"]);
    const fees = S().payments.filter((x) => x.kind === "fee" && x.purpose.startsWith("Income"));
    expect(fees.map((x) => x.status).sort()).toEqual(["failed", "paid"]);
  });

  it("stops before paying when the person says no", async () => {
    const before = S().payments.length;
    const { result } = await run(mustPlan("apply_service", { service: "income-certificate" }), false);
    expect(result).toBe("declined");
    expect(S().payments).toHaveLength(before);
  });
});

describe("citizen: bills", () => {
  it("pays the electricity bill and the bill shows as paid", async () => {
    const { result } = await run(mustPlan("pay_bill", { bill: "electricity" }));
    expect(result).toBe("done");
    expect(S().bills.find((b) => b.id === "b-m-elec")?.paidOn).toBeTruthy();
  });

  it("says there is nothing to pay once it is paid", async () => {
    await run(mustPlan("pay_bill", { bill: "electricity" }));
    expect(planFor("pay_bill", { bill: "electricity" })).toHaveProperty("error");
  });
});

describe("citizen: fix a sent-back application", () => {
  it("reads the officer's note, replaces the document and resubmits", async () => {
    expect(S().applications.find((a) => a.id === "KR-2026-004112")?.status).toBe("needs-fix");
    const { result } = await run(mustPlan("fix_application"));
    expect(result).toBe("done");
    expect(S().applications.find((a) => a.id === "KR-2026-004112")?.status).not.toBe("needs-fix");
  });
});

describe("the three examples from the brief", () => {
  it("compares three schemes", async () => {
    const { result } = await run(mustPlan("compare_schemes", { schemes: "s-pension,s-housing,s-health" }));
    expect(result).toBe("done");
  });

  it("finds why a payment failed", async () => {
    const { result, audit } = await run(mustPlan("explain_payment", { bill: "electricity" }));
    expect(result).toBe("done");
    expect(audit.map((a) => a.detail).join(" ")).toMatch(/no money was taken/i);
  });

  it("prepares last month's report", async () => {
    const { result } = await run(mustPlan("monthly_report"));
    expect(result).toBe("done");
  });
});

describe("permissions", () => {
  it("plans 'approve my own application' for a citizen but blocks it before it runs", async () => {
    const p = mustPlan("decide_application", { decision: "approved", applicant: "self", service: "residence-certificate" });
    expect(p.steps.at(-1)?.args.appId).toBe("KR-2026-004112");
    expect(deniedSteps(p, "citizen").map((s) => s.action)).toEqual(["decideApplication"]);
    const { result, audit } = await run(p);
    expect(result).toBe("denied");
    expect(audit.at(-1)?.outcome).toBe("denied");
    expect(S().applications.find((a) => a.id === "KR-2026-004112")?.status).toBe("needs-fix"); // unchanged
  });

  it("does not let an admin decide either: only officers can", () => {
    S().setUser("u-admin");
    const p = mustPlan("decide_application", { decision: "approved", appId: "KR-2026-004402" });
    expect(deniedSteps(p, "admin")).toHaveLength(1);
    expect(deniedSteps(p, "officer")).toHaveLength(0);
  });

  it("refuses the decision in the store itself, even without the engine", () => {
    expect(S().decide("KR-2026-004402", "approved").ok).toBe(false);
  });
});

describe("officer: decisions", () => {
  beforeEach(() => S().setUser("u-officer"));

  it("asks which Ravi Kumar when two people share the name", () => {
    const p = planFor("decide_application", { decision: "approved", applicant: "Ravi Kumar" });
    expect(p).toHaveProperty("clarify");
    if (!("clarify" in p)) return;
    expect(p.clarify.options.map((o) => o.slots.appId).sort()).toEqual(["KR-2026-004390", "KR-2026-004402"]);
  });

  it("approves the chosen application", async () => {
    const { result } = await run(mustPlan("decide_application", { decision: "approved", appId: "KR-2026-004402" }));
    expect(result).toBe("done");
    expect(S().applications.find((a) => a.id === "KR-2026-004402")?.status).toBe("approved");
  });

  it("sends an application back with the reason the citizen will see", async () => {
    const { result } = await run(mustPlan("decide_application", { decision: "needs-fix", appId: "KR-2026-004390", remark: "Survey number unclear" }));
    expect(result).toBe("done");
    const app = S().applications.find((a) => a.id === "KR-2026-004390");
    expect(app?.status).toBe("needs-fix");
    expect(app?.remark).toBe("Survey number unclear");
  });
});

describe("audit trail", () => {
  it("records every action with who did it and the result", async () => {
    await run(mustPlan("pay_bill", { bill: "electricity" }));
    const entry = S().audit.find((a) => a.action === "payBill");
    expect(entry).toMatchObject({ actorId: "u-meera", role: "citizen", outcome: "ok" });
  });
});
