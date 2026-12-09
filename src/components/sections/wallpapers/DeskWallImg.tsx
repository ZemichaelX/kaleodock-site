"use client";

import { useSyncExternalStore } from "react";
import { avifFailed, deskSrc, isAvif, subscribeViewport, toFallback, type WallId } from "@/lib/wallImages";

/**
 * Round 17: a Scene wallpaper on a desk mock (the moods desk, the Try it desk, section
 * wells): the desk crop the screen needs, AVIF (WebP where AVIF doesn't decode), picked in
 * script (lib/wallImages.ts, deskSrc) so a preload decodes exactly this file. Rendered after
 * hydration only (these desks are below the fold); the frame's own background holds the
 * blurred placeholder until then. Lazy unless `eager`.
 */
export function DeskWallImg({ id, frame, className = "", eager = false }: { id: WallId; frame?: number; className?: string; eager?: boolean }) {
  const src = useSyncExternalStore(subscribeViewport, () => deskSrc(id, frame), () => null);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized per screen (wallpapers-build.mjs)
    <img
      src={src}
      alt=""
      loading={eager ? undefined : "lazy"}
      decoding="async"
      draggable={false}
      className={`pointer-events-none select-none object-cover ${className}`}
      onError={(e) => {
        const el = e.currentTarget;
        if (!isAvif(el.src)) return;
        avifFailed();
        el.src = toFallback(el.src);
      }}
    />
  );
}
