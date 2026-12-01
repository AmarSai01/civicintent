import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { absolute: "Compare schemes · CivicIntent" },
  description: "Put up to three schemes side by side and see which one helps you most.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
