import { useStore } from "./store";
import type { Lang } from "./types";

const dict = {
  skip: { en: "Skip to main content", hi: "मुख्य सामग्री पर जाएँ" },
  home: { en: "Home", hi: "होम" },
  services: { en: "Services", hi: "सेवाएँ" },
  applications: { en: "My applications", hi: "मेरे आवेदन" },
  bills: { en: "Bills", hi: "बिल" },
  schemes: { en: "Schemes", hi: "योजनाएँ" },
  complaints: { en: "Complaints", hi: "शिकायतें" },
  documents: { en: "Document locker", hi: "दस्तावेज़ लॉकर" },
  officer: { en: "Review queue", hi: "समीक्षा सूची" },
  activity: { en: "Activity", hi: "गतिविधि" },
  engine: { en: "How it works", hi: "यह कैसे काम करता है" },
  textSize: { en: "Text size", hi: "अक्षर आकार" },
  language: { en: "Language", hi: "भाषा" },
  signedInAs: { en: "Signed in as", hi: "लॉग इन" },
  intentLabel: { en: "What do you need done?", hi: "आपको क्या काम करवाना है?" },
  intentPlaceholder: { en: "e.g. Apply for an income certificate and pay the fee", hi: "जैसे: आय प्रमाण पत्र के लिए आवेदन करो और फीस भरो" },
  doIt: { en: "Do it for me", hi: "मेरे लिए करो" },
  speak: { en: "Speak", hi: "बोलें" },
  apply: { en: "Apply now", hi: "अभी आवेदन करें" },
  fee: { en: "Fee", hi: "शुल्क" },
  free: { en: "Free", hi: "निःशुल्क" },
  days: { en: "days", hi: "दिन" },
  documentsNeeded: { en: "Documents needed", hi: "ज़रूरी दस्तावेज़" },
  pay: { en: "Pay", hi: "भुगतान करें" },
  paid: { en: "Paid", hi: "भुगतान हो गया" },
  due: { en: "Due", hi: "अंतिम तिथि" },
  status: { en: "Status", hi: "स्थिति" },
  back: { en: "Back", hi: "वापस" },
  next: { en: "Continue", hi: "आगे बढ़ें" },
  submit: { en: "Submit application", hi: "आवेदन जमा करें" },
  heroBadge: { en: "4 offices · 1 walk · 0 queues", hi: "4 दफ़्तर · 1 रास्ता · 0 कतार" },
  heroTitle: { en: "Every office. One walk.", hi: "हर दफ़्तर। एक रास्ता।" },
  kolamHint: { en: "Each service has its own kolam. Point at one and its line redraws.", hi: "हर सेवा का अपना कोलम है। उस पर जाएँ, रेखा फिर से बनती है।" },
  heroLead: {
    en: "Revenue office, water board, transport, municipality. Say what you need, and CivicIntent walks the shortest path between all of them for you: it fills the form, attaches your documents and pays the fee, with your approval.",
    hi: "राजस्व, जल बोर्ड, परिवहन, नगरपालिका। बस बताइए आपको क्या चाहिए। CivicIntent सही सेवा खोलता है, आपकी प्रोफ़ाइल से फ़ॉर्म भरता है, सहेजे गए दस्तावेज़ लगाता है और फीस भरता है, असली पेजों पर, एक-एक कदम, आपकी मंज़ूरी से।",
  },
  billElectricity: { en: "Electricity bill", hi: "बिजली का बिल" },
  billWater: { en: "Water bill", hi: "पानी का बिल" },
  billTax: { en: "Property tax", hi: "संपत्ति कर" },
  namaste: { en: "Namaste", hi: "नमस्ते" },
  waiting: { en: "Waiting for you", hi: "आपके लिए बाकी काम" },
  allCaughtUp: { en: "Nothing pending. You are all caught up.", hi: "कुछ भी बाकी नहीं है।" },
  needsFix: { en: "needs a fix", hi: "में सुधार ज़रूरी" },
  browseTitle: { en: "Or browse services by life event", hi: "या ज़िंदगी के मौके के हिसाब से सेवाएँ देखें" },
  allServices: { en: "All services", hi: "सभी सेवाएँ" },
  schemeCta: { en: "Check which welfare schemes you can get", hi: "देखें आपको कौन सी कल्याण योजनाएँ मिल सकती हैं" },
  checkEligibility: { en: "Check eligibility", hi: "पात्रता जाँचें" },
  howTitle: { en: "How CivicIntent does a task for you", hi: "CivicIntent आपका काम कैसे करता है" },
  how1t: { en: "You ask", hi: "आप कहते हैं" },
  how1b: { en: "Type or speak your goal in English or Hindi. No need to know which department or menu.", hi: "अपना काम हिंदी या English में लिखें या बोलें। विभाग या मेन्यू जानने की ज़रूरत नहीं।" },
  how2t: { en: "It plans the shortest route", hi: "यह सबसे छोटा रास्ता बनाता है" },
  how2b: { en: "CivicIntent finds the fewest valid steps through the portal and checks you are allowed to do each one.", hi: "CivicIntent पोर्टल में सबसे कम सही कदम ढूँढता है और जाँचता है कि हर कदम की आपको अनुमति है।" },
  how3t: { en: "You approve", hi: "आप मंज़ूरी देते हैं" },
  how3b: { en: "You see every step before anything happens. Payments always wait for your yes.", hi: "कुछ भी होने से पहले आप हर कदम देखते हैं। भुगतान हमेशा आपकी हाँ का इंतज़ार करता है।" },
  how4t: { en: "It does it, and keeps a record", hi: "यह काम करता है और रिकॉर्ड रखता है" },
  how4b: { en: "Pages open and forms fill in front of you. Every step is checked and saved to your activity log.", hi: "पेज खुलते हैं और फ़ॉर्म आपके सामने भरते हैं। हर कदम जाँचा जाता है और गतिविधि में सहेजा जाता है।" },
} satisfies Record<string, Record<Lang, string>>;

export type DictKey = keyof typeof dict;

export function useT() {
  const lang = useStore((s) => s.lang);
  return (k: DictKey) => dict[k][lang];
}

/** pick English or Hindi variant of a record field */
export function useLocal() {
  const lang = useStore((s) => s.lang);
  return <T extends { name: string; nameHi: string }>(x: T) => (lang === "hi" ? x.nameHi : x.name);
}

export const statusLabel: Record<string, { en: string; hi: string }> = {
  draft: { en: "Draft", hi: "मसौदा" },
  submitted: { en: "Submitted", hi: "जमा किया गया" },
  "under-review": { en: "Under review", hi: "समीक्षा में" },
  "needs-fix": { en: "Needs a fix", hi: "सुधार ज़रूरी" },
  approved: { en: "Approved", hi: "स्वीकृत" },
  rejected: { en: "Rejected", hi: "अस्वीकृत" },
};

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
