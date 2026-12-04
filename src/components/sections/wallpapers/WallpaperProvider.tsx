"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { hydratePicks } from "@/lib/customWallpaper";
import { PAINTED_GALLERY, findWallpaper, type Gallery } from "@/lib/wallpapers";

const GalleryCtx = createContext<Gallery>(PAINTED_GALLERY);

/**
 * The wallpaper list (lib/wallpapers.ts, with the owner's files merged in at
 * build time) for everything that offers wallpapers: the home page's teaser
 * and the dock's picker, and the /wallpapers page. Also restores saved picks
 * once, after hydration, so a pick made on one page shows on the other.
 *
 * `decode`: decode every Scene's saved pick in idle time (the home page, where
 * the hero shows them). /wallpapers turns it off: it shows one pick at a time.
 */
export function WallpaperProvider({ gallery, decode = true, children }: { gallery: Gallery; decode?: boolean; children: ReactNode }) {
  useEffect(() => hydratePicks((id) => findWallpaper(gallery, id), { decode }), [gallery, decode]);
  return <GalleryCtx.Provider value={gallery}>{children}</GalleryCtx.Provider>;
}

export function useGallery(): Gallery {
  return useContext(GalleryCtx);
}
