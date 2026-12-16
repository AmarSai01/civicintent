import type { MetadataRoute } from "next";

/* Served at /robots.txt: tells search engines they may read the public pages,
   skip the server routes and the signed-in pages, and where the sitemap is. */
export const SITE_URL = "https://civicintent.amarsai.org";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/api/",
        "/services",
        "/apply",
        "/applications",
        "/bills",
        "/payments",
        "/reports",
        "/schemes",
        "/complaints",
        "/documents",
        "/activity",
        "/officer",
      ],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
