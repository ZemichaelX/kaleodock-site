import type { CSSProperties } from "react";
import FOCAL from "./wallpaperFocal.json";
import { SCENE_BY_ID, wallpaperCss, type SceneId } from "./scenes";
import { imageSet, wallColor, wallFile } from "./wallImages";

/**
 * Round 25 (owner): the dock's Wallpaper tile shows a close crop on the wallpaper's
 * subject, not the whole 16:10 picture squeezed to 32 x 22. The focal points are
 * measured once from the files (scripts/wallpaper-focal.mjs, wallpaperFocal.json).
 *
 * The tile is the wallpaper's own thumbnail (or its Scene's swatch), shown TILE_ZOOM
 * times closer than a plain cover and placed so the subject sits in the middle, as
 * near as the edges allow. Same file as before: no new request.
 */
export const TILE_ZOOM = 1.7;
/** The wallpapers' aspect: every file is 16:10. */
const WALL_AR = 1.6;

const table = FOCAL as unknown as Record<string, [number, number]>;

/** "/wallpapers/desktop/four-petals-light/thumb.webp?v=3" and "/painted/chill/03-thumb.webp" to their table keys. */
export function focalKey(src: string): string {
  return src
    .replace(/[?#].*$/, "")
    .replace(/\/(?:thumb|swatch)\.(?:webp|avif|jpe?g)$/, "")
    .replace(/-thumb\.(?:webp|avif|jpe?g)$/, "")
    .replace(/\.(?:webp|avif|jpe?g)$/, "");
}

export const focalOf = (src: string): [number, number] => table[focalKey(src)] ?? [0.5, 0.5];

/**
 * background-size and background-position for a tile `w` x `h` px: the image covers the
 * tile, TILE_ZOOM times closer, with its focal point as near the centre as the edges allow.
 */
export function tileCrop(src: string, w: number, h: number): Pick<CSSProperties, "backgroundSize" | "backgroundPosition"> {
  const [fx, fy] = focalOf(src);
  const ih = Math.max(h, w / WALL_AR) * TILE_ZOOM;
  const iw = ih * WALL_AR;
  // background-position p% lines up p% of the image with p% of the tile.
  const p = (f: number, img: number, box: number) => Math.round(Math.min(1, Math.max(0, (f * img - box / 2) / (img - box))) * 1000) / 10;
  return { backgroundSize: `${Math.round(iw * 10) / 10}px ${Math.round(ih * 10) / 10}px`, backgroundPosition: `${p(fx, iw, w)}% ${p(fy, ih, h)}%` };
}

/** The tile's style: a chosen wallpaper's thumbnail, or the Scene's own wallpaper (its swatch). */
export function wallTileStyle(scene: SceneId, thumb: string | undefined, w: number, h: number): CSSProperties {
  if (thumb) return { backgroundImage: `url("${thumb}")`, backgroundRepeat: "no-repeat", ...tileCrop(thumb, w, h) };
  const s = SCENE_BY_ID[scene];
  if (s.image) {
    const src = wallFile(s.image, "swatch", "webp");
    return { backgroundImage: imageSet(s.image, "swatch"), backgroundColor: wallColor(s.image), backgroundRepeat: "no-repeat", ...tileCrop(src, w, h) };
  }
  return { background: wallpaperCss(s, "swatch") };
}
