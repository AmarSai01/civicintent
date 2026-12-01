import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your bills",
  description: "Electricity, water and property tax bills, with one-step payment.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
