import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Payment history",
  description: "Every payment, including failed ones, with the reason in plain words.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
