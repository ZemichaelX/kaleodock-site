import type { Metadata } from "next";
import { socialMeta } from "@/lib/site";
import { PageShell } from "@/components/PageShell";
import { WallpaperBrowser } from "@/components/sections/wallpapers/WallpaperBrowser";
import { WallpaperProvider } from "@/components/sections/wallpapers/WallpaperProvider";
import { readGallery } from "@/lib/wallpaperGallery.server";
import { appIconMap } from "@/lib/appIcons.server";
import { IconSetProvider } from "@/lib/state";
import { CATEGORIES, visible } from "@/lib/wallpapers";

const TITLE = "Wallpapers | Kaleo Dock";

/** The description, counted from the gallery like the page itself (visible wallpapers only). */
function description() {
  const gallery = readGallery();
  // As the page counts (WallpaperBrowser): the kinds and the Scene sets, each wallpaper once.
  const sets = CATEGORIES.filter((c) => c.id !== "desktop" && visible(gallery[c.id]).length);
  const total = new Set(sets.flatMap((c) => visible(gallery[c.id]).map((w) => w.id))).size;
  const kinds = sets.filter((c) => !c.scene).map((c) => c.label);
  // Short enough for a search result (about 155 characters; visitor pass, 24 Dec): the first and last kinds stand for the rest.
  const range = kinds.length > 1 ? `, from ${kinds[0]} to ${kinds[kinds.length - 1]}` : "";
  return `${total} Kaleo Dock wallpapers in ${sets.length} sets${range}, plus one for each Scene. Pick one for your desktop or any Scene.`;
}
const DESCRIPTION = description();

// KD-183: worked out at each render, not once per server process: the share image follows the
// price of now (lib/site.ts, shareImage) when the page is renewed after the price switch.
export function generateMetadata(): Metadata {
  return {
    title: TITLE,
    description: DESCRIPTION,
    alternates: { canonical: "/wallpapers" },
    ...socialMeta("/wallpapers", TITLE, DESCRIPTION),
  };
}

/**
 * Every wallpaper, by set: the page opens as a desktop with the wallpaper on
 * screen (WallpaperHeader), then a sticky bar of sets and tones and the sets
 * themselves. Picks are per Scene and shared with the home page
 * (lib/customWallpaper.ts). The list is read at build time, like the home
 * page's (wallpaperGallery.server.ts). No SceneProvider and no WebGL here.
 */
export default function WallpapersPage() {
  const gallery = readGallery();
  return (
    <PageShell>
      <WallpaperProvider gallery={gallery} decode={false}>
        {/* Round 25: the header's dock (DockFace) shows the real app logos. */}
        <IconSetProvider icons={appIconMap()}>
          <WallpaperBrowser />
        </IconSetProvider>
      </WallpaperProvider>
    </PageShell>
  );
}
