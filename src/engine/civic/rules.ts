/**
 * Rule-based intent parser — the backup that always works (offline, no API key, rate limits).
 * Understands English, Hindi, Telugu, Tamil and Kannada for every goal CivicIntent supports.
 * Pure function: safe on the server and in the browser.
 */
import { schemes, services } from "@/lib/seed";

export interface ParsedIntent {
  goal: "apply_service" | "pay_bill" | "fix_application" | "check_schemes" | "file_complaint" | "decide_application" | "compare_schemes" | "explain_payment" | "monthly_report" | "open_page" | "unknown";
  slots: Record<string, string>;
  confidence: number;
  source: "rules" | "gemini" | "groq";
  /** Which AI model answered (absent for the rule parser). */
  model?: string;
}

/** Telugu/Tamil/Kannada stems per service so inflected words still match (పత్రానికి, சான்றிதழுக்கு, ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ). */
const stems: Record<string, string[]> = {
  "income-certificate": ["ఆదాయ", "வருமான", "ಆದಾಯ"],
  "residence-certificate": ["నివాస", "இருப்பிட", "ವಾಸಸ್ಥಳ", "ನಿವಾಸ", "domicile"],
  "birth-certificate": ["జనన", "பிறப்பு", "ಜನನ"],
  "senior-citizen-card": ["వృద్ధుల", "மூத்த குடிமக்கள்", "ಹಿರಿಯ ನಾಗರಿಕ"],
  "water-connection": ["నీటి కనెక్షన్", "குடிநீர் இணைப்பு", "ನೀರಿನ ಸಂಪರ್ಕ", "water connection", "पानी कनेक्शन"],
  "trade-licence": ["వ్యాపార", "வணிக", "ವ್ಯಾಪಾರ"],
  "land-record-copy": ["భూమి రికార్డు", "நிலப் பதிவேட்டு", "ಭೂ ದಾಖಲೆ", "land record"],
  "learner-permit": ["డ్రైవింగ్", "ஓட்டுநர்", "ಚಾಲನಾ", "ಡ್ರೈವಿಂಗ್"],
  "ration-card-update": ["రేషన్", "குடும்ப அட்டை", "ಪಡಿತರ", "ರೇಷನ್"],
};

const has = (s: string, re: RegExp) => re.test(s);

const RX = {
  decide: /\b(approve|reject)\b|स्वीकृत कर|मंज़ूर कर|अस्वीकार कर|ఆమోదించు|తిరస్కరించు|அங்கீகரி|நிராகரி|ಅನುಮೋದಿಸು|ಅನುಮೋದಿಸಿ|ತಿರಸ್ಕರಿಸು|ತಿರಸ್ಕರಿಸಿ/,
  fix: /reject|sent back|send back|returned|fix|लौटा|ठीक|सुधार|తిరిగి|సరిచే|సవరించు|திருப்பி|சரி செய்|திருத்து|ಹಿಂದಕ್ಕೆ|ಸರಿಪಡಿಸ|ತಿದ್ದುಪಡಿ/,
  bill: /\bbill|बिल|బిల్లు|மின் கட்டண|குடிநீர் கட்டண|சொத்து வரி|property tax|संपत्ति कर|ఆస్తి పన్ను|ಬಿಲ್|ಆಸ್ತಿ ತೆರಿಗೆ/,
  complaint: /complain|report (a|the)?|शिकायत|ఫిర్యాదు|புகார்|ದೂರು|pothole|garbage|street ?light/,
  schemes: /scheme|eligible|benefit|योजना|योजनाएँ|పథక|திட்ட|ಯೋಜನೆ/,
  compare: /compare|\bvs\.?\s|versus|which is better|तुलना|పోల్చ|పోలిక|ஒப்பிடு|ஒப்பீ|ಹೋಲಿಸ|ಹೋಲಿಕೆ/,
  payFailed: /(payment|paid|pay|transaction).*(fail|declin|didn.?t go|did not go|stuck)|(fail|declin)\w*.*(payment|transaction)|(भुगतान|पेमेंट).*(असफल|विफल|फेल)|(असफल|विफल|फेल).*(भुगतान|पेमेंट)|చెల్లింపు.*విఫల|విఫల.*చెల్లింపు|(பணம் செலுத்த|பரிவர்த்தனை).*தோல்வி|தோல்வி.*(பணம்|பரிவர்த்தனை)|ಪಾವತಿ.*ವಿಫಲ|ವಿಫಲ.*ಪಾವತಿ/,
  report: /monthly (report|summary|statement)|(report|summary|statement).*(month|payments|spent|spending)|(month|payments).*(report|summary|statement)|मासिक रिपोर्ट|महीने की रिपोर्ट|रिपोर्ट.*(महीने|भुगतान)|నెలవారీ నివేదిక|నివేదిక|மாதாந்திர அறிக்கை|அறிக்கை|ಮಾಸಿಕ ವರದಿ|ವರದಿ/,
  pageQueue: /review queue|waiting for (review|approval|a decision)|pending applications|समीक्षा सूची|పరిశీలన జాబితా|பரிசீலனைப் பட்டியல்|ಪರಿಶೀಲನಾ ಸರದಿ/,
  pageApps: /my applications|track|status of|मेरे आवेदन|నా దరఖాస్తులు|என் விண்ணப்ப|ನನ್ನ ಅರ್ಜಿ/,
  pageDocs: /document locker|my documents|दस्तावेज़ लॉकर|పత్రాల లాకర్|ஆவணப் பெட்டக|ದಾಖಲೆ ಲಾಕರ್|ನನ್ನ ದಾಖಲೆ/,
  pageActivity: /activity|history|गतिविधि|కార్యకలాప|செயல்பாடு|ಚಟುವಟಿಕೆ/,
};

function billKind(s: string): string | undefined {
  if (/electric|current|power|बिजली|కరెంటు|విద్యుత్|மின்|ವಿದ್ಯುತ್|ಕರೆಂಟ್/.test(s)) return "electricity";
  if (/water|पानी|నీటి|నీరు|குடிநீர்|நீர்|ನೀರ/.test(s)) return "water";
  if (/property|house tax|संपत्ति|ఆస్తి|சொத்து|ಆಸ್ತಿ/.test(s)) return "property-tax";
  return undefined;
}

function complaintCategory(s: string): string {
  if (/street ?light|lamp|बत्ती|లైట్|விளக்கு|ಬೀದಿ ದೀಪ|ದೀಪ/.test(s)) return "streetlight";
  if (/road|pothole|सड़क|రోడ్డు|రహదారి|சாலை|ರಸ್ತೆ|ಗುಂಡಿ/.test(s)) return "roads";
  if (/garbage|drain|sewage|कचरा|नाली|చెత్త|కాలువ|குப்பை|வடிகால்|ಕಸ|ಚರಂಡಿ/.test(s)) return "sanitation";
  if (/power cut|electric|बिजली|కరెంటు|மின்|ವಿದ್ಯುತ್|ಕರೆಂಟ್/.test(s)) return "electricity";
  return "water";
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** "november" → "2026-11" (the most recent one that has already started); "last month" → nothing (default). */
function monthOf(s: string): string | undefined {
  const i = MONTHS.findIndex((m) => new RegExp(`\\b${m}[a-z]*\\b`).test(s) && !(m === "may" && /\bmay i\b/.test(s)));
  if (i < 0) return undefined;
  const now = new Date();
  const year = i > now.getMonth() ? now.getFullYear() - 1 : now.getFullYear();
  return `${year}-${String(i + 1).padStart(2, "0")}`;
}

/** Schemes named in the sentence, in the order they were mentioned. */
function schemesIn(s: string): string[] {
  const found: { id: string; at: number }[] = [];
  for (const x of schemes) {
    const words = [x.name, x.nameHi, x.nameTe, x.nameTa, x.nameKn, ...x.keywords].filter(Boolean).map((w) => w!.toLowerCase());
    const at = Math.min(...words.map((w) => s.indexOf(w)).filter((n) => n >= 0));
    if (Number.isFinite(at)) found.push({ id: x.id, at });
  }
  return found.sort((a, b) => a.at - b.at).map((f) => f.id);
}

/** Names people may mention when deciding applications. */
const nameHints = [
  { re: /ravi|रवि|రవి|ரவி|ರವಿ/, name: "Ravi Kumar" },
  { re: /meera|मीरा|మీరా|மீரா|ಮೀರಾ/, name: "Meera Sharma" },
];

export function parseRules(raw: string): ParsedIntent {
  const s = raw.toLowerCase().trim();
  const out = (goal: ParsedIntent["goal"], slots: Record<string, string> = {}, confidence = 0.8): ParsedIntent => ({ goal, slots, confidence, source: "rules" });
  if (!s) return out("unknown", {}, 0);

  // decisions first ("approve Ravi Kumar's application"), but not "why was my application sent back"
  // "send back KR-…" is an officer's decision too (a citizen says "sent back", about their own application)
  if ((has(s, RX.decide) || /\bsend (it )?back\b/.test(s)) && !/\bmy\b|मेरा|मेरे|నా |என் |ನನ್ನ/.test(s)) {
    const decision = /reject|अस्वीकार|తిరస్కరించు|நிராகரி|ತಿರಸ್ಕರಿಸ/.test(s) ? "rejected" : /send (it )?back|return/.test(s) ? "needs-fix" : "approved";
    const id = s.match(/kr-\d{4}-\d{6}/i)?.[0]?.toUpperCase();
    const who = nameHints.find((n) => n.re.test(s))?.name;
    return out("decide_application", { decision, ...(id ? { appId: id } : {}), ...(who ? { applicant: who } : {}) }, who || id ? 0.85 : 0.6);
  }
  if (has(s, RX.decide)) {
    // "approve my own application" — still a decision; permissions will block it for citizens
    return out("decide_application", { decision: "approved", applicant: "self" }, 0.75);
  }
  if (has(s, RX.payFailed)) return out("explain_payment", billKind(s) ? { bill: billKind(s)! } : {}, 0.9);
  if (has(s, RX.report)) {
    const m = monthOf(s);
    return out("monthly_report", m ? { month: m } : {}, 0.85);
  }
  if (has(s, RX.compare)) {
    const ids = schemesIn(s);
    return out("compare_schemes", ids.length ? { schemes: ids.join(",") } : {}, ids.length >= 2 ? 0.9 : 0.7);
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

  if (has(s, RX.pageQueue)) return out("open_page", { page: "officer" }, 0.75);
  if (has(s, RX.pageApps)) return out("open_page", { page: "applications" }, 0.7);
  if (has(s, RX.pageDocs)) return out("open_page", { page: "documents" }, 0.7);
  if (has(s, RX.pageActivity)) return out("open_page", { page: "activity" }, 0.7);
  return out("unknown", {}, 0);
}
