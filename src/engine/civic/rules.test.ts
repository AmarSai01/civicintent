/**
 * The rule reader is the backup that understands requests with no AI at all
 * (no key, rate limits, offline). Every demo request must work through it, in all five languages.
 */
import { describe, expect, it } from "vitest";
import { parseRules } from "./rules";

const read = (text: string) => {
  const r = parseRules(text);
  return { goal: r.goal, slots: r.slots };
};

describe("rule reader: English", () => {
  it.each([
    ["Apply for an income certificate and pay the fee", "apply_service", { service: "income-certificate" }],
    ["I need a birth certificate for my baby", "apply_service", { service: "birth-certificate" }],
    ["Pay my electricity bill", "pay_bill", { bill: "electricity" }],
    ["pay the water bill", "pay_bill", { bill: "water" }],
    ["Pay my property tax", "pay_bill", { bill: "property-tax" }],
    ["Why was my application sent back? Fix it", "fix_application", {}],
    ["Which schemes can I get?", "check_schemes", {}],
    ["Why did my electricity payment fail?", "explain_payment", { bill: "electricity" }],
    ["Prepare my report of last month's payments and applications", "monthly_report", {}],
  ])("%s", (text, goal, slots) => {
    expect(read(text)).toEqual({ goal, slots });
  });

  it("compares the schemes it names, in the order they were said", () => {
    expect(read("Compare old age pension, home repair aid and family health cover")).toEqual({
      goal: "compare_schemes",
      slots: { schemes: "s-pension,s-housing,s-health" },
    });
  });

  it("files a complaint with its category and place", () => {
    const r = read("The street light near the temple is not working");
    expect(r.goal).toBe("file_complaint");
    expect(r.slots.category).toBe("streetlight");
    expect(r.slots.location).toBe("the temple");
  });

  it("reads a named month for the report", () => {
    expect(read("Monthly report for November").slots.month).toMatch(/^\d{4}-11$/);
  });
});

describe("rule reader: officer decisions", () => {
  it("approves by name, so the planner can ask which Ravi Kumar", () => {
    expect(read("Approve Ravi Kumar's application")).toEqual({ goal: "decide_application", slots: { decision: "approved", applicant: "Ravi Kumar" } });
  });

  it("rejects by application number", () => {
    expect(read("Reject KR-2026-004402")).toEqual({ goal: "decide_application", slots: { decision: "rejected", appId: "KR-2026-004402" } });
  });

  it("treats 'send back KR-…' as an officer decision, not a citizen fix", () => {
    expect(read("Send back KR-2026-004390, the survey number is unclear")).toMatchObject({ goal: "decide_application", slots: { decision: "needs-fix", appId: "KR-2026-004390" } });
  });

  it("still plans 'approve my own application' so the permission check can block it", () => {
    expect(read("Approve my own residence certificate")).toEqual({ goal: "decide_application", slots: { decision: "approved", applicant: "self" } });
  });
});

describe("rule reader: Hindi, Telugu, Tamil, Kannada", () => {
  it.each([
    ["मेरा बिजली का बिल भर दो", "pay_bill", { bill: "electricity" }],
    ["आय प्रमाण पत्र के लिए आवेदन करो और फीस भरो", "apply_service", { service: "income-certificate" }],
    ["मुझे कौन सी योजनाएँ मिल सकती हैं?", "check_schemes", {}],
    ["నా కరెంటు బిల్లు కట్టు", "pay_bill", { bill: "electricity" }],
    ["ఆదాయ ధృవీకరణ పత్రానికి దరఖాస్తు చేసి ఫీజు కట్టు", "apply_service", { service: "income-certificate" }],
    ["నాకు ఏ పథకాలు వస్తాయి?", "check_schemes", {}],
    ["என் மின் கட்டணத்தைச் செலுத்து", "pay_bill", { bill: "electricity" }],
    ["வருமானச் சான்றிதழுக்கு விண்ணப்பித்து கட்டணம் செலுத்து", "apply_service", { service: "income-certificate" }],
    ["எனக்கு எந்தத் திட்டங்கள் கிடைக்கும்?", "check_schemes", {}],
    ["ನನ್ನ ವಿದ್ಯುತ್ ಬಿಲ್ ಪಾವತಿಸು", "pay_bill", { bill: "electricity" }],
    ["ಆದಾಯ ಪ್ರಮಾಣಪತ್ರಕ್ಕೆ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ ಶುಲ್ಕ ಪಾವತಿಸು", "apply_service", { service: "income-certificate" }],
    ["ನನಗೆ ಯಾವ ಯೋಜನೆಗಳು ಸಿಗುತ್ತವೆ?", "check_schemes", {}],
    ["ರವಿ ಕುಮಾರ್ ಅವರ ಅರ್ಜಿಯನ್ನು ಅನುಮೋದಿಸು", "decide_application", { decision: "approved", applicant: "Ravi Kumar" }],
    ["ಪರಿಶೀಲನಾ ಸರದಿಯನ್ನು ತೆರೆ", "open_page", { page: "officer" }],
    ["ನನ್ನ ಚಟುವಟಿಕೆ ತೋರಿಸು", "open_page", { page: "activity" }],
  ])("%s", (text, goal, slots) => {
    expect(read(text)).toEqual({ goal, slots });
  });

  it.each([["मेरा आवेदन क्यों लौटाया गया? ठीक कर दो"], ["నా దరఖాస్తు ఎందుకు తిరిగి వచ్చింది? సరిచేయి"], ["என் விண்ணப்பம் ஏன் திருப்பி அனுப்பப்பட்டது? சரி செய்"], ["ನನ್ನ ಅರ್ಜಿಯನ್ನು ಯಾಕೆ ಹಿಂದಕ್ಕೆ ಕಳುಹಿಸಲಾಯಿತು? ಸರಿಪಡಿಸು"]])(
    "fix request: %s",
    (text) => {
      expect(read(text).goal).toBe("fix_application");
    },
  );
});

describe("rule reader: pages and nonsense", () => {
  it("opens pages by name", () => {
    expect(read("Open the review queue")).toEqual({ goal: "open_page", slots: { page: "officer" } });
    expect(read("Show the activity log")).toEqual({ goal: "open_page", slots: { page: "activity" } });
  });

  it("says unknown instead of guessing", () => {
    const r = parseRules("qwerty zxcv");
    expect(r.goal).toBe("unknown");
    expect(r.confidence).toBe(0);
  });

  it("marks its answers as coming from the rules", () => {
    expect(parseRules("Pay my electricity bill").source).toBe("rules");
  });
});
