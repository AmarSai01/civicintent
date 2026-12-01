import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Schemes",
  description: "Check which welfare schemes you can get, and why.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
