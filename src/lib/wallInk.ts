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
 * - A hidden tab, or the hero off screen: at once. Reduced motion follows the wallpaper too
 *   (overnight round): its 200 ms fade still runs, and at once put dark ink on the last
 *   Scene's dark wallpaper for that fade's first half (1.15:1, Code to Create).
 *
 * Round 25 (owner): the ink changes as one piece in the frame the wallpaper passes half
 * (inkStartMs), with no crossfade. Only the latest switch writes: a quicker one replaces it.
 */
let seq = 0;
let painted: SceneId | null = null;
/** Round 25d: the canvas's first showing, held while the latest switch's ink is on its way (engine.holdReveal). */
let letReveal: (() => void) | null = null;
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

/** The CSS layer fading in for each Scene, with its fade and when it started (HeroSceneWall registers it while it fades). */
export const fadingLayers = new Map<SceneId, { el: HTMLElement; anim: Animation; quick: boolean; at: number }>();


/** The latest switch's ink, not written yet (whenWallHalf), and how to write it now. */
let pending: { id: SceneId; fire: () => void } | null = null;

/**
 * #31 (2026-12-22): a fallback under every watcher. A fade that has ended shows its wallpaper
 * whole, so the ink of that Scene is written now if it is still pending, whatever happened to
 * the watchers (a layer whose fade restarted, a canvas frame missed). Called by a CSS layer when
 * its fade ends or it is shown without one (HeroSceneWall, HeroCustomWall). Only for the latest
 * switch, and with WebGL glass only once the canvas, if it is what the hero shows, has painted
 * that Scene whole (the canvas itself writes the ink from the frame it paints: whenPainted).
 */
export function settleInk(id: SceneId) {
  if (!pending || pending.id !== id) return;
  // With WebGL glass the canvas is what the hero shows: only once it has painted this Scene
  // whole. Not while it waits for this Scene's texture (waitingFor): it runs its crossfade then
  // but keeps painting the last wallpaper, and drawnMix reaches 1 over the old picture (CI on
  // 8919655, 390 dark, Desktop to Focus @150 ms: Focus's dark ink on the night wallpaper, 1.12:1,
  // fired from the CSS layer under the canvas).
  if (engine.desktopShowing && engine.deskOnScreen && (engine.sceneB !== id || engine.waitingFor === id || engine.drawnMix < 1)) return;
  pending.fire();
}

/** A CSS layer's fade: its share of the frame now, and whether the ink's moment has come. */
export function layerFade(el: HTMLElement, anim: Animation | null, quick = el.classList.contains("is-quick")) {
  if (!anim) return { at: true, share: 1 };
  const dur = Number(anim.effect?.getTiming().duration) || 300;
  // #31: a cut (reduced motion, a change of tone): the ink's moment is now.
  if (dur <= 1) return { at: true, share: 1 };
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
function watchLayer(id: SceneId, since: number, fire: () => void, when: () => boolean = () => true) {
  let raf = 0;
  // Unknown until a second frame: strict (half, no crossfade) until frames prove smooth.
  let last = -Infinity;
  const tick = (now: number) => {
    const dt = now - last;
    last = now;
    const f = fadingLayers.get(id);
    if (f?.el.isConnected && f.at >= since && when()) {
      const m = inkMoment(layerFade(f.el, f.anim, f.quick), dt);
      if (m) return fire();
    }
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(raf);
}

/**
 * KD-585: whether Scene `id`'s picture is still on its way: with the canvas as the hero's picture,
 * its texture is not on the canvas (asked here, not by waitingFor: the engine's setScene runs
 * later in this same frame); with the CSS layers, that Scene's layer has not started its fade
 * since the switch (its file not decoded yet).
 */
function pictureLate(id: SceneId, since: number) {
  if (engine.desktopShowing) return engine.waitingFor === id || !engine.sceneReady(id);
  const f = fadingLayers.get(id);
  return !(f && f.at >= since);
}

/**
 * Runs `run` (the ink's writes for Scene `id`) once that Scene's wallpaper is about half
 * painted. A later call supersedes this one.
 */
export function whenWallHalf(id: SceneId, run: () => void, since = performance.now()) {
  const my = ++seq;
  pending = { id, fire: () => fire() };
  // Round 25d: until this ink is written, the canvas may not show itself for the first time (it
  // would swap in a wallpaper the ink has not reached). One hold, the latest switch's.
  letReveal?.();
  letReveal = engine.holdReveal();
  let done = false;
  let viaEngine = false;
  const cancels: (() => void)[] = [];
  // A layer left from an earlier switch to this Scene never counts: only one whose fade started
  // since the switch (`since`, the switch's own moment). Round 25b: not a delete here, which
  // dropped the new layer when its commit landed before this call (a slow frame), and left the
  // ink to the 2 s safety net while the wallpaper had long changed.
  const fire = () => {
    if (done) return;
    done = true;
    if (pending?.id === id && my === seq) pending = null;
    cancels.forEach((c) => c());
    if (my !== seq) return;
    const go = () => {
      if (my !== seq) return;
      run();
      painted = id;
      letReveal?.();
      letReveal = null;
      listeners.forEach((fn) => fn());
    };
    // From the engine's own frame (whenPainted) the canvas paints right after; from anywhere
    // else (a CSS layer's fade, the net) the write waits for the canvas's next paint when the
    // canvas is what the hero shows, so the glass's tint changes with the ink (engine.beforePaint).
    if (viaEngine || document.hidden || !engine.deskOnScreen) go();
    else engine.beforePaint(go);
  };
  // KD-585: off screen, at once only if the new Scene's picture is not still on its way. A late
  // file (the canvas waiting for its texture, or the CSS layer not yet fading in) wrote the ink at
  // the pick, and a visitor who scrolled back before the file came read Focus's dark text on the
  // Desktop's night picture (1.00:1). Then the watchers below decide, as on screen.
  // KD-598: a hidden tab the same way. Its frames don't run, but a screenshot of it can run one,
  // and the ink was written at once on the last picture, 1.00:1 when the tab was shown, until the
  // file came. Now the ink waits, and once the tab is shown it goes with the picture there.
  if ((document.hidden || !engine.deskOnScreen) && !pictureLate(id, since)) return fire();
  // Round 25b: the ink follows the picture that is on screen. With WebGL that is the canvas once
  // it has drawn; until then (the night pair or a Scene's image not on it yet) the CSS layers
  // under the hidden canvas are, and their fade decides (the canvas had faded Focus in, unseen,
  // and the ink went with it while the night pair was what the visitor saw).
  // Round 25d: decided in each frame, by what that frame shows, never once at the switch: both
  // watch, and each acts only while its picture is the one on screen. Chosen at the switch (the
  // CSS layers, WebGL still warming up), the ink stayed on the CSS layer's clock after the canvas
  // had shown the new wallpaper whole.
  cancels.push(
    engine.whenPainted(
      () => engine.desktopShowing && engine.sceneB === id && engine.waitingFor !== id,
      () => {
        viaEngine = true;
        fire();
      },
    ),
  );
  cancels.push(watchLayer(id, since, fire, () => !engine.desktopShowing));
  // A safety net: a canvas that stops drawing, a layer that never mounts. Not while the
  // canvas is still drawing the last wallpaper because this Scene's texture is on its way:
  // the ink waits for the wallpaper, however long that takes. Round 25b: nor while the canvas
  // has not started this Scene's crossfade yet, or is still in it, nor while the CSS layer has
  // not mounted (a slow machine's first switch took over 2 s to start: the net changed the
  // ink on the old wallpaper, dark text on the night pair for half a second).
  let t = 0;
  const busy = () => {
    // KD-585: still waiting for this Scene's texture counts off screen too (the canvas keeps the
    // last picture, and the hero can come back on screen before the file does).
    if (engine.desktopShowing) return engine.waitingFor === id || (engine.deskOnScreen && (engine.sceneB !== id || engine.drawnMix < 1));
    // Round 25b: nor while the CSS layer's fade is short of half (a first switch whose layer
    // mounted 1.2 s late had the net change the ink 2 s in, at 7% of the new wallpaper).
    const f = fadingLayers.get(id);
    return !(f && f.at >= since) || (f.el.isConnected && layerFade(f.el, f.anim, f.quick).share < 0.5);
  };
  // Round 44: busy by the frame the canvas painted (drawnMix), not the engine's clock (mix), which
  // runs a frame or more ahead of what is on screen.
  // While the canvas is busy with this Scene, the net keeps waiting (the wallpaper on screen is
  // still the last one, and so is the ink); a superseded switch never fires (seq).
  // KD-598: giving up (CSS glass, five tries) keeps the old ink: the ink belongs to the picture on
  // screen, and a file that never came left the last picture there (it wrote the new ink on it at
  // 12 s, 1.00:1, and it stayed). The watchers stay, so a file that comes later still brings it.
  const net = (left: number) => {
    t = window.setTimeout(() => {
      if (!busy()) fire();
      else if (left > 0 || engine.desktopShowing) net(Math.max(0, left - 1));
      // Given up: the canvas's first showing is no longer held for this ink. It still shows itself
      // only once it has the picture of the Scene in hand (engine: pickPending, ownPending).
      else if (my === seq) {
        letReveal?.();
        letReveal = null;
      }
    }, 2000);
  };
  net(5);
  cancels.push(() => window.clearTimeout(t));
}
