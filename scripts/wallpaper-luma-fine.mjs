#!/usr/bin/env node
// Round 17: luminance maps of the wallpapers the hero can show, from the files themselves
// (public/wallpapers, written by scripts/wallpapers-build.mjs). Nothing is sampled in the
// browser any more: every Scene wallpaper is an image, so its map comes from the file.
//
//   node scripts/wallpaper-luma-fine.mjs
//
// Writes
// - src/lib/wallLumaFine.ts: for hero legibility (heroLegibility.ts), one grid per wallpaper
//   and hero crop (the file the hero shows at that viewport), cells about 32 px of the
//   viewport the crop was made for (24 px on the phone crop). Each cell is the mean relative
//   luminance of its pixels (linear light), stored as one byte, round(sqrt(L) * 255), and
//   the grid as base64, so a Scene switch only reads numbers already in memory.
// - src/lib/wallLumaData.ts: the 16 x 9 percent grid per Scene over the hero at 1536 x 864
//   (wallLuma.ts, desktop widgets' ink and lift), from the crop the hero shows there.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const filesTs = fs.readFileSync(path.join(ROOT, "src/lib/wallFiles.ts"), "utf8");
const WALLS = Object.fromEntries([...filesTs.matchAll(/^ {2}"([a-z0-9-]+)": (\{.*\}),$/gm)].map((m) => [m[1], JSON.parse(m[2])]));
const scenesTs = fs.readFileSync(path.join(ROOT, "src/lib/scenes.ts"), "utf8");
// Scene id -> its wallpaper (scenes.ts `image`).
const SCENE_WALL = Object.fromEntries([...scenesTs.matchAll(/id: "([a-z]+)",[\s\S]*?image: "([a-z0-9-]+)"/g)].map((m) => [m[1], m[2]]));

/** Viewport each crop was made for (CSS px), and the grid it gets. */
const CROP = { "1440": [1440, 900], "1280": [1280, 1280], "1366": [1366, 768], "1536": [1536, 832], "1920": [1920, 1080], "2560": [2560, 1080], "4k": [1920, 1080], "390": [390, 1000] };
const gridOf = (crop) => {
  const [w, h] = CROP[crop];
  const cell = crop === "390" ? 24 : crop === "4k" ? 32 : 32;
  return [Math.round(w / cell), Math.round(h / cell)];
};

const lin = (c) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

/**
 * Mean linear luminance per cell of a gw x gh grid over the image, as drawn with "cover" into
 * aspect `fit` (or the whole image). With `ends`, also each cell's brightest and darkest sample
 * (S x S samples a cell), as heroLegibility.ts reads a painted picture in the page.
 */
async function grid(file, gw, gh, fit, ends = false) {
  let img = sharp(file).removeAlpha();
  const meta = await sharp(file).metadata();
  if (fit) {
    const a = meta.width / meta.height;
    const w = a > fit ? Math.round(meta.height * fit) : meta.width;
    const h = a > fit ? meta.height : Math.round(meta.width / fit);
    img = img.extract({ left: Math.round((meta.width - w) / 2), top: Math.round((meta.height - h) / 2), width: w, height: h });
  }
  const S = ends ? 8 : 4;
  const { data, info } = await img.resize(gw * S, gh * S, { fit: "fill", kernel: "cubic" }).raw().toBuffer({ resolveWithObject: true });
  const out = new Float64Array(gw * gh);
  const hi = new Float64Array(gw * gh);
  const lo = new Float64Array(gw * gh).fill(1);
  for (let y = 0; y < gh * S; y++)
    for (let x = 0; x < gw * S; x++) {
      const i = (y * gw * S + x) * info.channels;
      const l = 0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]);
      const j = Math.floor(y / S) * gw + Math.floor(x / S);
      out[j] += l / (S * S);
      if (l > hi[j]) hi[j] = l;
      if (l < lo[j]) lo[j] = l;
    }
  return ends ? Object.assign(out, { hi, lo }) : out;
}

/**
 * KD-294 (25 Dec): the light set (each Scene's own wallpaper) is read as the painted pictures are,
 * with each cell's brightest and darkest sample, so heroLegibility gives it the painted floors and a
 * guard that follows the picture (thin bright trails under light ink count).
 */
const LIGHT_SET = new Set(["focus", "game", "stream", "chill", "night", "code", "create"]);
const b64 = (g) => Buffer.from(Array.from(g, (L) => Math.max(0, Math.min(255, Math.round(Math.sqrt(L) * 255))))).toString("base64");

const fine = [];
for (const [id, w] of Object.entries(WALLS)) {
  for (const [crop, avifWidths] of Object.entries(w.hero)) {
    // Round 23: the JPEG fallback's own widths where it has them (wallFiles.ts heroJpg).
    const widths = w.heroJpg?.[crop] ?? avifWidths;
    const file = path.join(ROOT, "public", w.dir, `hero-${crop}-${widths[widths.length - 1]}.jpg`);
    const [gw, gh] = gridOf(crop);
    const ends = LIGHT_SET.has(id);
    const g = await grid(file, gw, gh, undefined, ends);
    const meta = await sharp(file).metadata();
    const extra = ends ? `, hi: "${b64(g.hi)}", lo: "${b64(g.lo)}"` : "";
    fine.push(`  ${JSON.stringify(`${id}:${crop}`)}: { w: ${gw}, h: ${gh}, aspect: ${(meta.width / meta.height).toFixed(4)}, d: "${b64(g)}"${extra} },`);
  }
}
fs.writeFileSync(
  path.join(ROOT, "src/lib/wallLumaFine.ts"),
  `/**
 * Luminance maps of the hero's wallpapers, one per wallpaper and hero crop ("focus:1440"),
 * from the files the hero shows (public/wallpapers). Each cell is the mean relative
 * luminance of its pixels, one byte per cell, round(sqrt(L) * 255), row by row from the
 * top, base64. \`aspect\` is the file's width / height (the hero draws it "cover"). The light set
 * (KD-294) also has \`hi\` and \`lo\`: each cell's brightest and darkest sample, the same way.
 * For hero legibility (heroLegibility.ts), loaded at idle, never on a Scene switch.
 * Generated by scripts/wallpaper-luma-fine.mjs; run it again after scripts/wallpapers-build.mjs.
 */
export type LumaGrid = { w: number; h: number; aspect: number; d: string; hi?: string; lo?: string };

export const WALL_LUMA_FINE: Record<string, LumaGrid> = {
${fine.join("\n")}
};
`,
);

// Round 32: the desk crops the Try it desk can show (tour, desk, wall, deskphone), for its dock and
// keys (src/lib/deskLegibility.ts): which of them sit on a mixed patch, at rest and in a crossfade.
// Keyed "<folder>:<use>" as the file's path names them (/wallpapers/desktop/four-petals-light/wall-2560).
const DESK_USES = [
  ["tour", "tour"],
  ["desk", "desk"],
  ["wall", "wall"],
  ["deskPhone", "deskphone"],
];
const deskIds = new Set([...Object.values(SCENE_WALL), "four-petals-dark"]);
const desk = [];
for (const id of deskIds) {
  const w = WALLS[id];
  if (!w) continue;
  for (const [field, use] of DESK_USES) {
    const widths = w[field];
    if (!widths?.length) continue;
    const name = path.basename(w.dir);
    const dir = path.join(ROOT, "public", w.dir);
    const top = widths[widths.length - 1];
    const file = [`${use}-${top}.webp`, `${use}-${top}.avif`].map((f) => path.join(dir, f)).find((f) => fs.existsSync(f));
    if (!file) continue;
    const meta = await sharp(file).metadata();
    const gw = 48;
    const gh = Math.max(8, Math.round((gw * meta.height) / meta.width));
    const g = await grid(file, gw, gh);
    const bytes = Buffer.from(Array.from(g, (L) => Math.max(0, Math.min(255, Math.round(Math.sqrt(L) * 255)))));
    desk.push(`  ${JSON.stringify(`${name}:${use}`)}: { w: ${gw}, h: ${gh}, aspect: ${(meta.width / meta.height).toFixed(4)}, d: "${bytes.toString("base64")}" },`);
  }
}
fs.writeFileSync(
  path.join(ROOT, "src/lib/wallLumaDesk.ts"),
  `/**
 * Luminance maps of the desk crops the Try it desk shows ("four-petals-light:wall"), from the
 * files themselves (public/wallpapers), as in wallLumaFine.ts: one byte per cell,
 * round(sqrt(L) * 255), row by row from the top, base64. For deskLegibility.ts, loaded when the
 * Try it desk mounts. Generated by scripts/wallpaper-luma-fine.mjs.
 */
import type { LumaGrid } from "./wallLumaFine";

export const WALL_LUMA_DESK: Record<string, LumaGrid> = {
${desk.join("\n")}
};
`,
);
console.log(`wrote src/lib/wallLumaDesk.ts (${desk.length} grids)`);

// The 16 x 9 map per Scene at 1536 x 864 (16:9), from the crop the hero shows there: since round 32b
// the short desktop crop (1536 x 832) cut to 16:9; before it, the Desktop's 1366 or the Scenes' 1440.
const coarse = [];
for (const [scene, wall] of Object.entries(SCENE_WALL)) {
  const w = WALLS[wall];
  const crop = w.hero["1536"] ? "1536" : w.hero["1366"] ? "1366" : "1440";
  const widths = w.heroJpg?.[crop] ?? w.hero[crop];
  const g = await grid(path.join(ROOT, "public", w.dir, `hero-${crop}-${widths[widths.length - 1]}.jpg`), 16, 9, 16 / 9);
  coarse.push(`  ${scene}: [${Array.from(g, (L) => Math.round(L * 100)).join(", ")}],`);
}
fs.writeFileSync(
  path.join(ROOT, "src/lib/wallLumaData.ts"),
  `/**
 * The Scene wallpapers' luminance: a 16x9 grid of relative luminance,
 * in percent, over the hero desktop at 1536x864, row by row from the top.
 * Generated by scripts/wallpaper-luma-fine.mjs from the files the hero shows there;
 * run it again when a Scene's wallpaper changes. Read through wallLuma.ts.
 */
import type { SceneId } from "./scenes";

export const WALL_LUMA: Record<SceneId, number[]> = {
${coarse.join("\n")}
};
`,
);
console.log(`wrote src/lib/wallLumaFine.ts (${fine.length} grids) and src/lib/wallLumaData.ts (${coarse.length} Scenes)`);
