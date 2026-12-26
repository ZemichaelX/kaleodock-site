import type { CSSProperties } from "react";
import { focalOf } from "./wallFocal";
import type { WallId } from "./wallFiles";

/**
 * Round 25c (owner): "UI never sits on the wallpaper's sculpture. Re-crop per viewport,
 * don't move the UI." The sculpture is a wallpaper's subject (the cubes, the stones, the
 * petals). Where UI sits over a wallpaper, the picture is cropped so the subject lands in a
 * calm part of the frame; the UI stays where it is.
 *
 * How (wallCrop.css): the frame is a size container, and the image is sized and placed in
 * container units so that an anchor point of the subject (`--cfx`, `--cfy`, in the file)
 * lands on a target point of the frame (`--ctx`, `--cty`), at `--cz` times a plain cover,
 * clamped so the image always covers the frame. Each place sets its targets per viewport in
 * CSS; this file gives each file's subject box. No script runs for it and nothing moves
 * after first paint.
 *
 * Subject boxes [x0, y0, x1, y1], 0 to 1 in each file: the sculpture itself (not its light
 * rays or its reflection), read on a 10% grid over each file and checked with
 * docs/review/round-25/r25d/imagery/subject.py. The hero's desktop crops (hero1280 to hero1920,
 * 25 Dec, KD-340 to KD-342) are what scripts/check-crop-subjects.mjs holds every Scene to: the
 * subject is in the frame at every desktop size its crop serves.
 */
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];

/** The crops a place can show: the hero's per-viewport crops, the desk crops and the full picture (wall). */
export type CropKind = "hero390" | "hero1280" | "hero1440" | "hero1536" | "hero1920" | "hero4k" | "desk" | "deskphone" | "wall";

/** Each file's aspect (width / height). */
export const CROP_AR: Record<CropKind, number> = { hero390: 0.39, hero1280: 1, hero1440: 1.6, hero1536: 24 / 13, hero1920: 16 / 9, hero4k: 16 / 9, desk: 16 / 9, deskphone: 716 / 1040, wall: 16 / 9 };

export const SUBJECT: Partial<Record<WallId, Partial<Record<CropKind, Box>>>> = {
  code: { hero390: [0.5, 0.72, 0.94, 0.92], hero1440: [0.43, 0.46, 0.67, 0.9], hero1536: [0.48, 0.43, 0.63, 0.68], hero1920: [0.43, 0.46, 0.67, 0.9], desk: [0.1, 0.18, 0.36, 0.7], wall: [0.59, 0.16, 0.87, 0.74] },
  focus: { hero1280: [0.743, 0.669, 0.843, 0.739], hero1440: [0.396, 0.533, 0.638, 0.807], hero1536: [0.45, 0.49, 0.62, 0.7], hero1920: [0.583, 0.598, 0.833, 0.919], desk: [0.09, 0.31, 0.41, 0.7], wall: [0.6, 0.2, 0.86, 0.52] },
  game: { hero1440: [0.422, 0.3, 0.721, 0.92], hero1536: [0.46, 0.3, 0.64, 0.76], hero1920: [0.412, 0.393, 0.667, 0.93], desk: [0.05, 0.03, 0.39, 0.75], wall: [0.6, 0.03, 0.95, 0.75] },
  chill: { hero1280: [0.717, 0.665, 0.838, 0.752], hero1440: [0.6, 0.49, 0.85, 0.89], hero1536: [0.48, 0.47, 0.62, 0.68], hero1920: [0.6, 0.6, 0.86, 0.94], desk: [0.04, 0.3, 0.37, 0.67], wall: [0.57, 0.22, 0.93, 0.62] },
  night: { hero1440: [0.43, 0.26, 0.73, 0.8], hero1536: [0.51, 0.38, 0.65, 0.71], hero1920: [0.42, 0.24, 0.7, 0.83], desk: [0.08, 0.1, 0.35, 0.67], wall: [0.08, 0.1, 0.38, 0.67] },
  stream: { hero1280: [0.691, 0.67, 0.841, 0.748], hero1440: [0.512, 0.547, 0.967, 0.904], hero1536: [0.522, 0.669, 0.745, 0.873], hero1920: [0.516, 0.607, 0.971, 0.941], desk: [0.0, 0.35, 0.48, 0.75], wall: [0.0, 0.1, 0.78, 0.85] },
  create: { hero1440: [0.364, 0.447, 0.679, 0.927], hero1536: [0.48, 0.42, 0.64, 0.72], hero1920: [0.438, 0.437, 0.683, 0.978], desk: [0.1, 0.12, 0.42, 0.78], wall: [0.1, 0.12, 0.45, 0.82] },
  // KD-391: the Desktop's hero crops too (the petals alone, measured on the night pair, where their
  // caustics are faint); hero1280 is the square made for tablets (docs/review/kd-391).
  "four-petals-light": { hero1280: [0.742, 0.657, 0.838, 0.744], hero1440: [0.504, 0.627, 0.704, 0.893], hero1536: [0.447, 0.43, 0.65, 0.751], hero1920: [0.497, 0.567, 0.734, 0.933], hero4k: [0.478, 0.567, 0.734, 0.931], wall: [0.51, 0.53, 0.74, 0.88] },
  "four-petals-dark": { hero1280: [0.742, 0.657, 0.838, 0.744], hero1440: [0.504, 0.627, 0.704, 0.893], hero1536: [0.447, 0.43, 0.65, 0.751], hero1920: [0.497, 0.567, 0.734, 0.933], hero4k: [0.478, 0.567, 0.734, 0.931], wall: [0.51, 0.53, 0.74, 0.88] },
};

/**
 * The Try it desk (Figma 145:6264) keeps its widget top left, so it shows the full picture
 * (the wallpaper's own 16:9 framing) wherever that puts the subject on the right, and the
 * desk crop (subject on the left, made for the Moods desk) elsewhere.
 */
export const TOUR_WALL: Partial<Record<WallId, "wall">> = { code: "wall", focus: "wall", game: "wall", chill: "wall" };

const n = (v: number) => Math.round(v * 1000) / 1000;

/**
 * The subject's box in each crop a place shows, as CSS custom properties for wallCrop.css
 * (`--<kind>-x0` and so on). A crop without a measured subject gets none, and the image
 * is a plain centred cover.
 */
export function subjectVars(id: WallId, kinds: readonly CropKind[]): CSSProperties {
  const out: Record<string, string | number> = {};
  for (const k of kinds) {
    const b = SUBJECT[id]?.[k];
    if (!b) continue;
    out[`--${k}-x0`] = b[0];
    out[`--${k}-y0`] = b[1];
    out[`--${k}-x1`] = b[2];
    out[`--${k}-y1`] = b[3];
  }
  return out as CSSProperties;
}

/**
 * Any gallery wallpaper's subject for the /wallpapers header: a measured box where there is
 * one, else its focal point (scripts/wallpaper-focal.mjs, measured on its 16:10 thumbnail)
 * as a point. `full` is the file on screen; the owner's full files are 16:9, cut wider than
 * their 16:10 thumbnails (centred), so the thumbnail's focal x maps to 0.05 + 0.9 x.
 */
export function gallerySubject(thumb: string, full: string, id?: WallId): { box: Box; ar: number } {
  const own = full.includes("/wallpapers/") && /wall-\d+\./.test(full);
  const measured = id ? SUBJECT[id]?.wall : undefined;
  if (own && measured) return { box: measured, ar: 16 / 9 };
  const [fx, fy] = focalOf(thumb);
  const x = own ? 0.05 + 0.9 * fx : fx;
  return { box: [n(x), fy, n(x), fy], ar: own ? 16 / 9 : 1.6 };
}

/** The style for one image of known file: its aspect and subject box, as wallCrop.css reads them. */
export function cropVars(box: Box, ar: number): CSSProperties {
  return { "--car": n(ar), "--sx0": box[0], "--sy0": box[1], "--sx1": box[2], "--sy1": box[3] } as CSSProperties;
}
