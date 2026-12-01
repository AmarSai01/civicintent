import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Accessibility",
  description: "Larger text, a readable font, four languages, voice input, read aloud and full keyboard use.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
