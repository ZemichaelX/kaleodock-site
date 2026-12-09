import type { CSSProperties } from "react";
import type { Scene } from "./scenes";
import { wallLift } from "./wallLuma";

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
    "--light-angle": scene.lightAngle,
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
  // Two frames: the first paints only the controls that show the pick (card,
  // Kai, keys), so the click's frame stays small; the page-wide restyle of the
  // new tokens lands in the frame after it.
  raf = requestAnimationFrame(() => (raf = requestAnimationFrame(apply)));
  function apply() {
    const html = document.documentElement;
    const root = document.querySelector<HTMLElement>(".experience");
    const from = html.style.background;
    html.style.background = scene.page;
    html.dataset.scene = scene.id;
    if (!root) return;
    const fade = root.querySelector<HTMLElement>(":scope > .page-fade");
    if (fade && from && from !== scene.page) {
      fade.style.background = from;
      fade.className = "page-fade is-on";
      requestAnimationFrame(() => (fade.className = "page-fade is-fading"));
    }
    // Round 15: sections off screen sit out the restyle (parked), then
    // come back one per frame, so no single frame restyles the whole page.
    park(root);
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
 */
let parked: HTMLElement[] = [];
let unparkRaf = 0;

function park(root: HTMLElement) {
  cancelAnimationFrame(unparkRaf);
  window.clearTimeout(commitTimer);
  const vh = window.innerHeight;
  const focus = document.activeElement;
  const found: { el: HTMLElement; d: number }[] = [];
  for (const el of root.querySelectorAll<HTMLElement>(":scope > main > *, :scope > footer")) {
    if (el.classList.contains("is-parked")) {
      found.push({ el, d: Math.abs(el.getBoundingClientRect().top) });
      continue;
    }
    const r = el.getBoundingClientRect();
    if (r.height === 0 || (r.bottom > 0 && r.top < vh)) continue;
    if (focus && el.contains(focus)) continue;
    el.style.containIntrinsicBlockSize = `${r.height}px`;
    found.push({ el, d: r.top < 0 ? -r.bottom : r.top });
  }
  for (const { el } of found) el.classList.add("is-parked");
  parked = found.sort((a, b) => a.d - b.d).map((f) => f.el);
}

let waitCommit = 0;
let commitTimer = 0;

/**
 * The page-wide React update for the Scene (state.tsx) has committed: the parked
 * sections can come back now. Before it, they stay parked, so the layout reads in
 * that commit (Framer Motion's) restyle only what is on screen.
 */
export function sceneCommitted() {
  if (!waitCommit) return;
  waitCommit = 0;
  window.clearTimeout(commitTimer);
  unparkRaf = requestAnimationFrame(unparkStep);
}

function unparkLater() {
  cancelAnimationFrame(unparkRaf);
  window.clearTimeout(commitTimer);
  if (!parked.length) return;
  // Wait for the React commit (or 1.5s at most), then one section per frame.
  waitCommit = 1;
  commitTimer = window.setTimeout(sceneCommitted, 1500);
}

function unparkStep() {
  const el = parked.shift();
  if (el) {
    el.classList.remove("is-parked");
    el.style.containIntrinsicBlockSize = "";
  }
  if (parked.length) unparkRaf = requestAnimationFrame(unparkStep);
}
