import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// The pages search engines should index. The legal pages are drafts (noindex) and
// /thanks is private, so they stay out until they are indexed.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/widgets", priority: 0.7 },
    { path: "/wallpapers", priority: 0.7 },
  ];
  return pages.map(({ path, priority }) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, changeFrequency: "weekly", priority }));
}
