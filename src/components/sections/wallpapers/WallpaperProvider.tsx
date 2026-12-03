"use client";

import { createContext, useContext, useEffect, type ReactNode } from "react";
import { hydratePicks } from "@/lib/customWallpaper";
import { PAINTED_GALLERY, findWallpaper, type Gallery } from "@/lib/wallpapers";

const GalleryCtx = createContext<Gallery>(PAINTED_GALLERY);

/**
 * The wallpaper list (lib/wallpapers.ts, with the owner's files merged in at
 * build time) for everything on the page that offers wallpapers: the
 * Wallpapers section and the dock's picker. Also restores saved picks once,
 * after hydration.
 */
export function WallpaperProvider({ gallery, children }: { gallery: Gallery; children: ReactNode }) {
  useEffect(() => hydratePicks((id) => findWallpaper(gallery, id)), [gallery]);
  return <GalleryCtx.Provider value={gallery}>{children}</GalleryCtx.Provider>;
}

export function useGallery(): Gallery {
  return useContext(GalleryCtx);
}
