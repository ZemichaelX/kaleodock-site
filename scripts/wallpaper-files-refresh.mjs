/**
 * Wallpaper files refreshed in place: v, color, blur and phoneBlur in src/lib/wallFiles.ts for
 * wallpapers whose files were replaced under the same names (the light set, 25 Dec), when the
 * owner's sources that scripts/wallpapers-build.mjs reads are not in the repo.
 *
 *   node scripts/wallpaper-files-refresh.mjs focus game stream chill night code create
 *   node scripts/wallpaper-files-refresh.mjs --print focus      print, write nothing
 *
 * The same sums as wallpapers-build.mjs: v is the first 8 hex of a sha1 over every file in the
 * folder (name, then bytes, sorted by name), so a visitor's year-long cache gets the new files;
 * color is the average of the hero's 1440 crop (from its largest file here, hero-1440-2880) and
 * blur a 24 x 15 WebP of it; phoneBlur a 12 x 31 WebP of the phone crop (hero-390-780).
 * Uses sharp (installed with Next.js). Never writes to public/.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const FILE = path.join(ROOT, "src/lib/wallFiles.ts");
const args = process.argv.slice(2);
const print = args.includes("--print");
const ids = args.filter((a) => !a.startsWith("--"));
if (!ids.length) {
  console.error("Name the wallpapers to refresh, e.g. focus game.");
  process.exit(1);
}

async function looks(src, w, h) {
  // An 8-bit sRGB copy first: these AVIFs decode at 10 or 12 bits, and stats() would average
  // those values, not 0 to 255.
  const eight = await sharp(src).toColourspace("srgb").removeAlpha().png({ compressionLevel: 0 }).toBuffer();
  const { channels } = await sharp(eight).stats();
  const avg = channels.slice(0, 3).map((c) => Math.round(c.mean));
  const color = "#" + avg.map((v) => v.toString(16).padStart(2, "0")).join("").toUpperCase();
  const blur = await sharp(src).resize(w, h, { fit: "cover" }).webp({ quality: 50 }).toBuffer();
  return { color, blur: `data:image/webp;base64,${blur.toString("base64")}` };
}

let text = fs.readFileSync(FILE, "utf8");
for (const id of ids) {
  const line = new RegExp(`^  ${JSON.stringify(id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}: (\\{.*\\}),$`, "m");
  const m = line.exec(text);
  if (!m) throw new Error(`${id}: no line for it in wallFiles.ts`);
  const entry = JSON.parse(m[1]);
  const dir = path.join(ROOT, "public", entry.dir);
  const pick = (...names) => names.map((n) => path.join(dir, n)).find((f) => fs.existsSync(f));
  const hero = pick("hero-1440-2880.avif", "hero-1440-2880.jpg", "hero-1440-1440.jpg");
  const phone = pick("hero-390-780.avif", "hero-390-780.jpg");
  if (!hero) throw new Error(`${id}: no hero 1440 file in ${entry.dir}`);
  const hash = crypto.createHash("sha1");
  for (const f of fs.readdirSync(dir).sort()) hash.update(f).update(fs.readFileSync(path.join(dir, f)));
  const before = { v: entry.v, color: entry.color };
  Object.assign(entry, await looks(hero, 24, 15));
  if (phone) entry.phoneBlur = (await looks(phone, 12, 31)).blur;
  entry.v = hash.digest("hex").slice(0, 8);
  console.log(`${id.padEnd(8)} v ${before.v} -> ${entry.v}, color ${before.color} -> ${entry.color}`);
  text = text.replace(m[0], `  ${JSON.stringify(id)}: ${JSON.stringify(entry)},`);
}
if (!print) fs.writeFileSync(FILE, text);
