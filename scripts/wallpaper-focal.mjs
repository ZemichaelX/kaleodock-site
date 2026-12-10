#!/usr/bin/env node
/**
 * Wallpaper focal points: where each wallpaper's subject sits, for the dock's
 * Wallpaper tile (round 25, owner: "focal crop on the wallpaper's subject").
 *
 *   node scripts/wallpaper-focal.mjs           write src/lib/wallpaperFocal.json
 *   node scripts/wallpaper-focal.mjs --print   print the table, write nothing
 *
 * The tile is 32 x 22 px. A whole 16:10 wallpaper at that size is a smear of
 * colour, so the tile shows a closer crop (src/lib/wallFocal.ts, TILE_ZOOM) placed
 * on the subject: the petals, the planet, the lamp, not an empty sky.
 *
 * For each wallpaper's thumbnail (public/wallpapers/** /thumb.webp and
 * public/painted/<set>/NN-thumb.webp) it reads a 96 x 60 copy and scores each
 * pixel by how much it stands out: its colour distance from the image's median
 * colour (what differs from the background), plus its local contrast (edges and
 * detail). The focal point is the score-weighted centre of the top 12% of
 * pixels, so a single bright speck can't pull it. It's clamped to 0.2 to 0.8 so
 * the crop never lands on a border.
 *
 * Committed (src/lib/wallpaperFocal.json); nothing is measured at runtime. Run it
 * again after adding or replacing wallpaper files. Uses sharp (installed with
 * Next.js). Never writes to public/.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/lib/wallpaperFocal.json");
const W = 96;
const H = 60;

function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (e.name === "thumb.webp" || /-thumb\.webp$/.test(e.name)) out.push(p);
  }
  return out;
}

/** "/wallpapers/desktop/four-petals-light" and "/painted/chill/03": the key the site looks up (wallFocal.ts, focalKey). */
function keyOf(file) {
  const rel = "/" + path.relative(path.join(ROOT, "public"), file).split(path.sep).join("/");
  return rel.replace(/\/thumb\.webp$/, "").replace(/-thumb\.webp$/, "");
}

const clamp = (v) => Math.min(0.8, Math.max(0.2, v));
const median = (a) => {
  const s = Float64Array.from(a).sort();
  return s[s.length >> 1];
};

async function focal(file) {
  const { data } = await sharp(file).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const n = W * H;
  const r = new Float64Array(n), g = new Float64Array(n), b = new Float64Array(n), l = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    r[i] = data[i * 3];
    g[i] = data[i * 3 + 1];
    b[i] = data[i * 3 + 2];
    l[i] = 0.2126 * r[i] + 0.7152 * g[i] + 0.0722 * b[i];
  }
  const mr = median(r), mg = median(g), mb = median(b);
  const score = new Float64Array(n);
  for (let y = 1; y < H - 1; y++) {
    for (let x = 1; x < W - 1; x++) {
      const i = y * W + x;
      const gx = l[i + 1] - l[i - 1];
      const gy = l[i + W] - l[i - W];
      const edge = Math.hypot(gx, gy);
      const dist = Math.hypot(r[i] - mr, g[i] - mg, b[i] - mb);
      score[i] = dist + 1.5 * edge;
    }
  }
  const cut = Float64Array.from(score).sort()[Math.floor(n * 0.88)];
  let sx = 0, sy = 0, sw = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const s = score[y * W + x];
      if (s < cut || s <= 0) continue;
      sx += s * (x + 0.5);
      sy += s * (y + 0.5);
      sw += s;
    }
  }
  if (!sw) return [0.5, 0.5];
  return [clamp(sx / sw / W), clamp(sy / sw / H)].map((v) => Math.round(v * 100) / 100);
}

const files = [...walk(path.join(ROOT, "public/wallpapers")), ...walk(path.join(ROOT, "public/painted"))].sort();
const table = {};
for (const f of files) table[keyOf(f)] = await focal(f);

if (process.argv.includes("--print")) {
  for (const [k, v] of Object.entries(table)) console.log(k.padEnd(52), v.join("  "));
} else {
  fs.writeFileSync(OUT, JSON.stringify(table, null, 0).replace(/\],"/g, '],\n"') + "\n");
  console.log(`wrote ${Object.keys(table).length} focal points to ${path.relative(ROOT, OUT)}`);
}
