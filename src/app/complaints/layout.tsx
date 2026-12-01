import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Complaints",
  description: "Report a local problem and follow it until it is fixed.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
