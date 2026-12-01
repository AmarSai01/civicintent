import { GoogleGenAI } from "@google/genai";
import { z } from "zod";
import { services } from "@/lib/seed";
import { parseRules, type ParsedIntent } from "@/engine/civic/rules";

/**
 * POST /api/intent  { text, lang }
 * Understands a request with Gemini (free tier, key in GEMINI_API_KEY) and returns { goal, slots, confidence, source }.
 * Gemini only extracts WHAT the person wants. It never chooses actions — the planner does that.
 * Falls back to the rule-based parser when there is no key, a timeout, a rate limit, or an unusable answer.
 */

const GOALS = ["apply_service", "pay_bill", "fix_application", "check_schemes", "file_complaint", "decide_application", "open_page", "unknown"] as const;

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
  page: z.enum(["applications", "documents", "activity", "bills", "schemes", "complaints", "services"]).optional(),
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
    page: { type: "string", enum: ["applications", "documents", "activity", "bills", "schemes", "complaints", "services"] },
    confidence: { type: "number" },
  },
  required: ["goal", "confidence"],
};

const SYSTEM = `You read one request from a citizen or officer of a public-services portal and return JSON only.
The request may be in English, Hindi, Telugu or Tamil (or mixed). Pick exactly one goal:
- apply_service: apply for a service. Set "service" to one of: ${services.map((s) => `${s.slug} (${s.name})`).join("; ")}.
- pay_bill: pay a bill. Set "bill" if the kind is clear.
- fix_application: the person's own application was sent back / rejected and they want it fixed.
- check_schemes: which welfare schemes they can get.
- file_complaint: report a local problem. Set "category", and "location"/"description" if given.
- decide_application: an officer approving, rejecting or sending back someone's application. Set "decision" and "applicant" (the person's name as written, in English letters) or "appId" (like KR-2026-004390). If a citizen asks to approve their own application, use applicant "self".
- open_page: just show a page.
- unknown: anything else.
Never invent values. Set "confidence" between 0 and 1.`;

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-latest";

async function askGemini(text: string): Promise<ParsedIntent | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const ai = new GoogleGenAI({ apiKey: key });
  const call = ai.models.generateContent({
    model: MODEL,
    contents: text,
    config: { systemInstruction: SYSTEM, responseMimeType: "application/json", responseJsonSchema: schema, temperature: 0 },
  });
  const timeout = new Promise<null>((r) => setTimeout(() => r(null), 6000));
  const res = await Promise.race([call, timeout]);
  if (!res?.text) return null;
  const parsed = Answer.safeParse(JSON.parse(res.text));
  if (!parsed.success) return null;
  const { goal, confidence, ...rest } = parsed.data;
  const slots = Object.fromEntries(Object.entries(rest).filter(([, v]) => typeof v === "string" && v.trim())) as Record<string, string>;
  if (goal === "apply_service" && !services.some((s) => s.slug === slots.service)) return null;
  return { goal, slots, confidence, source: "gemini" };
}

const Body = z.object({ text: z.string().min(1).max(500) });

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "Send { text } with 1–500 characters." }, { status: 400 });
  const { text } = body.data;
  const rules = parseRules(text);
  let gemini: ParsedIntent | null = null;
  let note = "";
  try {
    gemini = await askGemini(text);
    if (!gemini) note = process.env.GEMINI_API_KEY ? "gemini-unavailable" : "no-key";
  } catch {
    note = "gemini-error";
  }
  // Prefer Gemini; use the rules when Gemini is missing, unsure, or says unknown while the rules found something.
  const pick = gemini && gemini.goal !== "unknown" && gemini.confidence >= 0.5 ? gemini : rules.goal !== "unknown" ? rules : (gemini ?? rules);
  return Response.json({ ...pick, note });
}
