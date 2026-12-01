import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "How it works",
  description: "Replay any request stage by stage: understand, plan, permission, run, verify, audit.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
