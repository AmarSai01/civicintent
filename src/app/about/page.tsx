"use client";

import Link from "next/link";
import { InfoPage, InfoSection } from "@/components/InfoPage";
import { REPO_URL } from "@/components/SiteFooter";
import { AUTHOR_NAME, AUTHOR_URL } from "@/lib/site";

const linkCls = "font-bold underline underline-offset-4";

export default function AboutPage() {
  return (
    <InfoPage title="About CivicIntent" lead="Public services by intent: you say what you need, and the portal walks the whole path for you, with your approval.">
      <InfoSection title="The problem">
        <p>
          Getting one thing done often means visiting several offices: the revenue office for a certificate, the water board for a connection, the transport office for a permit. Each has its own forms, its own
          menus and its own way of saying no. People who are older, less used to computers, or more comfortable in their own language get stuck first.
        </p>
      </InfoSection>

      <InfoSection title="What CivicIntent does">
        <p>
          You type or say one sentence, like “Apply for an income certificate and pay the fee”, in English, Hindi, Telugu, Tamil or Kannada. CivicIntent works out what you mean, finds the shortest way through the portal,
          and does each step on the real pages while you watch: it fills the form from your profile, attaches documents from your locker, pays the fee and tracks the result.
        </p>
        <p>
          Everything can still be done by hand. The request box is a shortcut, not the only way in.
        </p>
      </InfoSection>

      <InfoSection title="You stay in control">
        <ul className="flex list-disc flex-col gap-2 pl-6">
          <li>You see the full plan before anything starts, and nothing runs until you say yes.</li>
          <li>Anything that costs money or sends something asks you again at that moment.</li>
          <li>Every step is checked against your role. A citizen can never approve an application, even by asking.</li>
          <li>You can stop at any step and continue later.</li>
          <li>
            Every step is written to your{" "}
            <Link href="/activity" className={linkCls}>
              activity log
            </Link>
            , and you can replay any request on{" "}
            <Link href="/how-it-works" className={linkCls}>
              How it works
            </Link>
            .
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="Built with">
        <p>
          Next.js, React, TypeScript and Tailwind CSS. Requests are understood by Google Gemini, with Groq as a backup, and a rule-based parser in all five languages when there is no internet or no AI key. Records live in a Supabase database and reach other devices as they change. The AI only
          reads the sentence; choosing pages, checking permissions and doing the work is ordinary code, so it behaves the same way every time.
        </p>
      </InfoSection>

      <InfoSection title="About this demonstration">
        <p>
          CivicIntent was designed and built by{" "}
          <a href={AUTHOR_URL} target="_blank" rel="author noopener noreferrer" className={linkCls}>
            {AUTHOR_NAME}
            <span className="sr-only"> (GitHub, opens in a new tab)</span>
          </a>{" "}
          for the SpectoV National Hackathon 2026 (Web Development track, problem SNH-WD-05: intent-based web navigation). All people, services, departments, bills and numbers are fictional. Changes
          are saved to a shared demonstration database, so every device sees the same records, and <b>Reset demo data</b> in the footer returns everything to the start for everyone.
        </p>
        <p>
          The source code is open on{" "}
          <a href={REPO_URL} target="_blank" rel="noopener noreferrer" className={linkCls}>
            GitHub<span className="sr-only"> (opens in a new tab)</span>
          </a>{" "}
          under the MIT licence.
        </p>
      </InfoSection>
    </InfoPage>
  );
}
