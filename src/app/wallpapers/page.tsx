import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { WallpaperBrowser } from "@/components/sections/wallpapers/WallpaperBrowser";
import { WallpaperProvider } from "@/components/sections/wallpapers/WallpaperProvider";
import { readGallery } from "@/lib/wallpaperGallery.server";
import { CATEGORIES, visible } from "@/lib/wallpapers";

const TITLE = "Wallpapers | Kaleo Dock";
const DESCRIPTION =
  "The Kaleo Dock wallpaper gallery: Abstract, Glass, Nature, Cities, Space and Minimal, plus a set for each Scene. Use your own folder of images or a video. Live wallpapers are coming soon.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/wallpapers" },
  openGraph: { type: "website", url: "/wallpapers", siteName: "Kaleo Dock", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", site: "@kaleodock", title: TITLE, description: DESCRIPTION },
};

/**
 * Every wallpaper, by set, with a Scene selector and a large preview. Picks
 * are per Scene and shared with the home page (lib/customWallpaper.ts). The
 * list is read at build time, like the home page's (wallpaperGallery.server.ts).
 * No SceneProvider and no WebGL here.
 */
export default function WallpapersPage() {
  const gallery = readGallery();
  const sets = CATEGORIES.filter((c) => visible(gallery[c.id]).length);
  const total = sets.reduce((n, c) => n + visible(gallery[c.id]).length, 0);
  const kinds = sets.filter((c) => !c.scene).length;
  return (
    <PageShell>
      {/* PageShell's main is the site container (site-wrap): the heading, the rail and the grid start on its content edge. */}
      <WallpaperProvider gallery={gallery} decode={false}>
        <header className="mb-10 max-w-[68ch] md:mb-12">
          <h1 className="font-display text-[40px] font-medium leading-[1.05] tracking-[-0.025em] md:text-[56px]">Every wallpaper</h1>
          <p className="mt-4 text-[16px] leading-[25px] text-[var(--page-ink-2)] md:text-[17px] md:leading-[27px]">
            {total} wallpapers in {sets.length} sets: {kinds} kinds, and one set for each Scene. Choose where a wallpaper goes, then pick one. Each Scene keeps its
            own, here and on the desktop on the home page.
          </p>
          <p className="mt-3 text-[14px] text-[var(--page-ink-2)]">
            <Link href="/" className="font-semibold text-[var(--page-ink)] underline decoration-[var(--page-line)] underline-offset-4 hover:decoration-[var(--accent)]">
              See your picks on the live desktop
            </Link>
          </p>
        </header>
        <WallpaperBrowser />
      </WallpaperProvider>
    </PageShell>
  );
}
