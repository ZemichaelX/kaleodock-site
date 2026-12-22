import type { MetadataRoute } from "next";
import { GUIDES, guideHref } from "@/content/docs";
import { SITE_URL } from "@/lib/site";
import { LEGAL_DRAFT } from "@/lib/launch";

// The pages search engines should index. The legal pages are drafts (noindex) until launch and
// /thanks is private. Round 25: the Docs,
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
    // The legal pages join at launch, when they stop being drafts (LEGAL_DRAFT).
    ...(LEGAL_DRAFT ? [] : [{ path: "/terms", priority: 0.3 }, { path: "/privacy", priority: 0.3 }, { path: "/refund", priority: 0.3 }]),
  ];
  return pages.map(({ path, priority }) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, changeFrequency: "weekly", priority }));
}
