#!/usr/bin/env node
/**
 * Round 25c (owner): "UI never sits on the wallpaper's sculpture. Re-crop per viewport, don't
 * move the UI." Most places re-crop in CSS (src/lib/wallCrop.ts, wallCrop.css). The home hero
 * can't: its WebGL glass draws the same file as a plain centred cover, so where its crop puts
 * the subject under the hero's UI, the crop file itself is cut again here, from the pack.
 *
 *   node scripts/wallpaper-recrop.mjs <pack dir>
 *
 * RECROP below lists each re-cut: the wallpaper, the hero crop, and how far (in the crop's own
 * pixels) its picture moves down. The calm band above the subject (a plain wall, no detail) is
 * stretched by that much and the same height leaves at the bottom (the floor, under the dock),
 * so nothing in the subject is scaled. The ladder and encoder settings are wallpapers-build.mjs's.
 * Then the wallpaper's version (?v=) and phone placeholder are written to src/lib/wallFiles.ts.
 * Run it after wallpapers-build.mjs or wallpapers-r23.mjs, then scripts/wallpaper-luma-fine.mjs.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public/wallpapers");
const TS = path.join(ROOT, "src/lib/wallFiles.ts");
const PACK = process.argv[2];
if (!PACK || !fs.existsSync(path.join(PACK, "scenes"))) {
  console.error("usage: node scripts/wallpaper-recrop.mjs <pack dir>  (the folder with scenes/ and desktop/)");
  process.exit(1);
}

/**
 * Focus, phones (Sage stones, 780 x 2000): the stones' top sat under the Glass switcher (49% of
 * it at 390 x 844). Down 112 px (56 CSS px) they sit right of the clock, between the switcher
 * and the dock. The band above them (rows 0 to 1200) is plain wall.
 */
const RECROP = [{ id: "focus", dir: "scenes/focus", src: "scenes/focus/focus-hero-390x1000@2x.jpg", crop: "390", down: 112, calm: 1200, widths: [390, 780] }];

const heroAvif = (w) => ({ quality: w > 1920 ? 84 : 88, effort: 6, chromaSubsampling: "4:4:4", bitdepth: 10 });
const HERO_JPEG = { quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" };

async function recut({ src, down, calm }) {
  const file = path.join(PACK, src);
  const { width, height } = await sharp(file).metadata();
  const top = await sharp(file).extract({ left: 0, top: 0, width, height: calm }).resize(width, calm + down, { fit: "fill", kernel: "lanczos3" }).toBuffer();
  const rest = await sharp(file).extract({ left: 0, top: calm, width, height: height - calm - down }).toBuffer();
  return sharp({ create: { width, height, channels: 3, background: "#000" } })
    .composite([
      { input: top, left: 0, top: 0 },
      { input: rest, left: 0, top: calm + down },
    ])
    .jpeg({ quality: 98, chromaSubsampling: "4:4:4" })
    .toBuffer();
}

let ts = fs.readFileSync(TS, "utf8");
for (const r of RECROP) {
  const out = path.join(OUT, r.dir);
  const buf = await recut(r);
  for (const w of r.widths) {
    const base = path.join(out, `hero-${r.crop}-${w}`);
    await sharp(buf).resize({ width: w, kernel: "lanczos3" }).toColourspace("srgb").avif(heroAvif(w)).toFile(`${base}.avif`);
    await sharp(buf).resize({ width: w, kernel: "lanczos3" }).toColourspace("srgb").jpeg(HERO_JPEG).toFile(`${base}.jpg`);
  }
  // The version from the files' bytes, as wallpapers-build.mjs makes it.
  const hash = crypto.createHash("sha1");
  for (const f of fs.readdirSync(out).sort()) hash.update(f).update(fs.readFileSync(path.join(out, f)));
  const v = hash.digest("hex").slice(0, 8);
  const blur = await sharp(buf).resize(12, 31, { fit: "cover" }).webp({ quality: 50 }).toBuffer();
  const line = new RegExp(`^(  ${JSON.stringify(r.id)}: )(\\{.*\\}),$`, "m");
  const m = ts.match(line);
  if (!m) throw new Error(`${r.id}: no entry in wallFiles.ts`);
  const entry = JSON.parse(m[2]);
  entry.v = v;
  if (r.crop === "390") entry.phoneBlur = `data:image/webp;base64,${blur.toString("base64")}`;
  ts = ts.replace(line, `$1${JSON.stringify(entry)},`);
  console.log(`${r.id} hero ${r.crop}: down ${r.down} px, v ${v}`);
}
fs.writeFileSync(TS, ts);
