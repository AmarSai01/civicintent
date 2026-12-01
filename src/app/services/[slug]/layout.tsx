import type { Metadata } from "next";
import { services } from "@/lib/seed";

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const s = services.find((x) => x.slug === slug);
  if (!s) return { title: { absolute: "Service not found · CivicIntent" } };
  return { title: { absolute: `${s.name} · CivicIntent` }, description: s.summary };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
