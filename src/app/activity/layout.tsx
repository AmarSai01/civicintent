import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Activity",
  description: "Every action on your account, by you or by CivicIntent, with the result.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
