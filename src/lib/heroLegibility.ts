"use client";

import { endBootGuard, noteBootInk } from "./bootPick";
import type { Scene } from "./scenes";
import { heroCrop, type WallId } from "./wallImages";
import type { LumaGrid } from "./wallLumaFine";
import { engine } from "./glass/engine";
import { toneForInk, toneOf, writeTones, type ToneLeg } from "./tone";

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
 * into a 96 x 60 grid of relative luminance, cached per file. Results are each element's
 * tone (round 25: data-tone and data-tone-mix, written by lib/tone.ts, the one writer; CSS
 * gives the ink, src/app/tone.css), the nav's included.
 *
 * Owner, round 16 (performance): nothing is measured or sampled during a Scene
 * switch. When the page is settled (the first idle moment after load, a resize, a
 * panel opening, or a quiet second after a switch) one read pass takes a snapshot
 * of where each section sits (the elements below, and each wide dock's three
 * parts), and every known wallpaper's result is worked out for that snapshot into
 * a lookup by wallpaper and section. A switch only reads the lookup and writes
 * the attributes, in the same frame as the Scene change.
 */

export type Ink = "dark" | "light";
/** guard: over a mixed patch, the guard's strength its secondary ink needs (guardFor), when above the base. */
export type Leg = { ink: Ink; mixed: boolean; guard?: number };

/** A painted wallpaper's grid (read in the page from its file): 192 by 120 cells, each from 4 by 4 samples. */
const GW = 192;
const GH = 120;
const SUB = 4;
const DARK_FLOOR = 0.215;
const LIGHT_CEIL = 0.183;
// Painted pictures: #2A2E33 (0.027) at 4.8:1 on the 10% Light clear glass needs 0.27 underneath;
// #E2DED6 (0.731) on the 20% Dark one needs 0.17 at most.
const PAINTED_DARK_FLOOR = 0.27;
const PAINTED_LIGHT_CEIL = 0.17;
// KD-294: text straight on a painted picture, with no glass under it (the hero's Download free and
// Buy row after launch, .hi-refund): its captions are #F4F1EA (0.88) and need 0.148 at most for 4.7:1.
// At 0.17 the refund line read 4.43:1 over Light turn's ember (#946544) at 1440.
const PAINTED_BARE_CEIL = 0.148;
// KD-363: a Scene wallpaper's patch under light ink whose brightest samples (each cell's of 4 x 4) pass
// this takes protection though its cells' means are dark: a thin bright edge the means average away
// (Code's cubes under the dock's "ENG" at 1024x768, 4.43:1 at 0.272; Night's ring under the weather
// card at 1194x834, 0.369; Game's crystal under the refund line at 820x1180, 0.672). Below it, as in
// CI at its five sizes, no text reached such an edge.
const SCENE_PEAK_CEIL = 0.27;
/**
 * The surfaces whose text sits on the picture itself, with no glass under it: the Download free
 * and Buy row, and (KD-326) the hero's text block. Over Lamplight at 1920 the line under the
 * headline ran over a lit window at 2.03:1, while the block's 5% ends read the patch as plain Dark.
 */
const BARE = ".hi-text, .hi-refund";
/**
 * KD-294 (orchestrator, 25 Dec): three light places whose mid tones sit under a hero card's ring.
 * A Light card's mark is the Scene's markLight (the app's marksOnLight), #2A5BBA on Desktop, and it
 * read 2.64 to 2.97:1 there; its text passed. Over these pictures a Light card (.kit-w) whose patch
 * is darker than the mark's 3:1 needs gets the Light guard, a whiter glass, only as strong as that.
 * The mark keeps its colour.
 */
const MARK_GUARD = /\/painted\/(nature\/0[78]|cities\/08)\.webp/;
/** The cards with marks (rings, bars) on them. */
const MARKED = ".kit-w";
/** What markLight needs under it for 3:1 with a margin: #2A5BBA (0.115) at 3.1:1. */
const MARK_FLOOR = 0.46;

/**
 * A luminance grid; aspect 0 means it already covers the desktop box (measured on the page).
 * hi and lo (painted wallpapers): each cell's brightest and darkest sample, so a line thinner than a
 * cell (Copper flow's bright filaments) still counts for the patch's bright or dark end.
 */
/** painted: read in the page from a painted picture (its own floors); hi and lo, each cell's brightest and darkest sample. */
export type Grid = { lum: Float32Array; w: number; h: number; aspect: number; hi?: Float32Array; lo?: Float32Array; marks?: boolean; painted?: boolean };
const grids = new Map<string, Promise<Grid | null>>();

const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** A painted picture's grid from its decoded image: each cell's mean, brightest and darkest sample. */
function gridOf(img: HTMLImageElement, src: string): Grid | null {
  const cv = document.createElement("canvas");
  const W = GW * SUB;
  const H = GH * SUB;
  cv.width = W;
  cv.height = H;
  const x = cv.getContext("2d", { willReadFrequently: true });
  if (!x) return null;
  x.imageSmoothingQuality = "high";
  x.drawImage(img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H).data;
  const lum = new Float32Array(GW * GH);
  const hi = new Float32Array(GW * GH);
  const lo = new Float32Array(GW * GH).fill(1);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const i = (py * W + px) * 4;
      const l = 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]);
      const j = ((py / SUB) | 0) * GW + ((px / SUB) | 0);
      lum[j] += l / (SUB * SUB);
      if (l > hi[j]) hi[j] = l;
      if (l < lo[j]) lo[j] = l;
    }
  }
  return { lum, hi, lo, w: GW, h: GH, aspect: (img.naturalWidth || 16) / (img.naturalHeight || 10), marks: MARK_GUARD.test(src), painted: true };
}

function loadGrid(src: string): Promise<Grid | null> {
  let p = grids.get(src);
  if (!p) {
    p = (async () => {
      try {
        const img = new Image();
        img.decoding = "async";
        img.src = src;
        await img.decode();
        return gridOf(img, src);
      } catch {
        return null;
      }
    })();
    grids.set(src, p);
  }
  return p;
}

/** Whether a picture's legibility is read in the page (a painted one), not from the build's grids. */
export function readsInPage(src: string): boolean {
  return src.includes("/painted/");
}

/**
 * KD-325: a painted picture's inks are worked out before it is first shown. The hero shows a pick
 * once it is decoded (customWallpaper.ts, prepareWallpaper), and that image is read here, in the same
 * step: when the picture appears, its grid is ready and the switch writes every card's tone from it
 * in its first frame. Before, the grid was read by the settle pass 1.1 to 1.7 s later, and a card
 * over Crosscurrent started Dark and turned Light ("of 25 min" at 3.79 to 4.02 until then).
 */
export function readLegibilityFrom(src: string, img: HTMLImageElement) {
  if (!readsInPage(src) || ready.has(src)) return;
  let g: Grid | null = null;
  try {
    g = gridOf(img, src);
  } catch {
    g = null;
  }
  if (!g) return;
  ready.set(src, g);
  grids.set(src, Promise.resolve(g));
  gridArrived(src);
}

/**
 * KD-325: the saved pick that the first frame already shows (the head script's file): its grid
 * loads now, not at the settle pass, and is written the moment it is in.
 */
export function readLegibilitySoon(src: string) {
  if (!readsInPage(src) || ready.has(src)) return;
  void loadGrid(src).then((g) => {
    if (!g || ready.has(src)) return;
    ready.set(src, g);
    gridArrived(src);
  });
}

/**
 * Round 17: every hero wallpaper is a file from the owner's pack, and its luminance grid for
 * each hero crop is worked out at build time from that file (wallLumaFine.ts,
 * scripts/wallpaper-luma-fine.mjs). The grids load once at idle (a separate chunk); no
 * wallpaper is drawn or sampled in the page, on a switch or otherwise.
 */
let lumaModule: Promise<Record<string, LumaGrid>> | null = null;
/** Round 18: the grids once loaded, for a synchronous decode (gridNow). */
let lumaLoaded: Record<string, LumaGrid> | null = null;
const lumaGrids = () => (lumaModule ??= import("./wallLumaFine").then((m) => (lumaLoaded = m.WALL_LUMA_FINE)));

export function decodeGrid(g: LumaGrid): Grid {
  const dec = (d: string) => {
    const bin = atob(d);
    const a = new Float32Array(bin.length);
    for (let i = 0; i < bin.length; i++) a[i] = (bin.charCodeAt(i) / 255) ** 2;
    return a;
  };
  // KD-363: with each cell's brightest (and darkest) sample where the build wrote them (the hero's grids: brightest).
  return { lum: dec(g.d), w: g.w, h: g.h, aspect: g.aspect, ...(g.hi ? { hi: dec(g.hi) } : {}), ...(g.lo ? { lo: dec(g.lo) } : {}) };
}

/** The key for a wallpaper's grid at the crop the hero shows on this screen ("wall:focus:1440"). */
export function wallKey(id: WallId): string {
  return `wall:${id}:${heroCrop(id)}`;
}

/** The key for a Scene's own wallpaper as the hero shows it here. */
export function sceneWallSrc(scene: Scene): string {
  return scene.image ? wallKey(scene.image) : `scene:${scene.id}`;
}

/**
 * Classifies a box (in the desktop's own 0..1 coordinates) over a grid drawn
 * "cover" into a desktop of the given aspect.
 */
export function classify(g: Grid, deskAspect: number, x0: number, y0: number, x1: number, y1: number, bare = false, marked = false): Leg {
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
  const his: number[] = [];
  const los: number[] = [];
  for (let y = cy0; y <= cy1; y++)
    for (let x = cx0; x <= cx1; x++) {
      vals.push(g.lum[y * GW + x]);
      if (g.hi) his.push(g.hi[y * GW + x]);
      if (g.lo) los.push(g.lo[y * GW + x]);
    }
  if (!vals.length) return { ink: "dark", mixed: false };
  vals.sort((a, b) => a - b);
  const pick = (list: number[]) => (q: number) => list[Math.min(list.length - 1, Math.max(0, Math.floor(q * (list.length - 1))))];
  const at = pick(vals);
  // The patch's ends from each cell's brightest and darkest samples (thin lines count): a painted
  // picture's both, a Scene wallpaper's brightest (KD-363).
  const atHi = his.length ? pick(his.sort((a, b) => a - b)) : at;
  const atLo = los.length ? pick(los.sort((a, b) => a - b)) : at;
  // KD-294: bare text (no glass under it) fails over any cell, so it reads the patch's ends, not its 5%.
  // A painted picture decides on those samples. A Scene wallpaper decides on its cells' means as before
  // (measured in CI); its brightest samples add protection over a thin bright edge (peak,
  // SCENE_PEAK_CEIL; bare text: the patch's brightest) and size the guard (KD-363).
  const hiEnds = bare && !!g.hi;
  const loEnds = bare && !!g.lo;
  const dark5 = g.painted ? atLo(loEnds ? 0 : 0.05) : at(0.05);
  const bright5 = g.painted ? atHi(hiEnds ? 1 : 0.95) : at(0.95);
  const peak = !g.painted && g.hi ? atHi(bare ? 1 : 0.95) : 0;
  // Follow-up (24 Dec): a painted picture (read from the whole file: hi and lo) needs the floors its
  // secondary inks reach on clear glass at 4.8:1. At 0.215 the darkest of Abstract 05's orange under a
  // phone's widget left #2A2E33 on the 10% clear glass at 4.2:1. The Scene wallpapers keep theirs
  // (measured in CI).
  const floor = g.painted ? PAINTED_DARK_FLOOR : DARK_FLOOR;
  const ceil = g.painted ? (bare ? PAINTED_BARE_CEIL : PAINTED_LIGHT_CEIL) : LIGHT_CEIL;
  if (dark5 >= floor) {
    // KD-294: a marked card over the three places: the Light guard its ring needs (MARK_GUARD).
    const mg = marked && g.marks ? markGuard(dark5) : undefined;
    return mg === undefined ? { ink: "dark", mixed: false } : { ink: "dark", mixed: true, guard: mg };
  }
  if (bright5 <= ceil && !(peak > SCENE_PEAK_CEIL)) return { ink: "light", mixed: false };
  // Mixed: the ink that reads best on the middle of the patch, with protection.
  const mid = at(0.5);
  const onDark = (0.88 + 0.05) / (mid + 0.05);
  const onLight = (mid + 0.05) / (0.0095 + 0.05);
  const ink: Ink = onLight >= onDark ? "dark" : "light";
  // Follow-up (24 Dec, painted wallpapers: Copper flow's bright copper under light ink): the guard
  // as strong as the patch's worst end needs (light ink: its brightest cells, dark ink: its darkest).
  // Bare text takes its guard from the patch's very ends too (KD-326).
  const text = guardFor(ink, ink === "light" ? atHi(hiEnds ? 1 : 0.98) : atLo(loEnds ? 0 : 0.02));
  // KD-294: a marked card over the three places takes the stronger of its text's and its ring's guard.
  const mark = marked && g.marks && ink === "dark" ? markGuard(dark5) : undefined;
  const guard = text === undefined ? mark : mark === undefined ? text : Math.max(text, mark);
  return guard === undefined ? { ink, mixed: true } : { ink, mixed: true, guard };
}

const toSrgb = (l: number) => (l <= 0.0031308 ? 12.92 * l : 1.055 * l ** (1 / 2.4) - 0.055);
/**
 * The guard's alpha over a patch whose worst cell has luminance `worst`, so the secondary ink
 * (tone.css: #E2DED6 on Dark, #2A2E33 on Light) reads at 4.8:1 (4.5 and a margin for pixels
 * brighter or darker than their cell's mean): Dark's guard is rgb(14 16 20), Light's rgb(251 250
 * 247), laid over the patch as the CSS does (in sRGB). Undefined when the base guard (Dark 55%,
 * Light 62%) is enough; at most 85%.
 */
/**
 * The Light guard's alpha (rgb(251 250 247) over the patch, in sRGB, as the CSS does) that lifts a
 * patch whose dark end has luminance `worst` to MARK_FLOOR. Undefined when the patch is light enough;
 * at least the base Light guard (62%), at most 85%.
 */
function markGuard(worst: number): number | undefined {
  if (worst >= MARK_FLOOR) return undefined;
  const s = toSrgb(worst);
  const need = (toSrgb(MARK_FLOOR) - s) / (250 / 255 - s);
  return Math.min(0.85, Math.max(0.62, Math.ceil(need * 100) / 100));
}

export function guardFor(ink: Ink, worst: number): number | undefined {
  const base = ink === "light" ? 0.55 : 0.62;
  const g = ink === "light" ? 15 / 255 : 250 / 255;
  // The luminance the guarded patch may reach: light ink 0.731 (#E2DED6), dark ink 0.027 (#2A2E33),
  // at 5.2:1. 4.8 left a widget over Abstract 05 at 4.1 to 4.4 on a phone: the WebGL glass shades
  // its body a few percent and its rim pulls in picture from outside the box.
  const target = ink === "light" ? (0.731 + 0.05) / 5.2 - 0.05 : 5.2 * (0.027 + 0.05) - 0.05;
  const s = toSrgb(worst);
  const t = toSrgb(target);
  const need = ink === "light" ? (s - t) / (s - g) : (t - s) / (g - s);
  if (!(need > base)) return undefined;
  return Math.min(0.85, Math.ceil(need * 100) / 100);
}


/* ---------- Sections, snapshot and lookup ---------- */

/** The hero's elements that pick their own ink (inside #top), and the panels that open over it. */
// Round 16: the dock's flyouts (.td-pop) and its toast (.td-toast) are measured too.
// KD-294: the hero's Download free and Buy row after launch (.hi-refund, TrialActions) reads its own
// patch: its captions sit straight on the wallpaper below the text block's glow, and over Light
// turn's ember the refund line read 4.43:1 on the hero's ink (1440, every frame).
const TARGETS = [".hi-text", ".hi-refund", ".hi-card", ".site-pill", ".tray", ".kit-w", ".isl", ".kdock", ".hk-keys", ".scene-hint", ".wpk-panel", ".qs-panel", ".edit-tray", ".td-pop", ".td-toast"];

const PANELS = [".wpk-panel", ".qs-panel", ".edit-tray"];

/** The wide dock's groups, left to right (Dock.tsx, data-g). */
const PARTS = ["apps", "widgets", "tray"];

/** A box in the desktop's own 0..1 coordinates. */
type Box = [number, number, number, number];
type Part = { el: HTMLElement; name: string; b: Box };
type Dock = { el: HTMLElement; b: Box; parts: Part[] };
/** Where each section sat when the page was last settled. */
type Snap = { id: number; aspect: number; deskW: number; items: { el: HTMLElement; b: Box; bare?: boolean; marked?: boolean }[]; docks: Dock[]; nav: Box | null };
/** One wallpaper's answer for a snapshot: what to write. */
type Result = { snap: number; items: (Leg | null)[]; docks: DockResult[]; nav: Leg | null };
type DockResult = { split: null | { fills: [string, string, string]; x1: number; x2: number; legs: (Leg | null)[] } };

let current: { src: string; fallback: Grid | null } | null = null;
let snap: Snap | null = null;
let snapId = 0;
/** Results by wallpaper, for the snapshot they were worked out for. */
const table = new Map<string, Result>();
/** The wallpapers the hero can show (each Scene's), registered once; worked out ahead at idle. */
const known = new Map<string, Grid | null>();
/** A wide dock's part boxes as last seen under each wallpaper (a Scene's dock holds its own apps and widgets). */
const partsSeen = new Map<string, Box[][]>();
/** Loaded grids, synchronously (the promise map above is for loading). */
const ready = new Map<string, Grid>();

/** The wallpaper the hero shows now: its result comes from the lookup, written at once. */
export function setLegibilityWall(src: string, fallback: Grid | null) {
  if (current?.src === src) return;
  const switching = current !== null;
  current = { src, fallback };
  if (switching) lastSwitch = now();
  apply();
  // Settle (snapshot again, check the dock's parts for this Scene) once the switch is over.
  measureSoon();
}
/** Round 17: Scene wallpapers have their own grids (wallLumaFine.ts); nothing to fall back on. */
export function sceneFallbackGrid(scene: Scene): Grid | null {
  void scene;
  return null;
}

/**
 * The wallpapers the hero can switch to (every Scene's, for this screen size). Their
 * grids load and their results are worked out at idle, so a switch never samples.
 */
export function prepareLegibility(walls: { src: string; fallback: Grid | null }[]) {
  for (const w of walls) if (!known.has(w.src)) known.set(w.src, w.fallback);
  idle(precompute);
}

/** Measures again once the page is settled (after a wallpaper, layout or panel change; never during a switch). */
export function measureSoon() {
  if (typeof window === "undefined") return;
  // A surface that just mounted joins the snapshot now, so a switch before the settle covers it.
  joinNew();
  if (queued) window.clearTimeout(queued);
  const wait = Math.max(30, lastSwitch + QUIET - now());
  queued = window.setTimeout(() => {
    queued = 0;
    if (now() - lastSwitch < QUIET) return measureSoon();
    // Soon after a switch, only in real idle time; otherwise (a panel, a resize) within 300 ms.
    idle(() => void settle(), now() - lastSwitch < 5000 ? undefined : 300);
  }, wait);
}

/** A switch's quiet time: no reads until the Scene change has played out. */
const QUIET = 1000;
let lastSwitch = -Infinity;
let queued = 0;
const now = () => performance.now();
function idle(fn: () => void, timeout?: number) {
  if (typeof window === "undefined") return;
  const w = window as Window;
  if (typeof w.requestIdleCallback === "function") w.requestIdleCallback(fn, timeout ? { timeout } : undefined);
  else w.setTimeout(fn, 1);
}

/** The grid for a wallpaper if it's ready, else its fallback (never waits, never samples). */
function gridNow(src: string, fallback: Grid | null): Grid | null {
  if (src.startsWith("scene:")) return fallback;
  const hit = ready.get(src);
  if (hit) return hit;
  // Round 18: a wallpaper not worked out yet (a pick restored at load) whose grid is already in
  // the loaded module: decoded now (a few thousand bytes, no DOM reads), not a second later.
  const g = src.startsWith("wall:") ? lumaLoaded?.[src.slice(5)] : undefined;
  if (!g) return fallback;
  const grid = decodeGrid(g);
  ready.set(src, grid);
  return grid;
}
async function gridLoaded(src: string, fallback: Grid | null): Promise<Grid | null> {
  if (src.startsWith("scene:")) return fallback;
  if (src.startsWith("wall:")) {
    const hit = ready.get(src);
    if (hit) return hit;
    const g = (await lumaGrids())[src.slice(5)];
    if (!g) return fallback;
    const grid = decodeGrid(g);
    ready.set(src, grid);
    return grid;
  }
  const g = await loadGrid(src);
  if (g) ready.set(src, g);
  return g ?? fallback;
}

/** One read pass: where every section sits now. Only called when the page is settled. */
/**
 * Round 25: the boxes come from a one-shot IntersectionObserver, which reports them from the
 * browser's own rendering step: no script reads layout, so a snapshot never forces a restyle
 * (a getBoundingClientRect pass at idle forced a whole section's restyle after it was released).
 */
function boxesOf(els: Element[]): Promise<Map<Element, DOMRectReadOnly>> {
  return new Promise((resolve) => {
    const out = new Map<Element, DOMRectReadOnly>();
    if (!els.length || typeof IntersectionObserver === "undefined") return resolve(out);
    const done = () => {
      window.clearTimeout(late);
      io.disconnect();
      resolve(out);
    };
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) out.set(e.target, e.boundingClientRect);
      if (out.size >= els.length) done();
    });
    // An element removed before the observer reports never does: go with what came in.
    const late = window.setTimeout(done, 1000);
    for (const el of els) io.observe(el);
  });
}

/** The surfaces that pick their own ink, as they are in the page now (a query, no layout reads). */
function targetEls(): HTMLElement[] {
  const els: HTMLElement[] = [];
  // Panels can render outside the hero (the picker is portalled to the page root).
  for (const sel of TARGETS) document.querySelectorAll<HTMLElement>(PANELS.includes(sel) ? sel : `#top ${sel}`).forEach((el) => els.push(el));
  return els;
}

/**
 * Round 34: a surface that mounts while a switch's quiet time holds the settle pass back (the
 * toast rising just before a Scene key) was in no snapshot, so the next switch wrote every
 * other surface's ink and left it on the tone it mounted with: dark glass and light ink over
 * Focus's light wallpaper, 4.38:1 at 1366. It joins the snapshot now. Its box comes from the
 * same IntersectionObserver pass as a snapshot's, so nothing forces layout, and the current
 * wallpaper's answer for it is plain arithmetic on the grid. The settle pass refines it later.
 */
let joining = false;
function joinNew() {
  const s0 = snap;
  if (joining || !s0) return;
  const desk = document.querySelector<HTMLElement>("#top .desktop");
  if (!desk) return;
  const have = new Set<Element>(s0.items.map((x) => x.el));
  const fresh = targetEls().filter((el) => !have.has(el));
  if (!fresh.length) return;
  joining = true;
  void boxesOf([desk, ...fresh]).then((box) => {
    joining = false;
    const s = snap;
    const d = box.get(desk);
    if (!s || !d || d.width < 10 || d.height < 10 || !desk.isConnected) return;
    const known = new Set<Element>(s.items.map((x) => x.el));
    const add = fresh
      .map((el) => ({ el, r: box.get(el) }))
      .filter((x): x is { el: HTMLElement; r: DOMRectReadOnly } => !!x.r && x.r.width >= 2 && x.r.height >= 2 && x.el.isConnected && !known.has(x.el))
      .map((x) => ({ el: x.el, b: [(x.r.left - d.left) / d.width, (x.r.top - d.top) / d.height, (x.r.right - d.left) / d.width, (x.r.bottom - d.top) / d.height] as Box, bare: x.el.matches(BARE), marked: x.el.matches(MARKED) }));
    if (!add.length) return;
    snap = { ...s, id: ++snapId, items: [...s.items.filter((x) => x.el.isConnected), ...add] };
    if (apply()) engine.kick(200);
    idle(precompute);
  });
}

async function snapshot(): Promise<Snap | null> {
  const desk = document.querySelector<HTMLElement>("#top .desktop");
  if (!desk) return null;
  const els = targetEls();
  const navEl = document.querySelector<HTMLElement>(".topnav");
  // Round 16: a wide dock's three parts (the apps, the widgets, the tray) are read on their own.
  const dockEls = [...document.querySelectorAll<HTMLElement>("#top .kdock.is-wide")].map((el) => {
    watchParts(el);
    const parts = PARTS.map((name) => el.querySelector<HTMLElement>(`:scope > [data-g="${name}"]`)).filter((p): p is HTMLElement => !!p);
    return { el, parts };
  });
  const all = new Set<Element>([desk, ...els, ...dockEls.flatMap((k) => [k.el, ...k.parts])]);
  if (navEl) all.add(navEl);
  const box = await boxesOf([...all]);
  const at = (el: Element) => box.get(el) ?? new DOMRectReadOnly();
  const d = at(desk);
  if (d.width < 10 || d.height < 10 || !desk.isConnected) return null;
  const rel = (r: DOMRectReadOnly): Box => [(r.left - d.left) / d.width, (r.top - d.top) / d.height, (r.right - d.left) / d.width, (r.bottom - d.top) / d.height];
  const items = els.map((el) => ({ el, r: at(el) })).filter((x) => x.r.width >= 2 && x.r.height >= 2).map((x) => ({ el: x.el, b: rel(x.r), bare: x.el.matches(BARE), marked: x.el.matches(MARKED) }));
  const nav = navEl ? at(navEl) : null;
  const docks = dockEls.map((k) => ({ el: k.el, b: rel(at(k.el)), parts: k.parts.map((p) => ({ el: p, name: p.dataset.g as string, b: rel(at(p)) })) }));
  return { id: ++snapId, aspect: d.width / d.height, deskW: d.width, items, docks, nav: nav && nav.bottom > d.top && nav.top < d.bottom ? rel(nav) : null };
}

/** Pure arithmetic: a wallpaper's result for a snapshot (no DOM reads). */
function resultFor(g: Grid, s: Snap, src: string): Result {
  const box = (b: Box, bare = false, marked = false) => classify(g, s.aspect, b[0], b[1], b[2], b[3], bare, marked);
  const seen = partsSeen.get(src);
  return {
    snap: s.id,
    items: s.items.map((x) => box(x.b, x.bare, x.marked)),
    docks: s.docks.map((k, i) => splitFor(k, seen?.[i], box, s.deskW)),
    nav: s.nav ? box(s.nav) : null,
  };
}

/**
 * Owner, round 16: the dock's tiles, its tray and Edit take their ink from the wallpaper
 * behind them, not from the dock as a whole. One wide dock can span a light and a dark
 * zone: each part (the apps, the widgets, the tray with Wallpaper and Edit) is read over
 * its own stretch of the dock, the whole dock height, from the middle of the gap before it
 * to the middle of the gap after. When the parts agree, nothing changes: the dock's own
 * ink and glass hold. When they don't, each part gets its own tone (data-tone,
 * data-tone-mix on the part), and the dock's glass takes each part's fill under it: a
 * left-to-right gradient that changes over the separators (data-leg-split, --leg-x1 and
 * --leg-x2; globals.css, "Round 16: dock and keys legibility"). A mixed part keeps the
 * stronger fill. The part boxes are the ones last seen under this wallpaper (each Scene's
 * dock holds its own apps and widgets), else the snapshot's.
 */
function splitFor(k: Dock, seen: Box[] | undefined, box: (b: Box) => Leg, deskW: number): DockResult {
  const boxes = seen && seen.length === k.parts.length ? seen : k.parts.map((p) => p.b);
  const shown = boxes.map((b, i) => ({ b, i })).filter((x) => (x.b[2] - x.b[0]) * deskW >= 2);
  if ((k.b[2] - k.b[0]) * deskW < 2 || shown.length < 2) return { split: null };
  const cuts = shown.slice(1).map((p, j) => (shown[j].b[2] + p.b[0]) / 2);
  const legs = shown.map((_, j) => box([j ? cuts[j - 1] : k.b[0], k.b[1], j < cuts.length ? cuts[j] : k.b[2], k.b[3]]));
  if (legs.every((l) => l.ink === legs[0].ink && l.mixed === legs[0].mixed)) return { split: null };
  const fill = (l: Leg) => `${l.ink}${l.mixed ? "-mix" : ""}`;
  // The glass's three stops: apps, middle, tray. With two parts the middle is the tray's.
  const stops = shown.length === 2 ? [legs[0], legs[1], legs[1]] : legs;
  const perPart: (Leg | null)[] = k.parts.map(() => null);
  shown.forEach((x, j) => (perPart[x.i] = legs[j]));
  return {
    split: {
      fills: [fill(stops[0]), fill(stops[1]), fill(stops[2])],
      x1: (cuts[0] - k.b[0]) * deskW,
      x2: ((cuts[1] ?? cuts[0]) - k.b[0]) * deskW,
      legs: perPart,
    },
  };
}

/** The measured ink as written, keyed for the head script (lib/bootPick.ts, BootInk). */
function inkOf(s: Snap): Record<string, string> {
  const out: Record<string, string> = {};
  const keyOf = (el: Element) => {
    for (const sel of TARGETS) {
      if (!el.matches(sel)) continue;
      // Follow-up (24 Dec): counted among the shown ones, as the head script counts them. The server's
      // page holds the laptop desk's widgets too, hidden on a phone, and the index counted on the
      // hydrated page (one widget at 390) put the record's ink on a hidden one before hydration.
      const i = [...document.querySelectorAll(`#top ${sel}`)].filter((e) => !e.checkVisibility || e.checkVisibility()).indexOf(el);
      if (i >= 0) return `${sel}|${i}`;
    }
    return null;
  };
  // "dark", "dark:1" (mixed), "dark:1:0.66" (mixed, with the guard it needs).
  const leg = (el: HTMLElement) => {
    if (!el.dataset.tone) return "";
    if (!el.hasAttribute("data-tone-mix")) return el.dataset.tone;
    const g = el.style.getPropertyValue("--leg-guard");
    return `${el.dataset.tone}:1${g ? `:${g}` : ""}`;
  };
  for (const x of s.items) {
    const k = x.el.isConnected && keyOf(x.el);
    if (k) out[k] = leg(x.el);
  }
  for (const d of s.docks) {
    const k = d.el.isConnected && keyOf(d.el);
    if (!k) continue;
    const e = d.el;
    out[`${k}|dock`] = e.hasAttribute("data-leg-split") ? [e.dataset.legApps, e.dataset.legWidgets, e.dataset.legTray, e.style.getPropertyValue("--leg-x1"), e.style.getPropertyValue("--leg-x2")].join(",") : "";
    for (const p of d.parts) out[`${k}|${p.name}`] = p.el.dataset.legPart ? leg(p.el) : "";
  }
  return out;
}

const legTone = (l: Leg | null): ToneLeg | null => (l ? { tone: toneForInk(l.ink), mixed: l.mixed, ...(l.mixed && l.guard ? { guard: l.guard } : {}) } : null);

/** Writes a result through the one writer (lib/tone.ts), only where it changes. Returns whether anything did. */
function write(s: Snap, r: Result): boolean {
  let changed = false;
  const items: [Element, ToneLeg | null][] = [];
  const put = (el: HTMLElement, l: Leg | null) => {
    const want = legTone(l);
    const mix = el.hasAttribute("data-tone-mix");
    const guard = el.style.getPropertyValue("--leg-guard");
    if (want ? el.dataset.tone === want.tone && mix === want.mixed && guard === (want.guard ? String(want.guard) : "") : el.dataset.tone === undefined && !mix) return;
    items.push([el, want]);
    changed = true;
  };
  s.items.forEach((x, i) => {
    if (x.el.isConnected) put(x.el, r.items[i]);
  });
  s.docks.forEach((k, i) => {
    if (!k.el.isConnected) return;
    const d = r.docks[i]?.split;
    if (!d) {
      if (k.el.hasAttribute("data-leg-split")) {
        k.el.removeAttribute("data-leg-split");
        for (const name of PARTS) k.el.removeAttribute(`data-leg-${name}`);
        changed = true;
      }
      for (const p of k.parts) {
        if (p.el.hasAttribute("data-leg-part")) p.el.removeAttribute("data-leg-part");
        put(p.el, null);
      }
      return;
    }
    const set = (a: string, v: string) => {
      if (k.el.getAttribute(a) !== v) {
        k.el.setAttribute(a, v);
        changed = true;
      }
    };
    set("data-leg-split", "");
    set("data-leg-apps", d.fills[0]);
    set("data-leg-widgets", d.fills[1]);
    set("data-leg-tray", d.fills[2]);
    const px = (v: number) => `${Math.round(v)}px`;
    if (k.el.style.getPropertyValue("--leg-x1") !== px(d.x1)) k.el.style.setProperty("--leg-x1", px(d.x1));
    if (k.el.style.getPropertyValue("--leg-x2") !== px(d.x2)) k.el.style.setProperty("--leg-x2", px(d.x2));
    k.parts.forEach((p, j) => {
      const l = d.legs[j];
      if (l) {
        if (p.el.dataset.legPart !== p.name) p.el.dataset.legPart = p.name;
      } else if (p.el.hasAttribute("data-leg-part")) p.el.removeAttribute("data-leg-part");
      put(p.el, l);
    });
  });
  // The nav's own patch while it is over the hero (else it follows the desktop's tone).
  writeTones({ items, nav: legTone(r.nav) });
  // First paint (24 Dec): the next visit opens with this patch when this wallpaper is the saved pick.
  if (current) noteBootInk(current.src, legTone(r.nav), () => inkOf(s));
  // The measured ink is in: the first frame's default guard (a pick with no ink yet) comes off.
  // The WebGL panes drew it too (engine.ts): one more frame without it.
  if (current && endBootGuard(current.src)) engine.kick(200);
  return changed;
}

/** A grid just came in: if its picture is the one shown, its result is written now (arithmetic, no reads). */
function gridArrived(src: string) {
  if (current?.src !== src) return;
  table.delete(src);
  if (apply()) engine.kick(200);
}

/** A switch: the lookup's result for the wallpaper now shown, written at once. No reads. */
function apply(): boolean {
  const want = current;
  if (!want || !snap) return false;
  let r = table.get(want.src);
  if (!r || r.snap !== snap.id) {
    // Not worked out ahead (a pick, or the layout changed since): arithmetic on the grid we
    // already hold, still no reads. The settle pass refines it.
    const g = gridNow(want.src, want.fallback);
    if (!g) {
      // Round 18: nothing to go on yet. The last wallpaper's ink would be wrong on this one, so it
      // goes: the desktop's own tone for this wallpaper (.desktop[data-tone], HeroCustomWall) holds
      // until the settle pass writes this one's. Round 25b: with the mixed-content fill, since
      // nothing says what part of the wallpaper is behind each one (on a slow machine the idle
      // work that knows it had not run, and clear glass held 4.3:1 over Chill's sun).
      const desk = toneOf("desk");
      const leg: Leg | null = desk ? { ink: desk === "dark" ? "light" : "dark", mixed: true } : null;
      return write(snap, { snap: snap.id, items: snap.items.map(() => leg), docks: snap.docks.map(() => ({ split: null })), nav: null });
    }
    r = resultFor(g, snap, want.src);
    table.set(want.src, r);
  }
  // The WebGL panes read these attributes in the frame the switch already draws.
  return write(snap, r);
}

/** The settled pass: one snapshot, this wallpaper's result written, the rest worked out at idle. */
async function settle() {
  const want = current;
  if (!want) return;
  const g = await gridLoaded(want.src, want.fallback);
  if (!g || current !== want) return;
  if (now() - lastSwitch < QUIET) return measureSoon();
  const s = await snapshot();
  if (!s) return;
  // A switch while the boxes were on their way: this snapshot is for the old wallpaper's moment.
  if (current !== want || now() - lastSwitch < QUIET) return measureSoon();
  snap = s;
  // This wallpaper's dock parts as they sit now (its Scene's own apps and widgets).
  partsSeen.set(
    want.src,
    s.docks.map((k) => k.parts.map((p) => p.b)),
  );
  const r = resultFor(g, s, want.src);
  table.set(want.src, r);
  // Draw one WebGL frame for a change made while the engine sleeps (reduced motion, a held dock).
  if (write(s, r)) engine.kick(200);
  idle(precompute);
}

/** At idle: every known wallpaper's grid loaded and its result worked out for the snapshot. */
function precompute() {
  const s = snap;
  if (!s) return;
  for (const [src, fallback] of known) {
    if (table.get(src)?.snap === s.id) continue;
    if (!src.startsWith("scene:") && !ready.has(src)) {
      // Load (decode and sample) at idle, then try again.
      void gridLoaded(src, fallback).then(() => idle(precompute));
      continue;
    }
    const g = gridNow(src, fallback);
    if (g) table.set(src, resultFor(g, s, src));
  }
}

/** Part elements already watched for size changes (edit mode, the tray's collapse). */
const watched = new WeakSet<Element>();
let partRO: ResizeObserver | null = null;
function watchParts(dock: HTMLElement) {
  if (typeof ResizeObserver === "undefined") return;
  partRO ??= new ResizeObserver(() => measureSoon());
  for (const name of PARTS) {
    const p = dock.querySelector(`:scope > [data-g="${name}"]`);
    if (p && !watched.has(p)) {
      watched.add(p);
      partRO.observe(p);
    }
  }
}
