"use client";

import { engine, inkStartMs, quickEase, sceneEase } from "./glass/engine";
import type { SceneId } from "./scenes";

/**
 * Round 24b (owner): the text's tone follows the wallpaper that is actually painted more than
 * half, with one rule for a Scene switch and for a wallpaper pick:
 *
 * - WebGL: the engine calls back from the frame its canvas paints the new wallpaper past its
 *   ink moment (engine.whenPainted), however late a texture upload or a busy frame made it.
 * - CSS glass: the new layer's fade (HeroSceneWall, .wall-in) is a main-thread animation, so it
 *   moves in the same frames as the text; its timing is read each frame (no style reads).
 * - Reduced motion, a hidden tab, or the hero off screen: at once.
 *
 * The ink starts its 120 ms crossfade a little before half (inkStartMs), so the text is
 * halfway when the wallpaper is. Only the latest switch writes: a quicker one replaces it.
 */
let seq = 0;
let painted: SceneId | null = null;
const listeners = new Set<() => void>();

/** The Scene whose wallpaper is painted more than half (null before the first switch: the Scene in state). */
export const paintedSceneStore = {
  subscribe(fn: () => void) {
    listeners.add(fn);
    return () => void listeners.delete(fn);
  },
  get: () => painted,
  server: () => null as SceneId | null,
};

/** The CSS layer fading in for each Scene (HeroSceneWall registers it while it fades). */
export const fadingLayers = new Map<SceneId, HTMLElement>();

function reducedNow() {
  return !!document.querySelector(".experience[data-reduced]") || (typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches);
}

/** A CSS layer's fade: its share of the frame now, and whether the ink's moment has come. */
export function layerFade(el: HTMLElement, anim: Animation | null) {
  if (!anim) return { at: true, share: 1 };
  const quick = el.classList.contains("is-quick");
  const dur = Number(anim.effect?.getTiming().duration) || 300;
  const t = anim.playState === "finished" ? dur : Math.max(0, Number(anim.currentTime ?? 0));
  const x = Math.min(1, t / dur);
  const share = quick ? quickEase(x) : sceneEase(x);
  return { at: t >= inkStartMs(dur, quick), share };
}

/**
 * The ink's moment for a fade this frame: null to wait, else whether to snap (no crossfade).
 * Smooth frames: at the lead (the crossfade is halfway when the wallpaper is). Frames over
 * 34 ms (a busy or weak machine): a crossfade can't play out, so at once, in the frame the
 * wallpaper passes half. The engine applies the same rule (checkPainted).
 */
export function inkMoment(f: { at: boolean; share: number }, frameMs: number): null | { snap: boolean } {
  if (frameMs > 34) return f.share >= 0.5 ? { snap: true } : null;
  return f.at ? { snap: f.share >= 0.5 } : null;
}

/** Watches a CSS layer's fade by its animation's own clock (one getAnimations call once it is there). */
function watchLayer(id: SceneId, fire: (late: boolean) => void) {
  let raf = 0;
  let anim: Animation | null = null;
  let el: HTMLElement | undefined;
  // Unknown until a second frame: strict (half, no crossfade) until frames prove smooth.
  let last = -Infinity;
  const tick = (now: number) => {
    const dt = now - last;
    last = now;
    const cur = fadingLayers.get(id);
    if (cur !== el) {
      el = cur;
      anim = null;
    }
    if (el?.isConnected) {
      anim ??= el.getAnimations().filter((a) => (a as CSSAnimation).animationName === "wall-o-in").at(-1) ?? null;
      const m = inkMoment(layerFade(el, anim), dt);
      if (m) return fire(m.snap);
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/** For the frame the ink changes in when the wallpaper is already past half: no crossfade (globals.css, .ink-snap). */
export function snapInk() {
  const root = document.querySelector<HTMLElement>(".experience");
  if (!root) return;
  root.classList.add("ink-snap");
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove("ink-snap")));
}

/**
 * Runs `run` (the ink's writes for Scene `id`) once that Scene's wallpaper is about half
 * painted. A later call supersedes this one.
 */
export function whenWallHalf(id: SceneId, run: () => void) {
  const my = ++seq;
  let done = false;
  const cancels: (() => void)[] = [];
  // A layer left from an earlier switch to this Scene never counts: only one that mounts now.
  fadingLayers.delete(id);
  const fire = (late = false) => {
    if (done) return;
    done = true;
    cancels.forEach((c) => c());
    if (my !== seq) return;
    if (late) snapInk();
    run();
    painted = id;
    listeners.forEach((fn) => fn());
  };
  if (document.hidden || reducedNow() || !engine.deskOnScreen) return fire();
  if (engine.effective === "webgl") cancels.push(engine.whenPainted(() => engine.sceneB === id && engine.waitingFor !== id, fire));
  else cancels.push(watchLayer(id, fire));
  // A safety net: a canvas that stops drawing, a layer that never mounts. Not while the
  // canvas is still drawing the last wallpaper because this Scene's texture is on its way:
  // the ink waits for the wallpaper, however long that takes.
  let t = 0;
  const net = (left: number) => {
    t = window.setTimeout(() => {
      if (left > 0 && engine.effective === "webgl" && engine.deskOnScreen && engine.waitingFor === id) net(left - 1);
      else fire(true);
    }, 2000);
  };
  net(5);
  cancels.push(() => window.clearTimeout(t));
}
