import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Review queue",
  description: "Applications waiting for an officer’s decision.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
