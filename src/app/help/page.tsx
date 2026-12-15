"use client";

import { useId, useState } from "react";
import { InfoPage } from "@/components/InfoPage";

const QUESTIONS: [string, string][] = [
  [
    "What can I ask for?",
    "Anything the portal offers: apply for a certificate or licence, pay a bill, fix an application that was sent back, check which schemes you can get, compare schemes, find out why a payment failed, report a local problem, or prepare a monthly report. If a request is unclear, CivicIntent asks you a short question instead of guessing.",
  ],
  ["Which languages can I use?", "English, Hindi, Telugu, Tamil and Kannada, typed or spoken. You can also mix them. Change the site's language from the top bar or the footer."],
  [
    "Will it do anything without asking me?",
    "No. It first shows the plan and waits for your yes. Anything that costs money or sends something, like paying a fee or submitting a form, asks you again at that step.",
  ],
  ["Can I stop it halfway?", "Yes. Press Stop at any time. Your form stays saved as a draft, and Continue picks up from the same step."],
  [
    "What if a payment fails?",
    "CivicIntent tries once more on its own. If it still fails, it tells you why in plain words. No money is taken for a failed payment, and Payment history shows every attempt with its reason.",
  ],
  [
    "Is my data safe?",
    "In this demonstration, records are kept in a shared demo database that only the signed-in demo accounts can open, and nothing is sent to a government server. All people and documents are fictional. The request sentence is sent to an AI service only to understand it; your documents and profile are never sent to it.",
  ],
  ["Where can I see what was done for me?", "Open Activity for every step with its time and result, or How it works to replay any request stage by stage."],
  ["Can I still use the portal the normal way?", "Yes. Every page, form and payment works by hand. The request box is only a shortcut."],
];

/** One question. The answer unfolds smoothly (grid rows 0fr → 1fr), which works in every browser. */
function Question({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="chunk rounded-[var(--radius-card)] bg-paper">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-4 px-5 py-3 text-left text-[1.1rem] font-bold"
      >
        {q}
        <span aria-hidden="true" className={`grid h-8 w-8 shrink-0 place-items-center rounded-full bg-sand-2 transition-transform duration-250 ${open ? "rotate-45" : ""}`}>
          +
        </span>
      </button>
      <div id={id} role="region" className={`unfold ${open ? "unfold-open" : ""}`} inert={!open}>
        <div className="overflow-hidden">
          <p className="px-5 pb-5 text-[1.05rem] leading-relaxed">{a}</p>
        </div>
      </div>
    </div>
  );
}

export default function HelpPage() {
  return (
    <InfoPage title="Help and questions" lead="Short answers to what people ask most. Still stuck? Type your question in the request box on the home page.">
      <ul className="flex flex-col gap-3">
        {QUESTIONS.map(([q, a]) => (
          <li key={q}>
            <Question q={q} a={a} />
          </li>
        ))}
      </ul>
    </InfoPage>
  );
}
