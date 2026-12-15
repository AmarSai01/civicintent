"use client";

import { InfoPage, InfoSection } from "@/components/InfoPage";

const FEATURES: [string, string][] = [
  ["Larger text", "The A A A buttons in the top bar make all text bigger. Your choice is remembered."],
  ["A font made for reading", "Atkinson Hyperlegible, designed by the Braille Institute so similar letters like I, l and 1 never look alike. Hindi, Telugu, Tamil and Kannada use matching Anek fonts."],
  ["Five languages", "English, Hindi, Telugu, Tamil and Kannada for menus, forms, plans and spoken answers."],
  ["Speak instead of typing", "Press Speak in the request box and say what you need."],
  ["Read aloud", "The task card can read each step and the result out loud in your language."],
  ["Keyboard only", "Every button, link and form works with Tab and Enter. A clear yellow ring shows where you are, and “Skip to main content” is the first thing Tab reaches."],
  ["Screen readers", "Pages use proper headings, labels and landmarks, and progress is announced as each step finishes."],
  ["Less movement", "If your device is set to reduce motion, animations and the running ticker stop."],
  ["Big targets", "Buttons and links are at least 44 pixels tall, so they are easy to tap on a phone."],
  ["Clear colours", "Text meets the WCAG AA contrast level, and status is never shown by colour alone: every badge also has a word."],
];

export default function AccessibilityPage() {
  return (
    <InfoPage title="Accessibility" lead="CivicIntent is meant for everyone, including people who find websites hard. This is what it does to help.">
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {FEATURES.map(([title, text]) => (
          <li key={title} className="chunk rounded-[var(--radius-card)] bg-paper p-5">
            <p className="text-[1.1rem] font-bold">{title}</p>
            <p className="mt-1 text-ink-soft">{text}</p>
          </li>
        ))}
      </ul>
      <InfoSection title="Something not working for you?">
        <p>This is a hackathon demonstration, so there is no support desk. If you are reviewing it and something gets in your way, please mention it in your feedback, it will be fixed first.</p>
      </InfoSection>
    </InfoPage>
  );
}
