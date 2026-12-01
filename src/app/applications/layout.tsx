import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "My applications",
  description: "Track every application you have made and fix any that were sent back.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
