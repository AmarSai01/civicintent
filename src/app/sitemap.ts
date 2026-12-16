import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/* Served at /sitemap.xml: the pages anyone can open without signing in. */
const PUBLIC_PAGES: { path: string; priority: number }[] = [
  { path: "", priority: 1 },
  { path: "/how-it-works", priority: 0.8 },
  { path: "/engine", priority: 0.7 },
  { path: "/about", priority: 0.6 },
  { path: "/help", priority: 0.5 },
  { path: "/accessibility", priority: 0.4 },
];

export default function sitemap(): MetadataRoute.Sitemap {
  return PUBLIC_PAGES.map(({ path, priority }) => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: "weekly",
    priority,
  }));
}
