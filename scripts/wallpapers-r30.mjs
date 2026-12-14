#!/usr/bin/env node
/**
 * Round 30 and 30b: the Design chat's re-cut crops (design/wallpapers-round-30, each folder's
 * README lists every file and where it goes).
 *
 *   node scripts/wallpapers-r30.mjs [--force]
 *
 * Nothing in the pack is run; only its JPEGs are read. Encoded as scripts/wallpapers-build.mjs
 * does (hero crops: 10-bit 4:4:4 AVIF with a JPEG fallback; everything else AVIF with a WebP
 * fallback), into the Scene 01 folders (public/wallpapers/scenes/<scene>/) and Violet nebula's:
 *
 *   hero-1440-<w>   Focus, replaced (768 1280 1440 1920 2560 2880)
 *   hero-1280-<w>   Focus, new: the 768 to 1279 band, square (768 1024 1280 1920 2560)
 *   desk-<w>        Game, Stream and Code, replaced (640 1280 1920 2560): Seven moods and every desk mock
 *   tour-<w>        all seven, new: the Try it desk from 640 wide (640 1280 1920 2560)
 *   strip-<w>       all seven, new: Set up step 3 (300 600)
 *   deskphone-<w>   Stream and Night replaced (358 716); Violet nebula new (358 716 1074)
 *
 * Round 32b (design/wallpapers-round-32b): the short desktop hero, 1536 x 832, for 1280 to 1599
 * wide at 17:10 and wider, for the seven Scenes and the Four petals pair (desktop/<name>/):
 *
 *   hero-1536-<w>   new (1280 1536 1920 2560 3072)
 *
 * Then it merges those widths into src/lib/wallFiles.ts (every other field is kept), with a new
 * version (?v=) from the folder's bytes and, for Focus, the colour and placeholder from the new
 * hero 1440. Afterwards run scripts/wallpaper-tone.mjs and scripts/wallpaper-luma-fine.mjs.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PACK = path.join(ROOT, "design/wallpapers-round-30");
const OUT = path.join(ROOT, "public/wallpapers");
const FILES_TS = path.join(ROOT, "src/lib/wallFiles.ts");
const FORCE = process.argv.includes("--force");

const AVIF = { quality: 60, effort: 4, chromaSubsampling: "4:2:0" };
const WEBP = { quality: 85, effort: 5, smartSubsample: true };
const heroAvif = (w) => ({ quality: w > 1920 ? 84 : 88, effort: 6, chromaSubsampling: "4:4:4", bitdepth: 10 });
const HERO_JPEG = { quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" };

const PIECE = { focus: "Focus - 01 - Sage stones", game: "Game - 01 - Red blades", stream: "Stream - 01 - Lime discs", chill: "Chill - 01 - Apricot glass", night: "Night - 01 - Amber crescent", code: "Code - 01 - Glass cubes", create: "Create - 01 - Blush loop" };
const SCENES = Object.keys(PIECE);
const r30 = (dir, name) => path.join(PACK, "round-30", dir, `${name}.jpg`);
const r30b = (dir, name) => path.join(PACK, "round-30b", dir, `${name}.jpg`);
const r32b = (name) => path.join(ROOT, "design/wallpapers-round-32b", "hero short", `${name} - hero short.jpg`);
const SHORT = [1280, 1536, 1920, 2560, 3072];

/** [wallpaper id, folder, use, source, widths, hero?] */
const JOBS = [
  ["focus", "focus", "hero-1440", r30("hero 1440", `${PIECE.focus} - hero 1440`), [768, 1280, 1440, 1920, 2560, 2880], true],
  ["focus", "focus", "hero-1280", r30b("hero 1280", `${PIECE.focus} - hero 1280`), [768, 1024, 1280, 1920, 2560], true],
  ...["game", "stream", "code"].map((s) => [s, s, "desk", r30("desk", `${PIECE[s]} - desk`), [640, 1280, 1920, 2560]]),
  ...SCENES.map((s) => [s, s, "tour", r30("try it desk", `${PIECE[s]} - try it desk`), [640, 1280, 1920, 2560]]),
  ...SCENES.map((s) => [s, s, "strip", r30("set up strip", `${PIECE[s]} - set up strip`), [300, 600]]),
  ...["stream", "night"].map((s) => [s, s, "deskphone", r30b("desk phone", `${PIECE[s]} - desk phone`), [358, 716]]),
  ["code-violet-nebula", "code-violet-nebula", "deskphone", r30("desk phone", "Code - 04 - Violet nebula - desk phone"), [358, 716, 1074]],
  ...SCENES.map((s) => [s, s, "hero-1536", r32b(PIECE[s]), SHORT, true]),
  ["four-petals-light", "../desktop/four-petals-light", "hero-1536", r32b("Desktop - 01 - Four petals"), SHORT, true],
  ["four-petals-dark", "../desktop/four-petals-dark", "hero-1536", r32b("Desktop - 02 - Four petals at night"), SHORT, true],
];

const fresh = (out, src) => !FORCE && fs.existsSync(out) && fs.statSync(out).mtimeMs >= fs.statSync(src).mtimeMs;

async function encode(src, outBase, width, hero) {
  const formats = hero ? [["avif", heroAvif(width)], ["jpg", HERO_JPEG]] : [["avif", AVIF], ["webp", WEBP]];
  await Promise.all(
    formats.map(([ext, opts]) => {
      const out = `${outBase}.${ext}`;
      if (fresh(out, src)) return null;
      const img = sharp(src).resize({ width, kernel: "lanczos3" }).toColourspace("srgb");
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

// wallFiles.ts: one entry per line, `  "<id>": {json},`.
const ts = fs.readFileSync(FILES_TS, "utf8");
const entryRe = (id) => new RegExp(`^  ${JSON.stringify(id).replace(/[-]/g, "\\-")}: (\\{.*\\}),$`, "m");
const entries = {};
const entry = (id) => (entries[id] ??= JSON.parse(ts.match(entryRe(id))[1]));

for (const [id, dir, use, src, widths, hero] of JOBS) {
  if (!fs.existsSync(src)) throw new Error(`missing ${path.relative(ROOT, src)}`);
  const { width } = await sharp(src).metadata();
  const ws = widths.filter((w) => w <= width);
  const out = path.join(OUT, "scenes", dir);
  for (const w of ws) await encode(src, path.join(out, `${use}-${w}`), w, hero);
  const e = entry(id);
  if (use.startsWith("hero-")) {
    e.hero[use.slice(5)] = ws;
    if (e.heroJpg) delete e.heroJpg[use.slice(5)];
  } else e[use === "deskphone" ? "deskPhone" : use] = ws;
  if (id === "focus" && use === "hero-1440") Object.assign(e, await looks(src, 24, 15));
  console.log(`${id.padEnd(20)} ${use.padEnd(10)} ${ws.join(" ")}`);
}

let next = ts;
for (const [id, e] of Object.entries(entries)) {
  const hash = crypto.createHash("sha1");
  const dir = path.join(ROOT, "public", e.dir);
  for (const f of fs.readdirSync(dir).sort()) hash.update(f).update(fs.readFileSync(path.join(dir, f)));
  e.v = hash.digest("hex").slice(0, 8);
  next = next.replace(entryRe(id), `  ${JSON.stringify(id)}: ${JSON.stringify(e)},`);
}
fs.writeFileSync(FILES_TS, next);
console.log(`merged ${Object.keys(entries).length} entries into ${path.relative(ROOT, FILES_TS)}`);
