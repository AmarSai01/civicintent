/**
 * Intent engine core — knows nothing about any particular website.
 * A site plugs in by describing its pages (a graph) and its actions (a manifest).
 *
 *   intent (goal + slots)  →  goal recipe (milestone actions)
 *                          →  planner inserts navigation via shortest paths on the page graph
 *                          →  permission check of the whole plan
 *                          →  runner: ask-before-sensitive, run, verify, retry once, audit
 */

export type Lang = "en" | "hi" | "te" | "ta" | "kn";
export type Text = { en: string } & Partial<Record<Exclude<Lang, "en">, string>>;
export const say = (t: Text, lang: Lang) => t[lang] ?? t.en;

/* ---------------- page graph + Dijkstra ---------------- */

export interface Edge {
  from: string;
  to: string;
  /** clicks a person needs to make this move through menus */
  clicks: number;
  /** true when the engine can jump directly (deep link) — people usually can't */
  engineOnly?: boolean;
}

export interface PathResult {
  nodes: string[];
  cost: number;
}

/** Classic Dijkstra over a small directed graph. `allow` filters which edges may be used. */
export function shortestPath(edges: Edge[], from: string, to: string, allow: (e: Edge) => boolean = () => true): PathResult | null {
  if (from === to) return { nodes: [from], cost: 0 };
  const adj = new Map<string, Edge[]>();
  for (const e of edges) if (allow(e)) adj.set(e.from, [...(adj.get(e.from) ?? []), e]);
  const dist = new Map<string, number>([[from, 0]]);
  const prev = new Map<string, string>();
  const done = new Set<string>();
  while (true) {
    let cur: string | null = null;
    let best = Infinity;
    for (const [n, d] of dist) {
      if (!done.has(n) && d < best) {
        best = d;
        cur = n;
      }
    }
    if (cur === null) return null;
    if (cur === to) break;
    done.add(cur);
    for (const e of adj.get(cur) ?? []) {
      const nd = best + (e.engineOnly ? 1 : e.clicks);
      if (nd < (dist.get(e.to) ?? Infinity)) {
        dist.set(e.to, nd);
        prev.set(e.to, cur);
      }
    }
  }
  const nodes = [to];
  while (nodes[0] !== from) nodes.unshift(prev.get(nodes[0])!);
  return { nodes, cost: dist.get(to)! };
}

/* ---------------- actions, plans, runs ---------------- */

export type StepResult = { ok: true; detail?: string } | { ok: false; reason: string; retryable?: boolean };

export interface ActionContext {
  lang: Lang;
  /** navigate the real UI */
  go: (route: string) => Promise<void>;
  /** visibly mark an element the engine is touching */
  touch: (selector: string, ms?: number) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  isStopped: () => boolean;
}

export interface ActionDef<A = Record<string, string>> {
  id: string;
  /** roles allowed to run this action */
  roles: string[];
  /** plain-language plan line */
  label: (a: A) => Text;
  /** big flip-board word while running */
  word: Text;
  /** page node where this action happens (planner navigates there first) */
  page?: (a: A) => string;
  /** clicks/keystrokes a person would need for this action itself (fields, picks, buttons) */
  manualClicks: (a: A) => number;
  /** ask the person before running (payments, decisions, sending) */
  confirm?: (a: A) => Text | undefined;
  /** runs before the question, so the page already shows what will happen */
  prepare?: (ctx: ActionContext, a: A) => Promise<void>;
  /** precondition; return a reason string to block */
  pre?: (a: A) => string | null;
  run: (ctx: ActionContext, a: A) => Promise<StepResult>;
  /** postcondition — checked after every run */
  verify: (a: A) => boolean;
  verifyText: Text;
}

export interface PlanStep {
  action: string;
  args: Record<string, string>;
  label: Text;
  word: Text;
  confirm?: Text;
  roles: string[];
  /** engine-side cost of this step (always 1 action) and the human cost it replaces */
  manualClicks: number;
  /** for navigation steps: the page path the planner chose */
  path?: string[];
}

export interface Plan {
  goal: string;
  steps: PlanStep[];
  /** total clicks a person would make by hand */
  manualClicks: number;
}

export interface Clarify {
  question: Text;
  options: { label: Text; slots: Record<string, string> }[];
}

export interface Goal {
  id: string;
  /** the milestone actions needed, in order — or a question when the request is ambiguous */
  recipe: (slots: Record<string, string>) => { action: string; args: Record<string, string> }[] | { error: Text } | { clarify: Clarify };
}

export interface Manifest {
  edges: Edge[];
  pageTitle: (node: string) => Text;
  /** turns a page node into a URL */
  route: (node: string) => string;
  actions: Record<string, ActionDef>;
  goals: Record<string, Goal>;
  navigateWord: Text;
}

/**
 * Build a plan: expand the goal recipe, and before each milestone insert ONE navigation step
 * whose path is the shortest route on the page graph. Human cost uses menu-only edges.
 */
export function plan(m: Manifest, goalId: string, slots: Record<string, string>, fromPage: string): Plan | { error: Text } | { clarify: Clarify } {
  const goal = m.goals[goalId];
  if (!goal) return { error: { en: "I don't know how to do that yet." } };
  const recipe = goal.recipe(slots);
  if ("error" in recipe || "clarify" in recipe) return recipe;
  const steps: PlanStep[] = [];
  let here = fromPage;
  let manual = 0;
  for (const r of recipe) {
    const def = m.actions[r.action];
    if (!def) return { error: { en: `Unknown action ${r.action}` } };
    const target = def.page?.(r.args);
    if (target && target !== here) {
      const engine = shortestPath(m.edges, here, target);
      const human = shortestPath(m.edges, here, target, (e) => !e.engineOnly);
      if (!engine) return { error: { en: `No way to reach ${target}` } };
      const humanClicks = human?.cost ?? engine.cost + 3;
      manual += humanClicks;
      const t = m.pageTitle(target);
      steps.push({
        action: "navigate",
        args: { to: target },
        label: { en: `Open ${t.en}`, hi: `${t.hi ?? t.en} खोलें`, te: `${t.te ?? t.en} తెరవండి`, ta: `${t.ta ?? t.en} திறக்கவும்`, kn: `${t.kn ?? t.en} ತೆರೆಯಿರಿ` },
        word: m.navigateWord,
        roles: ["*"],
        manualClicks: humanClicks,
        path: engine.nodes,
      });
      here = target;
    }
    const clicks = def.manualClicks(r.args);
    manual += clicks;
    steps.push({ action: r.action, args: r.args, label: def.label(r.args), word: def.word, confirm: def.confirm?.(r.args), roles: def.roles, manualClicks: clicks });
  }
  return { goal: goalId, steps, manualClicks: manual };
}

/** Which steps of a plan the role may not run. */
export function deniedSteps(p: Plan, role: string): PlanStep[] {
  return p.steps.filter((s) => !s.roles.includes("*") && !s.roles.includes(role));
}

export type RunEvent =
  | { type: "step-start"; index: number }
  | { type: "step-ok"; index: number; detail?: string; verified: Text }
  | { type: "step-retry"; index: number; reason: string }
  | { type: "step-failed"; index: number; reason: string }
  | { type: "asking"; index: number }
  | { type: "declined"; index: number }
  | { type: "stopped"; index: number }
  | { type: "done" };

export interface RunHooks {
  ctx: ActionContext;
  role: string;
  /** resolves true when the person says yes */
  ask: (index: number, step: PlanStep) => Promise<boolean>;
  emit: (e: RunEvent) => void;
  audit: (action: string, detail: string, outcome: "ok" | "denied" | "failed" | "retried" | "asked") => void;
}

/** Run a plan from `from`. Every step: permission → precondition → (ask) → run → verify; one retry on retryable failures. */
export async function runPlan(m: Manifest, p: Plan, hooks: RunHooks, from = 0): Promise<"done" | "stopped" | "declined" | "failed" | "denied"> {
  const { ctx } = hooks;
  for (let i = from; i < p.steps.length; i++) {
    const step = p.steps[i];
    if (ctx.isStopped()) return hooks.emit({ type: "stopped", index: i }), "stopped";
    if (!step.roles.includes("*") && !step.roles.includes(hooks.role)) {
      hooks.audit(step.action, `not allowed for ${hooks.role}`, "denied");
      hooks.emit({ type: "step-failed", index: i, reason: "not allowed" });
      return "denied";
    }
    hooks.emit({ type: "step-start", index: i });

    if (step.action === "navigate") {
      await ctx.go(m.route(step.args.to));
      hooks.audit("navigate", `${step.path?.join(" → ")}`, "ok");
      hooks.emit({ type: "step-ok", index: i, verified: { en: "page opened" } });
      continue;
    }

    const def = m.actions[step.action];
    const why = def.pre?.(step.args);
    if (why) {
      hooks.audit(step.action, why, "failed");
      hooks.emit({ type: "step-failed", index: i, reason: why });
      return "failed";
    }
    if (step.confirm) {
      await def.prepare?.(ctx, step.args);
      if (ctx.isStopped()) return hooks.emit({ type: "stopped", index: i }), "stopped";
      hooks.emit({ type: "asking", index: i });
      hooks.audit(step.action, "asked for approval", "asked");
      const yes = await hooks.ask(i, step);
      if (!yes) return hooks.emit({ type: "declined", index: i }), "declined";
      hooks.emit({ type: "step-start", index: i });
    }

    let res = await def.run(ctx, step.args);
    if (!res.ok && res.retryable) {
      hooks.audit(step.action, res.reason, "failed");
      hooks.emit({ type: "step-retry", index: i, reason: res.reason });
      await ctx.wait(1400);
      res = await def.run(ctx, step.args);
      if (res.ok) hooks.audit(step.action, "succeeded on retry", "retried");
    }
    if (!res.ok) {
      hooks.audit(step.action, res.reason, "failed");
      hooks.emit({ type: "step-failed", index: i, reason: res.reason });
      return "failed";
    }
    if (!def.verify(step.args)) {
      hooks.audit(step.action, "result could not be verified", "failed");
      hooks.emit({ type: "step-failed", index: i, reason: "verification failed" });
      return "failed";
    }
    hooks.audit(step.action, res.detail ?? "done", "ok");
    hooks.emit({ type: "step-ok", index: i, detail: res.detail, verified: def.verifyText });
  }
  hooks.emit({ type: "done" });
  return "done";
}
