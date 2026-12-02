/**
 * Engine core tests. They use a tiny made-up library website, not CivicIntent,
 * to show the engine works for any site that describes its pages and actions.
 */
import { describe, expect, it, vi } from "vitest";
import { deniedSteps, plan, runPlan, shortestPath, type ActionContext, type ActionDef, type Edge, type Manifest, type Plan, type RunEvent, type StepResult } from "./core";

/* ---------- a tiny library site ---------- */
// home → catalogue → book page; the account page is in the menu; the staff desk is a deep link only.
const edges: Edge[] = [
  { from: "home", to: "catalogue", clicks: 1 },
  { from: "catalogue", to: "book", clicks: 3 },
  { from: "home", to: "account", clicks: 1 },
  { from: "account", to: "home", clicks: 1 },
  { from: "catalogue", to: "home", clicks: 1 },
  { from: "book", to: "home", clicks: 1 },
  { from: "home", to: "book", clicks: 5, engineOnly: true }, // the engine can jump straight to a book page
  { from: "home", to: "desk", clicks: 1 },
];

function library(over: Partial<Record<string, Partial<ActionDef>>> = {}) {
  const state = { borrowed: [] as string[], fines: 2, paid: false };
  const action = (id: string, def: Partial<ActionDef>): ActionDef => ({
    id,
    roles: ["member"],
    label: () => ({ en: id }),
    word: { en: id },
    manualClicks: () => 2,
    run: async (): Promise<StepResult> => ({ ok: true }),
    verify: () => true,
    verifyText: { en: "checked" },
    ...def,
    ...over[id],
  });
  const actions: Record<string, ActionDef> = {
    borrow: action("borrow", {
      page: () => "book",
      run: async (_c, a) => (state.borrowed.push(a.title), { ok: true, detail: a.title }),
      verify: (a) => state.borrowed.includes(a.title),
    }),
    payFine: action("payFine", {
      page: () => "account",
      confirm: () => ({ en: "Pay the fine?" }),
      run: async () => ((state.paid = true), { ok: true }),
      verify: () => state.paid,
    }),
    waiveFine: action("waiveFine", { roles: ["librarian"], page: () => "desk" }),
  };
  const m: Manifest = {
    edges,
    pageTitle: (n) => ({ en: n }),
    route: (n) => `/${n}`,
    navigateWord: { en: "Opening." },
    actions,
    goals: {
      borrow_book: { id: "borrow_book", recipe: (s) => (s.title ? [{ action: "borrow", args: { title: s.title } }] : { error: { en: "Which book?" } }) },
      pay_fine: { id: "pay_fine", recipe: () => [{ action: "payFine", args: {} }] },
      waive_fine: { id: "waive_fine", recipe: () => [{ action: "waiveFine", args: {} }] },
      find_copy: {
        id: "find_copy",
        recipe: (s) => (s.edition ? [{ action: "borrow", args: { title: s.edition } }] : { clarify: { question: { en: "Which edition?" }, options: [{ label: { en: "1st" }, slots: { edition: "1st" } }] } }),
      },
    },
  };
  return { m, state };
}

function hooks(role: string, answer = true) {
  const events: RunEvent[] = [];
  const audit: { action: string; detail: string; outcome: string }[] = [];
  const visited: string[] = [];
  const ctx: ActionContext = {
    lang: "en",
    go: async (r) => void visited.push(r),
    touch: async () => {},
    wait: async () => {},
    isStopped: () => false,
  };
  return {
    events,
    audit,
    visited,
    h: { ctx, role, ask: vi.fn(async () => answer), emit: (e: RunEvent) => void events.push(e), audit: (action: string, detail: string, outcome: string) => void audit.push({ action, detail, outcome }) },
  };
}

const asPlan = (p: ReturnType<typeof plan>): Plan => {
  if ("error" in p || "clarify" in p) throw new Error("expected a plan");
  return p;
};

/* ---------- shortest path ---------- */
describe("shortestPath (Dijkstra over the page graph)", () => {
  it("finds the cheapest route", () => {
    expect(shortestPath(edges, "account", "book")).toEqual({ nodes: ["account", "home", "book"], cost: 2 });
  });

  it("can be limited to menu links a person can click", () => {
    const human = shortestPath(edges, "home", "book", (e) => !e.engineOnly);
    expect(human).toEqual({ nodes: ["home", "catalogue", "book"], cost: 4 });
  });

  it("returns a zero-cost path when already there", () => {
    expect(shortestPath(edges, "home", "home")).toEqual({ nodes: ["home"], cost: 0 });
  });

  it("returns null when a page cannot be reached", () => {
    expect(shortestPath(edges, "desk", "book")).toBeNull();
  });
});

/* ---------- planning ---------- */
describe("plan", () => {
  it("adds one navigation step before an action on another page", () => {
    const { m } = library();
    const p = asPlan(plan(m, "borrow_book", { title: "Malgudi Days" }, "account"));
    expect(p.steps.map((s) => s.action)).toEqual(["navigate", "borrow"]);
    expect(p.steps[0].path).toEqual(["account", "home", "book"]);
  });

  it("skips navigation when already on the right page", () => {
    const { m } = library();
    const p = asPlan(plan(m, "borrow_book", { title: "Malgudi Days" }, "book"));
    expect(p.steps.map((s) => s.action)).toEqual(["borrow"]);
  });

  it("counts the clicks a person would need by hand (menus only, not deep links)", () => {
    const { m } = library();
    const p = asPlan(plan(m, "borrow_book", { title: "Malgudi Days" }, "home"));
    // by hand: home → catalogue → book = 4 clicks, plus 2 for borrowing
    expect(p.manualClicks).toBe(6);
  });

  it("carries the ask-first question onto sensitive steps", () => {
    const { m } = library();
    const p = asPlan(plan(m, "pay_fine", {}, "home"));
    expect(p.steps.at(-1)?.confirm?.en).toBe("Pay the fine?");
  });

  it("passes through a recipe error, a clarifying question, and unknown goals", () => {
    const { m } = library();
    expect(plan(m, "borrow_book", {}, "home")).toEqual({ error: { en: "Which book?" } });
    expect(plan(m, "find_copy", {}, "home")).toHaveProperty("clarify.question.en", "Which edition?");
    expect(plan(m, "fly_to_moon", {}, "home")).toHaveProperty("error");
  });
});

/* ---------- permissions ---------- */
describe("deniedSteps", () => {
  it("flags steps the role may not run, but never navigation", () => {
    const { m } = library();
    const p = asPlan(plan(m, "waive_fine", {}, "home"));
    expect(deniedSteps(p, "member").map((s) => s.action)).toEqual(["waiveFine"]);
    expect(deniedSteps(p, "librarian")).toEqual([]);
  });
});

/* ---------- running ---------- */
describe("runPlan", () => {
  it("runs every step, navigates the real routes, verifies and audits", async () => {
    const { m, state } = library();
    const { h, audit, visited, events } = hooks("member");
    const p = asPlan(plan(m, "borrow_book", { title: "Malgudi Days" }, "account"));
    expect(await runPlan(m, p, h)).toBe("done");
    expect(state.borrowed).toEqual(["Malgudi Days"]);
    expect(visited).toEqual(["/book"]);
    expect(audit.map((a) => `${a.action}:${a.outcome}`)).toEqual(["navigate:ok", "borrow:ok"]);
    expect(events.at(-1)).toEqual({ type: "done" });
  });

  it("blocks a step the role may not run, before it runs", async () => {
    const run = vi.fn(async (): Promise<StepResult> => ({ ok: true }));
    const { m } = library({ waiveFine: { run } });
    const { h, audit } = hooks("member");
    const p = asPlan(plan(m, "waive_fine", {}, "home"));
    expect(await runPlan(m, p, h)).toBe("denied");
    expect(run).not.toHaveBeenCalled();
    expect(audit.at(-1)).toMatchObject({ action: "waiveFine", outcome: "denied" });
  });

  it("asks before a sensitive step and stops when the person says no", async () => {
    const { m, state } = library();
    const { h, audit } = hooks("member", false);
    const p = asPlan(plan(m, "pay_fine", {}, "home"));
    expect(await runPlan(m, p, h)).toBe("declined");
    expect(h.ask).toHaveBeenCalledOnce();
    expect(state.paid).toBe(false);
    expect(audit.at(-1)).toMatchObject({ action: "payFine", outcome: "asked" });
  });

  it("retries once after a retryable failure and records the recovery", async () => {
    let calls = 0;
    const { m } = library({ borrow: { run: async () => (++calls === 1 ? { ok: false, reason: "server busy", retryable: true } : { ok: true }), verify: () => true } });
    const { h, audit, events } = hooks("member");
    const p = asPlan(plan(m, "borrow_book", { title: "Gitanjali" }, "book"));
    expect(await runPlan(m, p, h)).toBe("done");
    expect(calls).toBe(2);
    expect(events.some((e) => e.type === "step-retry")).toBe(true);
    expect(audit.map((a) => a.outcome)).toEqual(["failed", "retried", "ok"]);
  });

  it("fails when the result cannot be verified, even if the action said ok", async () => {
    const { m } = library({ borrow: { run: async () => ({ ok: true }), verify: () => false } });
    const { h, audit } = hooks("member");
    const p = asPlan(plan(m, "borrow_book", { title: "Gitanjali" }, "book"));
    expect(await runPlan(m, p, h)).toBe("failed");
    expect(audit.at(-1)).toMatchObject({ detail: "result could not be verified", outcome: "failed" });
  });

  it("stops a failing step that is not retryable", async () => {
    const run = vi.fn(async (): Promise<StepResult> => ({ ok: false, reason: "book is lost" }));
    const { m } = library({ borrow: { run } });
    const { h } = hooks("member");
    const p = asPlan(plan(m, "borrow_book", { title: "Gitanjali" }, "book"));
    expect(await runPlan(m, p, h)).toBe("failed");
    expect(run).toHaveBeenCalledOnce();
  });

  it("stops when the person presses Stop", async () => {
    const { m, state } = library();
    const { h, events } = hooks("member");
    h.ctx.isStopped = () => true;
    const p = asPlan(plan(m, "borrow_book", { title: "Gitanjali" }, "book"));
    expect(await runPlan(m, p, h)).toBe("stopped");
    expect(state.borrowed).toEqual([]);
    expect(events).toEqual([{ type: "stopped", index: 0 }]);
  });
});
