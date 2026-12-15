"use client";
/**
 * Run controller: connects the engine core + CivicIntent manifest to the real UI.
 * Holds the state the task card shows. The router is injected by <EngineHost>.
 */
import { create } from "zustand";
import { useStore } from "@/lib/store";
import { deniedSteps, plan as buildPlan, runPlan, say, type Clarify, type Plan, type Text } from "../core";
import { civicManifest, nodeOf } from "./manifest";
import { parseRules, type ParsedIntent } from "./rules";
import { services } from "@/lib/seed";

export type Phase = "idle" | "understanding" | "clarify" | "plan" | "denied" | "running" | "asking" | "paused" | "declined" | "failed" | "done" | "error";
export type StepState = "todo" | "now" | "ok" | "failed";

interface RunState {
  phase: Phase;
  text: string;
  parsed: ParsedIntent | null;
  plan: Plan | null;
  states: StepState[];
  checks: (Text | null)[];
  current: number;
  word: Text | null;
  retrying: boolean;
  message: Text | null;
  ask: Text | null;
  clarify: Clarify | null;
  resultId: string | null;
  /** A plain-words answer from the last step that gave one (why a payment failed, the best scheme…). */
  resultText: string | null;
  readAloud: boolean;
  setReadAloud(v: boolean): void;
}

export const useRun = create<RunState>((set) => ({
  phase: "idle",
  text: "",
  parsed: null,
  plan: null,
  states: [],
  checks: [],
  current: -1,
  word: null,
  retrying: false,
  message: null,
  ask: null,
  clarify: null,
  resultId: null,
  resultText: null,
  readAloud: false,
  setReadAloud: (readAloud) => set({ readAloud }),
}));

/* ---------- wiring injected by EngineHost ---------- */
let navigate: (route: string) => void = () => {};
export function setNavigator(fn: (route: string) => void) {
  navigate = fn;
}

let stopFlag = false;
let askResolve: ((yes: boolean) => void) | null = null;
let resumeAt = 0;
let lastGoal: { goal: string; slots: Record<string, string> } | null = null;
let runId: string | null = null;

const reduce = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, reduce() ? Math.min(ms, 120) : ms));

async function go(route: string) {
  const path = route.split("?")[0];
  if (window.location.pathname !== path) {
    navigate(route);
    for (let i = 0; i < 60 && window.location.pathname !== path; i++) await wait(80);
  }
  await wait(450);
}

async function touch(selector: string, ms = 600) {
  let el: HTMLElement | null = null;
  for (let i = 0; i < 30 && !(el = document.querySelector<HTMLElement>(selector)); i++) await wait(90);
  if (!el) return;
  el.dataset.engineActive = "true";
  // beside-the-page card on large screens: centre; floating card on smaller screens: keep the item near the top, clear of the card
  const wide = window.matchMedia("(min-width: 90rem)").matches;
  el.scrollIntoView({ block: wide ? "center" : "start", behavior: reduce() ? "auto" : "smooth" });
  await wait(ms);
  delete el.dataset.engineActive;
}

const role = () => {
  const s = useStore.getState();
  return s.people.find((p) => p.id === s.userId)!.role;
};

function reset(extra: Partial<RunState> = {}) {
  useRun.setState({ plan: null, states: [], checks: [], current: -1, word: null, retrying: false, message: null, ask: null, clarify: null, resultId: null, resultText: null, ...extra });
}

/** Entry point: a sentence from the request box. */
export async function startIntent(text: string) {
  const t = text.trim();
  if (!t) return;
  stopFlag = false;
  reset({ phase: "understanding", text: t, parsed: null });
  let parsed: ParsedIntent;
  try {
    const res = await fetch("/api/intent", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: t }) });
    if (!res.ok) throw new Error(String(res.status));
    parsed = await res.json();
  } catch {
    parsed = parseRules(t); // offline / server trouble: the rules still work
  }
  useRun.setState({ parsed });
  if (parsed.goal === "unknown") {
    useRun.setState({
      phase: "error",
      message: {
        en: "Sorry, I didn't understand that. Try one of the examples, or say it another way.",
        hi: "माफ़ कीजिए, मैं समझ नहीं पाया। कोई उदाहरण चुनें या दूसरे शब्दों में कहें।",
        te: "క్షమించండి, అర్థం కాలేదు. ఒక ఉదాహరణను ఎంచుకోండి లేదా వేరే విధంగా చెప్పండి.",
        ta: "மன்னிக்கவும், புரியவில்லை. ஒரு எடுத்துக்காட்டைத் தேர்ந்தெடுக்கவும் அல்லது வேறு விதமாகச் சொல்லவும்.",
        kn: "ಕ್ಷಮಿಸಿ, ನನಗೆ ಅರ್ಥವಾಗಲಿಲ್ಲ. ಉದಾಹರಣೆಗಳಲ್ಲಿ ಒಂದನ್ನು ಪ್ರಯತ್ನಿಸಿ, ಅಥವಾ ಬೇರೆ ರೀತಿಯಲ್ಲಿ ಹೇಳಿ.",
      },
    });
    return;
  }
  const fixed = forRole(parsed.goal, parsed.slots, t);
  makePlan(fixed.goal, fixed.slots);
}

/* Which roles a goal is for. Used to say "Not allowed" when there is nothing to plan for that role
   (an officer has no bills, so "pay my bill" would otherwise end in "no unpaid bill"). */
const goalRoles: Record<string, string[]> = {
  apply_service: ["citizen"],
  pay_bill: ["citizen"],
  fix_application: ["citizen"],
  check_schemes: ["citizen"],
  file_complaint: ["citizen"],
  compare_schemes: ["citizen"],
  explain_payment: ["citizen"],
  monthly_report: ["citizen"],
  decide_application: ["officer"],
};
const goalLabel: Record<string, Text> = {
  apply_service: { en: "Apply for a service", hi: "सेवा के लिए आवेदन", te: "సేవకు దరఖాస్తు", ta: "சேவைக்கு விண்ணப்பம்", kn: "ಸೇವೆಗೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ" },
  pay_bill: { en: "Pay a bill", hi: "बिल भरना", te: "బిల్లు కట్టడం", ta: "கட்டணம் செலுத்துதல்", kn: "ಬಿಲ್ ಪಾವತಿಸಿ" },
  fix_application: { en: "Fix and resubmit an application", hi: "आवेदन ठीक करके फिर भेजना", te: "దరఖాస్తు సరిచేసి మళ్లీ పంపడం", ta: "விண்ணப்பத்தைத் திருத்தி மீண்டும் அனுப்புதல்", kn: "ಅರ್ಜಿಯನ್ನು ಸರಿಪಡಿಸಿ ಮತ್ತೆ ಸಲ್ಲಿಸಿ" },
  check_schemes: { en: "Check schemes for yourself", hi: "अपने लिए योजनाएँ देखना", te: "మీకు పథకాలు చూడటం", ta: "உங்களுக்கான திட்டங்களைப் பார்த்தல்", kn: "ನಿಮಗಾಗಿ ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಿ" },
  file_complaint: { en: "File a complaint", hi: "शिकायत दर्ज करना", te: "ఫిర్యాదు నమోదు", ta: "புகார் பதிவு", kn: "ದೂರು ದಾಖಲಿಸಿ" },
  compare_schemes: { en: "Compare schemes for yourself", hi: "योजनाओं की तुलना", te: "పథకాల పోలిక", ta: "திட்டங்களை ஒப்பிடுதல்", kn: "ನಿಮಗಾಗಿ ಯೋಜನೆಗಳನ್ನು ಹೋಲಿಸಿ" },
  explain_payment: { en: "Explain your failed payment", hi: "असफल भुगतान समझाना", te: "విఫల చెల్లింపు వివరణ", ta: "தோல்வியடைந்த பணம் செலுத்துதல் விளக்கம்", kn: "ನಿಮ್ಮ ವಿಫಲ ಪಾವತಿಯನ್ನು ವಿವರಿಸಿ" },
  monthly_report: { en: "Prepare your monthly report", hi: "मासिक रिपोर्ट बनाना", te: "నెలవారీ నివేదిక", ta: "மாதாந்திர அறிக்கை", kn: "ನಿಮ್ಮ ಮಾಸಿಕ ವರದಿ ಸಿದ್ಧಪಡಿಸಿ" },
  decide_application: { en: "Decide on an application", hi: "आवेदन पर निर्णय", te: "దరఖాస్తుపై నిర్ణయం", ta: "விண்ணப்பம் மீது முடிவு", kn: "ಅರ್ಜಿಯ ಮೇಲೆ ನಿರ್ಧಾರ" },
};

/**
 * The AI only reads the sentence; it does not know who is signed in. An officer saying "send back KR-…, photo unclear"
 * can come back as "fix my application" or as a decision with no verdict. Settle that here with the role and the words.
 */
function forRole(goal: string, slots: Record<string, string>, text: string): { goal: string; slots: Record<string, string> } {
  const s = text.toLowerCase();
  const r = role();
  if (r === "officer" && goal === "fix_application") goal = "decide_application";
  if (goal !== "decide_application") return { goal, slots };
  const out = { ...slots };
  if (!out.appId) {
    const id = text.match(/kr-\d{4}-\d{6}/i)?.[0];
    if (id) out.appId = id.toUpperCase();
  }
  if (out.applicant === "self" && !out.appId && !out.service) {
    // "approve my own residence certificate": remember which service, so the plan names that application
    const svc = services.find((x) => s.includes(x.name.toLowerCase()) || x.keywords.some((k) => s.includes(k.toLowerCase())));
    if (svc) out.service = svc.slug;
  }
  if (!out.decision) {
    out.decision = /reject|अस्वीकार|తిరస్కరించు|நிராகரி/.test(s) ? "rejected" : /send (it )?back|sent back|return|लौटा|తిరిగి|திருப்பி/.test(s) ? "needs-fix" : "approved";
  }
  if (!out.remark && out.decision !== "approved") {
    // the reason is usually what follows the application number or a comma: "send back KR-…, the photo is unclear"
    const after = text.split(/kr-\d{4}-\d{6}/i)[1] ?? text.split(",").slice(1).join(",");
    const why = after?.replace(/^[\s,.:;-]+|\s*(please)?[.!]*$/gi, "").replace(/^(because|as|since)\s+/i, "").trim();
    if (why && why.length > 3) out.remark = why.charAt(0).toUpperCase() + why.slice(1);
  }
  return { goal, slots: out };
}

/** First two audit lines of every run: what was understood and what was planned. The How it works page rebuilds runs from these. */
function logStart(p: Plan) {
  const parsed = useRun.getState().parsed;
  const log = useStore.getState().log;
  if (parsed) log({ action: "understood", detail: `${parsed.goal} via ${parsed.source} (${Math.round(parsed.confidence * 100)}%) ${JSON.stringify(parsed.slots)}`, outcome: "ok", source: "intent" });
  log({ action: "planned", detail: `${p.steps.length} steps: ${p.steps.map((x) => say(x.label, "en")).join(" · ")} (a person needs ${p.manualClicks} clicks)`, outcome: "ok", source: "intent" });
}

function makePlan(goal: string, slots: Record<string, string>) {
  lastGoal = { goal, slots };
  const m = civicManifest();
  const res = buildPlan(m, goal, slots, nodeOf(window.location.pathname));
  if ("error" in res) {
    const allowed = goalRoles[goal];
    if (allowed && !allowed.includes(role())) {
      // nothing to plan for this role (no bills, no applications of their own): still block it visibly and record it
      const step = { action: goal, args: {}, label: goalLabel[goal] ?? { en: goal }, word: { en: "Checking." }, roles: allowed, manualClicks: 0 };
      const p: Plan = { goal, steps: [step], manualClicks: 0 };
      useStore.getState().setActiveRun({ runId: `r-${Date.now()}`, intent: useRun.getState().text });
      logStart(p);
      useStore.getState().log({ action: goal, detail: `blocked before running: needs ${allowed.join("/")} role`, outcome: "denied", source: "intent" });
      useStore.getState().setActiveRun(null);
      return useRun.setState({ phase: "denied", plan: p, states: ["failed"] });
    }
    return useRun.setState({ phase: "error", message: res.error });
  }
  if ("clarify" in res) {
    useStore.getState().log({ action: "askClarification", detail: say(res.clarify.question, "en"), outcome: "asked", source: "intent" });
    return useRun.setState({ phase: "clarify", clarify: res.clarify });
  }
  const blocked = deniedSteps(res, role());
  if (blocked.length) {
    useStore.getState().setActiveRun({ runId: `r-${Date.now()}`, intent: useRun.getState().text });
    logStart(res);
    useStore.getState().log({ action: blocked[0].action, detail: `blocked before running: needs ${blocked[0].roles.join("/")} role`, outcome: "denied", source: "intent" });
    useStore.getState().setActiveRun(null);
    return useRun.setState({ phase: "denied", plan: res, states: res.steps.map((s) => (blocked.includes(s) ? "failed" : "todo")) });
  }
  useRun.setState({ phase: "plan", plan: res, states: res.steps.map(() => "todo"), checks: res.steps.map(() => null) });
}

export function chooseClarify(i: number) {
  const c = useRun.getState().clarify;
  if (!c || !lastGoal) return;
  useStore.getState().log({ action: "clarified", detail: say(c.options[i].label, "en"), outcome: "ok", source: "intent" });
  makePlan(lastGoal.goal, c.options[i].slots);
}

export function approvePlan() {
  void execute(0);
}

export function answerAsk(yes: boolean) {
  askResolve?.(yes);
  askResolve = null;
}

export function stopRun() {
  stopFlag = true;
  answerAsk(false);
}

export function resumeRun() {
  stopFlag = false;
  void execute(resumeAt);
}

export function closeCard() {
  stopFlag = true;
  answerAsk(false);
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
  reset({ phase: "idle", text: "", parsed: null });
}

async function execute(from: number) {
  const p = useRun.getState().plan;
  if (!p) return;
  const m = civicManifest();
  const store = useStore.getState();
  // a resumed run keeps its id so the whole run stays together in the log
  if (from === 0 || !runId) runId = `r-${Date.now()}`;
  store.setActiveRun({ runId, intent: useRun.getState().text });
  if (from === 0) logStart(p);
  useRun.setState({ phase: "running", message: null, ask: null });

  const outcome = await runPlan(
    m,
    p,
    {
      role: role(),
      ctx: { lang: useStore.getState().lang, go, touch, wait, isStopped: () => stopFlag },
      ask: (i, step) =>
        new Promise<boolean>((res) => {
          askResolve = res;
          useRun.setState({ phase: "asking", ask: step.confirm ?? null, current: i });
        }),
      emit: (e) => {
        const s = useRun.getState();
        const states = [...s.states];
        const checks = [...s.checks];
        if (e.type === "step-start") {
          states[e.index] = "now";
          useRun.setState({ phase: "running", states, current: e.index, word: p.steps[e.index].word, retrying: false, ask: null });
        } else if (e.type === "step-ok") {
          states[e.index] = "ok";
          checks[e.index] = e.verified;
          const id = e.detail && /^(KR|PAY|GR)-/.test(e.detail) ? e.detail : s.resultId;
          const text = e.detail && !/^(KR|PAY|GR)-/.test(e.detail) ? e.detail : s.resultText;
          useRun.setState({ states, checks, resultId: id, resultText: text, retrying: false });
        } else if (e.type === "step-retry") {
          useRun.setState({ retrying: true, word: { en: "Retrying.", hi: "फिर से।", te: "మళ్ళీ ప్రయత్నిస్తోంది.", ta: "மீண்டும் முயல்கிறது.", kn: "ಮತ್ತೆ ಪ್ರಯತ್ನಿಸುತ್ತಿದೆ." }, message: { en: `${e.reason} Trying once more…` } });
        } else if (e.type === "step-failed") {
          states[e.index] = "failed";
          resumeAt = e.index;
          useRun.setState({ states, message: { en: e.reason } });
        } else if (e.type === "stopped" || e.type === "declined") {
          resumeAt = e.index;
        }
      },
      audit: (action, detail, outcome) => useStore.getState().log({ action, detail, outcome, source: "intent" }),
    },
    from,
  );
  if (outcome === "done") {
    const saved = Math.max(0, p.manualClicks - p.steps.length);
    const r = useRun.getState();
    useStore.getState().log({ action: "runComplete", detail: `${p.steps.length} steps · ${saved} clicks saved${r.resultId ? ` · ${r.resultId}` : ""}${r.resultText ? ` · ${r.resultText}` : ""}`, outcome: "ok", source: "intent" });
  }
  store.setActiveRun(null);
  if (outcome === "done") {
    useRun.setState({ phase: "done", word: { en: "Done.", hi: "हो गया।", te: "పూర్తయింది.", ta: "முடிந்தது.", kn: "ಮುಗಿದಿದೆ." } });
  } else if (outcome === "stopped") useRun.setState({ phase: "paused" });
  else if (outcome === "declined") useRun.setState({ phase: "declined" });
  else if (outcome === "denied") useRun.setState({ phase: "denied" });
  else useRun.setState({ phase: "failed" });
}
