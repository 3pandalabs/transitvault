import type { MetadataRoute } from "next";
import { CITY_ROUTES, CORRIDORS } from "@/lib/corridors";
import { SITE_URL } from "@/lib/site";

// Public, indexable URLs only: the landing page, the help/legal pages and the
// route landing pages (/routes): country corridors and city pairs.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ["/faq", "/safety", "/support", "/contact", "/privacy", "/terms", "/affiliate-disclosure"];
  const routes = ["/routes", ...CORRIDORS.map((c) => `/routes/${c.slug}`), ...CITY_ROUTES.map((r) => `/routes/${r.slug}`)];
  return [
    { url: SITE_URL, lastModified: new Date(), changeFrequency: "monthly", priority: 1 },
    ...routes.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.7 })),
    ...pages.map((p) => ({ url: `${SITE_URL}${p}`, lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
