#!/usr/bin/env node
/**
 * Round 17: the site's wallpapers, derived from the owner's pack.
 *
 *   node scripts/wallpapers-build.mjs <pack dir> [--force]
 *   node scripts/wallpapers-build.mjs --glass-sunrise     only Glass sunrise, from the repo's own files
 *
 * <pack dir> is the unpacked kaleo-wallpapers folder (its README.md lists every
 * file). Nothing in it is run; only its JPGs are read. The 5120 masters stay out
 * of the repo: only the web sizes below are written.
 *
 * Writes (sRGB, no metadata): the hero crops as 10-bit 4:4:4 AVIF (q88, q84 above 1920
 * wide) with a JPEG q90 fallback; everything else as AVIF q60 with a WebP q85 fallback:
 *
 *   public/wallpapers/scenes/<scene>/        the seven Scenes (focus ... create)
 *   public/wallpapers/desktop/<name>/        the Desktop set (four-petals-light, four-petals-dark,
 *                                            glass-sunrise)
 *     hero-<crop>-<width>.avif|webp          the site hero, from the pack's hero crop for that
 *                                            viewport (crop 1440, 390, 1366, 1920, 2560) or the 4K
 *     desk-<width>.avif|webp                 the Scene desk mocks (1280x720@2x crop)
 *     deskphone-<width>.avif|webp            the phone desk (358x520@2x crop)
 *     wall-<width>.avif|webp                 the gallery's full size, from the 16:9 master
 *     thumb.avif|webp                        480 x 300 (16:10), from the 16:9 master: tiles and cards
 *     swatch.avif|webp                       192 x 120: Edit tray swatches, the dock's Wallpaper button
 *
 *   src/lib/wallFiles.ts                     what exists (widths per use), each wallpaper's
 *                                            average colour, a tiny blurred placeholder and a
 *                                            version from the bytes (URLs carry ?v=)
 *
 * Widths per use (never wider than the crop itself):
 *   hero 1440 (2880 x 1800): 768 1280 1440 1920 2560 2880
 *   hero 1280 (2560 x 2560): 768 1024 1280 1920 2560   (round 30b: Focus, 768 to 1279 wide)
 *   hero 1536 (3072 x 1664): 1280 1536 1920 2560 3072  (round 32: short desktops, 1280 to 1599 wide at 17:10 and wider)
 *   hero 390 (780 x 2000):   390 780
 *   hero 1366 (1366 x 768):  1280 1366
 *   hero 1920 (1920 x 1080): 1440 1920
 *   hero 2560 (2560 x 1080): 1920 2560
 *   hero 4k (3840 x 2160):   2560 3840
 *   desk (2560 x 1440):      640 1280 1920 2560
 *   tour (2560 x 1440):      640 1280 1920 2560   (round 30: the Try it desk)
 *   strip (600 x 192):       300 600              (round 30: Set up step 3)
 *   deskphone (716 x 1040):  358 716 (1074 from a 1074 wide source)
 *   wall (5120 x 2880):      1280 1920 2560
 *
 * Glass sunrise is not in the pack: it is derived from the repo's own painting
 * (public/painted/hero/glass-sunrise.webp and -phone.webp), hero 1440 and 390 only.
 *
 * Afterwards run scripts/wallpaper-tone.mjs (tones) and scripts/wallpaper-luma-fine.mjs
 * (luminance grids); both read the files written here.
 * Existing outputs newer than their source are kept unless --force.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/wallpapers");
const TS = path.join(ROOT, "src/lib/wallFiles.ts");
const args = process.argv.slice(2);
const PACK = args.find((a) => !a.startsWith("--"));
const FORCE = args.includes("--force");
const ONLY = args.includes("--glass-sunrise");
if (!ONLY && (!PACK || !fs.existsSync(path.join(PACK, "scenes")))) {
  console.error("usage: node scripts/wallpapers-build.mjs <pack dir> [--force]  (the folder with scenes/ and desktop/)");
  process.exit(1);
}

const SCENES = ["focus", "game", "stream", "chill", "night", "code", "create"];
const LADDER = {
  "hero-1440": [768, 1280, 1440, 1920, 2560, 2880],
  "hero-1280": [768, 1024, 1280, 1920, 2560],
  "hero-1536": [1280, 1536, 1920, 2560, 3072],
  "hero-390": [390, 780],
  "hero-1366": [1280, 1366],
  "hero-1920": [1440, 1920],
  "hero-2560": [1920, 2560],
  "hero-4k": [2560, 3840],
  desk: [640, 1280, 1920, 2560],
  tour: [640, 1280, 1920, 2560],
  strip: [300, 600],
  deskphone: [358, 716, 1074],
  wall: [1280, 1920, 2560],
};
const AVIF = { quality: 60, effort: 4, chromaSubsampling: "4:2:0" };
const WEBP = { quality: 85, effort: 5, smartSubsample: true };
/*
 * Round 17 (owner: quality beats bytes for the hero, up to about 250 KB). The pack's hero
 * crops carry a fine grain that hides 8-bit banding; AVIF q60 4:2:0 and WebP q85 smoothed
 * it away and left contour bands and blocks in the soft backgrounds (docs/review/round-17/
 * hero-quality/). The hero keeps the grain: 10-bit AVIF in full colour (4:4:4), q88 up to
 * 1920 wide and q84 above (the 2x and 4K files), and a JPEG q90 4:4:4 fallback where AVIF
 * doesn't decode (WebP stays blocky in these gradients even at q95).
 */
const heroAvif = (w) => ({ quality: w > 1920 ? 84 : 88, effort: 6, chromaSubsampling: "4:4:4", bitdepth: 10 });
const HERO_JPEG = { quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" };

/** The pack's files for one wallpaper, by use. */
function sourcesIn(dir, name) {
  const files = fs.readdirSync(dir).filter((f) => f.toLowerCase().endsWith(".jpg"));
  const src = {};
  for (const f of files) {
    const p = path.join(dir, f);
    let m;
    if ((m = f.match(/-hero-(\d+)x(\d+)@(\d)x\.jpg$/i))) src[`hero-${m[1]}`] = p;
    else if (/-3840x2160\.jpg$/i.test(f)) src["hero-4k"] = p;
    else if (/-desk-1280x720@2x\.jpg$/i.test(f)) src.desk = p;
    else if (/-tour-1280x720@2x\.jpg$/i.test(f)) src.tour = p;
    else if (/-strip-300x96@2x\.jpg$/i.test(f)) src.strip = p;
    else if (/-desk-phone-358x520@2x\.jpg$/i.test(f)) src.deskphone = p;
    else if (/-5120x2880\.jpg$/i.test(f)) src.master = p;
  }
  if (!src["hero-1440"] || !src.master) throw new Error(`${name}: no hero 1440 crop or 16:9 master in ${dir}`);
  return src;
}

const fresh = (out, src) => !FORCE && !ONLY && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs;

async function encode(src, outBase, resize, hero = false) {
  const jobs = [];
  const formats = hero ? [["avif", heroAvif(resize.width)], ["jpg", HERO_JPEG]] : [["avif", AVIF], ["webp", WEBP]];
  for (const [ext, opts] of formats) {
    const out = `${outBase}.${ext}`;
    if (fresh(out, src)) continue;
    const img = sharp(src).resize(resize).toColourspace("srgb");
    jobs.push((ext === "avif" ? img.avif(opts) : ext === "jpg" ? img.jpeg(opts) : img.webp(opts)).toFile(out));
  }
  await Promise.all(jobs);
}

const kb = (f) => Math.round(fs.statSync(f).size / 102.4) / 10;

/** Average colour and a tiny blurred placeholder (data URL) of an image. */
async function looks(src, w, h) {
  const { dominant, channels } = await sharp(src).stats();
  void dominant;
  const avg = channels.slice(0, 3).map((c) => Math.round(c.mean));
  const color = "#" + avg.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  const blur = await sharp(src).resize(w, h, { fit: "cover" }).webp({ quality: 50 }).toBuffer();
  return { color, blur: `data:image/webp;base64,${blur.toString("base64")}` };
}

async function build(id, dir, src) {
  const out = path.join(OUT, dir);
  fs.mkdirSync(out, { recursive: true });
  const entry = { dir: `/wallpapers/${dir}`, v: "", hero: {} };
  for (const [use, widths] of Object.entries(LADDER)) {
    const file = use === "wall" ? src.master : src[use];
    if (!file) continue;
    const meta = await sharp(file).metadata();
    const ws = widths.filter((w) => w <= meta.width);
    for (const w of ws) await encode(file, path.join(out, `${use}-${w}`), { width: w, kernel: "lanczos3" }, use.startsWith("hero-"));
    if (use.startsWith("hero-")) entry.hero[use.slice(5)] = ws;
    else entry[use === "deskphone" ? "deskPhone" : use] = ws;
  }
  await encode(src.master, path.join(out, "thumb"), { width: 480, height: 300, fit: "cover", kernel: "lanczos3" });
  await encode(src.master, path.join(out, "swatch"), { width: 192, height: 120, fit: "cover", kernel: "lanczos3" });
  Object.assign(entry, await looks(src["hero-1440"], 24, 15));
  if (src["hero-390"]) entry.phoneBlur = (await looks(src["hero-390"], 12, 31)).blur;
  // A version from the files' bytes: URLs carry it (?v=), so the files can be cached for a
  // year (next.config.ts) and a new pack still reaches every visitor.
  const hash = crypto.createHash("sha1");
  for (const f of fs.readdirSync(out).sort()) hash.update(f).update(fs.readFileSync(path.join(out, f)));
  entry.v = hash.digest("hex").slice(0, 8);
  const h = path.join(out, `hero-1440-1440`);
  console.log(`${id.padEnd(18)} hero 1440 at 1440: ${kb(`${h}.avif`)} KB avif, ${kb(`${h}.jpg`)} KB jpg; at 2880: ${fs.existsSync(`${out}/hero-1440-2880.avif`) ? kb(`${out}/hero-1440-2880.avif`) : "-"} KB avif`);
  return entry;
}

const walls = {};
if (!ONLY) for (const s of SCENES) walls[s] = await build(s, `scenes/${s}`, sourcesIn(path.join(PACK, "scenes", s), s));
if (!ONLY) for (const d of fs.readdirSync(path.join(PACK, "desktop")).sort()) {
  const dir = path.join(PACK, "desktop", d);
  if (fs.statSync(dir).isDirectory()) walls[d] = await build(d, `desktop/${d}`, sourcesIn(dir, d));
}
// Glass sunrise (round 14's Desktop painting), from the repo: 2880 x 1800 and the 780 x 2000 phone crop.
const GS = path.join(ROOT, "public/painted/hero");
walls["glass-sunrise"] = await build("glass-sunrise", "desktop/glass-sunrise", {
  "hero-1440": path.join(GS, "glass-sunrise.webp"),
  "hero-390": path.join(GS, "glass-sunrise-phone.webp"),
  master: path.join(GS, "glass-sunrise.webp"),
});
if (ONLY) {
  const was = fs.readFileSync(TS, "utf8");
  const line = `  "glass-sunrise": ${JSON.stringify(walls["glass-sunrise"])},`;
  fs.writeFileSync(TS, was.replace(/^ {2}"glass-sunrise": \{.*\},$/m, () => line));
  process.exit(0);
}

// A 1 x 1 AVIF, to ask the browser whether it decodes AVIF before choosing files in script.
const probe = await sharp({ create: { width: 1, height: 1, channels: 3, background: "#808080" } }).avif({ quality: 50 }).toBuffer();

let total = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : (total += fs.statSync(path.join(d, e.name)).size)));
walk(OUT);

const body = Object.entries(walls)
  .map(([id, e]) => `  ${JSON.stringify(id)}: ${JSON.stringify(e)},`)
  .join("\n");
fs.writeFileSync(
  TS,
  `/**
 * The wallpaper files the site serves (public/wallpapers/), by wallpaper: which widths
 * exist for each use, the average colour and a tiny blurred placeholder.
 * Generated by scripts/wallpapers-build.mjs from the owner's pack; run it again after
 * the pack changes. File names: <dir>/hero-<crop>-<width>.<avif|jpg>, desk-<width>.<avif|webp>,
 * deskphone-<width>, wall-<width>, thumb (480 x 300), swatch (192 x 120), each with ?v=<v>.
 */

export type WallFiles = {
  dir: string;
  /** A version from the files' bytes, added to every URL (?v=): the files are cached for a year. */
  v: string;
  /** Hero crops by viewport ("1440", "390", "1280", "1366", "1536", "1920", "2560", "4k"): widths. */
  hero: Partial<Record<"1440" | "390" | "1280" | "1366" | "1536" | "1920" | "2560" | "4k", number[]>>;
  /** Round 23: the JPEG fallback's widths where they differ from the AVIF's (scripts/wallpapers-r23.mjs). */
  heroJpg?: Partial<Record<"1440" | "390" | "1920", number[]>>;
  desk?: number[];
  deskPhone?: number[];
  /** Round 30: the Try it desk's own crop (1280 x 720@2x), from 640 wide. */
  tour?: number[];
  /** Round 30: the Set up step 3 strip (300 x 96@2x). */
  strip?: number[];
  /** The gallery's full size, from the 16:9 master. */
  wall: number[];
  color: string;
  blur: string;
  phoneBlur?: string;
};

export const WALL_FILES = {
${body}
} satisfies Record<string, WallFiles>;

export type WallId = keyof typeof WALL_FILES;

/** A 1 x 1 AVIF: decodes only where the browser supports AVIF. */
export const AVIF_PROBE = "data:image/avif;base64,${probe.toString("base64")}";
`,
);
console.log(`wrote ${path.relative(ROOT, TS)}; public/wallpapers holds ${(total / 1048576).toFixed(2)} MB`);
