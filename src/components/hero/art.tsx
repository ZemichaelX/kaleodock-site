"use client";

import { createContext, useContext, useEffect, useRef, type CSSProperties } from "react";
import { debugFlag } from "@/lib/debugFlags";
import { whenIdle } from "@/lib/idle";

/**
 * Painted artwork for the hero's app windows: a game banner, an in-game
 * frame, a webcam feed and album covers. Each is drawn once onto a canvas
 * (with film grain), so it reads as an image and costs nothing per frame.
 *
 * Real images replace them automatically: drop files into public/hero-art/
 * (game-1.jpg, album-1.jpg, stream-frame.jpg, webcam.jpg).
 */

export type ArtName = "game-1" | "album-1" | "stream-frame" | "webcam";
export const ArtContext = createContext<Partial<Record<ArtName, string>>>({});

/* ---------- Helpers ---------- */

/** Small deterministic random generator. */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

type Painter = (ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number) => void;

/*
 * Film grain from one small noise tile, made once and blended over the
 * painting on the GPU. The old per-pixel getImageData/putImageData pass cost
 * tens of milliseconds per painting on the main thread and forced the canvas
 * onto the CPU.
 */
let noiseTile: HTMLCanvasElement | null = null;
function noise(): HTMLCanvasElement {
  if (noiseTile) return noiseTile;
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
  noiseTile = c;
  return c;
}

function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, r: () => number) {
  const pattern = ctx.createPattern(noise(), "repeat");
  if (!pattern) return;
  // Shift the tile per painting so neighbouring canvases don't share a pattern.
  pattern.setTransform(new DOMMatrix().translate(Math.floor(r() * 128), Math.floor(r() * 128)));
  ctx.save();
  ctx.globalCompositeOperation = "overlay";
  ctx.globalAlpha = Math.min(0.5, amount / 90);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function vignette(ctx: CanvasRenderingContext2D, w: number, h: number, k = 0.45) {
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.75);
  g.addColorStop(0, "rgba(0,0,0,0)");
  g.addColorStop(1, `rgba(0,0,0,${k})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** A ridge line by midpoint displacement, as y values across the width. */
function ridge(w: number, base: number, rough: number, r: () => number, steps = 7) {
  let pts = [base + (r() - 0.5) * rough, base + (r() - 0.5) * rough];
  let amp = rough;
  for (let s = 0; s < steps; s++) {
    const next: number[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      next.push(pts[i], (pts[i] + pts[i + 1]) / 2 + (r() - 0.5) * amp);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
    amp *= 0.55;
  }
  return pts.map((y, i) => [(i / (pts.length - 1)) * w, y] as const);
}

function fillRidge(ctx: CanvasRenderingContext2D, pts: readonly (readonly [number, number])[], bottom: number, fill: string | CanvasGradient) {
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  pts.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(pts[pts.length - 1][0], bottom);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}

/* ---------- Saltline: a made-up sailing game at dusk ---------- */

function paintCoast(ctx: CanvasRenderingContext2D, w: number, h: number, r: () => number, horizon: number, sunX: number) {
  // Sky: deep blue-green above, a warm band at the horizon.
  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, "#0B1F2E");
  sky.addColorStop(0.45, "#1E4B5A");
  sky.addColorStop(0.8, "#C9774A");
  sky.addColorStop(1, "#F2B56B");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 1);
  // Stars, only high up.
  for (let i = 0; i < w * 0.25; i++) {
    const y = r() * horizon * 0.45;
    ctx.fillStyle = `rgba(240,236,224,${0.25 + r() * 0.6 * (1 - y / (horizon * 0.45))})`;
    ctx.fillRect(r() * w, y, r() < 0.1 ? 1.6 : 1, r() < 0.1 ? 1.6 : 1);
  }
  // Sun glow and disc.
  const sunY = horizon - h * 0.04;
  const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, w * 0.32);
  glow.addColorStop(0, "rgba(255,226,160,0.9)");
  glow.addColorStop(0.12, "rgba(255,190,110,0.55)");
  glow.addColorStop(1, "rgba(255,150,80,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, horizon);
  ctx.fillStyle = "#FFE9B8";
  ctx.beginPath();
  ctx.arc(sunX, sunY, h * 0.035, 0, Math.PI * 2);
  ctx.fill();
  // Long clouds, lit from below.
  ctx.save();
  ctx.filter = `blur(${Math.max(1, h * 0.006)}px)`;
  for (let i = 0; i < 7; i++) {
    const cy = horizon * (0.35 + r() * 0.45);
    const cx = r() * w;
    const cw = w * (0.18 + r() * 0.3);
    const ch = h * (0.008 + r() * 0.014);
    const lit = 1 - cy / horizon;
    ctx.fillStyle = `rgba(${Math.round(80 + 150 * (1 - lit))},${Math.round(70 + 80 * (1 - lit))},${Math.round(80 + 20 * lit)},0.55)`;
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw / 2, ch, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,200,140,0.35)";
    ctx.beginPath();
    ctx.ellipse(cx, cy + ch * 0.6, cw * 0.42, ch * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // Far headlands in haze, then nearer cliffs.
  fillRidge(ctx, ridge(w, horizon - h * 0.05, h * 0.06, r), horizon + 1, "rgba(70,74,92,0.85)");
  const left = ridge(w * 0.42, horizon - h * 0.2, h * 0.16, r, 8).map(([x, y]) => [x, y + (x / (w * 0.42)) ** 2 * h * 0.2] as const);
  fillRidge(ctx, left, horizon + 2, "#1B2430");
  // Rim light on the cliff edge.
  ctx.strokeStyle = "rgba(255,170,110,0.35)";
  ctx.lineWidth = Math.max(1, h * 0.003);
  ctx.beginPath();
  left.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.stroke();
  // Right cliff with the lighthouse.
  const rx0 = w * 0.74;
  const right = ridge(w - rx0, horizon - h * 0.14, h * 0.1, r, 7).map(([x, y]) => [rx0 + x, y - ((w - rx0 - x) / (w - rx0)) ** 0.5 * 0 + (1 - x / (w - rx0)) ** 2 * h * 0.12] as const);
  fillRidge(ctx, right, horizon + 2, "#151C26");
  const lx = w * 0.86;
  const ly = right.reduce((m, [x, y]) => (Math.abs(x - lx) < Math.abs(m[0] - lx) ? [x, y] : m), right[0])[1];
  const th = h * 0.16;
  const tw = h * 0.028;
  ctx.fillStyle = "#E9E2D2";
  ctx.beginPath();
  ctx.moveTo(lx - tw, ly);
  ctx.lineTo(lx - tw * 0.7, ly - th);
  ctx.lineTo(lx + tw * 0.7, ly - th);
  ctx.lineTo(lx + tw, ly);
  ctx.fill();
  ctx.fillStyle = "#B4483A";
  for (let k = 0; k < 2; k++) ctx.fillRect(lx - tw * 0.9, ly - th * (0.3 + k * 0.35), tw * 1.8, th * 0.1);
  ctx.fillStyle = "#2A2F38";
  ctx.fillRect(lx - tw * 0.8, ly - th - h * 0.012, tw * 1.6, h * 0.012);
  // Beam.
  const beam = ctx.createLinearGradient(lx, 0, lx - w * 0.35, 0);
  beam.addColorStop(0, "rgba(255,240,200,0.55)");
  beam.addColorStop(1, "rgba(255,240,200,0)");
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(lx, ly - th - h * 0.02);
  ctx.lineTo(lx - w * 0.38, ly - th - h * 0.1);
  ctx.lineTo(lx - w * 0.38, ly - th + h * 0.04);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#FFF4D6";
  ctx.beginPath();
  ctx.arc(lx, ly - th - h * 0.022, h * 0.012, 0, Math.PI * 2);
  ctx.fill();
  // Sea.
  const sea = ctx.createLinearGradient(0, horizon, 0, h);
  sea.addColorStop(0, "#2E3E4C");
  sea.addColorStop(0.3, "#16252F");
  sea.addColorStop(1, "#071017");
  ctx.fillStyle = sea;
  ctx.fillRect(0, horizon, w, h - horizon);
  // Sun path: short bright strokes, wider and sparser nearer the viewer.
  for (let i = 0; i < w * 0.6; i++) {
    const t = r() ** 1.6;
    const y = horizon + 2 + t * (h - horizon);
    const spread = w * (0.02 + t * 0.16);
    const x = sunX + (r() - 0.5) * 2 * spread * (0.4 + r() * 0.6);
    const a = (1 - t) * 0.8 * (1 - Math.abs(x - sunX) / (spread + 1));
    if (a <= 0) continue;
    ctx.fillStyle = `rgba(255,${Math.round(200 + r() * 40)},${Math.round(130 + r() * 50)},${a})`;
    ctx.fillRect(x, y, 2 + t * w * 0.02 * r(), Math.max(1, t * 2));
  }
  // Swell lines.
  ctx.strokeStyle = "rgba(160,190,200,0.10)";
  ctx.lineWidth = 1;
  for (let i = 0; i < 40; i++) {
    const t = r();
    const y = horizon + 4 + t * t * (h - horizon);
    const x = r() * w;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + w * 0.03, y - 1.5, x + w * (0.04 + t * 0.1), y);
    ctx.stroke();
  }
  // Gulls.
  ctx.strokeStyle = "rgba(20,24,30,0.8)";
  ctx.lineWidth = Math.max(1, h * 0.003);
  for (let i = 0; i < 4; i++) {
    const gx = w * (0.4 + r() * 0.25);
    const gy = horizon * (0.35 + r() * 0.3);
    const s = h * (0.01 + r() * 0.01);
    ctx.beginPath();
    ctx.moveTo(gx - s, gy - s * 0.4);
    ctx.quadraticCurveTo(gx - s * 0.4, gy - s * 0.7, gx, gy);
    ctx.quadraticCurveTo(gx + s * 0.4, gy - s * 0.7, gx + s, gy - s * 0.4);
    ctx.stroke();
  }
}

function boat(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.fillStyle = "#0D1218";
  ctx.beginPath();
  ctx.moveTo(x - s, y);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + s * 0.75, y + s * 0.22);
  ctx.lineTo(x - s * 0.8, y + s * 0.22);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#E8DFC9";
  ctx.beginPath();
  ctx.moveTo(x - s * 0.05, y - s * 1.6);
  ctx.lineTo(x - s * 0.05, y - s * 0.08);
  ctx.lineTo(x - s * 0.85, y - s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#C9B99A";
  ctx.beginPath();
  ctx.moveTo(x + s * 0.05, y - s * 1.3);
  ctx.lineTo(x + s * 0.05, y - s * 0.08);
  ctx.lineTo(x + s * 0.7, y - s * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(255,210,150,0.35)";
  ctx.fillRect(x - s * 1.1, y + s * 0.26, s * 2.2, Math.max(1, s * 0.05));
}

/** The wide library banner: the coast, the lighthouse and the game's wordmark. */
export const paintBanner: Painter = (ctx, w, h, r) => {
  paintCoast(ctx, w, h, r, h * 0.62, w * 0.58);
  boat(ctx, w * 0.38, h * 0.74, h * 0.07);
  vignette(ctx, w, h, 0.5);
  // Darken the lower left for the wordmark.
  const shade = ctx.createLinearGradient(0, h, w * 0.5, h * 0.4);
  shade.addColorStop(0, "rgba(5,8,12,0.75)");
  shade.addColorStop(1, "rgba(5,8,12,0)");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 18, r);
};

/** The in-game view for the OBS preview, with a light HUD. */
export const paintGameFrame: Painter = (ctx, w, h, r) => {
  paintCoast(ctx, w, h, r, h * 0.5, w * 0.64);
  boat(ctx, w * 0.46, h * 0.82, h * 0.11);
  // Wake behind the player's boat.
  ctx.strokeStyle = "rgba(230,240,240,0.35)";
  ctx.lineWidth = Math.max(1, h * 0.006);
  ctx.beginPath();
  ctx.moveTo(w * 0.36, h * 0.86);
  ctx.quadraticCurveTo(w * 0.2, h * 0.92, w * 0.02, h * 0.9);
  ctx.moveTo(w * 0.37, h * 0.9);
  ctx.quadraticCurveTo(w * 0.22, h * 0.98, w * 0.05, h * 1.0);
  ctx.stroke();
  vignette(ctx, w, h, 0.35);
  grain(ctx, w, h, 10, r);
  // HUD: objective top left, compass top centre, hull and speed bottom left, minimap bottom right.
  const u = h / 180;
  ctx.font = `600 ${7 * u}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = "rgba(236,240,236,0.92)";
  ctx.fillText("REACH THE LIGHTHOUSE", 10 * u, 16 * u);
  ctx.font = `500 ${6 * u}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillStyle = "rgba(236,240,236,0.7)";
  ctx.fillText("0.4 km  ·  wind NE 14 kn", 10 * u, 25 * u);
  ctx.fillStyle = "rgba(8,12,16,0.45)";
  ctx.fillRect(w / 2 - 60 * u, 8 * u, 120 * u, 9 * u);
  ctx.fillStyle = "rgba(236,240,236,0.85)";
  ctx.font = `600 ${5.5 * u}px ui-sans-serif, system-ui, sans-serif`;
  ["W", "·", "NW", "·", "N", "·", "NE", "·", "E"].forEach((t, i) => ctx.fillText(t, w / 2 - 56 * u + i * 13.4 * u, 14.6 * u));
  ctx.fillStyle = "rgba(8,12,16,0.5)";
  ctx.fillRect(10 * u, h - 22 * u, 62 * u, 5 * u);
  ctx.fillStyle = "#C6F24E";
  ctx.fillRect(10 * u, h - 22 * u, 44 * u, 5 * u);
  ctx.fillStyle = "rgba(236,240,236,0.9)";
  ctx.font = `600 ${6 * u}px ui-sans-serif, system-ui, sans-serif`;
  ctx.fillText("HULL 72", 10 * u, h - 26 * u);
  ctx.fillText("11.6 KN", 78 * u, h - 17 * u);
  const mx = w - 22 * u;
  const my = h - 22 * u;
  ctx.fillStyle = "rgba(8,12,16,0.55)";
  ctx.beginPath();
  ctx.arc(mx, my, 15 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(236,240,236,0.4)";
  ctx.lineWidth = u * 0.8;
  ctx.stroke();
  ctx.fillStyle = "#C6F24E";
  ctx.beginPath();
  ctx.arc(mx + 4 * u, my - 6 * u, 1.8 * u, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#ECF0EC";
  ctx.beginPath();
  ctx.moveTo(mx, my - 3 * u);
  ctx.lineTo(mx + 2 * u, my + 2 * u);
  ctx.lineTo(mx - 2 * u, my + 2 * u);
  ctx.fill();
};

/** A webcam: a dim room with a lit shelf and LED strip, the streamer a soft silhouette. No face. */
export const paintWebcam: Painter = (ctx, w, h, r) => {
  const wall = ctx.createLinearGradient(0, 0, w, h);
  wall.addColorStop(0, "#2A2633");
  wall.addColorStop(1, "#14141B");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.filter = `blur(${Math.max(1.5, w * 0.012)}px)`;
  // LED strip glow behind the desk.
  const led = ctx.createLinearGradient(0, 0, w, 0);
  led.addColorStop(0, "rgba(120,90,255,0.55)");
  led.addColorStop(0.5, "rgba(40,200,190,0.5)");
  led.addColorStop(1, "rgba(255,110,150,0.5)");
  ctx.fillStyle = led;
  ctx.fillRect(0, h * 0.62, w, h * 0.06);
  // Shelf with out-of-focus objects and a warm lamp.
  ctx.fillStyle = "rgba(60,52,48,0.9)";
  ctx.fillRect(w * 0.55, h * 0.3, w * 0.45, h * 0.03);
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = ["#6B5B8C", "#9C6A4E", "#3D6B6A", "#B8A07A", "#5A6E8F", "#8F4F5A"][i];
    ctx.fillRect(w * (0.58 + i * 0.065), h * (0.18 + r() * 0.05), w * 0.045, h * (0.12 - r() * 0.04));
  }
  const lamp = ctx.createRadialGradient(w * 0.14, h * 0.2, 0, w * 0.14, h * 0.2, w * 0.35);
  lamp.addColorStop(0, "rgba(255,200,130,0.9)");
  lamp.addColorStop(1, "rgba(255,200,130,0)");
  ctx.fillStyle = lamp;
  ctx.fillRect(0, 0, w, h);
  // Bokeh.
  for (let i = 0; i < 9; i++) {
    ctx.fillStyle = `rgba(255,${Math.round(180 + r() * 60)},${Math.round(120 + r() * 80)},${0.25 + r() * 0.3})`;
    ctx.beginPath();
    ctx.arc(w * (0.55 + r() * 0.42), h * (0.05 + r() * 0.2), w * (0.015 + r() * 0.02), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
  // The streamer: head and shoulders with headphones, in silhouette, rim-lit by the LEDs.
  ctx.save();
  ctx.filter = `blur(${Math.max(0.8, w * 0.005)}px)`;
  const body = new Path2D();
  body.ellipse(w * 0.44, h * 0.42, w * 0.1, h * 0.17, 0, 0, Math.PI * 2);
  body.moveTo(w * 0.18, h);
  body.bezierCurveTo(w * 0.2, h * 0.72, w * 0.3, h * 0.64, w * 0.44, h * 0.63);
  body.bezierCurveTo(w * 0.58, h * 0.64, w * 0.68, h * 0.72, w * 0.7, h);
  body.closePath();
  ctx.fillStyle = "#0B0B10";
  ctx.fill(body);
  ctx.strokeStyle = "rgba(90,220,210,0.45)";
  ctx.lineWidth = Math.max(1, w * 0.008);
  ctx.stroke(body);
  ctx.strokeStyle = "#08080C";
  ctx.lineWidth = Math.max(2, w * 0.02);
  ctx.beginPath();
  ctx.arc(w * 0.44, h * 0.42, w * 0.115, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.fillStyle = "#08080C";
  ctx.fillRect(w * 0.325, h * 0.4, w * 0.035, h * 0.1);
  ctx.fillRect(w * 0.52, h * 0.4, w * 0.035, h * 0.1);
  ctx.restore();
  vignette(ctx, w, h, 0.4);
  grain(ctx, w, h, 22, r);
};

/* ---------- Album covers ---------- */

export type CoverStyle = "dunes" | "orb" | "swiss" | "tide" | "pines" | "bloom";
export type Cover = { style: CoverStyle; colors: [string, string, string]; seed: number; label?: string };

export function paintCover({ style, colors: [a, b, c], seed, label }: Cover): Painter {
  return (ctx, w, h) => {
    const r = rng(seed);
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, w, h);
    if (style === "dunes") {
      for (let i = 0; i < 7; i++) {
        const y0 = h * (0.25 + i * 0.11);
        ctx.fillStyle = i % 2 ? b : c;
        ctx.globalAlpha = 0.5 + i * 0.07;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w; x += w / 40) ctx.lineTo(x, y0 + Math.sin(x / w * (4 + i) + seed + i) * h * 0.04);
        ctx.lineTo(w, h);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (style === "orb") {
      const g = ctx.createRadialGradient(w * 0.42, h * 0.4, 0, w * 0.5, h * 0.5, w * 0.36);
      g.addColorStop(0, c);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, w * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = c;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = Math.max(1, w * 0.006);
      for (let k = 1; k < 6; k++) {
        ctx.beginPath();
        ctx.arc(w * 0.5, h * 0.5, w * (0.32 + k * 0.035), 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      // Halftone over the lower half.
      ctx.fillStyle = a;
      for (let y = h * 0.5; y < h; y += w * 0.04) for (let x = 0; x < w; x += w * 0.04) {
        ctx.beginPath();
        ctx.arc(x, y, w * 0.012 * ((y - h * 0.5) / (h * 0.5)), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (style === "swiss") {
      ctx.fillStyle = b;
      ctx.fillRect(w * 0.08, h * 0.08, w * 0.5, h * 0.62);
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(w * 0.66, h * 0.6, w * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = a === "#F1ECE2" ? "#1A1A1A" : "#F1ECE2";
      ctx.lineWidth = Math.max(1, w * 0.01);
      for (let k = 0; k < 5; k++) {
        ctx.beginPath();
        ctx.moveTo(w * 0.08, h * (0.8 + k * 0.035));
        ctx.lineTo(w * (0.5 + r() * 0.4), h * (0.8 + k * 0.035));
        ctx.stroke();
      }
    } else if (style === "tide") {
      ctx.save();
      ctx.translate(w / 2, h / 2);
      ctx.rotate(-0.5);
      for (let k = -12; k < 12; k++) {
        ctx.fillStyle = k % 3 === 0 ? c : k % 2 ? b : a;
        ctx.fillRect(-w, k * h * 0.07, w * 2, h * 0.04 + r() * h * 0.02);
      }
      ctx.restore();
    } else if (style === "pines") {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, a);
      sky.addColorStop(1, c);
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      for (let layer = 0; layer < 3; layer++) {
        ctx.fillStyle = b;
        ctx.globalAlpha = 0.35 + layer * 0.3;
        for (let i = 0; i < 14; i++) {
          const x = r() * w;
          const base = h * (0.62 + layer * 0.13);
          const th = h * (0.18 + r() * 0.16) * (1 - layer * 0.1);
          ctx.beginPath();
          ctx.moveTo(x, base - th);
          ctx.lineTo(x + th * 0.22, base);
          ctx.lineTo(x - th * 0.22, base);
          ctx.fill();
        }
        ctx.fillRect(0, h * (0.62 + layer * 0.13), w, h);
      }
      ctx.globalAlpha = 1;
    } else {
      ctx.save();
      ctx.filter = `blur(${w * 0.08}px)`;
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 ? b : c;
        ctx.beginPath();
        ctx.arc(w * r(), h * r(), w * (0.25 + r() * 0.2), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,0.0)";
      // Fine contour lines over the colour, like a riso print.
      ctx.strokeStyle = b;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = Math.max(0.6, w * 0.004);
      for (let k = 0; k < 18; k++) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += w / 30) ctx.lineTo(x, h * (k / 18) + Math.sin(x / w * 6 + k * 0.6 + seed) * h * 0.03);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    if (label && w > 60) {
      ctx.fillStyle = "rgba(244,240,232,0.92)";
      ctx.font = `600 ${Math.round(w * 0.07)}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText(label.toUpperCase(), w * 0.08, h * 0.92);
    }
    grain(ctx, w, h, 26, r);
  };
}

/* ---------- Rendering ---------- */

/** Draws a painter into a canvas that fills its box, once per size. */
export function Painted({ paint, seed = 1, className = "", style, label }: { paint: Painter; seed?: number; className?: string; style?: CSSProperties; label?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const painter = useRef(paint);
  useEffect(() => {
    painter.current = paint;
  });
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    // ?noart=1: no painting, just a flat tone where the picture would be.
    if (debugFlag("noart")) {
      c.style.background = "rgb(128 128 128 / 0.25)";
      return;
    }
    let last = "";
    let size = { w: 0, h: 0 };
    const draw = () => {
      const { w, h } = size;
      if (!w || !h) return;
      // At most 1.5x and about one megapixel per painting, whatever the screen.
      const scale = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1e6 / (w * h)));
      const key = `${Math.round(w * scale)}x${Math.round(h * scale)}`;
      if (key === last) return;
      last = key;
      c.width = Math.round(w * scale);
      c.height = Math.round(h * scale);
      // A CPU-backed canvas: drawn once, it paints like an image instead of
      // becoming its own compositing layer, which every scroll frame would pay for.
      const ctx = c.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      painter.current(ctx, c.width, c.height, rng(seed));
    };

    // Paint ahead of time, in idle time: every painting is queued once its size
    // is known, and moves up the queue within a few screens of the viewport;
    // one already on screen is drawn right away.
    // Sizes come from the observers, so painting never reads layout.
    let cancel = () => {};
    let near = false;
    const queue = (priority: number) => {
      cancel();
      cancel = whenIdle(() => draw(), priority);
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || near) continue;
          near = true;
          // Already on screen (first paint): draw now; it is cheap. Otherwise wait for idle time.
          const b = e.boundingClientRect;
          if (b.bottom > 0 && b.top < window.innerHeight && size.w) {
            cancel();
            draw();
          } else queue(1);
        }
      },
      { rootMargin: "200% 0px 200% 0px" },
    );
    io.observe(c);

    // Repaint only after a resize settles, and only if the size changed by more
    // than a quarter (CSS transforms, like the hero's scroll scale, don't count).
    let t: number | undefined;
    let painted = { w: 0, h: 0 };
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.contentRect;
      const first = !painted.w;
      size = { w: box.width, h: box.height };
      if (first) {
        painted = { ...size };
        // Every painting is queued as soon as its size is known, nearest first,
        // so it is drawn long before anyone scrolls to it.
        queue(near ? 1 : 0);
        return;
      }
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        if (Math.abs(size.w - painted.w) / painted.w < 0.25 && Math.abs(size.h - painted.h) / painted.h < 0.25) return;
        painted = { ...size };
        queue(2);
      }, 250);
    });
    ro.observe(c);
    return () => {
      cancel();
      io.disconnect();
      ro.disconnect();
      window.clearTimeout(t);
    };
  }, [seed]);
  return <canvas ref={ref} className={`block h-full w-full ${className}`} style={style} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} />;
}

/** A real image from public/hero-art when there is one, else the painting. */
export function Art({ name, paint, seed, className = "", label }: { name?: ArtName; paint: Painter; seed?: number; className?: string; label?: string }) {
  const files = useContext(ArtContext);
  const src = name ? files[name] : undefined;
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={label ?? ""} decoding="async" className={`block h-full w-full object-cover ${className}`} draggable={false} />;
  return <Painted paint={paint} seed={seed} className={className} label={label} />;
}
