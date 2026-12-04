"use client";

import { motionValue } from "framer-motion";

/**
 * The hero dock lives inside the hero desktop (round 9): it scales with the
 * framed desktop and scrolls away with it, so nothing fixed sits over the page.
 *
 * heroDockLift is how far (px) the dock has moved up the screen from where it
 * rests at the top of the page: the frame's shrink, then the page scroll once
 * the stage unpins. Hero.tsx writes it from the scroll position. Its one
 * reader is the wallpaper picker (WallpaperPicker.tsx), a fixed panel that
 * follows the dock by transform while it is open. A motion value, so this
 * costs no React render.
 */
export const heroDockLift = motionValue(0);

/** The top nav's bottom edge (TopNav: 12px from the top, 56px tall) plus a clear gap. */
export const FRAME_TOP = 12 + 56 + 14;
/** Room under the framed desktop. */
export const FRAME_BOTTOM = 20;
/** The framed desktop never gets bigger than this. */
const FRAME_SCALE_MAX = 0.94;

/**
 * The framed state for a viewport height: the scale that fits the desktop
 * between the nav (FRAME_TOP) and FRAME_BOTTOM, and the vertical transform
 * origin (px) that puts its top edge exactly FRAME_TOP down. Scaling around
 * that fixed origin, every step of the shrink stays clear of the nav too.
 */
export function frameFor(vh: number): { scale: number; originY: number } {
  const scale = Math.min(FRAME_SCALE_MAX, (vh - FRAME_TOP - FRAME_BOTTOM) / vh);
  return { scale, originY: FRAME_TOP / (1 - scale) };
}
