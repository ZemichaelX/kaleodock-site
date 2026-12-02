"use client";

import { rng } from "@/components/hero/art";
import { whenIdle } from "@/lib/idle";

/**
 * The showcase wallpaper when there is no photo: a mountain lake in layered,
 * painted light, drawn once on a canvas in idle time, in small steps (each
 * well under a frame), then encoded off the main thread and shown as a
 * decoded image.
 *
 * Day and night share one geometry (same seeds), so the Scene switch reads as
 * the same place after dark.
 */

export type Time = "day" | "night";

const W = 1280;
const H = 800;
const LAKE = 0.665;

type Pal = {
  sky: [number, string][];
  glow: string;
  glowA: number;
  core: string;
  light: [number, number];
  lightR: number;
  cloud: string;
  cloudLow: string;
  cloudA: number;
  far: string;
  snow: string;
  shade: string;
  r1: string;
  r2: string;
  r3: string;
  tree: string;
  haze: string;
  lake: [string, string, string];
  glint: string;
  edge: string;
  near: string;
  vignette: number;
};

const PAL: Record<Time, Pal> = {
  // Late afternoon: warm haze, mauve ranges, the sun low over the peaks.
  day: {
    sky: [
      [0, "#3F6EA6"],
      [0.3, "#7EA4CC"],
      [0.58, "#D9B79E"],
      [0.8, "#F2C996"],
      [1, "#F9DDB0"],
    ],
    glow: "255,224,170",
    glowA: 0.9,
    core: "#FFF5DC",
    light: [0.7, 0.3],
    lightR: 0.016,
    cloud: "255,236,214",
    cloudLow: "214,150,140",
    cloudA: 0.6,
    far: "#B993A2",
    snow: "#F8E6D8",
    shade: "rgba(96,70,110,0.32)",
    r1: "#8E7898",
    r2: "#626283",
    r3: "#363F5A",
    tree: "#262D45",
    haze: "246,206,168",
    lake: ["#E6BD98", "#9E97B3", "#6E7A9C"],
    glint: "255,236,196",
    edge: "255,232,200",
    near: "#1C2236",
    vignette: 0.16,
  },
  night: {
    sky: [
      [0, "#04060D"],
      [0.38, "#0B1326"],
      [0.66, "#1A2644"],
      [0.86, "#2B3756"],
      [1, "#363C56"],
    ],
    glow: "214,222,240",
    glowA: 0.45,
    core: "#F5EBD2",
    light: [0.27, 0.15],
    lightR: 0.021,
    cloud: "70,84,116",
    cloudLow: "16,22,40",
    cloudA: 0.42,
    far: "#2E3B59",
    snow: "#8594B4",
    shade: "rgba(4,8,20,0.42)",
    r1: "#1F2A45",
    r2: "#151E35",
    r3: "#0D1424",
    tree: "#070C17",
    haze: "52,62,92",
    lake: ["#2A3452", "#151E36", "#0B1222"],
    glint: "236,226,200",
    edge: "120,132,170",
    near: "#04070D",
    vignette: 0.45,
  },
};

/* ---------- Geometry, shared by day and night ---------- */

/** A ridge line by midpoint displacement, resampled to n points. */
function ridge(r: () => number, n: number, base: number, rough: number, steps: number, keep = 0.56) {
  let pts = [base + (r() - 0.5) * rough, base + (r() - 0.5) * rough];
  let amp = rough;
  for (let s = 0; s < steps; s++) {
    const next: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) next.push(pts[i], (pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * amp);
    next.push(pts[pts.length - 1]);
    pts = next;
    amp *= keep;
  }
  return Array.from({ length: n }, (_, i) => {
    const f = (i / (n - 1)) * (pts.length - 1);
    const k = Math.floor(f);
    const t = f - k;
    return pts[k] * (1 - t) + (pts[Math.min(k + 1, pts.length - 1)] ?? pts[k]) * t;
  });
}

type Facet = number[];
type Geo = {
  far: number[];
  facets: Facet[];
  r1: number[];
  r2: number[];
  left: number[];
  right: number[];
  trees2: [number, number, number][];
  trees3: [number, number, number][];
  pines: [number, number, number][];
  clouds: [number, number, number, number][];
  stars: [number, number, number, number][];
  ripples: [number, number, number, number, number][];
  glints: [number, number, number][];
};

const N = 401;
const xAt = (i: number) => (i / (N - 1)) * W;

let geo: Geo | null = null;
function geometry(): Geo {
  if (geo) return geo;
  const lake = LAKE * H;
  // Peaks: a sharp range, pushed up in the middle so it has a summit.
  const raw = ridge(rng(11), N, H * 0.4, H * 0.3, 9, 0.6);
  const far = raw.map((y, i) => {
    const x = i / (N - 1);
    return y - Math.exp(-(((x - 0.42) / 0.16) ** 2)) * H * 0.07 + Math.exp(-(((x - 0.86) / 0.1) ** 2)) * H * 0.02;
  });
  // Faces turned from the light: from each peak down its shaded side to the next valley.
  const facets: Facet[] = [];
  for (let i = 1; i < N - 1; i++) {
    let top = true;
    for (let k = Math.max(0, i - 9); k <= Math.min(N - 1, i + 9) && top; k++) if (k !== i && far[k] <= far[i]) top = false;
    if (top) facets.push([i]);
  }
  const r1 = ridge(rng(23), N, H * 0.54, H * 0.13, 8);
  const r2 = ridge(rng(37), N, H * 0.615, H * 0.06, 7);
  // Near shores: a forested slope on the left, a low headland on the right, both a little rough.
  const ln = ridge(rng(41), N, 0, H * 0.05, 7);
  const left = ln.map((n, i) => {
    const x = i / (N - 1);
    const fall = Math.max(0, 1 - x / 0.37);
    return Math.min(lake, lake - (fall ** 1.5) * H * 0.3 + n * fall);
  });
  const rn = ridge(rng(43), N, 0, H * 0.03, 7);
  const right = rn.map((n, i) => {
    const x = i / (N - 1);
    const rise = Math.max(0, (x - 0.73) / 0.27);
    return Math.min(lake, lake - Math.sqrt(rise) * H * 0.105 + n * rise);
  });
  const at = (pts: number[], x: number) => pts[Math.round(Math.min(1, Math.max(0, x / W)) * (N - 1))];

  const t2 = rng(53);
  const trees2: [number, number, number][] = [];
  for (let x = 0; x < W; x += 2.5 + t2() * 4) trees2.push([x, at(r2, x), 5 + t2() * 8]);
  const t3 = rng(59);
  const trees3: [number, number, number][] = [];
  for (let x = 0; x < W; x += 3 + t3() * 6) {
    const y = Math.min(at(left, x), at(right, x));
    if (y < lake - 3) trees3.push([x, y, (10 + t3() * 18) * (0.7 + Math.min(1, (lake - y) / 120) * 0.8)]);
  }
  // A few tall pines at the left edge, close to the camera.
  const tp = rng(61);
  const pines: [number, number, number][] = [0, 1, 2, 3].map((k) => [-8 + k * 38 + tp() * 16, H * (1.0 + tp() * 0.03), H * (0.74 - k * 0.12 + tp() * 0.06)]);

  // Clouds: long banks of small soft puffs.
  const cr = rng(71);
  const clouds: [number, number, number, number][] = [];
  for (let b = 0; b < 7; b++) {
    const cx = cr() * W * 1.1 - W * 0.05;
    const cy = H * (0.07 + cr() * 0.24);
    const len = W * (0.12 + cr() * 0.22);
    const thick = H * (0.012 + cr() * 0.016);
    const n = 14 + Math.floor(cr() * 14);
    for (let k = 0; k < n; k++) {
      const u = cr() - 0.5;
      clouds.push([cx + u * len, cy + (cr() - 0.5) * thick * 1.6 - (1 - Math.abs(u) * 2) * thick * 0.8, thick * (0.8 + cr() * 1.4) * (1 - Math.abs(u)), cr()]);
    }
  }

  const sr = rng(83);
  const stars = Array.from({ length: 420 }, () => [sr() * W, sr() ** 1.5 * H * 0.56, 0.5 + sr() * 1.1, 0.25 + sr() * 0.75] as [number, number, number, number]);

  const rp = rng(97);
  const ripples = Array.from({ length: 260 }, () => {
    const d = rp();
    return [rp() * W, lake + 3 + d ** 1.6 * (H - lake), 20 + rp() * (80 + d * 360), 0.6 + d * 1.4, rp()] as [number, number, number, number, number];
  });
  const gr = rng(101);
  const glints = Array.from({ length: 190 }, () => [gr() - 0.5, gr(), gr()] as [number, number, number]);

  geo = { far, facets, r1, r2, left, right, trees2, trees3, pines, clouds, stars, ripples, glints };
  return geo;
}

/* ---------- Painting ---------- */

function path(ctx: CanvasRenderingContext2D, pts: number[], bottom: number, mirror = false) {
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  const lake = LAKE * H;
  pts.forEach((y, i) => ctx.lineTo(xAt(i), mirror ? 2 * lake - y : y));
  ctx.lineTo(W, bottom);
  ctx.closePath();
}

function pine(ctx: CanvasRenderingContext2D, x: number, y: number, h: number, flip = false) {
  const w = h * 0.36;
  const s = flip ? -1 : 1;
  ctx.moveTo(x, y - h * s);
  ctx.lineTo(x - w / 2, y + 1 * s);
  ctx.lineTo(x + w / 2, y + 1 * s);
  ctx.closePath();
}

function hazeBand(ctx: CanvasRenderingContext2D, p: Pal, top: number, bottom: number, a: number) {
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  g.addColorStop(0, `rgba(${p.haze},0)`);
  g.addColorStop(1, `rgba(${p.haze},${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, top, W, bottom - top);
}

function steps(ctx: CanvasRenderingContext2D, time: Time): (() => void)[] {
  const p = PAL[time];
  const g = geometry();
  const lake = LAKE * H;
  const day = time === "day";
  const [lx, ly] = [p.light[0] * W, p.light[1] * H];
  return [
    // Sky, sun or moon, stars.
    () => {
      const sky = ctx.createLinearGradient(0, 0, 0, lake);
      p.sky.forEach(([o, c]) => sky.addColorStop(o, c));
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, W, lake + 2);
      if (!day) {
        for (const [x, y, s, a] of g.stars) {
          ctx.fillStyle = `rgba(236,232,220,${a * (1 - y / (H * 0.6))})`;
          ctx.fillRect(x, y, s, s);
        }
        ctx.save();
        ctx.translate(W * 0.64, H * 0.2);
        ctx.rotate(-0.5);
        ctx.scale(1, 0.16);
        const band = ctx.createRadialGradient(0, 0, 0, 0, 0, W * 0.42);
        band.addColorStop(0, "rgba(150,160,205,0.13)");
        band.addColorStop(1, "rgba(150,160,205,0)");
        ctx.fillStyle = band;
        ctx.beginPath();
        ctx.arc(0, 0, W * 0.42, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      const glow = ctx.createRadialGradient(lx, ly, 0, lx, ly, W * (day ? 0.5 : 0.2));
      glow.addColorStop(0, `rgba(${p.glow},${p.glowA})`);
      glow.addColorStop(0.08, `rgba(${p.glow},${p.glowA * 0.55})`);
      glow.addColorStop(0.35, `rgba(${p.glow},${p.glowA * 0.18})`);
      glow.addColorStop(1, `rgba(${p.glow},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, W, lake);
      ctx.fillStyle = p.core;
      ctx.beginPath();
      ctx.arc(lx, ly, H * p.lightR, 0, Math.PI * 2);
      ctx.fill();
      if (!day) {
        ctx.fillStyle = "rgba(170,160,140,0.35)";
        ctx.beginPath();
        ctx.arc(lx - H * 0.006, ly - H * 0.004, H * 0.007, 0, Math.PI * 2);
        ctx.arc(lx + H * 0.007, ly + H * 0.006, H * 0.005, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    // Clouds: small soft puffs in long banks, lit from above.
    () => {
      for (const [x, y, r, k] of g.clouds) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(2.6, 1);
        const grd = ctx.createRadialGradient(0, -r * 0.25, 0, 0, 0, r);
        grd.addColorStop(0, `rgba(${p.cloud},${p.cloudA * (0.5 + k * 0.5)})`);
        grd.addColorStop(0.6, `rgba(${p.cloud},${p.cloudA * 0.25})`);
        grd.addColorStop(1, `rgba(${p.cloud},0)`);
        ctx.fillStyle = grd;
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        const low = ctx.createRadialGradient(0, r * 0.45, 0, 0, r * 0.45, r * 0.7);
        low.addColorStop(0, `rgba(${p.cloudLow},${p.cloudA * 0.3})`);
        low.addColorStop(1, `rgba(${p.cloudLow},0)`);
        ctx.fillStyle = low;
        ctx.beginPath();
        ctx.arc(0, r * 0.45, r * 0.7, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    },
    // The far range: snow on the peaks, faces turned from the light in shade.
    () => {
      ctx.fillStyle = p.far;
      path(ctx, g.far, lake + 2);
      ctx.fill();
      ctx.save();
      path(ctx, g.far, lake + 2);
      ctx.clip();
      const top = Math.min(...g.far);
      const snowLine = H * 0.4;
      const snow = ctx.createLinearGradient(0, top, 0, snowLine);
      snow.addColorStop(0, p.snow);
      snow.addColorStop(0.5, p.snow + "C0");
      snow.addColorStop(1, p.snow + "00");
      ctx.fillStyle = snow;
      ctx.fillRect(0, top, W, snowLine - top);
      // From each peak, the face away from the light falls in shade down to a steep line.
      const dir = lx > W / 2 ? -1 : 1;
      ctx.fillStyle = p.shade;
      ctx.beginPath();
      for (const [i] of g.facets) {
        const px = xAt(i);
        const py = g.far[i];
        // Follow the ridge down the shaded side to its valley (small bumps don't stop it).
        let j = i;
        let low = py;
        while (j + dir > 0 && j + dir < N - 1 && Math.abs(j - i) < 70 && g.far[j + dir] > low - H * 0.025) {
          j += dir;
          if (g.far[j] > low) low = g.far[j];
        }
        while (j !== i && g.far[j] < low) j -= dir;
        if (Math.abs(j - i) < 10) continue;
        ctx.moveTo(px, py);
        for (let k = i; k !== j; k += dir) ctx.lineTo(xAt(k), g.far[k]);
        ctx.lineTo(xAt(j), g.far[j]);
        // The face narrows to a foot below the peak; narrow faces stay short.
        const span = Math.abs(xAt(j) - px);
        ctx.lineTo(xAt(j) + (px - xAt(j)) * 0.2, Math.min(lake, g.far[j] + span * 1.3));
        ctx.lineTo(px + (xAt(j) - px) * 0.3, Math.min(lake, py + span * 2.2));
        ctx.closePath();
      }
      ctx.fill();
      ctx.restore();
      hazeBand(ctx, p, H * 0.36, lake, day ? 0.62 : 0.4);
    },
    // Middle range, then forested hills with their tree line.
    () => {
      ctx.fillStyle = p.r1;
      path(ctx, g.r1, lake + 2);
      ctx.fill();
      hazeBand(ctx, p, H * 0.5, lake, day ? 0.5 : 0.3);
      ctx.fillStyle = p.r2;
      path(ctx, g.r2, lake + 2);
      ctx.fill();
      ctx.beginPath();
      for (const [x, y, h] of g.trees2) pine(ctx, x, y + 2, h);
      ctx.fill();
      hazeBand(ctx, p, H * 0.58, lake, day ? 0.32 : 0.18);
    },
    // Near shores and their trees; cabin lights after dark.
    () => {
      ctx.fillStyle = p.r3;
      path(ctx, g.left, lake + 2);
      ctx.fill();
      path(ctx, g.right, lake + 2);
      ctx.fill();
      ctx.fillStyle = p.tree;
      ctx.beginPath();
      for (const [x, y, h] of g.trees3) pine(ctx, x, y + 3, h);
      ctx.fill();
      if (!day) {
        for (const [x, a] of [
          [0.884, 1],
          [0.9, 0.7],
          [0.948, 0.85],
        ]) {
          const cx = x * W;
          const cy = lake - 6;
          const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, 18);
          halo.addColorStop(0, `rgba(255,196,110,${0.55 * a})`);
          halo.addColorStop(1, "rgba(255,196,110,0)");
          ctx.fillStyle = halo;
          ctx.fillRect(cx - 18, cy - 18, 36, 36);
          ctx.fillStyle = `rgba(255,214,150,${a})`;
          ctx.fillRect(cx - 1.5, cy - 1.5, 3, 2.4);
          // Its streak on the water.
          ctx.fillStyle = `rgba(255,196,110,${0.28 * a})`;
          for (let k = 0; k < 7; k++) ctx.fillRect(cx - 4 + ((k * 37) % 7), lake + 3 + k * 4.5, 6 - k * 0.5, 1.2);
        }
      }
    },
    // The lake: sky colour, mirrored ranges and trees, a shine under the light.
    () => {
      const water = ctx.createLinearGradient(0, lake, 0, H);
      water.addColorStop(0, p.lake[0]);
      water.addColorStop(0.4, p.lake[1]);
      water.addColorStop(1, p.lake[2]);
      ctx.fillStyle = water;
      ctx.fillRect(0, lake, W, H - lake);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, lake, W, H - lake);
      ctx.clip();
      ctx.globalAlpha = 0.35;
      ctx.fillStyle = p.far;
      path(ctx, g.far, lake - 2, true);
      ctx.fill();
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = p.r1;
      path(ctx, g.r1, lake - 2, true);
      ctx.fill();
      ctx.fillStyle = p.r2;
      path(ctx, g.r2, lake - 2, true);
      ctx.fill();
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = p.r3;
      path(ctx, g.left, lake - 2, true);
      ctx.fill();
      path(ctx, g.right, lake - 2, true);
      ctx.fill();
      ctx.fillStyle = p.tree;
      ctx.beginPath();
      for (const [x, y, h] of g.trees3) pine(ctx, x, 2 * lake - y - 3, h * 0.9, true);
      ctx.fill();
      ctx.globalAlpha = 1;
      const depth = ctx.createLinearGradient(0, lake, 0, H);
      depth.addColorStop(0, "rgba(0,0,0,0)");
      depth.addColorStop(1, day ? "rgba(40,48,86,0.22)" : "rgba(2,4,10,0.45)");
      ctx.fillStyle = depth;
      ctx.fillRect(0, lake, W, H - lake);
      const col = ctx.createRadialGradient(lx, lake, 0, lx, lake, H * 0.32);
      col.addColorStop(0, `rgba(${p.glint},${day ? 0.6 : 0.3})`);
      col.addColorStop(1, `rgba(${p.glint},0)`);
      ctx.save();
      ctx.translate(lx, lake);
      ctx.scale(0.3, 1);
      ctx.translate(-lx, -lake);
      ctx.fillStyle = col;
      ctx.fillRect(lx - H * 0.32, lake, H * 0.64, H * 0.32);
      ctx.restore();
      ctx.restore();
    },
    // Ripples and glints break up the mirror.
    () => {
      for (const [x, y, len, th, k] of g.ripples) {
        ctx.fillStyle = k < 0.55 ? `rgba(${p.edge},${0.04 + k * 0.08})` : `rgba(0,0,0,${0.03 + (k - 0.55) * 0.1})`;
        ctx.fillRect(x - len / 2, y, len, th);
      }
      for (const [dx, d, k] of g.glints) {
        const y = lake + 2 + d ** 1.3 * (H - lake) * 0.92;
        const spread = 10 + d * 90;
        const len = 3 + k * (6 + d * 26);
        ctx.fillStyle = `rgba(${p.glint},${(0.35 + k * 0.5) * (1 - d * 0.6)})`;
        ctx.fillRect(lx + dx * spread * 2 - len / 2, y, len, 1 + d * 1.2);
      }
      ctx.fillStyle = `rgba(${p.edge},${day ? 0.55 : 0.25})`;
      ctx.fillRect(0, lake - 0.5, W, 1);
    },
    // Tall pines close to the camera, then the lens: vignette.
    () => {
      ctx.fillStyle = p.near;
      for (const [x, base, h] of g.pines) {
        ctx.beginPath();
        const tiers = 11;
        for (let k = 0; k < tiers; k++) {
          const ty = base - h + (k / tiers) * h * 0.9;
          const tw = 8 + (k / tiers) ** 0.9 * h * 0.26;
          ctx.moveTo(x, ty - h * 0.035);
          ctx.lineTo(x - tw / 2, ty + h * 0.1);
          ctx.quadraticCurveTo(x, ty + h * 0.075, x + tw / 2, ty + h * 0.1);
          ctx.closePath();
        }
        ctx.fill();
        ctx.fillRect(x - 2.5, base - h * 0.12, 5, h * 0.14);
      }
      const v = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.38, W / 2, H * 0.5, W * 0.74);
      v.addColorStop(0, "rgba(0,0,0,0)");
      v.addColorStop(1, `rgba(0,0,0,${p.vignette})`);
      ctx.fillStyle = v;
      ctx.fillRect(0, 0, W, H);
    },
    // A little film grain.
    () => {
      const pattern = ctx.createPattern(noiseTile(), "repeat");
      if (!pattern) return;
      ctx.save();
      ctx.globalCompositeOperation = "overlay";
      ctx.globalAlpha = 0.06;
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    },
  ];
}

let tile: HTMLCanvasElement | null = null;
function noiseTile() {
  if (tile) return tile;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  const img = ctx.createImageData(128, 128);
  const r = rng(7);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 128 + (r() - 0.5) * 255;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  tile = c;
  return c;
}

/* ---------- Paint once, share the result ---------- */

const done: Partial<Record<Time, string>> = {};
const waiting: Partial<Record<Time, ((url: string) => void)[]>> = {};

/**
 * The painted wallpaper as a decoded image URL. Painting starts on the first
 * call and runs in idle time; `cb` gets the URL once the image is decoded.
 * Returns a function that stops listening.
 */
export function paintWallpaper(time: Time, cb: (url: string) => void): () => void {
  if (done[time]) {
    cb(done[time]!);
    return () => {};
  }
  const list = (waiting[time] ??= []);
  list.push(cb);
  if (list.length === 1) {
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const todo = steps(ctx, time);
      let i = 0;
      type Job = () => Job | void;
      const run: Job = () => {
        todo[i++]();
        if (i < todo.length) return run;
        // Encoding and decoding happen off the main thread.
        canvas.toBlob(
          (blob) => {
            if (!blob) return;
            const url = URL.createObjectURL(blob);
            const img = new Image();
            img.src = url;
            void img
              .decode()
              .catch(() => {})
              .then(() => {
                done[time] = url;
                (waiting[time] ?? []).forEach((fn) => fn(url));
                waiting[time] = [];
              });
          },
          "image/jpeg",
          0.9,
        );
      };
      whenIdle(run, time === "day" ? 2 : 1);
    }
  }
  return () => {
    const l = waiting[time];
    if (l) waiting[time] = l.filter((fn) => fn !== cb);
  };
}

/** A CSS stand-in with the painting's colours, shown until it is ready. */
export const WALL_FALLBACK: Record<Time, string> = {
  day: "linear-gradient(180deg, #3F6EA6 0%, #7EA4CC 20%, #D9B79E 38%, #F2C996 54%, #8E7898 60%, #363F5A 66%, #E6BD98 67%, #9E97B3 80%, #6E7A9C 100%)",
  night: "linear-gradient(180deg, #04060D 0%, #0B1326 26%, #2B3756 55%, #151E35 62%, #0D1424 66%, #2A3452 67%, #151E36 80%, #0B1222 100%)",
};
