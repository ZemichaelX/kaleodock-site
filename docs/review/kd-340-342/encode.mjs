// Encodes a re-cut hero crop as scripts/wallpapers-r30.mjs does and writes its version (and phone placeholder) to wallFiles.ts.
// Run: node encode.mjs <png> <scene or wallpaper id> <hero-390|hero-1280|hero-1536> <widths, comma separated>; then node scripts/wallpaper-luma-fine.mjs
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const sharp = createRequire(path.join(ROOT, "package.json"))("sharp");
const [src, scene, use, widthsS] = process.argv.slice(2);
const heroAvif = (w) => ({ quality: w > 1920 ? 84 : 88, effort: 6, chromaSubsampling: "4:4:4", bitdepth: 10 });
const HERO_JPEG = { quality: 90, mozjpeg: true, chromaSubsampling: "4:4:4" };
// KD-391: the folder from wallFiles.ts (a Scene's under scenes/, the Desktop's under desktop/).
const OUT = path.join(ROOT, "public", JSON.parse(fs.readFileSync(path.join(ROOT, "src/lib/wallFiles.ts"), "utf8").match(new RegExp(`^  "${scene}": (\\{.*\\}),$`, "m"))[1]).dir);
for (const w of widthsS.split(",").map(Number)) {
  const base = path.join(OUT, `${use}-${w}`);
  await sharp(src).resize({ width: w, kernel: "lanczos3" }).toColourspace("srgb").avif(heroAvif(w)).toFile(base + ".avif");
  await sharp(src).resize({ width: w, kernel: "lanczos3" }).toColourspace("srgb").jpeg(HERO_JPEG).toFile(base + ".jpg");
}
const FILES_TS = path.join(ROOT, "src/lib/wallFiles.ts");
const ts = fs.readFileSync(FILES_TS, "utf8");
const re = new RegExp(`^  "${scene}": (\\{.*\\}),$`, "m");
const e = JSON.parse(ts.match(re)[1]);
const hash = crypto.createHash("sha1");
const dir = path.join(ROOT, "public", e.dir);
for (const f of fs.readdirSync(dir).sort()) hash.update(f).update(fs.readFileSync(path.join(dir, f)));
e.v = hash.digest("hex").slice(0, 8);
if (use === "hero-390") {
  const blur = await sharp(src).resize(12, 31, { fit: "cover" }).webp({ quality: 50 }).toBuffer();
  e.phoneBlur = `data:image/webp;base64,${blur.toString("base64")}`;
}
fs.writeFileSync(FILES_TS, ts.replace(re, `  "${scene}": ${JSON.stringify(e)},`));
console.log(scene, use, "v", e.v);
