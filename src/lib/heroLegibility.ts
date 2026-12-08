"use client";

import type { Scene } from "./scenes";
import { WALL_LUMA_FINE, WALL_LUMA_FINE_SIZE } from "./wallLumaFine";
import { engine } from "./glass/engine";

/**
 * Hero legibility (Figma "Hero legibility", 454:25591). The tone follows the
 * wallpaper behind each element, not the Scene: the nav, the Island, the
 * headline, the glass switch, the email card, the chips, the widgets, the dock
 * and the open panels each read the wallpaper behind their own box and take
 * their ink from it.
 *
 * 1. Pick the ink, from the relative luminance behind the box: darkest 5% at
 *    0.215 or above, dark ink; brightest 5% at 0.183 or below, light ink;
 *    anything in between is mixed and gets protection.
 * 2. A mixed headline gets a soft ellipse scrim behind the text block (CSS).
 * 3. Mixed glass gets one more fill: Light 62% or Dark 55% of the tone base
 *    (CSS for the CSS glass, the pane's tint for WebGL).
 * Measured again whenever the wallpaper, the layout or an open panel changes.
 *
 * The wallpaper on screen (the Scene's own, or the picked one) is drawn once
 * into a 96 x 60 grid of relative luminance, cached per file. Element boxes are
 * read in one pass, when the page is idle. Results are data attributes
 * (data-leg-ink, data-leg-mix) read by CSS, and a small store for the nav.
 */

export type Ink = "dark" | "light";
export type Leg = { ink: Ink; mixed: boolean };

const GW = 96;
const GH = 60;
const DARK_FLOOR = 0.215;
const LIGHT_CEIL = 0.183;

/** A luminance grid; aspect 0 means it already covers the desktop box (measured on the page). */
type Grid = { lum: Float32Array; w: number; h: number; aspect: number };
const grids = new Map<string, Promise<Grid | null>>();

const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function loadGrid(src: string): Promise<Grid | null> {
  let p = grids.get(src);
  if (!p) {
    p = (async () => {
      try {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        await img.decode();
        const cv = document.createElement("canvas");
        cv.width = GW;
        cv.height = GH;
        const x = cv.getContext("2d", { willReadFrequently: true });
        if (!x) return null;
        x.imageSmoothingQuality = "high";
        x.drawImage(img, 0, 0, GW, GH);
        const d = x.getImageData(0, 0, GW, GH).data;
        const lum = new Float32Array(GW * GH);
        for (let i = 0, j = 0; i < d.length; i += 4, j++) lum[j] = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
        return { lum, w: GW, h: GH, aspect: (img.naturalWidth || 16) / (img.naturalHeight || 10) };
      } catch {
        return null;
      }
    })();
    grids.set(src, p);
  }
  return p;
}

/**
 * A Scene's own wallpaper as the hero draws it (scripts/wallpaper-luma-fine.mjs):
 * most Scenes are CSS gradients the page can't read back as pixels.
 */
function sceneGrid(scene: Scene): Grid {
  const [w, h] = WALL_LUMA_FINE_SIZE;
  return { lum: Float32Array.from(WALL_LUMA_FINE[scene.id], (v) => v / 1000), w, h, aspect: 0 };
}

/** The file the hero shows for a Scene with no pick, or a key for its measured map. */
export function sceneWallSrc(scene: Scene, phone: boolean): string {
  if (scene.image) return phone ? scene.image.phone : scene.image.src1x;
  return `scene:${scene.id}`;
}

/**
 * Classifies a box (in the desktop's own 0..1 coordinates) over a grid drawn
 * "cover" into a desktop of the given aspect.
 */
function classify(g: Grid, deskAspect: number, x0: number, y0: number, x1: number, y1: number): Leg {
  // Cover: the image fills the desktop, cropped on its long side, centred.
  let sx = 1;
  let sy = 1;
  if (g.aspect && g.aspect > deskAspect) sx = deskAspect / g.aspect;
  else if (g.aspect) sy = g.aspect / deskAspect;
  const GW = g.w;
  const GH = g.h;
  const u = (x: number) => 0.5 + (x - 0.5) * sx;
  const v = (y: number) => 0.5 + (y - 0.5) * sy;
  const cx0 = Math.max(0, Math.floor(u(Math.max(0, x0)) * GW));
  const cx1 = Math.min(GW - 1, Math.ceil(u(Math.min(1, x1)) * GW) - 1);
  const cy0 = Math.max(0, Math.floor(v(Math.max(0, y0)) * GH));
  const cy1 = Math.min(GH - 1, Math.ceil(v(Math.min(1, y1)) * GH) - 1);
  const vals: number[] = [];
  for (let y = cy0; y <= cy1; y++) for (let x = cx0; x <= cx1; x++) vals.push(g.lum[y * GW + x]);
  if (!vals.length) return { ink: "dark", mixed: false };
  vals.sort((a, b) => a - b);
  const at = (q: number) => vals[Math.min(vals.length - 1, Math.max(0, Math.floor(q * (vals.length - 1))))];
  const dark5 = at(0.05);
  const bright5 = at(0.95);
  if (dark5 >= DARK_FLOOR) return { ink: "dark", mixed: false };
  if (bright5 <= LIGHT_CEIL) return { ink: "light", mixed: false };
  // Mixed: the ink that reads best on the middle of the patch, with protection.
  const mid = at(0.5);
  const onDark = (0.88 + 0.05) / (mid + 0.05);
  const onLight = (mid + 0.05) / (0.0095 + 0.05);
  return { ink: onLight >= onDark ? "dark" : "light", mixed: true };
}

/* ---------- The nav's result (it lives outside the hero) ---------- */

let navLeg: Leg | null = null;
const navListeners = new Set<() => void>();
export const navLegStore = {
  subscribe(fn: () => void) {
    navListeners.add(fn);
    return () => navListeners.delete(fn);
  },
  get: () => navLeg,
  server: () => null as Leg | null,
};
function setNav(l: Leg | null) {
  if (navLeg?.ink === l?.ink && navLeg?.mixed === l?.mixed) return;
  navLeg = l;
  navListeners.forEach((fn) => fn());
}

/* ---------- Measuring ---------- */

/** The hero's elements that pick their own ink (inside #top), and the panels that open over it. */
// Round 16: the dock's flyouts (.td-pop) and its toast (.td-toast) are measured too.
const TARGETS = [".hi-text", ".hi-card", ".site-pill", ".tray", ".kit-w", ".isl", ".kdock", ".hk-keys", ".scene-hint", ".wpk-panel", ".qs-panel", ".edit-tray", ".td-pop", ".td-toast"];

const PANELS = [".wpk-panel", ".qs-panel", ".edit-tray"];

let current: { src: string; fallback: Grid | null } | null = null;
let queued = 0;

/** The wallpaper the hero shows now. Measures again once it is set. */
export function setLegibilityWall(src: string, fallback: Grid | null) {
  if (current?.src === src) return;
  current = { src, fallback };
  measureSoon();
}
export function sceneFallbackGrid(scene: Scene) {
  return sceneGrid(scene);
}

/** Measures again on the next idle moment (after a wallpaper, layout or panel change). */
export function measureSoon() {
  if (typeof window === "undefined" || queued) return;
  queued = window.setTimeout(() => {
    const run = () => {
      queued = 0;
      void measure();
    };
    if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 300 });
    else run();
  }, 30);
}

async function measure() {
  const want = current;
  if (!want) return;
  const g = want.src.startsWith("scene:") ? want.fallback : ((await loadGrid(want.src)) ?? want.fallback);
  if (!g || current !== want) return;
  const desk = document.querySelector<HTMLElement>("#top .desktop");
  if (!desk) return;
  const d = desk.getBoundingClientRect();
  if (d.width < 10 || d.height < 10) return;
  const aspect = d.width / d.height;
  const box = (r: DOMRect) => classify(g, aspect, (r.left - d.left) / d.width, (r.top - d.top) / d.height, (r.right - d.left) / d.width, (r.bottom - d.top) / d.height);
  // One read pass, then one write pass.
  const els: HTMLElement[] = [];
  // Panels can render outside the hero (the picker is portalled to the page root).
  for (const sel of TARGETS) document.querySelectorAll<HTMLElement>(PANELS.includes(sel) ? sel : `#top ${sel}`).forEach((el) => els.push(el));
  const rects = els.map((el) => el.getBoundingClientRect());
  const nav = document.querySelector<HTMLElement>(".topnav");
  const navRect = nav?.getBoundingClientRect();
  // Round 16: a wide dock's three parts (the apps, the widgets, the tray) are read on their own.
  const docks = [...document.querySelectorAll<HTMLElement>("#top .kdock.is-wide")].map((el) => {
    const parts = PARTS.map((name) => el.querySelector<HTMLElement>(`:scope > [data-g="${name}"]`)).filter((p): p is HTMLElement => !!p);
    return { el, r: rects[els.indexOf(el)] ?? el.getBoundingClientRect(), parts: parts.map((p) => ({ el: p, name: p.dataset.g as string, r: p.getBoundingClientRect() })) };
  });
  let changed = false;
  const write = (el: HTMLElement, l: Leg | null) => {
    if (!l) {
      if (el.dataset.legInk === undefined && !el.hasAttribute("data-leg-mix")) return;
      delete el.dataset.legInk;
      el.removeAttribute("data-leg-mix");
      changed = true;
      return;
    }
    if (el.dataset.legInk !== l.ink) {
      el.dataset.legInk = l.ink;
      changed = true;
    }
    if (el.hasAttribute("data-leg-mix") !== l.mixed) {
      el.toggleAttribute("data-leg-mix", l.mixed);
      changed = true;
    }
  };
  els.forEach((el, i) => {
    const r = rects[i];
    if (r.width < 2 || r.height < 2) return;
    write(el, box(r));
  });
  for (const k of docks) splitDock(k.el, k.r, k.parts, box, write);
  // The nav only reads the hero while it is over it (the page sets its ink below that).
  setNav(navRect && navRect.bottom > d.top && navRect.top < d.bottom ? box(navRect) : null);
  // The WebGL panes take their tint from these attributes in their next frame: draw one
  // now (the engine sleeps with reduced motion, or while the dock holds the drift).
  if (changed) engine.kick(200);
}

/* ---------- The dock, part by part (round 16) ---------- */

/** The wide dock's groups, left to right (Dock.tsx, data-g). */
const PARTS = ["apps", "widgets", "tray"];
/** Part elements already watched for size changes (edit mode, the tray's collapse). */
const watched = new WeakSet<Element>();
let partRO: ResizeObserver | null = null;

/**
 * Owner, round 16: the dock's tiles, its tray and Edit take their ink from the wallpaper
 * behind them, not from the dock as a whole. One wide dock can span a light and a dark
 * zone (a bright corner on the left, a dark one on the right): each part (the apps, the
 * widgets, the tray with Wallpaper and Edit) is read over its own stretch of the dock, the
 * whole dock height, from the middle of the gap before it to the middle of the gap after.
 * When the parts agree, nothing changes: the dock's own ink and glass hold. When they
 * don't, each part gets its own ink (data-leg-ink, data-leg-mix on the part, so every
 * tile, glyph and label in it follows), and the dock's one glass pane takes each part's
 * fill under it: a left-to-right gradient that changes over the separator between two
 * parts (data-leg-split, --leg-x1 and --leg-x2 on the dock; globals.css, "Round 16: dock
 * and keys legibility"). A mixed part still gets the stronger fill.
 */
function splitDock(dock: HTMLElement, r: DOMRect, parts: { el: HTMLElement; name: string; r: DOMRect }[], box: (r: DOMRect) => Leg, write: (el: HTMLElement, l: Leg | null) => void) {
  if (typeof ResizeObserver !== "undefined") {
    partRO ??= new ResizeObserver(() => measureSoon());
    for (const p of parts)
      if (!watched.has(p.el)) {
        watched.add(p.el);
        partRO.observe(p.el);
      }
  }
  const shown = parts.filter((p) => p.r.width >= 2);
  // The stretch of the dock each part owns: from the middle of the gap before it to the middle of the one after.
  const cuts = shown.slice(1).map((p, i) => (shown[i].r.right + p.r.left) / 2);
  const legs = shown.map((p, i) => box(new DOMRect(i ? cuts[i - 1] : r.left, r.top, (i < cuts.length ? cuts[i] : r.right) - (i ? cuts[i - 1] : r.left), r.height)));
  const agree = legs.every((l) => l.ink === legs[0].ink && l.mixed === legs[0].mixed);
  if (r.width < 2 || shown.length < 2 || agree) {
    if (dock.hasAttribute("data-leg-split")) {
      dock.removeAttribute("data-leg-split");
      for (const name of PARTS) dock.removeAttribute(`data-leg-${name}`);
    }
    for (const p of parts) {
      p.el.removeAttribute("data-leg-part");
      write(p.el, null);
    }
    return;
  }
  // Two parts (no widgets): both cuts at the one gap.
  const x1 = cuts[0] - r.left;
  const x2 = (cuts[1] ?? cuts[0]) - r.left;
  const fill = (l: Leg) => `${l.ink}${l.mixed ? "-mix" : ""}`;
  // The glass's three stops: apps, middle, tray. With two parts the middle is the tray's.
  const stops = shown.length === 2 ? [legs[0], legs[1], legs[1]] : legs;
  const set = (k: string, v: string) => {
    if (dock.getAttribute(k) !== v) dock.setAttribute(k, v);
  };
  set("data-leg-split", "");
  set("data-leg-apps", fill(stops[0]));
  set("data-leg-widgets", fill(stops[1]));
  set("data-leg-tray", fill(stops[2]));
  const px = (v: number) => `${Math.round(v)}px`;
  if (dock.style.getPropertyValue("--leg-x1") !== px(x1)) dock.style.setProperty("--leg-x1", px(x1));
  if (dock.style.getPropertyValue("--leg-x2") !== px(x2)) dock.style.setProperty("--leg-x2", px(x2));
  shown.forEach((p, i) => {
    if (p.el.dataset.legPart !== p.name) p.el.dataset.legPart = p.name;
    write(p.el, legs[i]);
  });
  for (const p of parts)
    if (!shown.includes(p)) {
      p.el.removeAttribute("data-leg-part");
      write(p.el, null);
    }
}
