/**
 * Rule-based intent parser — the backup that always works (offline, no API key, rate limits).
 * Understands English, Hindi, Telugu and Tamil for every goal CivicIntent supports.
 * Pure function: safe on the server and in the browser.
 */
import { services } from "@/lib/seed";

export interface ParsedIntent {
  goal: "apply_service" | "pay_bill" | "fix_application" | "check_schemes" | "file_complaint" | "decide_application" | "open_page" | "unknown";
  slots: Record<string, string>;
  confidence: number;
  source: "rules" | "gemini";
}

/** Telugu/Tamil stems per service so inflected words still match (పత్రానికి, சான்றிதழுக்கு). */
const stems: Record<string, string[]> = {
  "income-certificate": ["ఆదాయ", "வருமான"],
  "residence-certificate": ["నివాస", "இருப்பிட", "domicile"],
  "birth-certificate": ["జనన", "பிறப்பு"],
  "senior-citizen-card": ["వృద్ధుల", "மூத்த குடிமக்கள்"],
  "water-connection": ["నీటి కనెక్షన్", "குடிநீர் இணைப்பு", "water connection", "पानी कनेक्शन"],
  "trade-licence": ["వ్యాపార", "வணிக"],
  "land-record-copy": ["భూమి రికార్డు", "நிலப் பதிவேட்டு", "land record"],
  "learner-permit": ["డ్రైవింగ్", "ஓட்டுநர்"],
  "ration-card-update": ["రేషన్", "குடும்ப அட்டை"],
};

const has = (s: string, re: RegExp) => re.test(s);

const RX = {
  decide: /\b(approve|reject)\b|स्वीकृत कर|मंज़ूर कर|अस्वीकार कर|ఆమోదించు|తిరస్కరించు|அங்கீகரி|நிராகரி/,
  fix: /reject|sent back|send back|returned|fix|लौटा|ठीक|सुधार|తిరిగి|సరిచే|సవరించు|திருப்பி|சரி செய்|திருத்து/,
  bill: /\bbill|बिल|బిల్లు|மின் கட்டண|குடிநீர் கட்டண|சொத்து வரி|property tax|संपत्ति कर|ఆస్తి పన్ను/,
  complaint: /complain|report (a|the)?|शिकायत|ఫిర్యాదు|புகார்|pothole|garbage|street ?light/,
  schemes: /scheme|eligible|benefit|योजना|योजनाएँ|పథక|திட்ட/,
  pageApps: /my applications|track|status of|मेरे आवेदन|నా దరఖాస్తులు|என் விண்ணப்ப/,
  pageDocs: /document locker|my documents|दस्तावेज़ लॉकर|పత్రాల లాకర్|ஆவணப் பெட்டக/,
  pageActivity: /activity|history|गतिविधि|కార్యకలాప|செயல்பாடு/,
};

function billKind(s: string): string | undefined {
  if (/electric|current|power|बिजली|కరెంటు|విద్యుత్|மின்/.test(s)) return "electricity";
  if (/water|पानी|నీటి|నీరు|குடிநீர்|நீர்/.test(s)) return "water";
  if (/property|house tax|संपत्ति|ఆస్తి|சொத்து/.test(s)) return "property-tax";
  return undefined;
}

function complaintCategory(s: string): string {
  if (/street ?light|lamp|बत्ती|లైట్|விளக்கு/.test(s)) return "streetlight";
  if (/road|pothole|सड़क|రోడ్డు|రహదారి|சாலை/.test(s)) return "roads";
  if (/garbage|drain|sewage|कचरा|नाली|చెత్త|కాలువ|குப்பை|வடிகால்/.test(s)) return "sanitation";
  if (/power cut|electric|बिजली|కరెంటు|மின்/.test(s)) return "electricity";
  return "water";
}

/** Names people may mention when deciding applications. */
const nameHints = [
  { re: /ravi|रवि|రవి|ரவி/, name: "Ravi Kumar" },
  { re: /meera|मीरा|మీరా|மீரா/, name: "Meera Sharma" },
];

export function parseRules(raw: string): ParsedIntent {
  const s = raw.toLowerCase().trim();
  const out = (goal: ParsedIntent["goal"], slots: Record<string, string> = {}, confidence = 0.8): ParsedIntent => ({ goal, slots, confidence, source: "rules" });
  if (!s) return out("unknown", {}, 0);

  // decisions first ("approve Ravi Kumar's application"), but not "why was my application sent back"
  if (has(s, RX.decide) && !/\bmy\b|मेरा|मेरे|నా |என் /.test(s)) {
    const decision = /reject|अस्वीकार|తిరస్కరించు|நிராகரி/.test(s) ? "rejected" : /send (it )?back|return/.test(s) ? "needs-fix" : "approved";
    const id = s.match(/kr-\d{4}-\d{6}/i)?.[0]?.toUpperCase();
    const who = nameHints.find((n) => n.re.test(s))?.name;
    return out("decide_application", { decision, ...(id ? { appId: id } : {}), ...(who ? { applicant: who } : {}) }, who || id ? 0.85 : 0.6);
  }
  if (has(s, RX.decide)) {
    // "approve my own application" — still a decision; permissions will block it for citizens
    return out("decide_application", { decision: "approved", applicant: "self" }, 0.75);
  }
  if (has(s, RX.fix) && !has(s, RX.bill)) return out("fix_application", {}, 0.85);
  if (has(s, RX.bill)) return out("pay_bill", billKind(s) ? { bill: billKind(s)! } : {}, 0.9);
  if (has(s, RX.complaint)) {
    const loc = raw.match(/\b(?:at|near|in|on)\s+([^,.?!]+?)(?=\s+(?:is|are|was|were|has|have|not|since|for|please)\b|[,.?!]|$)/i)?.[1]?.trim();
    return out("file_complaint", { category: complaintCategory(s), ...(loc ? { location: loc } : {}), description: raw.trim() }, 0.8);
  }
  if (has(s, RX.schemes)) return out("check_schemes", {}, 0.9);

  const svc = services.find(
    (x) =>
      x.keywords.some((k) => s.includes(k.toLowerCase())) ||
      s.includes(x.name.toLowerCase()) ||
      s.includes(x.nameHi) ||
      (stems[x.slug] ?? []).some((st) => s.includes(st.toLowerCase())),
  );
  if (svc) return out("apply_service", { service: svc.slug }, 0.85);

  if (has(s, RX.pageApps)) return out("open_page", { page: "applications" }, 0.7);
  if (has(s, RX.pageDocs)) return out("open_page", { page: "documents" }, 0.7);
  if (has(s, RX.pageActivity)) return out("open_page", { page: "activity" }, 0.7);
  return out("unknown", {}, 0);
}
