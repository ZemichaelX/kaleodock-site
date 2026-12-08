/**
 * Desk glass and the wallpaper behind it (round 12). Desktop widgets pick light
 * glass with dark text or dark glass with light text from the wallpaper under them
 * (wallToneAt), and every painted wallpaper sets how much its glass lifts or
 * deepens what is behind it (liftFor). Desktop's and Chill's wallpapers are light
 * above and dark below, so one ink per Scene can't serve a widget anywhere on them.
 * The data: wallLumaData.ts (scripts/wallpaper-luma-fine.mjs, from the wallpaper files).
 */
import type { SceneId } from "./scenes";
import { WALL_LUMA } from "./wallLumaData";

export { WALL_LUMA };

/** Light or dark, for the part of the desktop a box covers (fractions of the desktop's width and height). */
export function wallToneAt(scene: SceneId, x0: number, y0: number, x1: number, y1: number): "light" | "dark" {
  // Under 20% luminance, light text on dark glass reads best; above it, dark text on light glass.
  return wallLumaAt(scene, x0, y0, x1, y1) < 20 ? "dark" : "light";
}

/**
 * How much desk glass lifts (light glass, under dark text) or deepens (dark glass,
 * under light text) what is behind it, for a patch of wallpaper of this mean
 * luminance (percent). A light wallpaper needs no lift, so its glass stays clear
 * instead of washing out white; a dark patch under light glass needs the most.
 * Set as --lift-l and --lift-d wherever a wallpaper is painted; the glass picks
 * the one for its ink (globals.css, Round 12).
 */
export function liftFor(luma: number): Record<"--lift-l" | "--lift-d", number> {
  return {
    "--lift-l": luma >= 60 ? 1.12 : luma >= 45 ? 1.2 : luma >= 30 ? 1.28 : 1.35,
    "--lift-d": luma <= 5 ? 0.82 : luma <= 15 ? 0.8 : 0.78,
  };
}

/** The lifts for a whole Scene wallpaper (its mean luminance). */
export function wallLift(scene: SceneId) {
  const m = WALL_LUMA[scene];
  return liftFor(m.reduce((a, b) => a + b, 0) / m.length);
}

/** The mean luminance (percent) of the part of the desktop a box covers. */
export function wallLumaAt(scene: SceneId, x0: number, y0: number, x1: number, y1: number): number {
  const m = WALL_LUMA[scene];
  const c0 = Math.max(0, Math.min(15, Math.floor(x0 * 16)));
  const c1 = Math.max(0, Math.min(15, Math.ceil(x1 * 16) - 1));
  const r0 = Math.max(0, Math.min(8, Math.floor(y0 * 9)));
  const r1 = Math.max(0, Math.min(8, Math.ceil(y1 * 9) - 1));
  let sum = 0;
  let n = 0;
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    sum += m[r * 16 + c];
    n++;
  }
  return n ? sum / n : 50;
}
