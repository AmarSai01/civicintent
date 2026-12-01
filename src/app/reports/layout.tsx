import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Monthly report",
  description: "One month of your payments and applications, ready to download.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
