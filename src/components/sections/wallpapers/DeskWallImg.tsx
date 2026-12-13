"use client";

import { useSyncExternalStore, type CSSProperties } from "react";
import { avifFailed, deskSrc, isAvif, subscribeViewport, toFallback, type WallId } from "@/lib/wallImages";

/**
 * Round 17: a Scene wallpaper on a desk mock (the moods desk, the Try it desk, section
 * wells): the desk crop the screen needs, AVIF (WebP where AVIF doesn't decode), picked in
 * script (lib/wallImages.ts, deskSrc) so a preload decodes exactly this file. Rendered after
 * hydration only (these desks are below the fold); the frame's own background holds the
 * blurred placeholder until then. Lazy unless `eager`.
 */
export function DeskWallImg({
  id,
  frame,
  className = "",
  eager = false,
  full = false,
  style,
  crop,
  tour = false,
}: {
  id: WallId;
  frame?: number;
  className?: string;
  eager?: boolean;
  /** Round 25c: the wallpaper's own framing (its gallery file) on the desk, not the desk crop (phones keep the phone crop). */
  full?: boolean;
  style?: CSSProperties;
  /** Round 25c: which crop this is, for the re-crop's subject box (wallCrop.css). */
  crop?: "desk" | "wall";
  /** Round 30: the Try it desk's own crop from 640 wide (wallFiles tour), phones keep the phone crop. */
  tour?: boolean;
}) {
  const src = useSyncExternalStore(subscribeViewport, () => deskSrc(id, frame, undefined, full, tour), () => null);
  if (!src) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- already sized per screen (wallpapers-build.mjs)
    <img
      src={src}
      alt=""
      loading={eager ? undefined : "lazy"}
      decoding="async"
      draggable={false}
      style={style}
      data-crop={crop}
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
