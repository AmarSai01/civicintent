import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help and questions",
  description: "Short answers about requests, languages, payments, stopping a task and your data.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
