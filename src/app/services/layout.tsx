import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "All services",
  description: "Every certificate, licence and connection you can apply for, grouped by life event.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
