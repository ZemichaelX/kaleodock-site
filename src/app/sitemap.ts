import type { MetadataRoute } from "next";
import { GUIDES, guideHref } from "@/content/docs";
import { SITE_URL } from "@/lib/site";

// The pages search engines should index. The legal pages are drafts (noindex) and
// /thanks is private, so they stay out until they are indexed. Round 25: the Docs,
// every guide, the changelog and the roadmap.
export default function sitemap(): MetadataRoute.Sitemap {
  const pages: { path: string; priority: number }[] = [
    { path: "/", priority: 1 },
    { path: "/widgets", priority: 0.7 },
    { path: "/wallpapers", priority: 0.7 },
    { path: "/docs", priority: 0.6 },
    ...GUIDES.map((g) => ({ path: guideHref(g.slug), priority: 0.5 })),
    { path: "/changelog", priority: 0.5 },
    { path: "/roadmap", priority: 0.5 },
  ];
  return pages.map(({ path, priority }) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, changeFrequency: "weekly", priority }));
}
