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
 * docs/review/round-25/r25d/imagery/subject.py.
 *
 * 25 Dec: the light set replaced the seven Scenes' studio glass pieces. Its pictures are light
 * over the whole frame, with no object to keep clear and the same framing in the desk and the
 * full crop, so the Scenes have no box any more (and the Try it desk no choice of framing).
 */
export type Box = readonly [x0: number, y0: number, x1: number, y1: number];

/** The crops a place can show: the hero's per-viewport crops, the desk crops and the full picture (wall). */
export type CropKind = "hero390" | "hero1440" | "hero1920" | "desk" | "deskphone" | "wall";

/** Each file's aspect (width / height). */
export const CROP_AR: Record<CropKind, number> = { hero390: 0.39, hero1440: 1.6, hero1920: 16 / 9, desk: 16 / 9, deskphone: 716 / 1040, wall: 16 / 9 };

export const SUBJECT: Partial<Record<WallId, Partial<Record<CropKind, Box>>>> = {
  "four-petals-light": { wall: [0.51, 0.53, 0.74, 0.88] },
  "four-petals-dark": { wall: [0.51, 0.53, 0.74, 0.88] },
};

/**
 * The Try it desk (Figma 145:6264) keeps its widget top left, so it shows the full picture
 * (the wallpaper's own 16:9 framing) wherever that puts the subject on the right, and the
 * desk crop (subject on the left, made for the Moods desk) elsewhere.
 */
export const TOUR_WALL: Partial<Record<WallId, "wall">> = {};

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
