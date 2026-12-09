// Encode a wallpaper's hero 1440 crop at given width with several settings; write decoded PNGs and sizes.
import sharp from "sharp";
import fs from "node:fs";
const [,, src, width, outDir, ...variants] = process.argv;
fs.mkdirSync(outDir, { recursive: true });
const W = +width;
const ref = await sharp(src).resize({ width: W }).toColourspace("srgb").png().toBuffer();
fs.writeFileSync(`${outDir}/ref-${W}.png`, ref);
for (const v of variants) {
  const [fmt, q, s, bd] = v.split("/"); const eff = 6; const sub = s === "444" ? "4:4:4" : "4:2:0";
  const img = sharp(ref);
  const buf = fmt === "avif" ? await img.avif({ quality: +q, effort: +(eff || 4), chromaSubsampling: sub || "4:2:0", ...(bd ? { bitdepth: +bd } : {}) }).toBuffer() : await img.webp({ quality: +q, effort: 6, smartSubsample: true, ...(s === "nl" ? { nearLossless: true } : {}) }).toBuffer();
  fs.writeFileSync(`${outDir}/${v.replace(/\//g, "_")}-${W}.${fmt}`, buf);
  await sharp(buf).png().toFile(`${outDir}/${v.replace(/\//g, "_")}-${W}.png`);
  console.log(`${v} ${W}w ${(buf.length / 1024).toFixed(1)}KB`);
}
