#!/usr/bin/env node
/**
 * Wallpaper tone: light or dark, measured where the dock sits.
 *
 *   node scripts/wallpaper-tone.mjs            write src/lib/wallpaperTones.json
 *   node scripts/wallpaper-tone.mjs --print    print the table, write nothing
 *   node scripts/wallpaper-tone.mjs --scenes http://localhost:3313
 *        also measure each Scene's own (coded) wallpaper in a running build
 *        (Playwright, desktop canvas only) and update `wallTone`/`wallColor` in src/lib/scenes.ts
 *
 * For every image in public/painted/<category>/NN.webp and public/wallpapers/**
 * (the owner's files, when present) it reads the bottom centre strip, the area
 * behind the dock (x 18% to 82%, y 84% to 97% of the image, which covers the
 * dock's spot at 16:10, 16:9 and the phone crop), and the top centre area
 * behind the Island, pill and open card (x 30% to 70%, y 8% to 45%). From each it keeps the mean
 * WCAG relative luminance, the 10th and 90th percentiles, and the average
 * colour. Tone is "light" when the mean is over 0.195, where dark ink
 * (#1B1F1D) and the off-white (#F6F2EA) give the same contrast.
 *
 * The result is committed (src/lib/wallpaperTones.json), so nothing is measured
 * at runtime. Run it again after adding or replacing wallpaper files.
 * Uses sharp (installed with Next.js). Never writes to public/.
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/lib/wallpaperTones.json");
const SCENES_TS = path.join(ROOT, "src/lib/scenes.ts");
const IMAGE = /\.(avif|webp|jpe?g|png)$/i;
/** Mean luminance where both inks give equal contrast: (L + 0.05)^2 = (0.0137 + 0.05) * (0.885 + 0.05). */
const SPLIT = 0.195;

export const DOCK_STRIP = { x0: 0.18, x1: 0.82, y0: 0.84, y1: 0.97 };
export const TOP_STRIP = { x0: 0.3, x1: 0.7, y0: 0.08, y1: 0.45 };

const lin = (c) => {
  c /= 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("").toUpperCase();
const r3 = (v) => Math.round(v * 1000) / 1000;

/** Stats of an RGB(A) pixel buffer. */
export function stats(data, channels) {
  const Ls = [];
  let r = 0,
    g = 0,
    b = 0;
  for (let i = 0; i < data.length; i += channels) {
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    Ls.push(0.2126 * lin(data[i]) + 0.7152 * lin(data[i + 1]) + 0.0722 * lin(data[i + 2]));
  }
  const n = Ls.length;
  Ls.sort((a, z) => a - z);
  const mean = Ls.reduce((a, z) => a + z, 0) / n;
  return { lum: r3(mean), p10: r3(Ls[Math.floor(n * 0.1)]), p90: r3(Ls[Math.floor(n * 0.9)]), color: hex(r / n, g / n, b / n) };
}

async function region(file, s) {
  const meta = await sharp(file).metadata();
  const W = meta.width,
    H = meta.height;
  const left = Math.round(W * s.x0),
    top = Math.round(H * s.y0);
  const width = Math.round(W * (s.x1 - s.x0)),
    height = Math.round(H * (s.y1 - s.y0));
  const { data, info } = await sharp(file).extract({ left, top, width, height }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return stats(data, info.channels);
}

const toneOf = (lum) => (lum > SPLIT ? "light" : "dark");

/** The ink for a tone: dark ink #1B1F1D on light, off-white #F6F2EA on dark (relative luminance). */
const INK_L = { light: 0.0137, dark: 0.885 };
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

/**
 * How much tint the glass over this strip needs so its ink holds AA: from the
 * contrast between the ink and a "busy" reading of the strip (halfway between
 * its mean and the 10% of pixels nearest the ink: highlights under light ink,
 * shadows under dark ink). "far": clear glass is enough; "near": the most tint.
 */
function veilOf(s, tone = toneOf(s.lum)) {
  const worst = tone === "dark" ? s.p90 : s.p10;
  const c = contrast(INK_L[tone], (s.lum + worst) / 2);
  return c >= 9 ? "far" : c >= 6 ? "mid" : "near";
}
const VEIL_ORDER = ["far", "mid", "near"];
const worseVeil = (a, b) => (VEIL_ORDER.indexOf(a) > VEIL_ORDER.indexOf(b) ? a : b);

function walk(dir, out = []) {
  let names = [];
  try {
    names = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return out;
  }
  for (const d of names) {
    const p = path.join(dir, d.name);
    if (d.isDirectory()) walk(p, out);
    else if (IMAGE.test(d.name) && !/-thumb\.[a-z]+$/i.test(d.name)) out.push(p);
  }
  return out;
}

async function measureFiles() {
  const files = [...walk(path.join(ROOT, "public/painted")), ...walk(path.join(ROOT, "public/wallpapers"))].sort();
  const out = {};
  for (const f of files) {
    const key = "/" + path.relative(path.join(ROOT, "public"), f).split(path.sep).join("/");
    const dock = await region(f, DOCK_STRIP);
    const top = await region(f, TOP_STRIP);
    out[key] = { tone: toneOf(dock.lum), veil: veilOf(dock), ...dock, top: { tone: toneOf(top.lum), veil: veilOf(top), ...top } };
  }
  return out;
}

/** Each Scene's coded wallpaper, read off the desktop canvas of a running build (everything above it hidden). */
async function measureScenes(base) {
  // Playwright is not a project dependency: use whichever is installed (CommonJS resolution, so NODE_PATH counts).
  const { chromium } = createRequire(import.meta.url)("playwright");
  const src = fs.readFileSync(SCENES_TS, "utf8");
  // [id, Alt key] for each Scene and the desktop (Alt + 0).
  const ids = [...src.matchAll(/id: "([a-z]+)",\s+name: "[^"]+",\s+key: (\d+),/g)].map((m) => [m[1], m[2]]);
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  const out = {};
  for (const gl of [true, false]) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`${base}/${gl ? "" : "?nogl=1"}`, { waitUntil: "networkidle" });
    await page.waitForTimeout(1500);
    for (const [id, key] of ids) {
      await page.keyboard.down("Alt");
      await page.keyboard.press(`Digit${key}`);
      await page.keyboard.up("Alt");
      await page.waitForTimeout(1200);
      // Only the wallpaper: hide the dock, the nav and everything on the desktop above
      // its first three layers (the Scene's wallpaper, a picked one, the WebGL canvas).
      const box = await page.evaluate(() => {
        const d = document.querySelector(".desktop");
        const st = document.createElement("style");
        st.id = "tone-probe";
        st.textContent = `.kdock,.topnav,.desktop > :nth-child(n+4){visibility:hidden!important}`;
        document.head.append(st);
        const r = d.getBoundingClientRect();
        return { x: r.left, y: r.top, w: r.width, h: r.height };
      });
      await page.waitForTimeout(300);
      const read = async (s) => {
        const shot = await page.screenshot({ clip: { x: box.x + box.w * s.x0, y: box.y + box.h * s.y0, width: box.w * (s.x1 - s.x0), height: box.h * (s.y1 - s.y0) } });
        const { data, info } = await sharp(shot).removeAlpha().raw().toBuffer({ resolveWithObject: true });
        return stats(data, info.channels);
      };
      const dock = await read(DOCK_STRIP);
      const top = await read(TOP_STRIP);
      await page.evaluate(() => document.getElementById("tone-probe")?.remove());
      const r = (out[id] ??= { reads: [] });
      r.reads.push({ gl, dock, top });
    }
    await page.close();
  }
  await browser.close();
  // WebGL and the CSS fallback draw the same wallpaper; keep their average (both are printed).
  for (const r of Object.values(out)) {
    const avg = (k) => r3(r.reads.reduce((a, x) => a + x[k].lum, 0) / r.reads.length);
    const lum = avg("dock"),
      top = avg("top");
    // The tint level the worse of the two renders needs.
    const veil = r.reads.map((x) => veilOf(x.dock, toneOf(lum))).reduce(worseVeil);
    const topVeil = r.reads.map((x) => veilOf(x.top, toneOf(top))).reduce(worseVeil);
    Object.assign(r, { lum, color: r.reads[0].dock.color, top, veil, topVeil });
  }
  return out;
}

function patchScenes(scenes) {
  let src = fs.readFileSync(SCENES_TS, "utf8");
  for (const [id, s] of Object.entries(scenes)) {
    const re = new RegExp(`(id: "${id}",[\\s\\S]*?wallTone: )"[a-z]+"(,\\s*wallColor: )"#[0-9A-F]{6}"(,\\s*wallVeil: )"[a-z]+"(,\\s*topVeil: )"[a-z]+"`);
    if (!re.test(src)) {
      console.warn(`scenes.ts: no wallTone/wallColor/wallVeil/topVeil for ${id}, add them by hand: ${toneOf(s.lum)} ${s.color} ${s.veil} ${s.topVeil}`);
      continue;
    }
    src = src.replace(re, `$1"${toneOf(s.lum)}"$2"${s.color}"$3"${s.veil}"$4"${s.topVeil}"`);
  }
  fs.writeFileSync(SCENES_TS, src);
}

const args = process.argv.slice(2);
const files = await measureFiles();
for (const [k, v] of Object.entries(files)) {
  console.log(`${k.padEnd(34)} ${v.tone.padEnd(5)} ${v.veil.padEnd(4)} lum ${v.lum.toFixed(3)} (p10 ${v.p10.toFixed(3)}, p90 ${v.p90.toFixed(3)}) ${v.color}  top ${v.top.tone} ${v.top.veil} ${v.top.lum.toFixed(3)}`);
}
if (!args.includes("--print")) {
  fs.writeFileSync(OUT, JSON.stringify(files, null, 1) + "\n");
  console.log(`wrote ${path.relative(ROOT, OUT)} (${Object.keys(files).length} wallpapers)`);
}
const si = args.indexOf("--scenes");
if (si >= 0) {
  const scenes = await measureScenes(args[si + 1] || "http://localhost:3313");
  for (const [id, s] of Object.entries(scenes)) {
    const by = s.reads.map((x) => `${x.gl ? "webgl" : "css"} ${x.dock.lum.toFixed(3)}`).join(", ");
    console.log(`scene ${id.padEnd(8)} ${toneOf(s.lum).padEnd(5)} ${s.veil.padEnd(4)} lum ${s.lum.toFixed(3)} (${by}) ${s.color}  top ${toneOf(s.top)} ${s.topVeil} ${s.top.toFixed(3)}`);
  }
  if (!args.includes("--print")) patchScenes(scenes);
}
