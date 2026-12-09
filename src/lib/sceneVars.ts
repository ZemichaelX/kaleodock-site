import type { CSSProperties } from "react";
import type { Scene } from "./scenes";
import { wallLift } from "./wallLuma";
import { whenIdle } from "./idle";
import { sceneWallSrc, setLegibilityWall } from "./heroLegibility";
import { hasHeroPick } from "./customWallpaper";

const INK = {
  dark: { ink: "#1B1F1D", rgb: "27 31 29" },
  light: { ink: "#F6F2EA", rgb: "246 242 234" },
};

/**
 * The ink tokens for one text colour on desk glass (round 12): dark text on light
 * glass, or light text on dark glass. Set on a widget whose own wallpaper patch
 * calls for it (Layers.tsx, wallLuma.ts), over the Scene's ink.
 */
export function inkTokens(ink: "dark" | "light"): Record<string, string | number> {
  const { ink: c, rgb } = INK[ink];
  return {
    "--ink": c,
    "--ink-rgb": rgb,
    "--ink-2": `rgb(${rgb} / 0.8)`,
    "--ink-3": `rgb(${rgb} / 0.58)`,
    "--ink-4": `rgb(${rgb} / 0.18)`,
    "--chip": `rgb(${rgb} / 0.08)`,
    // The selected segment's solid fill: the opposite of the text, as the page sets it per ink.
    "--chip-solid": ink === "light" ? "rgb(28 30 34)" : "rgb(250 247 240)",
    "--wq-pill": ink === "light" ? "rgb(255 253 248 / 0.2)" : "rgb(253 251 246)",
    "--wq-pill-edge": ink === "light" ? "rgb(255 253 248 / 0.1)" : "rgb(0 0 0 / 0.06)",
    "--glass-fb": ink === "light" ? "rgb(16 18 22 / 0.56)" : "rgb(250 247 240 / 0.66)",
    "--dg-bright": ink === "light" ? 0.8 : 1.35,
  };
}

/**
 * The page-wide Scene tokens: accent, inks, light direction and page colour, as
 * CSS custom properties on the one root element (.experience). Everything that
 * follows the Scene's colours reads them, so a Scene switch is one style write,
 * not a React re-render of every section.
 */
export function sceneVars(scene: Scene, ink: "dark" | "light"): Record<string, string | number> {
  const i = INK[ink];
  const pageInk = INK[scene.ink];
  return {
    "--accent": scene.accent,
    "--accent-ink": scene.accentInk,
    // Round 22: accent/chip, the fill for small chips that carry accent/on text.
    "--kd-accent-chip": scene.accentChip,
    "--kd-accent-on": scene.accentInk,
    "--ink": i.ink,
    "--ink-rgb": i.rgb,
    // Round 12: desk glass lifts what is behind it under dark text, deepens it under light text.
    "--dg-bright": ink === "light" ? 0.8 : 1.35,
    "--lx": scene.light[0],
    "--ly": scene.light[1],
    "--hlx": `${Math.round(50 - scene.light[0] * 50)}%`,
    "--hly": `${Math.round(50 - scene.light[1] * 50)}%`,
    "--page": scene.page,
    "--page-ink": scene.pageInk,
    "--page-ink-rgb": pageInk.rgb,
    // Round 15: the desk glass's lift for this wallpaper, here (written with the other
    // tokens, in their parked frame) rather than by React on the hero, where it
    // restyled the whole hero inside the Scene's commit.
    ...wallLift(scene.id),
  };
}

export const asStyle = (v: Record<string, string | number>) => v as CSSProperties;

let raf = 0;

/**
 * Writes a Scene's tokens and data attributes onto the root two frames on, so
 * the click's own task never forces a page-wide restyle and the click's frame
 * paints only the controls that show the pick (the browser restyles once, in
 * the next frame). No layout reads. The page
 * colour crossfades through .page-fade (opacity only). React writes the same
 * values when its own, deferred render lands.
 */
export function applySceneToRoot(scene: Scene, ink: "dark" | "light") {
  if (typeof document === "undefined") return;
  cancelAnimationFrame(raf);
  watchSections();
  // Two frames: the first paints only the controls that show the pick (card,
  // Kai, keys), so the click's frame stays small; the page-wide restyle of the
  // new tokens lands in the frame after it.
  raf = requestAnimationFrame(() => (raf = requestAnimationFrame(apply)));
  function apply() {
    // Round 17c: writes only. Which sections to park comes from the observers'
    // flags (watchSections), never from a layout read here: a read after these
    // writes forced a full-page style and layout in the switch frame.
    const html = document.documentElement;
    const root = document.querySelector<HTMLElement>(".experience");
    const from = html.style.background;
    if (root) park();
    html.style.background = scene.page;
    html.dataset.scene = scene.id;
    if (!root) return;
    const fade = root.querySelector<HTMLElement>(":scope > .page-fade");
    if (fade && from && from !== scene.page) {
      fade.style.background = from;
      fade.className = "page-fade is-on";
      requestAnimationFrame(() => (fade.className = "page-fade is-fading"));
    }
    // Round 18: the hero's Scene-dependent attributes land in this frame too, with the
    // tokens: one style recalc per switch instead of a second one when React's Scene update
    // commits (the legibility inks on the hero's text and glass, the dock's tone on <html>).
    // Only for the Scene's own wallpaper (from the precomputed lookup, no reads); a pick
    // keeps its path through HeroCustomWall. React's later writes find the same values.
    if (html.hasAttribute("data-wall-dock") && !hasHeroPick(scene.id)) {
      setLegibilityWall(sceneWallSrc(scene), null);
      if (html.dataset.wallTone !== scene.wallTone) html.dataset.wallTone = scene.wallTone;
      const veil = scene.wallVeil ?? "near";
      if (html.dataset.wallVeil !== veil) html.dataset.wallVeil = veil;
    }
    const v = sceneVars(scene, ink);
    for (const k in v) root.style.setProperty(k, String(v[k]));
    root.dataset.ink = ink;
    root.dataset.pageTone = scene.ink === "dark" ? "light" : "dark";
    unparkLater();
  }
}

/*
 * Parking (round 15, the Scene recolour hitch). Writing the Scene tokens on the
 * root restyles every element under it in one frame, and on the home page that
 * was a 30 to 60 ms task. A parked section has content-visibility: hidden at its
 * measured height, so the browser skips its subtree until it is released: the
 * switch frame restyles only what is on screen, and each parked section catches
 * up in a frame of its own, nearest first, once React's Scene update has
 * committed. Its height is fixed while parked, so nothing moves. A section
 * holding focus is never parked.
 *
 * Round 17c: no layout reads in the switch. An IntersectionObserver keeps an "in view"
 * flag per section and a ResizeObserver keeps its
 * height, both updated by the browser after layout, off the switch path. park()
 * only reads those flags.
 */
type Watched = { near: boolean; h: number; i: number };
const watched = new Map<HTMLElement, Watched>();
let watchRoot: HTMLElement | null = null;
let io: IntersectionObserver | null = null;
let ro: ResizeObserver | null = null;
let mo: MutationObserver | null = null;
const SECTIONS = ":scope > main > *, :scope > footer";

function rewatch() {
  if (!watchRoot || !io || !ro) return;
  const list = [...watchRoot.querySelectorAll<HTMLElement>(SECTIONS)];
  for (const el of [...watched.keys()]) if (!list.includes(el)) {
    io.unobserve(el);
    ro.unobserve(el);
    watched.delete(el);
  }
  list.forEach((el, i) => {
    const w = watched.get(el);
    if (w) w.i = i;
    else {
      // Until the observers report, a section counts as near (never parked blind).
      watched.set(el, { near: true, h: 0, i });
      io!.observe(el);
      ro!.observe(el);
    }
  });
}

/** Starts the observers once (the first switch, or at idle after load from state.tsx). */
export function watchSections() {
  if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;
  const root = document.querySelector<HTMLElement>(".experience");
  if (!root || root === watchRoot) return;
  io?.disconnect();
  ro?.disconnect();
  mo?.disconnect();
  watched.clear();
  watchRoot = root;
  io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const w = watched.get(e.target as HTMLElement);
        if (w) w.near = e.isIntersecting;
      }
    },
    // In view only (as round 15 parked): a section half a screen away restyles later, in a
    // frame of its own, not in the switch frame.
    { rootMargin: "0px" },
  );
  ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const w = watched.get(e.target as HTMLElement);
      // A parked section reports its intrinsic size (the height it had): keep it.
      if (w && !(e.target as HTMLElement).classList.contains("is-parked")) w.h = e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height;
    }
  });
  // Sections come and go (lazy ones mount late): keep the list current.
  const main = root.querySelector(":scope > main");
  mo = new MutationObserver(rewatch);
  mo.observe(root, { childList: true });
  if (main) mo.observe(main, { childList: true });
  rewatch();
}

let parked: HTMLElement[] = [];

function park() {
  window.clearTimeout(unparkTimer);
  cancelIdle?.();
  cancelIdle = null;
  const focus = document.activeElement;
  // The nearest section on screen, by order: parked ones come back nearest first.
  let anchor = -1;
  for (const w of watched.values()) if (w.near && (anchor < 0 || w.i < anchor)) anchor = w.i;
  const found: { el: HTMLElement; d: number }[] = [];
  for (const [el, w] of watched) {
    if (el.classList.contains("is-parked")) {
      found.push({ el, d: Math.abs(w.i - anchor) });
      continue;
    }
    if (w.near || w.h === 0) continue;
    if (focus && el.contains(focus)) continue;
    el.style.containIntrinsicBlockSize = `${w.h}px`;
    found.push({ el, d: Math.abs(w.i - anchor) });
  }
  for (const { el } of found) el.classList.add("is-parked");
  parked = found.sort((a, b) => a.d - b.d).map((f) => f.el);
}

/*
 * Round 17d: when parked sections come back. Each one restyles its whole subtree in the
 * frame it is released (700 to 1,000 elements), and releasing them one per frame right
 * after every switch made a dozen heavy frames per switch. Now:
 *  - one comes back as soon as it is within a quarter screen of the viewport (its own observer),
 *    so a section is never blank as it scrolls in;
 *  - the rest come back at idle, one per idle slot and 120 ms apart, once no Scene has
 *    been switched for 1.5 s. Switching on and on, they stay parked.
 */
const QUIET_MS = 1500;
let lastPark = 0;
let unparkTimer = 0;
let cancelIdle: (() => void) | null = null;
let approach: IntersectionObserver | null = null;

function release(el: HTMLElement) {
  el.classList.remove("is-parked");
  el.style.containIntrinsicBlockSize = "";
  const i = parked.indexOf(el);
  if (i >= 0) parked.splice(i, 1);
  approach?.unobserve(el);
}

function watchApproach(els: HTMLElement[]) {
  if (typeof IntersectionObserver === "undefined") return;
  approach ??= new IntersectionObserver(
    (entries) => {
      for (const e of entries) if (e.isIntersecting && e.target.classList.contains("is-parked")) release(e.target as HTMLElement);
    },
    // A quarter screen ahead: enough to restyle a section before it scrolls in, and the one
    // under the pinned hero (450 px below the fold at 1440x900) stays parked while switching.
    { rootMargin: "25% 0px 25% 0px" },
  );
  for (const el of els) approach.observe(el);
}

function unparkLater() {
  window.clearTimeout(unparkTimer);
  cancelIdle?.();
  cancelIdle = null;
  lastPark = performance.now();
  if (!parked.length) return;
  watchApproach(parked);
  unparkTimer = window.setTimeout(unparkStep, QUIET_MS);
}

function unparkStep() {
  if (performance.now() - lastPark < QUIET_MS) {
    unparkTimer = window.setTimeout(unparkStep, QUIET_MS - (performance.now() - lastPark));
    return;
  }
  cancelIdle = whenIdle(() => {
    cancelIdle = null;
    const el = parked[0];
    if (el) release(el);
    if (parked.length) unparkTimer = window.setTimeout(unparkStep, 120);
  });
}
