import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Document locker",
  description: "Your saved documents, reused on every form.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
