import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { schemes, services } from "@/lib/seed";
import { parseRules, type ParsedIntent } from "@/engine/civic/rules";

/**
 * POST /api/intent  { text, lang }
 * Understands a request with an AI and returns { goal, slots, confidence, source, model, note, tried }.
 * Order: Gemini lite → Gemini main (GEMINI_API_KEY) → Groq (GROQ_API_KEY) → rule-based parser.
 * The AI only extracts WHAT the person wants. It never chooses actions — the planner does that.
 * `tried` lists every provider attempt (model, time, reason it was passed over) for the engine page.
 */

const GOALS = ["apply_service", "pay_bill", "fix_application", "check_schemes", "file_complaint", "decide_application", "compare_schemes", "explain_payment", "monthly_report", "open_page", "unknown"] as const;

const Answer = z.object({
  goal: z.enum(GOALS),
  service: z.string().optional(),
  bill: z.enum(["electricity", "water", "property-tax"]).optional(),
  category: z.enum(["water", "roads", "electricity", "sanitation", "streetlight"]).optional(),
  location: z.string().optional(),
  description: z.string().optional(),
  decision: z.enum(["approved", "rejected", "needs-fix"]).optional(),
  applicant: z.string().optional(),
  appId: z.string().optional(),
  schemes: z.array(z.string()).optional(),
  month: z.string().regex(/^\d{4}-\d{2}$/).optional(),
  page: z.enum(["applications", "documents", "activity", "bills", "schemes", "complaints", "services", "payments", "reports", "officer"]).optional(),
  confidence: z.number().min(0).max(1),
});

const schema = {
  type: "object",
  properties: {
    goal: { type: "string", enum: GOALS },
    service: { type: "string", enum: services.map((s) => s.slug) },
    bill: { type: "string", enum: ["electricity", "water", "property-tax"] },
    category: { type: "string", enum: ["water", "roads", "electricity", "sanitation", "streetlight"] },
    location: { type: "string" },
    description: { type: "string" },
    decision: { type: "string", enum: ["approved", "rejected", "needs-fix"] },
    applicant: { type: "string" },
    appId: { type: "string" },
    schemes: { type: "array", items: { type: "string", enum: schemes.map((x) => x.id) } },
    month: { type: "string", description: "YYYY-MM" },
    page: { type: "string", enum: ["applications", "documents", "activity", "bills", "schemes", "complaints", "services", "payments", "reports", "officer"] },
    confidence: { type: "number" },
  },
  required: ["goal", "confidence"],
};

const SYSTEM = `You read one request from a citizen or officer of a public-services portal and return JSON only.
The request may be in English, Hindi, Telugu, Tamil or Kannada (or mixed). Pick exactly one goal:
- apply_service: apply for a service. Set "service" to one of: ${services.map((s) => `${s.slug} (${s.name})`).join("; ")}.
- pay_bill: pay a bill. Set "bill" if the kind is clear.
- fix_application: the person's OWN application ("my application") was sent back / rejected and they want it fixed. If another person is named, it is decide_application instead.
- check_schemes: which welfare schemes they can get.
- file_complaint: report a local problem. Set "category", and "location"/"description" if given.
- decide_application: an officer approving, rejecting or sending back someone's application. Set "decision" and "applicant" (the person's name as written, in English letters) or "appId" (like KR-2026-004390). If a citizen asks to approve their own application, use applicant "self".
- compare_schemes: compare two or three welfare schemes side by side. Set "schemes" to their ids in the order mentioned: ${schemes.map((x) => `${x.id} (${x.name})`).join("; ")}.
- explain_payment: find out why a payment failed or did not go through. Set "bill" if the kind is clear.
- monthly_report: prepare a report or summary of a month's payments and applications. Set "month" as YYYY-MM only if a month is named (today is ${new Date().toISOString().slice(0, 7)}); leave it out for "last month".
- open_page: just show a page. "officer" is the review queue of applications waiting for an officer's decision; "applications" is the person's own applications.
- unknown: anything else.
Never invent values. Set "confidence" between 0 and 1.`;

/* ---------------------------------------------------------------------------
 * Provider chain: each AI is tried in order until one gives a valid answer.
 *   Gemini (main) → Gemini (lite) → Groq → rule-based parser (always works)
 * A provider is skipped when its key is missing, and "rested" for a minute after
 * it says it is overloaded or rate-limited, so a busy model does not slow every request.
 * ------------------------------------------------------------------------- */

type Source = ParsedIntent["source"];
type Attempt = { provider: Source; model: string; ok: boolean; ms: number; why?: string };
type Provider = { source: Source; model: string; ready: () => boolean; ask: (text: string, signal: AbortSignal) => Promise<string | null> };

const CALL_TIMEOUT_MS = 5000; // one provider
const TOTAL_BUDGET_MS = 9000; // the whole chain, so the person never waits long
const REST_MS = 60_000; // skip a provider this long after a 429/503

const list = (v: string | undefined, fallback: string[]) => (v ? v.split(",").map((s) => s.trim()).filter(Boolean) : fallback);
const geminiModels = [...new Set(list(process.env.GEMINI_MODELS ?? process.env.GEMINI_MODEL, ["gemini-flash-lite-latest", "gemini-flash-latest"]))];
const groqModel = process.env.GROQ_MODEL || "openai/gpt-oss-20b";

class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function gemini(model: string): Provider {
  return {
    source: "gemini",
    model,
    ready: () => !!process.env.GEMINI_API_KEY,
    async ask(text, signal) {
      // The current Gemini models are served on v1beta; the SDK's default (v1) answers 404 for them.
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY!, apiVersion: "v1beta" });
      try {
        const res = await ai.models.generateContent({
          model,
          contents: text,
          config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0, abortSignal: signal },
        });
        return res.text ?? null;
      } catch (e) {
        const status = Number((e as { status?: number }).status) || 0;
        throw new HttpError(status, status ? `http ${status}` : "network");
      }
    },
  };
}

// Groq speaks the OpenAI-style chat API. JSON mode works on every Groq model; Zod checks the shape afterwards.
const GROQ_FORMAT = `\nReply with one JSON object only, using these keys (leave out keys you cannot fill):\n${JSON.stringify(schema.properties)}`;

const groq: Provider = {
  source: "groq",
  model: groqModel,
  ready: () => !!process.env.GROQ_API_KEY,
  async ask(text, signal) {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      signal,
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: JSON.stringify({
        model: groqModel,
        temperature: 0,
        // Less hidden "thinking": about half the tokens and faster; the free plan allows 8,000 tokens a minute.
        reasoning_effort: "low",
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: SYSTEM + GROQ_FORMAT },
          { role: "user", content: text },
        ],
      }),
    });
    if (!res.ok) throw new HttpError(res.status, `http ${res.status}`);
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    return data.choices?.[0]?.message?.content ?? null;
  },
};

const providers: Provider[] = [...geminiModels.map(gemini), groq];
const resting = new Map<string, number>(); // provider id → time it may be tried again
const id = (p: Provider) => `${p.source}:${p.model}`;

/** Turns an AI's JSON text into a checked intent, or null if anything is off. */
function toIntent(raw: string, source: Source, model: string): ParsedIntent | null {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  // JSON mode (Groq) sometimes writes confidence as a word or a string: turn it into a number.
  if (json && typeof json === "object" && "confidence" in json && typeof json.confidence === "string") {
    const words: Record<string, number> = { high: 0.9, medium: 0.6, low: 0.3 };
    const c = json.confidence.trim().toLowerCase();
    (json as { confidence: unknown }).confidence = words[c] ?? Number(c);
  }
  const parsed = Answer.safeParse(json);
  if (!parsed.success) return null;
  const { goal, confidence, schemes: picked, ...plain } = parsed.data;
  const slots = Object.fromEntries(Object.entries(plain).filter(([, v]) => typeof v === "string" && v.trim())) as Record<string, string>;
  if (picked?.length) slots.schemes = picked.filter((x) => schemes.some((s) => s.id === x)).join(",");
  if (goal === "apply_service" && !services.some((s) => s.slug === slots.service)) return null;
  // "Send back Ravi Kumar's application" names someone else, so it is an officer decision, not fixing your own.
  const other = (slots.applicant && slots.applicant.toLowerCase() !== "self") || slots.appId;
  if (goal === "fix_application" && other) {
    const rest: Record<string, string> = { ...slots, decision: "needs-fix" };
    delete rest.description; // the reason belongs to the officer's note, not the applicant lookup
    return { goal: "decide_application", slots: rest, confidence, source, model };
  }
  return { goal, slots, confidence, source, model };
}

async function askChain(text: string): Promise<{ intent: ParsedIntent | null; tried: Attempt[] }> {
  const tried: Attempt[] = [];
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  for (const p of providers) {
    if (!p.ready()) continue;
    if ((resting.get(id(p)) ?? 0) > Date.now()) {
      tried.push({ provider: p.source, model: p.model, ok: false, ms: 0, why: "resting" });
      continue;
    }
    const left = deadline - Date.now();
    if (left < 500) break;
    const started = Date.now();
    const signal = AbortSignal.timeout(Math.min(CALL_TIMEOUT_MS, left));
    let why = "";
    try {
      const raw = await p.ask(text, signal);
      const intent = raw ? toIntent(raw, p.source, p.model) : null;
      // An "unknown" or unsure answer is not trusted: let the next provider try.
      if (intent && intent.goal !== "unknown" && intent.confidence >= 0.5) {
        tried.push({ provider: p.source, model: p.model, ok: true, ms: Date.now() - started });
        return { intent, tried };
      }
      why = intent ? `unsure (${intent.goal}, ${Math.round(intent.confidence * 100)}%)` : "bad answer";
      // A confident "unknown" means the request really is off-topic: stop here instead of spending more quota.
      if (intent?.goal === "unknown" && intent.confidence >= 0.8) {
        tried.push({ provider: p.source, model: p.model, ok: false, ms: Date.now() - started, why: "off-topic" });
        break;
      }
    } catch (e) {
      const status = e instanceof HttpError ? e.status : 0;
      why = signal.aborted ? "timeout" : e instanceof HttpError ? e.message : "error";
      if (status === 429 || status === 503 || signal.aborted) resting.set(id(p), Date.now() + REST_MS);
    }
    tried.push({ provider: p.source, model: p.model, ok: false, ms: Date.now() - started, why });
  }
  return { intent: null, tried };
}

/** Same sentence → same answer, so repeated demo phrases do not use up free quota. */
const cache = new Map<string, ParsedIntent>();
const CACHE_MAX = 300;

const Body = z.object({ text: z.string().min(1).max(500) });

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send { text } with 1–500 characters." }, { status: 400 });
  const { text } = body.data;
  const key = text.trim().toLowerCase().replace(/\s+/g, " ");

  const hit = cache.get(key);
  if (hit) return Response.json({ ...hit, note: "cached", tried: [] });

  const rules = parseRules(text);
  if (!providers.some((p) => p.ready())) return Response.json({ ...rules, note: "no-key", tried: [] });

  const { intent, tried } = await askChain(text);
  if (intent) {
    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
    cache.set(key, intent);
    return Response.json({ ...intent, note: "", tried });
  }
  const offTopic = tried.some((a) => a.why === "off-topic");
  return Response.json({ ...rules, note: offTopic ? "off-topic" : "ai-unavailable", tried });
}
