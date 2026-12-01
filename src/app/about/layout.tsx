import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About CivicIntent",
  description: "What CivicIntent is, the problem it solves, and how it keeps you in control.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
