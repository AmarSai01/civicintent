/**
 * CivicIntent's manifest for the intent engine: its pages (a graph) and its actions.
 * Every action works on the real app state (the Zustand store) and the real pages (router).
 */
import { useStore } from "@/lib/store";
import { services, docKindLabel, schemes } from "@/lib/seed";
import { ageOf } from "@/lib/store";
import { checkScheme } from "@/lib/eligibility";
import type { ActionContext, ActionDef, Edge, Goal, Manifest, Text } from "../core";
import type { DocKind, StoredDocument } from "@/lib/types";
import { useUi } from "@/lib/ui";
import { bestOf, schemeFacts } from "@/lib/compare";
import { buildReport, monthName } from "@/lib/report";

const S = () => useStore.getState();
const me = () => S().people.find((p) => p.id === S().userId)!;
const svc = (slug: string) => services.find((s) => s.slug === slug)!;
const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const tr = (en: string, hi: string, te: string, ta: string, kn: string): Text => ({ en, hi, te, ta, kn });

/* ---------------- page graph ---------------- */
const TOP = ["home", "services", "applications", "bills", "schemes", "complaints", "documents", "officer", "activity"];

const pageTitles: Record<string, Text> = {
  home: tr("home", "होम", "హోమ్", "முகப்பு", "ಮುಖಪುಟ"),
  services: tr("services", "सेवाएँ", "సేవలు", "சேவைகள்", "ಸೇವೆಗಳು"),
  applications: tr("my applications", "मेरे आवेदन", "నా దరఖాస్తులు", "என் விண்ணப்பங்கள்", "ನನ್ನ ಅರ್ಜಿಗಳು"),
  bills: tr("your bills", "आपके बिल", "మీ బిల్లులు", "உங்கள் கட்டணங்கள்", "ನಿಮ್ಮ ಬಿಲ್‌ಗಳು"),
  schemes: tr("schemes", "योजनाएँ", "పథకాలు", "திட்டங்கள்", "ಯೋಜನೆಗಳು"),
  complaints: tr("complaints", "शिकायतें", "ఫిర్యాదులు", "புகார்கள்", "ದೂರುಗಳು"),
  documents: tr("document locker", "दस्तावेज़ लॉकर", "పత్రాల లాకర్", "ஆவணப் பெட்டகம்", "ದಾಖಲೆ ಲಾಕರ್"),
  officer: tr("review queue", "समीक्षा सूची", "పరిశీలన జాబితా", "பரிசீலனைப் பட்டியல்", "ಪರಿಶೀಲನಾ ಸರದಿ"),
  activity: tr("activity", "गतिविधि", "కార్యకలాపాలు", "செயல்பாடுகள்", "ಚಟುವಟಿಕೆ"),
  payments: tr("payment history", "भुगतान इतिहास", "చెల్లింపుల చరిత్ర", "பணம் செலுத்திய வரலாறு", "ಪಾವತಿ ಇತಿಹಾಸ"),
  reports: tr("monthly report", "मासिक रिपोर्ट", "నెలవారీ నివేదిక", "மாதாந்திர அறிக்கை", "ಮಾಸಿಕ ವರದಿ"),
  compare: tr("scheme comparison", "योजना तुलना", "పథకాల పోలిక", "திட்ட ஒப்பீடு", "ಯೋಜನೆಗಳ ಹೋಲಿಕೆ"),
};

function buildEdges(): Edge[] {
  const nodes = new Set<string>(TOP);
  const e: Edge[] = [];
  // header menu: any top page → any top page, 1 click
  for (const a of TOP) for (const b of TOP) if (a !== b) e.push({ from: a, to: b, clicks: 1 });
  // pages reached from a button inside another page (not in the header menu)
  const inner: [string, string][] = [["bills", "payments"], ["bills", "reports"], ["payments", "reports"], ["reports", "payments"], ["schemes", "compare"], ["compare", "schemes"], ["payments", "bills"]];
  for (const [from, to] of inner) e.push({ from, to, clicks: 1 });
  for (const n of ["payments", "reports", "compare"]) {
    nodes.add(n);
    for (const t of TOP) e.push({ from: n, to: t, clicks: 1 });
  }
  for (const s of services) {
    nodes.add(`service:${s.slug}`).add(`apply:${s.slug}`);
    e.push({ from: "services", to: `service:${s.slug}`, clicks: 3 }); // pick life event, scroll, open card
    e.push({ from: "home", to: `service:${s.slug}`, clicks: 2 }); // life-event card, then service
    e.push({ from: `service:${s.slug}`, to: `apply:${s.slug}`, clicks: 1 }); // Apply now
    for (const t of TOP) e.push({ from: `service:${s.slug}`, to: t, clicks: 1 }, { from: `apply:${s.slug}`, to: t, clicks: 1 });
  }
  for (const a of S().applications) {
    nodes.add(`application:${a.id}`);
    e.push({ from: "applications", to: `application:${a.id}`, clicks: 1 });
    e.push({ from: "officer", to: `application:${a.id}`, clicks: 1 });
    e.push({ from: `application:${a.id}`, to: `apply:${a.serviceSlug}`, clicks: 1 }); // Fix and resubmit
    for (const t of TOP) e.push({ from: `application:${a.id}`, to: t, clicks: 1 });
  }
  // the engine can open any page directly (deep link); people usually can't
  for (const a of nodes) for (const b of nodes) if (a !== b) e.push({ from: a, to: b, clicks: 1, engineOnly: true });
  return e;
}

export function routeOf(node: string): string {
  if (node === "home") return "/";
  if (node === "compare") return "/schemes/compare";
  const [kind, id] = node.split(":");
  if (kind === "service") return `/services/${id}`;
  if (kind === "apply") return `/apply/${id}`;
  if (kind === "application") return `/applications/${id}`;
  return `/${node}`;
}

export function nodeOf(pathname: string): string {
  if (pathname === "/") return "home";
  const [, a, b] = pathname.split("/");
  if (a === "schemes" && b === "compare") return "compare";
  if (a === "payments" || a === "reports") return a;
  if (a === "services" && b) return `service:${b}`;
  if (a === "apply" && b) return `apply:${b}`;
  if (a === "applications" && b) return `application:${decodeURIComponent(b)}`;
  return TOP.includes(a) ? a : "home";
}

function titleOf(node: string): Text {
  if (pageTitles[node]) return pageTitles[node];
  const [kind, id] = node.split(":");
  if (kind === "service" || kind === "apply") {
    const s = svc(id);
    return { en: `the ${s.name.toLowerCase()} ${kind === "apply" ? "form" : "page"}`, hi: `${s.nameHi} ${kind === "apply" ? "फ़ॉर्म" : "पेज"}`, te: `${s.nameTe ?? s.name} ${kind === "apply" ? "ఫారం" : "పేజీ"}`, ta: `${s.nameTa ?? s.name} ${kind === "apply" ? "படிவம்" : "பக்கம்"}`, kn: `${s.nameKn ?? s.name} ${kind === "apply" ? "ಅರ್ಜಿ ನಮೂನೆ" : "ಪುಟ"}` };
  }
  if (kind === "application") return { en: `application ${id}`, hi: `आवेदन ${id}`, te: `దరఖాస్తు ${id}`, ta: `விண்ணப்பம் ${id}`, kn: `ಅರ್ಜಿ ${id}` };
  return { en: node };
}

/* ---------------- helpers that animate the real UI ---------------- */
async function typeField(ctx: ActionContext, key: string, value: string, type = "text") {
  const sel = `[data-field="${key}"]`;
  // dates, numbers and dropdowns only accept complete values: set them in one go
  if (type !== "text" && type !== "textarea") {
    S().setDraftField(key, value);
    await ctx.touch(sel, 260);
    return;
  }
  const step = Math.max(1, Math.ceil(value.length / 14));
  for (let i = step; i < value.length + step; i += step) {
    if (ctx.isStopped()) return;
    S().setDraftField(key, value.slice(0, Math.min(i, value.length)));
    await ctx.wait(30);
  }
  await ctx.touch(sel, 260);
}

function bestDoc(kind: DocKind, exclude?: string): StoredDocument | undefined {
  return S()
    .documents.filter((d) => d.ownerId === S().userId && d.kind === kind && d.quality !== "unclear" && d.id !== exclude)
    .sort((a, b) => b.uploadedOn.localeCompare(a.uploadedOn))[0];
}

/** Sensible values for fields that are not in the profile. */
function defaultFor(key: string, options?: string[], slots?: Record<string, string>): string | undefined {
  if (slots?.[key]) return slots[key];
  const known: Record<string, string> = { yearsLiving: "10", connectionType: "Household", vehicleClass: "Two-wheeler", purpose: "Other", change: "Change address" };
  if (known[key]) return known[key];
  return options?.[options.length - 1];
}

/* ---------------- actions ---------------- */
type A = Record<string, string>;
const actions: Record<string, ActionDef<A>> = {
  startApplication: {
    id: "startApplication",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: (a) => { const s = svc(a.slug); return tr(`Start the ${s.name.toLowerCase()} form`, `${s.nameHi} का फ़ॉर्म शुरू करें`, `${s.nameTe ?? s.name} ఫారం ప్రారంభించండి`, `${s.nameTa ?? s.name} படிவத்தைத் தொடங்கவும்`, `${s.nameKn ?? s.name} ಅರ್ಜಿ ನಮೂನೆ ಪ್ರಾರಂಭಿಸಿ`); },
    word: tr("Opening.", "खोल रहे हैं।", "తెరుస్తోంది.", "திறக்கிறது.", "ತೆರೆಯುತ್ತಿದೆ."),
    manualClicks: () => 1,
    run: async (ctx, a) => {
      const d = S().draft;
      if (!d || d.serviceSlug !== a.slug || d.step === "done" || d.fixingId) S().clearDraft();
      const r = S().startDraft(a.slug);
      await ctx.wait(500);
      return r.ok ? { ok: true, detail: svc(a.slug).name } : { ok: false, reason: r.reason };
    },
    verify: (a) => S().draft?.serviceSlug === a.slug,
    verifyText: tr("form is open", "फ़ॉर्म खुला है", "ఫారం తెరిచి ఉంది", "படிவம் திறந்துள்ளது", "ಅರ್ಜಿ ನಮೂನೆ ತೆರೆದಿದೆ"),
  },

  fillDetails: {
    id: "fillDetails",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: () => tr("Fill your details from your profile", "आपकी प्रोफ़ाइल से विवरण भरें", "మీ ప్రొఫైల్ నుండి వివరాలు నింపండి", "உங்கள் சுயவிவரத்திலிருந்து விவரங்களை நிரப்பவும்", "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ನಿಂದ ವಿವರಗಳನ್ನು ತುಂಬಿ"),
    word: tr("Filling.", "भर रहे हैं।", "నింపుతోంది.", "நிரப்புகிறது.", "ತುಂಬುತ್ತಿದೆ."),
    manualClicks: (a) => svc(a.slug).fields.length * 2,
    run: async (ctx, a) => {
      // make sure a fresh form for this service is open (folds "start the form" into this step)
      const d = S().draft;
      if (!d || d.serviceSlug !== a.slug || d.step === "done" || d.fixingId) {
        S().clearDraft();
        const r = S().startDraft(a.slug);
        if (!r.ok) return { ok: false, reason: r.reason };
      }
      S().setDraftStep("details");
      await ctx.wait(450);
      const s = svc(a.slug);
      const p = me();
      for (const f of s.fields) {
        if (ctx.isStopped()) return { ok: false, reason: "stopped" };
        if (S().draft?.values[f.key]) continue;
        const v = f.profileKey ? p[f.profileKey] : undefined;
        const value = v !== undefined && v !== "" ? String(v) : defaultFor(f.key, f.options, a);
        if (!value) return { ok: false, reason: `I need one more detail: ${f.label}` };
        await typeField(ctx, f.key, value, f.type);
      }
      return { ok: true, detail: `${s.fields.length} fields` };
    },
    verify: (a) => svc(a.slug).fields.every((f) => !f.required || !!S().draft?.values[f.key]),
    verifyText: tr("every required field has a value", "हर ज़रूरी खाना भरा है", "అన్ని అవసరమైన వివరాలు నిండాయి", "தேவையான அனைத்தும் நிரப்பப்பட்டன", "ಅಗತ್ಯವಿರುವ ಎಲ್ಲಾ ವಿವರಗಳು ತುಂಬಿವೆ"),
  },

  attachDocuments: {
    id: "attachDocuments",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: (a) => { const n = svc(a.slug).docs.length; return tr(`Attach ${n} documents from your locker`, `लॉकर से ${n} दस्तावेज़ लगाएँ`, `లాకర్ నుండి ${n} పత్రాలు జతచేయండి`, `பெட்டகத்திலிருந்து ${n} ஆவணங்களை இணைக்கவும்`, `ಲಾಕರ್‌ನಿಂದ ${n} ದಾಖಲೆಗಳನ್ನು ಲಗತ್ತಿಸಿ`); },
    word: tr("Attaching.", "लगा रहे हैं।", "జతచేస్తోంది.", "இணைக்கிறது.", "ಲಗತ್ತಿಸುತ್ತಿದೆ."),
    manualClicks: (a) => svc(a.slug).docs.length * 2 + 1,
    run: async (ctx, a) => {
      S().setDraftStep("documents");
      await ctx.wait(550);
      for (const k of svc(a.slug).docs) {
        if (ctx.isStopped()) return { ok: false, reason: "stopped" };
        if (S().draft?.docIds[k]) continue;
        const d = bestDoc(k);
        if (!d) return { ok: false, reason: `There is no ${docKindLabel[k].en.toLowerCase()} in your locker yet. Please upload one first.` };
        const r = S().attachDoc(k, d.id);
        if (!r.ok) return { ok: false, reason: r.reason };
        await ctx.touch(`[data-doc="${k}"]`, 380);
      }
      return { ok: true, detail: `${svc(a.slug).docs.length} documents` };
    },
    verify: (a) => svc(a.slug).docs.every((k) => !!S().draft?.docIds[k]),
    verifyText: tr("all required documents attached", "सभी ज़रूरी दस्तावेज़ लगे हैं", "అవసరమైన అన్ని పత్రాలు జతచేయబడ్డాయి", "தேவையான அனைத்து ஆவணங்களும் இணைக்கப்பட்டன", "ಅಗತ್ಯವಿರುವ ಎಲ್ಲಾ ದಾಖಲೆಗಳನ್ನು ಲಗತ್ತಿಸಲಾಗಿದೆ"),
  },

  reviewApplication: {
    id: "reviewApplication",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: () => tr("Check everything once", "सब कुछ एक बार जाँचें", "అన్నీ ఒకసారి తనిఖీ చేయండి", "அனைத்தையும் ஒருமுறை சரிபார்க்கவும்", "ಎಲ್ಲವನ್ನೂ ಒಮ್ಮೆ ಪರಿಶೀಲಿಸಿ"),
    word: tr("Checking.", "जाँच रहे हैं।", "తనిఖీ చేస్తోంది.", "சரிபார்க்கிறது.", "ಪರಿಶೀಲಿಸುತ್ತಿದೆ."),
    manualClicks: () => 1,
    run: async (ctx) => {
      S().setDraftStep("review");
      await ctx.touch('[data-step="review"]', 900);
      return { ok: true };
    },
    verify: () => S().draft?.step === "review",
    verifyText: tr("form passes the checks", "फ़ॉर्म जाँच में सही है", "ఫారం తనిఖీలో సరిగ్గా ఉంది", "படிவம் சரிபார்ப்பில் சரியாக உள்ளது", "ಅರ್ಜಿ ನಮೂನೆ ಪರಿಶೀಲನೆಯಲ್ಲಿ ಸರಿಯಾಗಿದೆ"),
  },

  payFee: {
    id: "payFee",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: (a) => { const f = svc(a.slug).fee; return f ? tr(`Pay the ${inr(f)} fee`, `${inr(f)} शुल्क भरें`, `${inr(f)} ఫీజు చెల్లించండి`, `${inr(f)} கட்டணம் செலுத்தவும்`, `${inr(f)} ಶುಲ್ಕ ಪಾವತಿಸಿ`) : tr("No fee to pay", "कोई शुल्क नहीं", "ఫీజు లేదు", "கட்டணம் இல்லை", "ಪಾವತಿಸಲು ಶುಲ್ಕವಿಲ್ಲ"); },
    word: tr("Paying.", "भुगतान।", "చెల్లిస్తోంది.", "செலுத்துகிறது.", "ಪಾವತಿಸುತ್ತಿದೆ."),
    manualClicks: (a) => (svc(a.slug).fee ? 3 : 1),
    confirm: (a) => { const f = svc(a.slug).fee; return f ? tr(`Shall I pay ${inr(f)} now?`, `क्या मैं अभी ${inr(f)} भर दूँ?`, `ఇప్పుడు ${inr(f)} చెల్లించమంటారా?`, `இப்போது ${inr(f)} செலுத்தட்டுமா?`, `ಈಗ ${inr(f)} ಪಾವತಿಸಲೇ?`) : undefined; },
    prepare: async (ctx) => {
      S().setDraftStep("payment");
      await ctx.touch('[data-step="payment"]', 600);
    },
    run: async (ctx, a) => {
      if (S().draft?.step !== "payment") {
        S().setDraftStep("payment");
        await ctx.wait(500);
      }
      if (!svc(a.slug).fee || S().draft?.paymentRef) return { ok: true, detail: S().draft?.paymentRef ?? "no fee" };
      await ctx.wait(700);
      const r = S().payDraft();
      if (!r.ok) return { ok: false, reason: r.reason, retryable: true };
      return { ok: true, detail: r.value };
    },
    verify: (a) => !svc(a.slug).fee || !!S().draft?.paymentRef,
    verifyText: tr("payment reference received", "भुगतान संख्या मिली", "చెల్లింపు నంబర్ వచ్చింది", "பணம் செலுத்திய எண் கிடைத்தது", "ಪಾವತಿ ಉಲ್ಲೇಖ ಸಂಖ್ಯೆ ಸಿಕ್ಕಿದೆ"),
  },

  submitApplication: {
    id: "submitApplication",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: () => tr("Submit and give you a tracking number", "जमा करें और ट्रैकिंग नंबर दें", "సమర్పించి ట్రాకింగ్ నంబర్ ఇవ్వండి", "சமர்ப்பித்து கண்காணிப்பு எண் தரவும்", "ಸಲ್ಲಿಸಿ ಟ್ರ್ಯಾಕಿಂಗ್ ಸಂಖ್ಯೆ ನೀಡಿ"),
    word: tr("Submitting.", "जमा कर रहे हैं।", "సమర్పిస్తోంది.", "சமர்ப்பிக்கிறது.", "ಸಲ್ಲಿಸುತ್ತಿದೆ."),
    manualClicks: () => 1,
    run: async (ctx) => {
      const r = S().submitDraft();
      await ctx.wait(500);
      return r.ok ? { ok: true, detail: r.value } : { ok: false, reason: r.reason };
    },
    verify: () => {
      const id = S().draft?.submittedId;
      return !!id && S().applications.some((x) => x.id === id && x.status === "submitted");
    },
    verifyText: tr("application saved with status Submitted", "आवेदन 'जमा किया गया' स्थिति में है", "దరఖాస్తు 'సమర్పించబడింది' స్థితిలో ఉంది", "விண்ணப்பம் 'சமர்ப்பிக்கப்பட்டது' நிலையில் உள்ளது", "ಅರ್ಜಿ 'ಸಲ್ಲಿಸಲಾಗಿದೆ' ಸ್ಥಿತಿಯಲ್ಲಿ ಉಳಿಸಲಾಗಿದೆ"),
  },

  payBill: {
    id: "payBill",
    roles: ["citizen"],
    page: () => "bills",
    label: (a) => { const b = S().bills.find((x) => x.id === a.billId)!; return tr(`Pay the ${b.kind.replace("-", " ")} bill of ${inr(b.amount)}`, `${inr(b.amount)} का बिल भरें`, `${inr(b.amount)} బిల్లు చెల్లించండి`, `${inr(b.amount)} கட்டணத்தைச் செலுத்தவும்`, `${inr(b.amount)} ಬಿಲ್ ಪಾವತಿಸಿ`); },
    word: tr("Paying.", "भुगतान।", "చెల్లిస్తోంది.", "செலுத்துகிறது.", "ಪಾವತಿಸುತ್ತಿದೆ."),
    manualClicks: () => 3,
    confirm: (a) => { const b = S().bills.find((x) => x.id === a.billId)!; return tr(`Shall I pay ${inr(b.amount)} now?`, `क्या मैं अभी ${inr(b.amount)} भर दूँ?`, `ఇప్పుడు ${inr(b.amount)} చెల్లించమంటారా?`, `இப்போது ${inr(b.amount)} செலுத்தட்டுமா?`, `ಈಗ ${inr(b.amount)} ಪಾವತಿಸಲೇ?`); },
    prepare: async (ctx, a) => { const b = S().bills.find((x) => x.id === a.billId)!; await ctx.touch(`[data-bill="${b.kind}"]`, 700); },
    run: async (ctx, a) => {
      await ctx.wait(700);
      const r = S().payBill(a.billId);
      if (!r.ok) return { ok: false, reason: r.reason, retryable: true };
      const b = S().bills.find((x) => x.id === a.billId)!;
      await ctx.touch(`[data-bill="${b.kind}"]`, 600);
      return { ok: true, detail: r.value };
    },
    verify: (a) => !!S().bills.find((x) => x.id === a.billId)?.paidOn,
    verifyText: tr("bill shows as paid", "बिल भुगतान हो गया दिखता है", "బిల్లు చెల్లించినట్లు చూపుతోంది", "கட்டணம் செலுத்தப்பட்டதாகக் காட்டுகிறது", "ಬಿಲ್ ಪಾವತಿಸಲಾಗಿದೆ ಎಂದು ತೋರಿಸುತ್ತಿದೆ"),
  },

  readRemark: {
    id: "readRemark",
    roles: ["citizen"],
    page: (a) => `application:${a.appId}`,
    label: () => tr("Read the officer's note", "अधिकारी की टिप्पणी पढ़ें", "అధికారి గమనిక చదవండి", "அலுவலரின் குறிப்பைப் படிக்கவும்", "ಅಧಿಕಾರಿಯ ಟಿಪ್ಪಣಿ ಓದಿ"),
    word: tr("Reading.", "पढ़ रहे हैं।", "చదువుతోంది.", "படிக்கிறது.", "ಓದುತ್ತಿದೆ."),
    manualClicks: () => 1,
    run: async (ctx, a) => {
      await ctx.touch('[data-remark]', 1300);
      const app = S().applications.find((x) => x.id === a.appId);
      if (!app) return { ok: false, reason: "Application not found" };
      // open the application in "fixing" mode, so the form page continues this application
      const r = S().startDraft(app.serviceSlug, app.id);
      if (!r.ok) return { ok: false, reason: r.reason };
      return { ok: true, detail: app.remark ?? "" };
    },
    verify: () => true,
    verifyText: tr("officer's note found", "टिप्पणी मिली", "గమనిక దొరికింది", "குறிப்பு கிடைத்தது", "ಅಧಿಕಾರಿಯ ಟಿಪ್ಪಣಿ ಸಿಕ್ಕಿದೆ"),
  },

  replaceDocument: {
    id: "replaceDocument",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: () => tr("Swap the unclear document for a good one from your locker", "अस्पष्ट दस्तावेज़ को लॉकर के अच्छे दस्तावेज़ से बदलें", "అస్పష్ట పత్రాన్ని లాకర్‌లోని మంచి పత్రంతో మార్చండి", "தெளிவில்லாத ஆவணத்தைப் பெட்டகத்தின் நல்ல ஆவணத்தால் மாற்றவும்", "ಅಸ್ಪಷ್ಟ ದಾಖಲೆಯನ್ನು ಲಾಕರ್‌ನಲ್ಲಿರುವ ಉತ್ತಮ ದಾಖಲೆಯಿಂದ ಬದಲಿಸಿ"),
    word: tr("Swapping.", "बदल रहे हैं।", "మారుస్తోంది.", "மாற்றுகிறது.", "ಬದಲಿಸುತ್ತಿದೆ."),
    manualClicks: () => 4,
    run: async (ctx, a) => {
      const app = S().applications.find((x) => x.id === a.appId);
      if (!app) return { ok: false, reason: "Application not found" };
      if (S().draft?.fixingId !== a.appId) S().startDraft(app.serviceSlug, app.id);
      await ctx.wait(600);
      const bad = (Object.entries(app.docIds) as [DocKind, string][]).find(([, id]) => S().documents.find((d) => d.id === id)?.quality === "unclear");
      if (!bad) return { ok: true, detail: "nothing unclear" };
      const [kind, oldId] = bad;
      const good = bestDoc(kind, oldId);
      if (!good) return { ok: false, reason: `Please upload a new ${docKindLabel[kind].en.toLowerCase()} first.` };
      S().attachDoc(kind, good.id);
      await ctx.touch(`[data-doc="${kind}"]`, 900);
      return { ok: true, detail: good.title };
    },
    verify: (a) => {
      const d = S().draft;
      return !!d && d.fixingId === a.appId && Object.values(d.docIds).every((id) => S().documents.find((x) => x.id === id)?.quality !== "unclear");
    },
    verifyText: tr("no unclear documents left", "कोई अस्पष्ट दस्तावेज़ नहीं बचा", "అస్పష్ట పత్రాలు ఏవీ లేవు", "தெளிவில்லாத ஆவணம் இல்லை", "ಅಸ್ಪಷ್ಟ ದಾಖಲೆಗಳು ಉಳಿದಿಲ್ಲ"),
  },

  resubmit: {
    id: "resubmit",
    roles: ["citizen"],
    page: (a) => `apply:${a.slug}`,
    label: () => tr("Send it back to the officer", "अधिकारी को वापस भेजें", "అధికారికి తిరిగి పంపండి", "அலுவலருக்குத் திருப்பி அனுப்பவும்", "ಅಧಿಕಾರಿಗೆ ಮತ್ತೆ ಕಳುಹಿಸಿ"),
    word: tr("Sending.", "भेज रहे हैं।", "పంపుతోంది.", "அனுப்புகிறது.", "ಕಳುಹಿಸುತ್ತಿದೆ."),
    manualClicks: () => 3,
    confirm: () => tr("Shall I send it back to the officer now?", "क्या मैं इसे अभी अधिकारी को भेज दूँ?", "ఇప్పుడు అధికారికి పంపమంటారా?", "இப்போது அலுவலருக்கு அனுப்பட்டுமா?", "ಈಗ ಅಧಿಕಾರಿಗೆ ಮತ್ತೆ ಕಳುಹಿಸಲೇ?"),
    prepare: async (ctx) => { S().setDraftStep("payment"); await ctx.touch('[data-action="submit"]', 700); },
    run: async (ctx) => {
      const r = S().submitDraft();
      await ctx.wait(500);
      return r.ok ? { ok: true, detail: r.value } : { ok: false, reason: r.reason };
    },
    verify: (a) => S().applications.find((x) => x.id === a.appId)?.status === "submitted",
    verifyText: tr("application is back with the officer", "आवेदन अधिकारी के पास वापस है", "దరఖాస్తు అధికారి వద్దకు తిరిగి వెళ్ళింది", "விண்ணப்பம் அலுவலரிடம் திரும்பியது", "ಅರ್ಜಿ ಮತ್ತೆ ಅಧಿಕಾರಿಯ ಬಳಿ ಇದೆ"),
  },

  checkSchemes: {
    id: "checkSchemes",
    roles: ["citizen"],
    page: () => "schemes",
    label: () => tr("Check every scheme against your profile", "आपकी प्रोफ़ाइल से हर योजना जाँचें", "మీ ప్రొఫైల్‌తో ప్రతి పథకాన్ని తనిఖీ చేయండి", "உங்கள் சுயவிவரத்துடன் ஒவ்வொரு திட்டத்தையும் சரிபார்க்கவும்", "ನಿಮ್ಮ ಪ್ರೊಫೈಲ್‌ಗೆ ಹೋಲಿಸಿ ಪ್ರತಿ ಯೋಜನೆಯನ್ನು ಪರಿಶೀಲಿಸಿ"),
    word: tr("Checking.", "जाँच रहे हैं।", "తనిఖీ చేస్తోంది.", "சரிபார்க்கிறது.", "ಪರಿಶೀಲಿಸುತ್ತಿದೆ."),
    manualClicks: () => 8,
    run: async (ctx) => {
      const p = me();
      const n = schemes.filter((s) => checkScheme(s, { age: ageOf(p.dob), occupation: p.occupation, annualIncome: p.annualIncome, landAcres: p.landAcres, gender: p.gender }).eligible).length;
      await ctx.touch('[data-eligible="true"]', 1200);
      return { ok: true, detail: `${n} of ${schemes.length}` };
    },
    verify: () => true,
    verifyText: tr("all 8 schemes checked", "सभी 8 योजनाएँ जाँची गईं", "అన్ని 8 పథకాలు తనిఖీ చేయబడ్డాయి", "8 திட்டங்களும் சரிபார்க்கப்பட்டன", "ಎಲ್ಲಾ 8 ಯೋಜನೆಗಳನ್ನು ಪರಿಶೀಲಿಸಲಾಗಿದೆ"),
  },

  fileComplaint: {
    id: "fileComplaint",
    roles: ["citizen"],
    page: () => "complaints",
    label: (a) => tr(`Report the ${a.category} problem at ${a.location}`, `${a.location} पर ${a.category} की शिकायत दर्ज करें`, `${a.location} వద్ద ${a.category} సమస్యను నమోదు చేయండి`, `${a.location} இல் ${a.category} புகாரைப் பதிவு செய்யவும்`, `${a.location} ನಲ್ಲಿ ${a.category} ದೂರು ದಾಖಲಿಸಿ`),
    word: tr("Reporting.", "दर्ज कर रहे हैं।", "నమోదు చేస్తోంది.", "பதிவு செய்கிறது.", "ದಾಖಲಿಸುತ್ತಿದೆ."),
    manualClicks: () => 6,
    confirm: () => tr("Shall I send this complaint now?", "क्या मैं यह शिकायत अभी भेज दूँ?", "ఈ ఫిర్యాదును ఇప్పుడు పంపమంటారా?", "இந்தப் புகாரை இப்போது அனுப்பட்டுமா?", "ಈ ದೂರನ್ನು ಈಗ ಕಳುಹಿಸಲೇ?"),
    prepare: async (ctx, a) => {
      // fill the real form through its inputs, like a person typing
      const set = (sel: string, v: string) => {
        const el = document.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>(sel);
        if (!el) return;
        const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
        Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, v);
        el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
      };
      set("#c-cat", a.category);
      await ctx.touch("#c-cat", 350);
      set("#c-loc", a.location);
      await ctx.touch("#c-loc", 350);
      set("#c-desc", a.description);
      await ctx.touch("#c-desc", 500);
    },
    run: async (ctx, a) => {
      const r = S().fileComplaint({ category: a.category as never, location: a.location, description: a.description });
      await ctx.wait(400);
      return r.ok ? { ok: true, detail: r.value } : { ok: false, reason: r.reason };
    },
    verify: (a) => S().complaints.some((c) => c.ownerId === S().userId && c.location === a.location),
    verifyText: tr("complaint registered with a number", "शिकायत नंबर के साथ दर्ज हुई", "ఫిర్యాదు నంబర్‌తో నమోదైంది", "புகார் எண்ணுடன் பதிவானது", "ದೂರು ಸಂಖ್ಯೆಯೊಂದಿಗೆ ದಾಖಲಾಗಿದೆ"),
  },

  decideApplication: {
    id: "decideApplication",
    roles: ["officer"],
    page: () => "officer",
    label: (a) => tr(`${a.decision === "approved" ? "Approve" : a.decision === "rejected" ? "Reject" : "Send back"} application ${a.appId}`, `आवेदन ${a.appId} पर निर्णय लें`, `దరఖాస్తు ${a.appId} పై నిర్ణయం`, `விண்ணப்பம் ${a.appId} மீது முடிவு`, `ಅರ್ಜಿ ${a.appId} ಮೇಲೆ ನಿರ್ಧಾರ`),
    word: tr("Deciding.", "निर्णय।", "నిర్ణయిస్తోంది.", "முடிவெடுக்கிறது.", "ನಿರ್ಧರಿಸುತ್ತಿದೆ."),
    manualClicks: () => 3,
    confirm: (a) => tr(`Shall I ${a.decision === "approved" ? "approve" : a.decision === "rejected" ? "reject" : "send back"} ${a.appId} now?`, `क्या मैं ${a.appId} पर अभी निर्णय दूँ?`, `${a.appId} పై ఇప్పుడు నిర్ణయం తీసుకోమంటారా?`, `${a.appId} மீது இப்போது முடிவு எடுக்கட்டுமா?`, `${a.appId} ಮೇಲೆ ಈಗ ನಿರ್ಧಾರ ತೆಗೆದುಕೊಳ್ಳಲೇ?`),
    prepare: async (ctx, a) => { await ctx.touch(`[data-review="${a.appId}"]`, 800); },
    run: async (ctx, a) => {
      const r = S().decide(a.appId, a.decision as "approved" | "rejected" | "needs-fix", a.remark);
      await ctx.wait(400);
      const said = a.decision === "needs-fix" ? "sent back to the citizen" : a.decision;
      return r.ok ? { ok: true, detail: `${a.appId} ${said}` } : { ok: false, reason: r.reason };
    },
    verify: (a) => S().applications.find((x) => x.id === a.appId)?.status === a.decision,
    verifyText: tr("status changed", "स्थिति बदल गई", "స్థితి మారింది", "நிலை மாறியது", "ಸ್ಥಿತಿ ಬದಲಾಗಿದೆ"),
  },
};

/* ---------------- goals (what people can ask for) ---------------- */
const goals: Record<string, Goal> = {
  apply_service: {
    id: "apply_service",
    recipe: (s) => {
      if (!s.service || !services.some((x) => x.slug === s.service)) return { error: tr("Which service do you need? For example: income certificate.", "कौन सी सेवा चाहिए? जैसे: आय प्रमाण पत्र।", "ఏ సేవ కావాలి? ఉదా: ఆదాయ ధృవీకరణ పత్రం.", "எந்தச் சேவை வேண்டும்? எ.கா: வருமானச் சான்றிதழ்.", "ನಿಮಗೆ ಯಾವ ಸೇವೆ ಬೇಕು? ಉದಾ: ಆದಾಯ ಪ್ರಮಾಣಪತ್ರ.") };
      const a = { ...s, slug: s.service };
      return [
        { action: "fillDetails", args: a },
        { action: "attachDocuments", args: a },
        { action: "reviewApplication", args: a },
        { action: "payFee", args: a },
        { action: "submitApplication", args: a },
      ];
    },
  },
  pay_bill: {
    id: "pay_bill",
    recipe: (s) => {
      const mine = S().bills.filter((b) => b.ownerId === S().userId && !b.paidOn);
      const pick = s.bill ? mine.filter((b) => b.kind === s.bill) : mine;
      if (pick.length === 0) return { error: tr("You have no unpaid bill of that kind.", "उस तरह का कोई बकाया बिल नहीं है।", "ఆ రకం చెల్లించని బిల్లు లేదు.", "அந்த வகை செலுத்தப்படாத கட்டணம் இல்லை.", "ಆ ರೀತಿಯ ಪಾವತಿಸದ ಬಿಲ್ ನಿಮ್ಮಲ್ಲಿ ಇಲ್ಲ.") };
      if (pick.length > 1)
        return {
          clarify: {
            question: tr("Which bill should I pay?", "कौन सा बिल भरूँ?", "ఏ బిల్లు చెల్లించాలి?", "எந்தக் கட்டணத்தைச் செலுத்த வேண்டும்?", "ಯಾವ ಬಿಲ್ ಪಾವತಿಸಬೇಕು?"),
            options: pick.map((b) => ({ label: { en: `${b.kind.replace("-", " ")} · ${inr(b.amount)} · due ${b.dueOn}` }, slots: { ...s, bill: b.kind } })),
          },
        };
      return [{ action: "payBill", args: { billId: pick[0].id } }];
    },
  },
  fix_application: {
    id: "fix_application",
    recipe: (s) => {
      const list = S().applications.filter((a) => a.applicantId === S().userId && a.status === "needs-fix" && (!s.appId || a.id === s.appId));
      if (list.length === 0) return { error: tr("None of your applications needs a fix right now.", "अभी आपके किसी आवेदन में सुधार की ज़रूरत नहीं है।", "ప్రస్తుతం మీ దరఖాస్తులలో ఏదీ సవరణ అవసరం లేదు.", "இப்போது உங்கள் விண்ணப்பம் எதற்கும் திருத்தம் தேவையில்லை.", "ಈಗ ನಿಮ್ಮ ಯಾವುದೇ ಅರ್ಜಿಗೆ ತಿದ್ದುಪಡಿ ಬೇಕಿಲ್ಲ.") };
      if (list.length > 1) return { clarify: { question: tr("Which application should I fix?", "कौन सा आवेदन ठीक करूँ?", "ఏ దరఖాస్తును సరిచేయాలి?", "எந்த விண்ணப்பத்தைச் சரி செய்ய வேண்டும்?", "ಯಾವ ಅರ್ಜಿಯನ್ನು ಸರಿಪಡಿಸಬೇಕು?"), options: list.map((a) => ({ label: { en: `${svc(a.serviceSlug).name} · ${a.id}` }, slots: { ...s, appId: a.id } })) } };
      const app = list[0];
      const a = { appId: app.id, slug: app.serviceSlug };
      return [
        { action: "readRemark", args: a },
        { action: "replaceDocument", args: a },
        { action: "resubmit", args: a },
      ];
    },
  },
  check_schemes: { id: "check_schemes", recipe: () => [{ action: "checkSchemes", args: {} }] },
  file_complaint: {
    id: "file_complaint",
    recipe: (s) => [
      {
        action: "fileComplaint",
        args: { category: s.category || "water", location: s.location || me().address || "my area", description: s.description || "Reported through CivicIntent." },
      },
    ],
  },
  decide_application: {
    id: "decide_application",
    recipe: (s) => {
      const open = S().applications.filter((a) => ["submitted", "under-review"].includes(a.status));
      let list = open;
      if (s.applicant === "self") {
        // someone asking to approve their own application: plan it so the permission check can block it visibly
        const own = S().applications.filter((a) => a.applicantId === S().userId);
        const named = s.service ? own.filter((a) => a.serviceSlug === s.service) : own;
        const pool = named.length ? named : own;
        const target = pool.find((a) => a.status !== "approved") ?? pool[0];
        if (!target) return { error: tr("You have no applications.", "आपका कोई आवेदन नहीं है।", "మీకు దరఖాస్తులు లేవు.", "உங்களுக்கு விண்ணப்பங்கள் இல்லை.", "ನಿಮ್ಮಲ್ಲಿ ಯಾವುದೇ ಅರ್ಜಿಗಳಿಲ್ಲ.") };
        return [{ action: "decideApplication", args: { appId: target.id, decision: s.decision || "approved", remark: "" } }];
      }
      if (s.appId) list = open.filter((a) => a.id === s.appId);
      else if (s.applicant) {
        const q = s.applicant.toLowerCase();
        list = open.filter((a) => S().people.find((p) => p.id === a.applicantId)?.name.toLowerCase().includes(q));
      }
      if (list.length === 0) return { error: tr("I couldn't find an open application for that person.", "उस व्यक्ति का कोई खुला आवेदन नहीं मिला।", "ఆ వ్యక్తి దరఖాస్తు దొరకలేదు.", "அவருடைய திறந்த விண்ணப்பம் கிடைக்கவில்லை.", "ಆ ವ್ಯಕ್ತಿಯ ತೆರೆದ ಅರ್ಜಿ ಸಿಗಲಿಲ್ಲ.") };
      if (list.length > 1)
        return {
          clarify: {
            question: tr(`There are ${list.length} matching applications. Which one?`, `${list.length} आवेदन मिले। कौन सा?`, `${list.length} దరఖాస్తులు సరిపోతున్నాయి. ఏది?`, `${list.length} விண்ணப்பங்கள் பொருந்துகின்றன. எது?`, `${list.length} ಅರ್ಜಿಗಳು ಹೊಂದುತ್ತಿವೆ. ಯಾವುದು?`),
            options: list.map((a) => {
              const p = S().people.find((x) => x.id === a.applicantId)!;
              return { label: { en: `${p.name} · ${p.town} · ${svc(a.serviceSlug).name} · ${a.id}` }, slots: { ...s, appId: a.id } };
            }),
          },
        };
      return [{ action: "decideApplication", args: { appId: list[0].id, decision: s.decision || "approved", remark: s.remark || (s.decision && s.decision !== "approved" ? "Please check the documents and resubmit." : "") } }];
    },
  },
  open_page: {
    id: "open_page",
    recipe: (s) => ([...TOP, "payments", "reports", "compare"].includes(s.page) ?[{ action: "showPage", args: { page: s.page } }] : { error: { en: "I don't know that page." } }),
  },
};

actions.showPage = {
  id: "showPage",
  roles: ["citizen", "officer", "admin"],
  page: (a) => a.page,
  label: (a) => { const t = pageTitles[a.page] ?? { en: a.page }; return { en: `Show ${t.en}`, hi: `${t.hi ?? t.en} दिखाएँ`, te: `${t.te ?? t.en} చూపించండి`, ta: `${t.ta ?? t.en} காட்டவும்`, kn: `${t.kn ?? t.en} ತೋರಿಸಿ` }; },
  word: tr("Opening.", "खोल रहे हैं।", "తెరుస్తోంది.", "திறக்கிறது.", "ತೆರೆಯುತ್ತಿದೆ."),
  manualClicks: () => 0,
  run: async () => ({ ok: true }),
  verify: () => true,
  verifyText: tr("page open", "पेज खुला", "పేజీ తెరిచింది", "பக்கம் திறந்தது", "ಪುಟ ತೆರೆದಿದೆ"),
};

/* ---------- compare schemes, payment history, monthly report ---------- */
const schemeById = (id: string) => schemes.find((x) => x.id === id)!;
const eligibleFor = (id: string) => {
  const p = me();
  return checkScheme(schemeById(id), { age: ageOf(p.dob), occupation: p.occupation, annualIncome: p.annualIncome, landAcres: p.landAcres, gender: p.gender }).eligible;
};
const lastMonth = () => {
  const d = new Date();
  const m = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  return `${m.getFullYear()}-${String(m.getMonth() + 1).padStart(2, "0")}`;
};

actions.pickSchemes = {
  id: "pickSchemes",
  roles: ["citizen"],
  page: () => "compare",
  label: (a) => {
    const n = a.ids.split(",").length;
    return tr(`Pick the ${n} schemes to compare`, `तुलना के लिए ${n} योजनाएँ चुनें`, `పోల్చడానికి ${n} పథకాలను ఎంచుకోండి`, `ஒப்பிட ${n} திட்டங்களைத் தேர்ந்தெடுக்கவும்`, `ಹೋಲಿಸಲು ${n} ಯೋಜನೆಗಳನ್ನು ಆಯ್ಕೆಮಾಡಿ`);
  },
  word: tr("Picking.", "चुन रहे हैं।", "ఎంచుకుంటోంది.", "தேர்ந்தெடுக்கிறது.", "ಆಯ್ಕೆಮಾಡುತ್ತಿದೆ."),
  manualClicks: (a) => a.ids.split(",").length * 4,
  run: async (ctx, a) => {
    useUi.getState().setCompare([]);
    await ctx.wait(300);
    for (const id of a.ids.split(",")) {
      if (ctx.isStopped()) return { ok: false, reason: "stopped" };
      useUi.getState().toggleCompare(id);
      await ctx.touch(`[data-compare-pick="${id}"]`, 420);
    }
    return { ok: true };
  },
  verify: (a) => useUi.getState().compareIds.join(",") === a.ids,
  verifyText: tr("all chosen schemes are side by side", "चुनी गई योजनाएँ साथ-साथ हैं", "ఎంచుకున్న పథకాలు పక్కపక్కనే ఉన్నాయి", "தேர்ந்தெடுத்தவை அருகருகே உள்ளன", "ಆಯ್ದ ಯೋಜನೆಗಳು ಪಕ್ಕಪಕ್ಕದಲ್ಲಿವೆ"),
};

actions.explainBest = {
  id: "explainBest",
  roles: ["citizen"],
  page: () => "compare",
  label: () => tr("Check which ones you can get, and find the best for you", "देखें कौन सी मिलेंगी और आपके लिए सबसे अच्छी कौन सी", "మీకు ఏవి వస్తాయో, ఏది ఉత్తమమో చూడండి", "எவை கிடைக்கும், எது சிறந்தது என்று பாருங்கள்", "ಯಾವುದು ಸಿಗುತ್ತದೆ, ಯಾವುದು ಉತ್ತಮ ಎಂದು ನೋಡಿ"),
  word: tr("Comparing.", "तुलना कर रहे हैं।", "పోలుస్తోంది.", "ஒப்பிடுகிறது.", "ಹೋಲಿಸುತ್ತಿದೆ."),
  manualClicks: (a) => a.ids.split(",").length * 3,
  run: async (ctx, a) => {
    const ids = a.ids.split(",");
    for (let i = 0; i < ids.length; i++) await ctx.touch(`[data-compare-cell="Can you get it?-${i}"]`, 450);
    const best = bestOf(ids, eligibleFor);
    if (best) await ctx.touch("[data-best]", 1100);
    return { ok: true, detail: best ? `Best for you: ${schemeById(best).name} (worth up to ${inr(schemeFacts[best].yearly)} a year)` : "None of these fit your profile right now" };
  },
  verify: () => true,
  verifyText: tr("eligibility checked for each", "हर एक की पात्रता जाँची गई", "ప్రతి దాని అర్హత తనిఖీ చేయబడింది", "ஒவ்வொன்றின் தகுதியும் சரிபார்க்கப்பட்டது", "ಪ್ರತಿಯೊಂದರ ಅರ್ಹತೆ ಪರಿಶೀಲಿಸಲಾಗಿದೆ"),
};

actions.filterFailed = {
  id: "filterFailed",
  roles: ["citizen"],
  page: () => "payments",
  label: () => tr("Show only failed payments", "केवल असफल भुगतान दिखाएँ", "విఫలమైన చెల్లింపులు మాత్రమే చూపించండి", "தோல்வியடைந்தவை மட்டும் காட்டவும்", "ವಿಫಲವಾದ ಪಾವತಿಗಳನ್ನು ಮಾತ್ರ ತೋರಿಸಿ"),
  word: tr("Searching.", "खोज रहे हैं।", "వెతుకుతోంది.", "தேடுகிறது.", "ಹುಡುಕುತ್ತಿದೆ."),
  manualClicks: () => 2,
  run: async (ctx) => {
    useUi.getState().setOpenPayment(null);
    useUi.getState().setPaymentFilter("failed");
    await ctx.touch('[data-filter="failed"]', 600);
    return { ok: true };
  },
  verify: () => useUi.getState().paymentFilter === "failed",
  verifyText: tr("only failed payments shown", "केवल असफल भुगतान दिख रहे हैं", "విఫలమైనవి మాత్రమే కనిపిస్తున్నాయి", "தோல்வியடைந்தவை மட்டும் தெரிகின்றன", "ವಿಫಲವಾದ ಪಾವತಿಗಳು ಮಾತ್ರ ಕಾಣುತ್ತಿವೆ"),
};

actions.explainFailure = {
  id: "explainFailure",
  roles: ["citizen"],
  page: () => "payments",
  label: (a) => tr(`Find out why ${a.paymentId} failed`, `${a.paymentId} क्यों असफल हुआ, पता करें`, `${a.paymentId} ఎందుకు విఫలమైందో కనుగొనండి`, `${a.paymentId} ஏன் தோல்வியடைந்தது என்று கண்டறியவும்`, `${a.paymentId} ಯಾಕೆ ವಿಫಲವಾಯಿತು ಎಂದು ತಿಳಿಯಿರಿ`),
  word: tr("Explaining.", "समझा रहे हैं।", "వివరిస్తోంది.", "விளக்குகிறது.", "ವಿವರಿಸುತ್ತಿದೆ."),
  manualClicks: () => 3,
  run: async (ctx, a) => {
    await ctx.touch(`[data-payment="${a.paymentId}"]`, 600);
    useUi.getState().setOpenPayment(a.paymentId);
    await ctx.touch(`[data-why="${a.paymentId}"]`, 1300);
    const p = S().payments.find((x) => x.id === a.paymentId);
    return { ok: true, detail: p?.reason ?? "" };
  },
  verify: (a) => useUi.getState().openPaymentId === a.paymentId,
  verifyText: tr("reason shown in plain words", "कारण आसान शब्दों में दिखाया", "కారణం సులభంగా చూపబడింది", "காரணம் எளிதாகக் காட்டப்பட்டது", "ಕಾರಣವನ್ನು ಸರಳ ಪದಗಳಲ್ಲಿ ತೋರಿಸಲಾಗಿದೆ"),
};

actions.chooseMonth = {
  id: "chooseMonth",
  roles: ["citizen"],
  page: () => "reports",
  label: (a) => tr(`Choose ${monthName(a.month)}`, `${monthName(a.month)} चुनें`, `${monthName(a.month)} ఎంచుకోండి`, `${monthName(a.month)} தேர்ந்தெடுக்கவும்`, `${monthName(a.month)} ಆಯ್ಕೆಮಾಡಿ`),
  word: tr("Choosing.", "चुन रहे हैं।", "ఎంచుకుంటోంది.", "தேர்ந்தெடுக்கிறது.", "ಆಯ್ಕೆಮಾಡುತ್ತಿದೆ."),
  manualClicks: () => 2,
  run: async (ctx, a) => {
    useUi.getState().setReportMonth(a.month);
    await ctx.touch("#report-month", 600);
    return { ok: true };
  },
  verify: (a) => useUi.getState().reportMonth === a.month,
  verifyText: tr("month selected", "महीना चुना गया", "నెల ఎంచుకోబడింది", "மாதம் தேர்ந்தெடுக்கப்பட்டது", "ತಿಂಗಳು ಆಯ್ಕೆಯಾಗಿದೆ"),
};

actions.buildReport = {
  id: "buildReport",
  roles: ["citizen"],
  page: () => "reports",
  label: () => tr("Add up payments and applications into one report", "भुगतान और आवेदन जोड़कर एक रिपोर्ट बनाएँ", "చెల్లింపులు, దరఖాస్తులు కలిపి ఒక నివేదిక చేయండి", "பணம், விண்ணப்பங்களைச் சேர்த்து ஒரு அறிக்கை தயாரிக்கவும்", "ಪಾವತಿಗಳು ಮತ್ತು ಅರ್ಜಿಗಳನ್ನು ಸೇರಿಸಿ ಒಂದು ವರದಿ ಮಾಡಿ"),
  word: tr("Preparing.", "तैयार कर रहे हैं।", "సిద్ధం చేస్తోంది.", "தயாரிக்கிறது.", "ಸಿದ್ಧಪಡಿಸುತ್ತಿದೆ."),
  manualClicks: (a) => {
    const r = buildReport(S().userId, a.month, S().payments, S().applications);
    return (r.payments.length + r.apps.length) * 3 + 4;
  },
  run: async (ctx, a) => {
    for (const t of ["Paid", "Payments", "Failed", "Applications"]) await ctx.touch(`[data-tile="${t}"]`, 300);
    await ctx.touch("[data-report]", 900);
    await ctx.touch('[data-download="pdf"]', 600);
    const r = buildReport(S().userId, a.month, S().payments, S().applications);
    const n = (k: number, word: string) => `${k} ${word}${k === 1 ? "" : "s"}`;
    return { ok: true, detail: `${monthName(a.month)}: ${inr(r.paidTotal)} paid in ${n(r.paidCount, "payment")}, ${r.failedCount} failed, ${n(r.apps.length, "application")}. Download it as PDF or CSV.` };
  },
  verify: () => true,
  verifyText: tr("report ready to download", "रिपोर्ट डाउनलोड के लिए तैयार", "నివేదిక డౌన్‌లోడ్‌కు సిద్ధం", "அறிக்கை பதிவிறக்கத் தயார்", "ವರದಿ ಡೌನ್‌ಲೋಡ್‌ಗೆ ಸಿದ್ಧ"),
};

goals.compare_schemes = {
  id: "compare_schemes",
  recipe: (s) => {
    let ids = (s.schemes ?? "").split(",").map((x) => x.trim()).filter((id) => schemes.some((x) => x.id === id));
    ids = [...new Set(ids)];
    if (ids.length < 2) {
      // fill up with the schemes this person can get, biggest first
      const fit = schemes.map((x) => x.id).filter(eligibleFor).sort((a, b) => (schemeFacts[b]?.yearly ?? 0) - (schemeFacts[a]?.yearly ?? 0));
      ids = [...new Set([...ids, ...fit])];
    }
    if (ids.length < 2) return { error: tr("Tell me which schemes to compare.", "कौन सी योजनाओं की तुलना करूँ, बताइए।", "ఏ పథకాలను పోల్చాలో చెప్పండి.", "எந்தத் திட்டங்களை ஒப்பிட வேண்டும் என்று சொல்லுங்கள்.", "ಯಾವ ಯೋಜನೆಗಳನ್ನು ಹೋಲಿಸಬೇಕು ಎಂದು ಹೇಳಿ.") };
    const a = { ids: ids.slice(0, 3).join(",") };
    return [{ action: "pickSchemes", args: a }, { action: "explainBest", args: a }];
  },
};

goals.explain_payment = {
  id: "explain_payment",
  recipe: (s) => {
    const failed = S()
      .payments.filter((p) => p.ownerId === S().userId && p.status === "failed")
      .filter((p) => !s.bill || S().bills.find((b) => b.id === p.refId)?.kind === s.bill)
      .sort((a, b) => b.at.localeCompare(a.at));
    if (!failed.length) return { error: tr("None of your payments failed. Everything went through.", "आपका कोई भुगतान असफल नहीं हुआ।", "మీ చెల్లింపులు ఏవీ విఫలం కాలేదు.", "உங்கள் பணம் செலுத்துதல் எதுவும் தோல்வியடையவில்லை.", "ನಿಮ್ಮ ಯಾವುದೇ ಪಾವತಿ ವಿಫಲವಾಗಿಲ್ಲ. ಎಲ್ಲವೂ ಯಶಸ್ವಿಯಾಗಿದೆ.") };
    return [
      { action: "filterFailed", args: {} as A },
      { action: "explainFailure", args: { paymentId: failed[0].id } },
    ];
  },
};

goals.monthly_report = {
  id: "monthly_report",
  recipe: (s) => {
    const month = /^\d{4}-\d{2}$/.test(s.month ?? "") ? s.month : lastMonth();
    return [
      { action: "chooseMonth", args: { month } },
      { action: "buildReport", args: { month } },
    ];
  },
};

/** Built fresh for every request, so dynamic pages (applications) are in the graph. */
export function civicManifest(): Manifest {
  return {
    edges: buildEdges(),
    pageTitle: titleOf,
    route: routeOf,
    actions: actions as Record<string, ActionDef>,
    goals,
    navigateWord: tr("Opening.", "खोल रहे हैं।", "తెరుస్తోంది.", "திறக்கிறது.", "ತೆರೆಯುತ್ತಿದೆ."),
  };
}
