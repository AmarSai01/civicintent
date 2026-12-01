import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Application · CivicIntent" },
  description: "Status, timeline and documents of one application.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
