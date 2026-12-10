#!/usr/bin/env node
/**
 * Round 23: the owner's site pack (design/wallpapers-round-23, its README lists every file).
 *
 *   node scripts/wallpapers-r23.mjs [--force]
 *
 * Nothing in the pack is run; its images are read or copied. For each of the 21 new Scene
 * pieces (02 to 04 per Scene) it writes public/wallpapers/scenes/<scene>-<slug>/, and for the
 * seven Scene 01 pieces it adds the hero 1920 crop to their round 17 folders
 * (public/wallpapers/scenes/<scene>/).
 *
 * The heroes are the pack's own files, one per crop, as the README says to serve them: its AVIF
 * (10-bit, 4:4:4) copied as it is, and a JPEG fallback re-encoded from its JPEG at 1x (phones
 * 2x), mozjpeg q86 4:4:4: full-size JPEGs would add about 50 MB for browsers that never ask
 * for them (wallFiles.ts heroJpg says which widths exist). The
 * pack's AVIFs are small (2880 wide at about 170 KB on average), so one width per crop is
 * enough: the browser scales it.
 *
 *   hero-1440-2880  "hero 1440" (2880 x 1800), 768 to 1599 wide
 *   hero-390-780    "hero 390"  (780 x 2000), below 768
 *   hero-1920-3840  "hero 1920" (3840 x 2160), from 1600 wide
 *   wall-<w>       from "hero 1920" (16:9):       1280 1920 2560                     AVIF + WebP (the gallery's full size)
 *   thumb, swatch  from "hero 1920": 480 x 300 and 192 x 120 (16:10, cover)        AVIF + WebP
 *   desk-<w>       Violet nebula only (it is also the home widgets desk), from "hero 1920"
 *
 * The pack has no 5120 masters, so the gallery's full size comes from the hero 1920 crop
 * (3840 x 2160). Hero 1920 is used from 1600 wide (wallImages.ts).
 *
 * Then it merges the entries into src/lib/wallFiles.ts (the other entries are kept as they
 * are) and writes src/lib/wallpapersR23.ts: each new piece's id, Scene, number, name, tone and
 * alt text, from the README. Afterwards run scripts/wallpaper-tone.mjs and
 * scripts/wallpaper-luma-fine.mjs, as after scripts/wallpapers-build.mjs.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACK = path.join(ROOT, "design/wallpapers-round-23");
const OUT = path.join(ROOT, "public/wallpapers");
const FILES_TS = path.join(ROOT, "src/lib/wallFiles.ts");
const DATA_TS = path.join(ROOT, "src/lib/wallpapersR23.ts");
const FORCE = process.argv.includes("--force");

const AVIF = { quality: 60, effort: 4, chromaSubsampling: "4:2:0" };
const WEBP = { quality: 85, effort: 5, smartSubsample: true };
const HERO = { 1440: 2880, 390: 780, 1920: 3840 };
/** The JPEG fallback's width per crop: 1x (phones 2x). Every current browser takes the AVIF. */
const JPEG_W = { 1440: 1440, 390: 780, 1920: 1920 };
const FALLBACK_JPEG = { quality: 86, mozjpeg: true, chromaSubsampling: "4:4:4" };
const WALL = [1280, 1920, 2560];
const DESK = [640, 1280, 1920, 2560];
const DESK_TOO = new Set(["code-violet-nebula"]);

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const fresh = (out, src) => !FORCE && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs;

async function encode(src, outBase, resize, hero) {
  void hero;
  const formats = [["avif", AVIF], ["webp", WEBP]];
  await Promise.all(
    formats.map(([ext, opts]) => {
      const out = `${outBase}.${ext}`;
      if (fresh(out, src)) return null;
      const img = sharp(src).resize(resize).toColourspace("srgb");
      return (ext === "avif" ? img.avif(opts) : ext === "jpg" ? img.jpeg(opts) : img.webp(opts)).toFile(out);
    }),
  );
}

async function looks(src, w, h) {
  const { channels } = await sharp(src).stats();
  const color = "#" + channels.slice(0, 3).map((c) => Math.round(c.mean).toString(16).padStart(2, "0")).join("").toUpperCase();
  const blur = await sharp(src).resize(w, h, { fit: "cover" }).webp({ quality: 50 }).toBuffer();
  return { color, blur: `data:image/webp;base64,${blur.toString("base64")}` };
}

function version(dir) {
  const hash = crypto.createHash("sha1");
  for (const f of fs.readdirSync(dir).sort()) hash.update(f).update(fs.readFileSync(path.join(dir, f)));
  return hash.digest("hex").slice(0, 8);
}

const src = (crop, name, ext = "jpg") => path.join(PACK, `hero ${crop}`, `${name} - hero ${crop}.${ext}`);

/** One hero crop: the pack's AVIF as it is, and the JPEG fallback at full size. */
async function hero(crop, name, out) {
  const w = HERO[crop];
  const jw = JPEG_W[crop];
  const avif = path.join(out, `hero-${crop}-${w}.avif`);
  const jpg = path.join(out, `hero-${crop}-${jw}.jpg`);
  const meta = await sharp(src(crop, name)).metadata();
  if (meta.width !== w) throw new Error(`${name} hero ${crop}: ${meta.width} wide, expected ${w}`);
  if (!fresh(avif, src(crop, name, "avif"))) fs.copyFileSync(src(crop, name, "avif"), avif);
  if (!fresh(jpg, src(crop, name))) await sharp(src(crop, name)).resize({ width: jw, kernel: "lanczos3" }).toColourspace("srgb").jpeg(FALLBACK_JPEG).toFile(jpg);
  return [w];
}

/* ---------- The README's table: Scene, number, name, tone, alt ---------- */
const readme = fs.readFileSync(path.join(PACK, "README.md"), "utf8");
const rows = [...readme.matchAll(/^\| (\w+) - (\d\d) - ([^|]+?) \| (\w+) \| (\d\d) \| (Light|Dark) \| [^|]+\| ([^|]+?) \|$/gm)].map((m) => ({
  scene: m[1].toLowerCase(),
  no: m[2],
  name: m[3].trim(),
  tone: m[6].toLowerCase(),
  alt: m[7].trim(),
}));
const firsts = [...readme.matchAll(/^\| (\w+) - 01 - ([^|]+?) - hero 1920 \| (Light|Dark) \| ([^|]+?) \|$/gm)].map((m) => ({ scene: m[1].toLowerCase(), name: m[2].trim(), tone: m[3].toLowerCase(), alt: m[4].trim() }));
if (rows.length !== 21 || firsts.length !== 7) throw new Error(`README: expected 21 new pieces and 7 Scene 01 rows, read ${rows.length} and ${firsts.length}`);

/* ---------- Build ---------- */
const entries = {};
for (const r of rows) {
  const id = `${r.scene}-${slug(r.name)}`;
  const name = `${r.scene[0].toUpperCase()}${r.scene.slice(1)} - ${r.no} - ${r.name}`;
  const dir = `scenes/${id}`;
  const out = path.join(OUT, dir);
  fs.mkdirSync(out, { recursive: true });
  const entry = { dir: `/wallpapers/${dir}`, v: "", hero: {} };
  for (const crop of ["390", "1440", "1920"]) entry.hero[crop] = await hero(crop, name, out);
  entry.heroJpg = { 390: [JPEG_W[390]], 1440: [JPEG_W[1440]], 1920: [JPEG_W[1920]] };
  const wide = src("1920", name);
  if (DESK_TOO.has(id)) {
    for (const w of DESK) await encode(wide, path.join(out, `desk-${w}`), { width: w, kernel: "lanczos3" }, false);
    entry.desk = DESK;
  }
  for (const w of WALL) await encode(wide, path.join(out, `wall-${w}`), { width: w, kernel: "lanczos3" }, false);
  entry.wall = WALL;
  await encode(wide, path.join(out, "thumb"), { width: 480, height: 300, fit: "cover", kernel: "lanczos3" }, false);
  await encode(wide, path.join(out, "swatch"), { width: 192, height: 120, fit: "cover", kernel: "lanczos3" }, false);
  Object.assign(entry, await looks(src("1440", name), 24, 15));
  entry.phoneBlur = (await looks(src("390", name), 12, 31)).blur;
  entry.v = version(out);
  entries[id] = entry;
  const kb = (f) => Math.round(fs.statSync(path.join(out, f)).size / 1024);
  console.log(`${id.padEnd(26)} avif: 390 ${kb("hero-390-780.avif")} KB, 1440 ${kb("hero-1440-2880.avif")} KB, 1920 ${kb("hero-1920-3840.avif")} KB; jpg 1920 ${kb("hero-1920-1920.jpg")} KB`);
}

/* The seven Scene 01 pieces: their hero 1920 crop, into the round 17 folders. */
const sceneFirst = {};
for (const f of firsts) {
  const out = path.join(OUT, "scenes", f.scene);
  await hero("1920", `${f.scene[0].toUpperCase()}${f.scene.slice(1)} - 01 - ${f.name}`, out);
  sceneFirst[f.scene] = { v: version(out), alt: f.alt };
}

/* ---------- src/lib/wallFiles.ts: add the new entries, the 1920 crop and new versions ---------- */
let ts = fs.readFileSync(FILES_TS, "utf8");
for (const [scene, { v }] of Object.entries(sceneFirst)) {
  const re = new RegExp(`^  "${scene}": (\\{.*\\}),$`, "m");
  const m = ts.match(re);
  if (!m) throw new Error(`wallFiles.ts: no entry for ${scene}`);
  const e = JSON.parse(m[1]);
  e.v = v;
  e.hero = { ...e.hero, 1920: [HERO[1920]] };
  e.heroJpg = { ...e.heroJpg, 1920: [JPEG_W[1920]] };
  ts = ts.replace(re, `  ${JSON.stringify(scene)}: ${JSON.stringify(e)},`);
}
for (const [id, e] of Object.entries(entries)) {
  const line = `  ${JSON.stringify(id)}: ${JSON.stringify(e)},`;
  const re = new RegExp(`^  "${id}": \\{.*\\},$`, "m");
  ts = re.test(ts) ? ts.replace(re, line) : ts.replace(/^\} satisfies Record<string, WallFiles>;/m, `${line}\n} satisfies Record<string, WallFiles>;`);
}
fs.writeFileSync(FILES_TS, ts);

/* ---------- src/lib/wallpapersR23.ts: the pieces as the gallery lists them ---------- */
const data = rows.map((r) => ({ id: `${r.scene}-${slug(r.name)}`, scene: r.scene, no: r.no, name: r.name, slug: slug(r.name), look: r.tone, alt: r.alt }));
fs.writeFileSync(
  DATA_TS,
  `/**
 * Round 23: the owner's site pack (design/wallpapers-round-23/README.md), as the gallery lists it.
 * Generated by scripts/wallpapers-r23.mjs; the files are in wallFiles.ts.
 * Each Scene set is 01 (its studio glass piece), 02 to 04 (these), 05 (its waves, painted).
 */
import type { SceneId } from "./scenes";
import type { WallId } from "./wallFiles";

export type R23Piece = { id: WallId; scene: Exclude<SceneId, "desktop">; no: string; name: string; slug: string; look: "light" | "dark"; alt: string };

export const R23_PIECES: R23Piece[] = ${JSON.stringify(data, null, 2).replace(/"id": "([^"]+)"/g, '"id": "$1" as WallId').replace(/"scene": "([^"]+)"/g, '"scene": "$1" as const').replace(/"look": "([^"]+)"/g, '"look": "$1" as const')};

/** Alt text for each Scene's 01 piece (its studio glass sculpture), from the same README. */
export const SCENE_FIRST_ALT: Record<Exclude<SceneId, "desktop">, string> = ${JSON.stringify(Object.fromEntries(Object.entries(sceneFirst).map(([k, x]) => [k, x.alt])), null, 2)};
`,
);
let total = 0;
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : (total += fs.statSync(path.join(d, e.name)).size)));
walk(OUT);
console.log(`wrote ${path.relative(ROOT, FILES_TS)} and ${path.relative(ROOT, DATA_TS)}; public/wallpapers holds ${(total / 1048576).toFixed(1)} MB`);
