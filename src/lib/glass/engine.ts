"use client";

import { frame as frameloop } from "framer-motion";
import { FRAG, MAX_RECTS, VERT, WALL_FRAG } from "./shader";
import { whenIdle } from "../idle";
import { SCENE_BY_ID, hexToRgb, type GlassStyle, type SceneId } from "../scenes";

/**
 * A tiny render loop for the desktop canvas (the dock refracts with an SVG backdrop filter).
 *
 * - Panes register a DOM element; each frame the engine reads its box and
 *   radius, so Framer Motion can animate the element and the glass follows.
 * - The loop runs at full rate while something moves (scene change, Island
 *   morph, drag), drops to 30fps when only the wallpaper drifts, pauses while
 *   the page scrolls, and stops completely with reduced motion, when the tab
 *   is hidden, or when the desktop is off screen.
 * - If frames are slow, it falls back to CSS backdrop-filter glass.
 */

export type GlassLayer = "desktop" | "dock";
export type GlassMode = "webgl" | "css";

type Pane = {
  el: HTMLElement;
  layer: GlassLayer;
  /** A fixed tint amount, or null for the Glass Clear recipe's (by the ink). */
  tint: number | null;
  shadow: number;
  /**
   * How much of the wallpaper veil (setDeskTint) this pane takes while the
   * desktop's text is dark (light glass): 1 by default. The hero card has its
   * own veil in CSS, so it takes none and stays clear glass on light wallpapers.
   */
  lightVeil: number;
  /**
   * An element whose opacity the pane takes (its inline opacity, which Framer
   * Motion writes while it animates): the glass fades out with its content
   * instead of staying at full strength until the content is gone.
   */
  fade: HTMLElement | null;
  /**
   * Round 25b: whether a shown canvas has drawn this pane yet. Until it has (a pane just
   * mounted: the 390 Glass tray as the Edit overlay closes), its element carries data-gl-pending and
   * keeps the CSS glass (globals.css), so its text never sits on bare wallpaper for the frames
   * before the engine's next draw.
   */
  drawn: boolean;
};

type Surface = {
  canvas: HTMLCanvasElement;
  layer: GlassLayer;
  gl: WebGLRenderingContext;
  /** WebGL2 only: a fence after the last timed frame, and when it was set (see watchGpu). */
  fence: WebGLSync | null;
  fenceAt: number;
  /** Pass 2: the glass over the wallpaper texture (see shader.ts). */
  prog: WebGLProgram;
  loc: Record<string, WebGLUniformLocation | null>;
  /** Pass 1: the wallpaper, painted into `scene` through `fbo`. */
  progW: WebGLProgram;
  locW: Record<string, WebGLUniformLocation | null>;
  fbo: WebGLFramebuffer | null;
  scene: WebGLTexture | null;
  /** Blank textures, bound while a Scene's wallpaper isn't uploaded yet. */
  texA: WebGLTexture | null;
  texB: WebGLTexture | null;
  /**
   * One texture per Scene wallpaper, uploaded once in idle time, never on a Scene switch.
   * Keyed by Scene id, or "custom:<src>" for a wallpaper picked for a Scene (setPick).
   */
  tex: Partial<Record<string, WebGLTexture>>;
  w: number;
  h: number;
  px: number;
};

type Listener = () => void;

const uniformCache = new Map<SceneId, { col: Float32Array; lay: Float32Array }>();
const sceneUniforms = (id: SceneId) => {
  const hit = uniformCache.get(id);
  if (hit) return hit;
  const s = SCENE_BY_ID[id];
  const col = new Float32Array(24);
  s.wall.forEach((hex, i) => col.set(hexToRgb(hex), i * 3));
  const lay = new Float32Array(16);
  s.layout.forEach((v, i) => lay.set(v, i * 4));
  const out = { col, lay };
  uniformCache.set(id, out);
  return out;
};

/**
 * Extra tint for the desktop's glass panes over a busy or mid-tone wallpaper
 * (Engine.setDeskTint). The WebGL glass refracts the wallpaper sharply, with no
 * blur to average out highlights under the text, so it takes more than the CSS glass.
 */
const DESK_VEIL = { mid: 0.28, near: 0.55 };

/*
 * The safety net (fix-glass-freeze): the page must never freeze because of the
 * glass. WebGL is dropped for the rest of the session, and the CSS glass and
 * wallpaper take over, when
 * - setting up the shaders blocks the main thread for over 200ms, or creating
 *   the WebGL context takes over 2s (a first context can be slow once),
 * - any one frame takes over 200ms: its drawing calls on the main thread, or
 *   the GPU finishing it (a WebGL2 fence, polled without blocking),
 * - the first frame isn't on screen 2s after the canvas is attached. The
 *   first frame carries the one-time shader compile, so the GPU side of that
 *   frame has the 2s rule, not the 200ms one.
 * Only visible time counts: a tab loaded in the background (middle-click,
 * Ctrl+click) runs no frames, so WebGL doesn't start until the tab is first
 * shown; the timers run only while the tab is visible, pause on hide and pick
 * up on show; a frame that spans a hidden period never counts as slow; and
 * frames in the first second after the tab is shown again get 2s, like the
 * first frame (the browser repaints the page and the GPU picks up again).
 * The reason is kept in sessionStorage, so a reload in the same tab goes
 * straight to CSS glass. ?glassdebug logs every step to the console;
 * ?glassretry clears the flag; ?glassfault=init|context|frame|first simulates a fault
 * (with ?glassdebug) to test the fallback; ?glassdebug&glassguard=off turns the
 * net off (for looking at the WebGL glass on a software GPU, which is too slow
 * for it).
 */
const GUARD = { initMs: 200, contextMs: 2000, frameMs: 200, firstFrameMs: 2000, showGraceMs: 1000 };
const OFF_KEY = "kd-glass-off";
const PARALLEL_COMPLETION = 0x91b1; // KHR_parallel_shader_compile COMPLETION_STATUS_KHR

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** cubic-bezier(0.2, 0.8, 0.2, 1): the Scene switch's curve (Figma 392:21289). */
export function sceneEase(t: number) {
  // Solve x(u) = t for u (Newton), then return y(u).
  const bx = (u: number) => 3 * (1 - u) * (1 - u) * u * 0.2 + 3 * (1 - u) * u * u * 0.2 + u * u * u;
  const by = (u: number) => 3 * (1 - u) * (1 - u) * u * 0.8 + 3 * (1 - u) * u * u + u * u * u;
  let u = t;
  for (let i = 0; i < 6; i++) {
    const d = (bx(u + 1e-4) - bx(u - 1e-4)) / 2e-4;
    if (Math.abs(d) < 1e-6) break;
    u = Math.min(1, Math.max(0, u - (bx(u) - t) / d));
  }
  return by(u);
}

/**
 * Round 24b: the ink follows the wallpaper that is painted more than half. The new wallpaper's
 * share of the frame is sceneEase(t); it passes 0.5 at HALF_T of the crossfade. Round 25
 * (owner): the ink changes as one piece in that frame, with no crossfade of its own (it led
 * by 60 ms for a 120 ms crossfade): INK_LEAD_MS is 0.
 */
export const INK_LEAD_MS = 0;
export const HALF_T = (() => {
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 30; i++) {
    const mid = (lo + hi) / 2;
    if (sceneEase(mid) < 0.5) lo = mid;
    else hi = mid;
  }
  return hi;
})();
/** When the ink should start changing, in ms into a crossfade of `dur` ms (`quick`: the tone-change curve, half at 0.5). */
export const inkStartMs = (dur: number, quick = false) => Math.max(0, (quick ? 0.5 : HALF_T) * dur - INK_LEAD_MS);
/**
 * A change of tone (light to dark or back) crossfades in 250 ms on a symmetric ease-in-out
 * (cubic-bezier(0.45, 0, 0.55, 1), as .wall-in.is-quick in CSS): half is at 125 ms, late
 * enough for the ink's 120 ms crossfade to start before it and be halfway with it. The
 * Scene curve passes half after about 30 ms, too soon for any crossfade of the text.
 */
export const QUICK_FADE_MS = 250;
export { XFADE_SCRIM_PEAK } from "./cssXfade";
import { scrimPeak } from "./cssXfade";
export function quickEase(t: number) {
  const bx = (u: number) => 3 * (1 - u) * (1 - u) * u * 0.45 + 3 * (1 - u) * u * u * 0.55 + u * u * u;
  const by = (u: number) => 3 * (1 - u) * u * u + u * u * u;
  let u = t;
  for (let i = 0; i < 6; i++) {
    const d = (bx(u + 1e-4) - bx(u - 1e-4)) / 2e-4;
    if (Math.abs(d) < 1e-6) break;
    u = Math.min(1, Math.max(0, u - (bx(u) - t) / d));
  }
  return by(u);
}

/**
 * The renderer's name when it is a software one (SwiftShader, llvmpipe, Microsoft
 * Basic Render Driver), else null. Chrome hides the name behind WEBGL_debug_renderer_info;
 * other browsers return it as RENDERER already (Firefox warns on the extension).
 */
function softwareRenderer(gl: WebGLRenderingContext): string | null {
  let name = String(gl.getParameter(gl.RENDERER) ?? "");
  if (/webkit webgl/i.test(name)) {
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (ext) name = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? name);
  }
  return /swiftshader|llvmpipe|softpipe|lavapipe|software|basic render driver/i.test(name) ? name.slice(0, 80) : null;
}

class Engine {
  mode: GlassMode = "webgl";
  /** True once the desktop canvas has drawn a frame. */
  ready = false;
  reduced = false;
  style: GlassStyle = "clear";
  sceneA: SceneId = "desktop";
  sceneB: SceneId = "desktop";
  mixStart = 0;
  mixDur = 300;
  /** Frames a new crossfade holds at 0 before its clock starts (frame()). */
  private fadeWarm = 0;
  mix = 1;

  private panes = new Set<Pane>();
  private surfaces: Surface[] = [];
  private desk: HTMLElement | null = null;
  private deskVisible = true;
  private raf = 0;
  private kickUntil = 0;
  private lastFrame = 0;
  private frameCount = 0;
  private slowFrames = 0;
  private t0 = 0;
  private timeAcc = 0;
  private listeners = new Set<Listener>();
  /** Decoded wallpapers (ImageBitmap, decoded off the main thread) and their aspect ratios. Keys as Surface.tex. */
  private textures: Partial<Record<string, ImageBitmap | HTMLImageElement>> = {};
  private texAspect: Partial<Record<string, number>> = {};
  /**
   * Which texture each of the two crossfade slots shows: normally sceneA and
   * sceneB, or a picked wallpaper's key ("custom:<src>") for a Scene that has one.
   */
  private wallA = "desktop";
  private wallB = "desktop";
  /** The wallpaper picked for each Scene (see setPick), as texture keys. */
  private picks: Partial<Record<SceneId, string>> = {};
  private customLoading = new Set<string>();
  private texLoading: Partial<Record<SceneId, boolean>> = {};
  /** The Scene on screen whose own image is still on its way to the canvas (see setScene). */
  private ownWaiting: SceneId | null = null;
  private io: IntersectionObserver | null = null;
  private started = false;
  /** Why WebGL is off for this session (the safety net), or null. */
  failed: string | null = null;
  /** ?glassdebug: what the safety net saw, in order. */
  diag: string[] = [];
  /** Visible time (see visibleNow) when the first canvas was attached. */
  private attachedAt = 0;
  /** Hidden time so far, and when the current hidden period began (0 while visible). */
  private hiddenTotal = 0;
  private hiddenSince = 0;
  /** Counts hides: a measurement that started before the latest hide never counts as slow. */
  private hideEpoch = 0;
  /** Visible time when the tab was last shown (0: never hidden). */
  private shownAt = 0;
  private visListening = false;
  private drewAt = 0;
  private drewEpoch = 0;
  private firstFrameAt = 0;
  private firstTimer = 0;

  /** Round 24b: a wallpaper key's tone ("desktop", "focus", "custom:<src>"), registered by lib/customWallpaper.ts. */
  toneOf: (key: string) => "dark" | "light" | null = () => null;
  /** When this crossfade's ink should start (0..1 of mixDur). */
  private inkAt = 0;
  private halfWaiters = new Set<{ pred: () => boolean; cb: (late: boolean) => void }>();
  /** This crossfade changes the tone: the quick, symmetric curve. */
  private quick = false;
  /** The crossfade in progress changes the wallpaper's tone (light to dark or back), reduced motion included. */
  private toneChange = false;
  /** The tones of the last fade's two sides, as read when it started (fadeMs). */
  private toneFor: { key: string | null; tone: "dark" | "light" | null } = { key: null, tone: null };
  private toneFrom: { key: string | null; tone: "dark" | "light" | null } = { key: null, tone: null };
  private scrimEl: HTMLElement | null = null;
  private scrimLevel = 0;
  /**
   * Round 44: the crossfade as the desktop canvas last painted it (mix, and the new wallpaper's
   * share of that picture). `mix` runs on the clock from the frame loop; a frame whose draw came
   * late on a busy machine left the canvas behind it, and the loop stopped at mix = 1 with a
   * half-faded picture on screen. The loop now draws until the painted frame is the clock's, and
   * the contrast check reads these (window.__kdGlass with ?glassdebug), not the clock.
   */
  drawnMix = 1;
  drawnShare = 1;
  /**
   * KD-505 (CI on 507e2c8, 390 dark, Desktop to Focus @400 ms: Focus's dark ink on the night
   * wallpaper, 1.05:1): a fade that restarts at 0 has painted none of its new wallpaper yet, so the
   * painted values say so at once, not in the next paint. Left at 1 until then (the no-op fade a
   * Scene runs while its texture is on its way ends at 1), settleInk and the safety net read
   * "painted whole" in the frame the texture landed, and a CSS layer's fade ending in that frame
   * wrote the new ink over the old picture. Instant, hidden and not-ready changes set mix to 1 and
   * keep the last painted values: the next paint brings them up, and the ink is never held for it.
   */
  private restartPainted() {
    if (this.mix !== 0) return;
    this.drawnMix = 0;
    this.drawnShare = 0;
  }
  /** How much of the frame the new wallpaper paints now (0..1). */
  get share() {
    const t = Math.max(0, Math.min(1, this.mix));
    return this.quick ? quickEase(t) : sceneEase(t);
  }

  /** Whether the hero desktop is on screen (the canvas draws only then). */
  get deskOnScreen() {
    return this.deskVisible;
  }
  /**
   * Round 25b: whether the desktop's canvas is what the hero shows. It stays hidden until it
   * first draws a wallpaper it has (a pick or a Scene's own image still loading keeps it hidden),
   * and then the CSS layers under it are what is on screen. An attribute read, no style.
   * Round 25d: whatever the glass mode. A canvas that has shown itself keeps drawing the
   * wallpaper when the glass falls back to CSS (a weak machine, a slow stretch), so it is still
   * the picture the ink has to follow; only the safety net (fail) takes it off the page.
   */
  get desktopShowing() {
    return !this.failed && this.surfaces.some((s) => s.layer === "desktop" && s.canvas.dataset.drawn === "1");
  }
  /**
   * Round 25d: while a wallpaper change's ink is still on its way (lib/wallInk.ts, HeroCustomWall),
   * a canvas that has not shown itself yet stays hidden. Its first paint swaps the picture on the
   * hero from the CSS layers to the canvas (the end of a crossfade it ran unseen), so it may only
   * come once the ink matches what it paints. Shown in the middle of a switch, it put Game on
   * screen under Focus's dark ink (1.0:1) until the CSS layer the ink was following caught up.
   */
  private revealHolds = 0;
  /** Holds the first showing of the canvases; returns the release (idempotent). */
  holdReveal() {
    this.revealHolds++;
    let held = true;
    return () => {
      if (!held) return;
      held = false;
      this.revealHolds--;
      // The canvas shows itself in its next paint (the engine may be asleep).
      if (!this.revealHolds) this.kick(200);
    };
  }
  /** The Scene whose own wallpaper is still waiting for its texture (it keeps the last one on screen). */
  get waitingFor() {
    return this.ownWaiting;
  }

  /**
   * Round 24b: calls `cb` from the frame the canvas paints once `pred()` holds and the
   * crossfade has reached its ink moment (inkStartMs): the ink follows the wallpaper the
   * canvas actually paints, however late the texture or a busy frame made it. Returns a cancel.
   */
  whenPainted(pred: () => boolean, cb: (late: boolean) => void) {
    const w = { pred, cb };
    this.halfWaiters.add(w);
    this.kick(400);
    return () => void this.halfWaiters.delete(w);
  }
  private prePaint: (() => void)[] = [];
  /**
   * Round 25b: runs `fn` (tone writes) in the next frame the canvas draws, just before it paints,
   * so the panes' tint changes in the frame the ink does. A write made between draws (a CSS
   * layer's fade, the safety net) was on screen with the last frame's tint until something
   * drew again: after a crossfade the engine sleeps, and on a slow machine the dark-tinted
   * widgets kept the new dark ink. Runs at once when the canvas is not what the hero shows.
   */
  beforePaint(fn: () => void) {
    if (!this.desktopShowing || this.failed) return fn();
    this.prePaint.push(fn);
    this.kick(200);
    // Never held for long: a canvas that does not draw again (sized out, stalled) lets it through.
    // Round 44: not while the canvas on screen is mid-crossfade (the loop draws until its painted
    // frame is the clock's): the tone lands with the paint that shows the wallpaper, not on a timer
    // that can run ahead of it. Bounded: about 2 s at most.
    let tries = 0;
    const let_ = () => {
      if (this.prePaint.length && tries++ < 8 && this.desktopShowing && this.deskVisible && this.drawnMix > 0 && this.drawnMix < 1) return void window.setTimeout(let_, 250);
      this.flushPrePaint();
    };
    window.setTimeout(let_, 250);
  }
  private flushPrePaint() {
    if (this.prePaint.length) for (const fn of this.prePaint.splice(0)) fn();
  }
  private lastDt = 16;
  private checkPainted() {
    if (!this.halfWaiters.size) return;
    // Smooth frames: the ink's crossfade starts a little before half (inkAt). Slow frames
    // (over 34 ms, a busy or weak machine): a crossfade can't play out, so the ink changes at
    // once, in the frame the canvas paints the new wallpaper past half.
    const slow = this.lastDt > 34;
    const share = this.share;
    const half = 0.5;
    if (slow ? share < half : this.mix < this.inkAt) return;
    for (const w of [...this.halfWaiters]) {
      if (!w.pred()) continue;
      this.halfWaiters.delete(w);
      w.cb(slow || share >= half);
    }
  }
  /** The crossfade's length: quick when the wallpaper's tone changes. */
  private fadeMs(from: string, to: string, normal: number) {
    // The tone of the wallpaper on screen: a Scene's pick (the night pair, a chosen wallpaper)
    // when it has one. With CSS glass the canvas has no textures, so wallA/wallB stay Scene ids,
    // while the CSS layers show the pick: Desktop read "light" over its dark night wallpaper and
    // a light-to-dark switch ran as a same-tone one (no quick fade, no scrim, ink at the wrong time).
    // #31 (CI on 2c05b66): the "from" side is the wallpaper that was on screen, whose tone was
    // read when it became the target. Read again now it went wrong for a pick: picking the night
    // wallpaper over the plain Desktop has picks.desktop already set to the night key, so the
    // Desktop read dark on both sides, and a light-to-dark pick ran as a same-tone fade (a 0.3
    // scrim, the slow curve, the ink late: 3.85 to 4.2:1 on the hero at 1536).
    const shown = (w: string) => this.picks[w as SceneId] ?? w;
    const kept = from === this.toneFor.key ? this.toneFor.tone : from === this.toneFrom.key ? this.toneFrom.tone : null;
    const a = kept ?? this.toneOf(shown(from));
    const b = this.toneOf(shown(to));
    this.toneFrom = { key: from, tone: a };
    this.toneFor = { key: to, tone: b };
    this.toneChange = !!a && !!b && a !== b;
    this.quick = !this.reduced && this.toneChange;
    // #31: with reduced motion a change of tone is a cut (1 ms), the ink with it (no scrim);
    // the same tone keeps its 200 ms fade, which never passes through mid-grey.
    if (this.reduced) return this.toneChange ? 1 : 200;
    return this.quick ? QUICK_FADE_MS : normal;
  }

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }
  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  start() {
    if (this.started || typeof window === "undefined") return;
    this.started = true;
    this.t0 = performance.now();
    this.listenVisibility();
    window.addEventListener("resize", this.onResize);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.kick(1200);
  }

  /** What the page should style for: CSS glass until WebGL has really drawn. */
  get effective(): GlassMode {
    return this.mode === "webgl" && this.ready ? "webgl" : "css";
  }

  setMode(mode: GlassMode) {
    if (this.mode === mode || (mode === "webgl" && this.failed)) return;
    this.mode = mode;
    document.documentElement.dataset.glass = this.effective;
    this.emit();
    this.kick(300);
  }

  /** The dock's refraction holds the drift so the backdrop behind it is static. */
  private driftHeld = false;
  holdDrift(on: boolean) {
    if (this.driftHeld === on) return;
    this.driftHeld = on;
    if (!on) this.kick(100);
  }

  setReduced(r: boolean) {
    this.reduced = r;
    this.kick(300);
  }

  setStyle(s: GlassStyle) {
    this.style = s;
    this.kick(300);
  }

  /**
   * Round 9 (tone), from HeroCustomWall:
   * - the ink the desktop's text uses over a picked wallpaper, or null for the
   *   Scene's own. When it is the opposite of the Scene's ink, the glass takes a
   *   neutral tint for that ink instead of the Scene's (a pale tint under light
   *   text would wash it out);
   * - how much tint the desktop's glass needs over what's behind the Island
   *   (scripts/wallpaper-tone.mjs): added to each desktop pane's own amount.
   */
  private deskInk: "dark" | "light" | null = null;
  private deskVeil = 0;
  setDeskTint(ink: "dark" | "light" | null, veil: "far" | "mid" | "near" | null) {
    // Light text on dark glass gets a little tint even over a calm wallpaper:
    // thin bright detail (contour lines, stars) mustn't run through the text.
    // Round 25c (owner): no per-wallpaper veil. One protection system: glass/guard on mixed
    // patches (paint, below). The veil argument is kept for its callers and ignored.
    void veil;
    const extra = 0;
    if (this.deskInk === ink && this.deskVeil === extra) return;
    this.deskInk = ink;
    this.deskVeil = extra;
    this.kick(200);
  }
  /**
   * Round 15 (Glass Clear, Figma 389:20358): the fill is neutral, never the
   * Scene's colour: #fbfaf7 for the Light tone (dark text), #0e1014 for the Dark
   * tone (light text). Solid stays opaque dark.
   */
  private tintOf(id: SceneId) {
    if (this.style === "solid") return "#0E1013";
    const ink = this.deskInk ?? SCENE_BY_ID[id].ink;
    return ink === "light" ? "#0E1014" : "#FBFAF7";
  }

  setScene(id: SceneId, instant = false) {
    // The Scene already showing (or fading in): nothing to do. Round 10: the
    // wallpaper picker re-sends the Scene on screen after a pick; mid-crossfade
    // that used to point the canvas back at the Scene's own wallpaper until the
    // pick was uploaded (a flash of the default, then the pick).
    if (id === this.sceneB && !instant) return;
    // Continue from whatever is most visible right now.
    this.sceneA = this.mix > 0.5 ? this.sceneB : this.sceneA;
    this.sceneB = id;
    // Each Scene shows its own pick once its texture is on every canvas; until
    // then its own wallpaper, and the pick fades in when it's uploaded.
    this.wallA = this.mix > 0.5 ? this.wallB : this.wallA;
    const pick = this.picks[id];
    this.wallB = pick && this.uploaded(pick) ? pick : id;
    if (pick && this.wallB !== pick) this.loadCustom(pick, 1);
    // Round 17: a Scene whose own image isn't on the canvas yet (a switch before the idle
    // preload reached it) keeps the wallpaper on screen until it is, then crossfades
    // (queueUpload), instead of drawing its colour stand-in.
    if (this.wallB === id && SCENE_BY_ID[id].kind === "image" && !this.uploaded(id) && this.uploaded(this.wallA)) {
      this.ownWaiting = id;
      this.wallB = this.wallA;
    } else this.ownWaiting = null;
    this.mix = instant || document.hidden ? 1 : 0;
    this.restartPainted();
    this.mixStart = performance.now();
    this.fadeWarm = this.mix === 0 && this.mode === "webgl" ? 2 : 0;
    // Round 18: 300 ms (was 520), with the CSS fade (.wall-in): fewer frames re-blur the glass.
    // Round 24b: 250 ms when the wallpaper's tone changes, so the ink's change is short too.
    this.mixDur = this.fadeMs(this.wallA, this.wallB, 300);
    this.inkAt = inkStartMs(this.mixDur, this.quick) / this.mixDur;
    this.kick(this.mixDur + 200);
  }

  setWallpapers(files: Partial<Record<SceneId, string>>) {
    (Object.keys(files) as SceneId[]).forEach((id) => {
      const src = files[id];
      if (!src || this.texLoading[id]) return;
      this.texLoading[id] = true;
      // Fetch and decode in idle time, off the main thread where the browser can.
      whenIdle(() => {
        // Round 17: WebGL turned off for this visit (the safety net): no canvas will draw it.
        if (this.failed) return void (this.texLoading[id] = false);
        void this.decode(src).then((img) => {
          if (!img) return;
          if (this.failed) {
            this.texLoading[id] = false;
            if ("close" in img) img.close();
            return;
          }
          this.textures[id] = img;
          this.texAspect[id] = img.width / img.height || 1.78;
          this.surfaces.forEach((s) => this.queueUpload(s, id));
        });
      }, -1);
    });
  }

  /**
   * The wallpaper picked for a Scene, or null for the Scene's own. Each Scene
   * keeps its own pick. Like setWallpapers: fetched and decoded in idle time
   * off the main thread, uploaded to each canvas in its own idle slice, then
   * (for the Scene on screen) crossfaded in. Nothing heavy runs at click time.
   * Without a WebGL canvas it only records the pick.
   */
  setPick(scene: SceneId, src: string | null) {
    const key = src ? `custom:${src}` : null;
    if ((this.picks[scene] ?? null) === key) return;
    if (key) this.picks[scene] = key;
    else delete this.picks[scene];
    if (key) this.loadCustom(key, scene === this.sceneB ? 1 : -1);
    if (scene === this.sceneB) this.showPick();
    else this.prune();
  }

  /** The Scene on screen: fade to its pick once that's uploaded, or back to its own wallpaper. */
  private showPick() {
    const pick = this.picks[this.sceneB];
    // A new pick still loading: keep what's on screen (its upload calls this
    // again). Round 10: falling back to the Scene's own wallpaper here flashed
    // the default between rapid picks.
    if (pick && !this.uploaded(pick)) return;
    const want = pick ?? this.sceneB;
    if (want !== this.wallB) this.crossfadeTo(want);
  }

  private uploaded(key: string) {
    return this.surfaces.length > 0 && this.surfaces.every((s) => s.tex[key]);
  }

  /**
   * KD-585: whether a switch to Scene `id` can show its picture without waiting: its pick or its
   * own image is on the canvas already (setScene would not wait for a texture). A read, no state.
   */
  sceneReady(id: SceneId) {
    const pick = this.picks[id];
    if (pick && this.uploaded(pick)) return true;
    return SCENE_BY_ID[id].kind !== "image" || this.uploaded(id);
  }

  private loadCustom(key: string, priority: number) {
    if (!this.surfaces.length) return;
    if (this.textures[key]) {
      // Decoded before (picked, cleared, picked again): upload wherever it's missing.
      this.surfaces.forEach((s) => this.queueUpload(s, key, priority));
      return;
    }
    if (this.customLoading.has(key)) return;
    this.customLoading.add(key);
    const load = () => {
      void this.decode(key.slice("custom:".length)).then((img) => {
        this.customLoading.delete(key);
        if (!img) return;
        if (!Object.values(this.picks).includes(key)) {
          if ("close" in img) img.close();
          return;
        }
        this.textures[key] = img;
        this.texAspect[key] = img.width / img.height || 1.6;
        this.surfaces.forEach((s) => this.queueUpload(s, key, priority));
      });
    };
    // The Scene on screen starts fetching right away (fetch and createImageBitmap
    // run off the main thread); other Scenes' picks wait for idle time. The upload
    // always waits for an idle slice.
    if (priority > 0) load();
    else whenIdle(load, priority);
  }

  /** Crossfade the wallpaper only, 400ms (instant with reduced motion): the Scene's colours, tint and light stay as they are. */
  private crossfadeTo(wall: string) {
    this.wallA = this.mix > 0.5 ? this.wallB : this.wallA;
    this.sceneA = this.mix > 0.5 ? this.sceneB : this.sceneA;
    this.wallB = wall;
    // Instant before the canvas has first shown: nothing on screen to fade from.
    this.mix = this.reduced || document.hidden || !this.ready ? 1 : 0;
    this.restartPainted();
    this.mixStart = performance.now();
    this.fadeWarm = this.mix === 0 && this.mode === "webgl" ? 2 : 0;
    this.mixDur = this.fadeMs(this.wallA, this.wallB, 400);
    this.inkAt = inkStartMs(this.mixDur, this.quick) / this.mixDur;
    this.kick(this.mixDur + 200);
    window.setTimeout(() => this.prune(), this.mixDur + 400);
    // HeroCustomWall switches the text's tone as the new wallpaper fades in (shownWall).
    this.emit();
  }

  /** The wallpaper fading in or shown on the canvas: a Scene id, or "custom:<src>" for a pick. */
  get shownWall() {
    return this.wallB;
  }

  /** Free picked wallpapers that no Scene uses and nothing shows any more (GPU textures and bitmaps). */
  private prune() {
    const keep = new Set([...Object.values(this.picks), this.wallB, this.mix < 1 ? this.wallA : null]);
    for (const key of Object.keys(this.textures)) {
      if (!key.startsWith("custom:") || keep.has(key)) continue;
      for (const s of this.surfaces) {
        const t = s.tex[key];
        if (t) s.gl.deleteTexture(t);
        delete s.tex[key];
      }
      const img = this.textures[key];
      if (img && "close" in img) img.close();
      delete this.textures[key];
      delete this.texAspect[key];
    }
  }

  private async decode(src: string): Promise<ImageBitmap | HTMLImageElement | null> {
    try {
      if ("createImageBitmap" in window) {
        // Round 17: the hero's own file, already loaded by its <picture> or decoded ahead
        // (heroWalls.ts): read it from the HTTP cache as it is, never a second download.
        const blob = await (await fetch(src, { cache: "force-cache" })).blob();
        const full = await createImageBitmap(blob);
        // Larger than the desktop canvas ever draws (a 2x screen: the canvas stops at 1.5x and
        // about 2.4 megapixels): keep a copy at the canvas's size, so a texture holds no more
        // than it can show. The resize runs at idle, never on a switch.
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const px = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(2.4e6 / (vw * vh)));
        const k = Math.max((vw * px) / full.width, (vh * px) / full.height);
        if (k > 0.75) return full;
        const small = await createImageBitmap(full, { resizeWidth: Math.round(full.width * k), resizeHeight: Math.round(full.height * k), resizeQuality: "high" });
        full.close();
        return small;
      }
      const img = new Image();
      img.src = src;
      await img.decode();
      return img;
    } catch {
      return null;
    }
  }

  /**
   * Upload one wallpaper (a Scene's, or a custom one) to one surface, in its own
   * idle slice. Round 9: the pick for the Scene on screen (priority > 0) goes up
   * in the next frame instead, so a click in the picker shows it at once (one
   * texImage2D of an already decoded bitmap); everything else waits for idle time.
   */
  private queueUpload(s: Surface, id: string, priority = -1) {
    const when = priority > 0 ? (fn: () => void) => requestAnimationFrame(() => fn()) : (fn: () => void) => whenIdle(fn, priority);
    when(() => {
      const img = this.textures[id];
      if (!img || s.tex[id] || !this.surfaces.includes(s)) return;
      const { gl } = s;
      const tex = gl.createTexture();
      if (!tex) return;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      s.tex[id] = tex;
      if (id === this.wallA || id === this.wallB) this.kick(200);
      if (id === this.picks[this.sceneB]) this.showPick();
      if (id === this.ownWaiting && id === this.sceneB && this.uploaded(id)) {
        this.ownWaiting = null;
        if (!this.picks[this.sceneB]) this.crossfadeTo(id);
      }
    });
  }

  setDesktop(el: HTMLElement | null) {
    this.desk = el;
    this.io?.disconnect();
    if (el && "IntersectionObserver" in window) {
      this.io = new IntersectionObserver((entries) => {
        this.deskVisible = entries[0]?.isIntersecting ?? true;
        if (this.deskVisible) this.kick(200);
      });
      this.io.observe(el);
    }
  }

  /**
   * A glass pane follows a live element: its rect is read from the DOM in every
   * rendered frame (see measure), and a size change of the element (layout, the
   * card variant, the card collapsing) renders a fresh frame through the
   * ResizeObserver, so the glass never stays at an old geometry. A pane whose
   * element is hidden (display, visibility, opacity 0) or has no size draws nothing.
   */
  register(el: HTMLElement, layer: GlassLayer, opts: { tint?: number; shadow?: number; lightVeil?: number; fade?: HTMLElement | null } = {}) {
    const pane: Pane = { el, layer, tint: opts.tint ?? null, shadow: opts.shadow ?? 0.22, lightVeil: opts.lightVeil ?? 1, fade: opts.fade ?? null, drawn: false };
    el.setAttribute("data-gl-pending", "");
    this.panes.add(pane);
    if (!this.paneRO && typeof ResizeObserver !== "undefined") this.paneRO = new ResizeObserver(() => this.kick(200));
    this.paneRO?.observe(el);
    this.kick(300);
    return () => {
      this.panes.delete(pane);
      this.paneRO?.unobserve(el);
      el.removeAttribute("data-gl-pending");
      this.kick(200);
    };
  }

  private paneRO: ResizeObserver | null = null;
  private debug = typeof window !== "undefined" && /[?&]glassdebug\b/.test(window.location.search);

  /** Debugging and tests (?glassdebug): the panes drawn in the last measured frame, in CSS px. */
  debugPanes() {
    return [...(this.lastPanes ?? [])];
  }
  private lastPanes: { cls: string; x: number; y: number; w: number; h: number }[] | null = null;

  attach(canvas: HTMLCanvasElement, layer: GlassLayer): () => void {
    if (!this.failed && typeof window !== "undefined") {
      if (/[?&]glassretry\b/.test(window.location.search)) {
        try {
          sessionStorage.removeItem(OFF_KEY);
        } catch {}
      }
      let off: string | null = null;
      try {
        off = sessionStorage.getItem(OFF_KEY);
      } catch {}
      if (off) {
        this.failed = off;
        this.log(`WebGL is off for this session (${off}); ?glassretry turns it back on`);
      }
    }
    if (this.failed) {
      this.setMode("css");
      return () => {};
    }
    // Round 11: the page loads on CSS glass. WebGL waits until the load event and
    // an idle moment after it, or the first input, whichever comes first, so its
    // context, shader compile and first frame never compete with the page's own load.
    if (!this.gateOpen) {
      let stop: (() => void) | null = null;
      let gone = false;
      this.afterGate(() => {
        if (!gone) stop = this.attach(canvas, layer);
      });
      return () => {
        gone = true;
        stop?.();
      };
    }
    this.listenVisibility();
    // Loaded in a background tab: nothing starts until the tab is shown (a
    // hidden tab runs no frames, and its GPU and CPU work is deprioritized, so
    // nothing measured there would be fair). The CSS wallpaper and glass show meanwhile.
    if (document.hidden) {
      this.log(`${layer}: tab is hidden, WebGL starts when it is shown`);
      let stop: (() => void) | null = null;
      const onShow = () => {
        if (document.hidden) return;
        document.removeEventListener("visibilitychange", onShow);
        stop = this.attach(canvas, layer);
      };
      document.addEventListener("visibilitychange", onShow);
      return () => {
        document.removeEventListener("visibilitychange", onShow);
        stop?.();
      };
    }
    const t0 = performance.now();
    const attrs: WebGLContextAttributes = {
      alpha: layer === "dock",
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    };
    // WebGL2 where there is one, for its fences (a frame's GPU time, read without blocking);
    // the shader is GLSL ES 1.00 and runs on either.
    const gl = (canvas.getContext("webgl2", attrs) ?? canvas.getContext("webgl", attrs)) as WebGLRenderingContext | null;
    if (!gl) {
      this.setMode("css");
      return () => {};
    }
    // Creating the context has its own allowance, the first frame's 2s: a laptop's
    // first WebGL context can take a few hundred ms (the GPU process starting up),
    // once, without anything freezing after it.
    const contextMs = performance.now() - t0;
    if ((this.fault("context") || contextMs > GUARD.contextMs) && this.fail(`context creation ${Math.round(this.fault("context") ? GUARD.contextMs + 1 : contextMs)}ms`)) {
      this.release(canvas);
      return () => {};
    }
    // A software renderer (no GPU, a blocklisted driver, a VM) draws the glass on
    // the CPU: far too slow for it. CSS glass from the start, before any frame janks.
    const software = softwareRenderer(gl);
    if (software && this.fail(`software renderer (${software})`)) {
      this.release(canvas);
      return () => {};
    }
    const t1 = performance.now();
    // Compile and link without waiting: with KHR_parallel_shader_compile the
    // driver compiles on its own thread and the program is polled once a frame,
    // so a slow shader compiler (D3D on Windows) never blocks the page.
    const parallel = !!gl.getExtension("KHR_parallel_shader_compile");
    const built = this.build(gl);
    // The shader setup (the 200ms rule): queueing the shaders and the links.
    const initMs = performance.now() - t1;
    const kind = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext ? "webgl2" : "webgl";
    this.log(`${layer}: ${kind} context in ${contextMs.toFixed(1)}ms, shaders queued in ${initMs.toFixed(1)}ms (parallel compile: ${parallel})`);
    if ((this.fault("init") || initMs > GUARD.initMs) && this.fail(`init ${Math.round(this.fault("init") ? GUARD.initMs + 1 : initMs)}ms`)) {
      this.release(canvas);
      return () => {};
    }
    if (!built) {
      this.setMode("css");
      return () => {};
    }

    let alive = true;
    let poll = 0;
    let surface: Surface | null = null;
    // A lost context (on Windows, the driver resetting a GPU that took too
    // long) ends WebGL for the session: drawing on would only hit the GPU again.
    const onLost = () => {
      this.log(`${layer}: context lost`);
      this.fail("context lost");
    };
    canvas.addEventListener("webglcontextlost", onLost);

    const finish = () => {
      poll = 0;
      if (!alive || this.failed) return;
      const t1 = performance.now();
      const progs = this.link(gl, built);
      const linkMs = performance.now() - t1;
      this.log(`${layer}: program ready ${(performance.now() - t0).toFixed(0)}ms after attach (status check ${linkMs.toFixed(1)}ms)`);
      if (linkMs > GUARD.initMs && this.fail(`init ${Math.round(linkMs)}ms (shader compile)`)) {
        this.release(canvas);
        return;
      }
      if (!progs) {
        this.setMode("css");
        return;
      }
      surface = this.setup(canvas, layer, gl, progs);
      this.surfaces.push(surface);
      // Wallpapers decoded before this canvas existed: upload them to it too, in idle time.
      (Object.keys(this.textures) as SceneId[]).forEach((id) => this.queueUpload(surface!, id));
      // Wallpapers picked while there was no canvas (a remount, a layout switch): load them now.
      for (const [scene, key] of Object.entries(this.picks)) if (key) this.loadCustom(key, scene === this.sceneB ? 1 : -1);
      this.kick(400);
    };
    const check = () => {
      poll = 0;
      if (!alive || this.failed) return;
      if (gl.isContextLost()) return;
      if (gl.getProgramParameter(built.wallpaper.prog, PARALLEL_COMPLETION) && gl.getProgramParameter(built.glass.prog, PARALLEL_COMPLETION)) finish();
      else poll = requestAnimationFrame(check);
    };
    if (parallel) poll = requestAnimationFrame(check);
    else finish();

    this.watchFirstFrame();
    return () => {
      alive = false;
      if (poll) cancelAnimationFrame(poll);
      canvas.removeEventListener("webglcontextlost", onLost);
      if (surface) this.surfaces = this.surfaces.filter((s) => s !== surface);
      // No forced loseContext(): a remount (Strict Mode, layout switch) may reuse this canvas.
      // The context is freed with the canvas.
    };
  }

  /** Uniform locations and blank textures for a linked program. */
  private setup(canvas: HTMLCanvasElement, layer: GlassLayer, gl: WebGLRenderingContext, progs: { wallpaper: WebGLProgram; glass: WebGLProgram }): Surface {
    const names = [
      "uCanvasPx",
      "uOrigin",
      "uPx",
      "uCanvasScale",
      "uDesk",
      "uDeskScale",
      "uDeskRadius",
      "uMaskOutside",
      "uTime",
      "uMix",
      "uColA",
      "uColB",
      "uLayA",
      "uLayB",
      "uTexA",
      "uTexB",
      "uTexInfoA",
      "uTexInfoB",
      "uKindA",
      "uKindB",
      "uCount",
      "uRect",
      "uRectP",
      "uRectA",
      "uTint",
      "uAccent",
      "uLight",
      "uStyle",
      "uScene",
    ];
    // Each pass has its own uniforms; a name the program doesn't use gets null (a no-op when set).
    const loc: Surface["loc"] = {};
    const locW: Surface["loc"] = {};
    names.forEach((n) => {
      loc[n] = gl.getUniformLocation(progs.glass, n);
      locW[n] = gl.getUniformLocation(progs.wallpaper, n);
    });
    // Pass 1's target: a texture the canvas's size (sized on the first frame), through a framebuffer.
    const scene = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, scene);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, scene, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const surface: Surface = {
      canvas,
      layer,
      gl,
      fence: null,
      fenceAt: 0,
      prog: progs.glass,
      loc,
      progW: progs.wallpaper,
      locW,
      fbo,
      scene,
      texA: gl.createTexture(),
      texB: gl.createTexture(),
      tex: {},
      w: 0,
      h: 0,
      px: 1,
    };
    [surface.texA, surface.texB].forEach((tex) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    });
    return surface;
  }

  /* ---------- The safety net ---------- */

  private log(msg: string) {
    if (!this.debug) return;
    const line = `${(performance.now() / 1000).toFixed(2)}s ${msg}`;
    this.diag.push(line);
    console.info(`[glass] ${line}`);
  }

  /** ?glassdebug&glassfault=init|context|frame|first: simulate one fault, to test the fallback. */
  private fault(kind: "init" | "context" | "frame" | "first") {
    return this.debug && new RegExp(`[?&]glassfault=${kind}\\b`).test(window.location.search);
  }

  /**
   * Hide a canvas and send it nothing more. No loseContext(): it waits for the
   * GPU to finish what's queued, which is exactly the stall to avoid (9s on a
   * software GPU). The context goes with the canvas.
   */
  private release(canvas: HTMLCanvasElement) {
    delete canvas.dataset.drawn;
    canvas.style.visibility = "hidden";
  }

  /** Drop WebGL for this session: every canvas is released and the CSS glass and wallpaper take over. */
  /** True when WebGL is now off (false only with ?glassguard=off, which logs instead). */
  /** Whether WebGL may start (see attach), and who waits for it. */
  private gateOpen = false;
  private gateArmed = false;
  private gateWaiters: (() => void)[] = [];
  private afterGate(fn: () => void) {
    if (this.gateOpen) return fn();
    this.gateWaiters.push(fn);
    if (this.gateArmed) return;
    this.gateArmed = true;
    const INPUT = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    let idleId = 0;
    const open = (why: string) => {
      if (this.gateOpen) return;
      this.gateOpen = true;
      window.removeEventListener("load", onLoad);
      INPUT.forEach((t) => window.removeEventListener(t, onInput, true));
      if (idleId) window.cancelIdleCallback(idleId);
      this.log(`WebGL may start: ${why} (${Math.round(performance.now())}ms after navigation)`);
      const waiters = this.gateWaiters;
      this.gateWaiters = [];
      waiters.forEach((w) => w());
    };
    const onInput = () => open("first input");
    // An idle moment after load; the timeout only caps the wait on a page that never idles.
    const onLoad = () => {
      // Safari has no requestIdleCallback: a short timeout instead.
      if (typeof window.requestIdleCallback === "function") idleId = window.requestIdleCallback(() => open("load + idle"), { timeout: 2000 });
      else setTimeout(() => open("load + idle"), 300);
    };
    INPUT.forEach((t) => window.addEventListener(t, onInput, { capture: true, passive: true }));
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });
  }

  private fail(reason: string): boolean {
    if (this.failed) return true;
    if (this.debug && /[?&]glassguard=off\b/.test(window.location.search)) {
      this.log(`would fall back (guard off): ${reason}`);
      return false;
    }
    this.failed = reason;
    try {
      sessionStorage.setItem(OFF_KEY, reason);
    } catch {}
    if (this.debug) console.warn(`[glass] falling back to CSS glass for this session: ${reason}`);
    this.diag.push(`${(performance.now() / 1000).toFixed(2)}s fallback: ${reason}`);
    window.clearTimeout(this.firstTimer);
    const surfaces = this.surfaces;
    this.surfaces = [];
    for (const s of surfaces) this.release(s.canvas);
    this.ready = false;
    this.setMode("css");
    document.documentElement.dataset.glass = "css";
    this.emit();
    return true;
  }

  /** Milliseconds of visible time: performance.now() less every period the tab was hidden. */
  private visibleNow() {
    const now = performance.now();
    return now - this.hiddenTotal - (this.hiddenSince ? now - this.hiddenSince : 0);
  }

  /** The engine's own visibility listener (attach may run before start()). */
  private listenVisibility() {
    if (this.visListening) return;
    this.visListening = true;
    if (document.hidden) this.hiddenSince = performance.now();
    document.addEventListener("visibilitychange", this.onVisibility);
  }

  /** The first frame must be on screen within 2s of the first attach (visible time only). */
  private watchFirstFrame() {
    if (this.attachedAt) return;
    this.attachedAt = this.visibleNow();
    this.armFirstFrame();
  }
  /** Armed only while the tab is visible, with what is left of the 2s; cleared on hide. */
  private armFirstFrame() {
    window.clearTimeout(this.firstTimer);
    if (this.firstFrameAt || this.failed || !this.attachedAt || document.hidden) return;
    const epoch = this.hideEpoch;
    const spent = this.visibleNow() - this.attachedAt;
    this.firstTimer = window.setTimeout(() => {
      if (this.firstFrameAt || this.failed) return;
      // Hidden since it was armed (even briefly, or with the event not seen yet): wait for the next arm.
      if (document.hidden || this.hideEpoch !== epoch) return this.armFirstFrame();
      const waited = this.visibleNow() - this.attachedAt;
      if (waited < GUARD.firstFrameMs) return this.armFirstFrame();
      this.fail(`no first frame after ${Math.round(waited)}ms`);
    }, Math.max(0, GUARD.firstFrameMs - spent));
  }
  /** A frame after the first drawn one: the first frame got through the GPU and onto the screen. */
  private onFirstFrame = () => {
    if (this.firstFrameAt || this.failed) return;
    this.firstFrameAt = performance.now();
    window.clearTimeout(this.firstTimer);
    this.log(`first frame on screen ${(this.visibleNow() - this.attachedAt).toFixed(0)}ms (visible time) after attach`);
    // Warm-up over: the next frame draws at full resolution and shows the canvas.
    this.kick(300);
  };

  /**
   * WebGL2: a fence after a frame, polled every 50ms without blocking (the
   * status is read asynchronously). Not signalled after 200ms: the GPU took
   * over 200ms on that frame. One fence at a time, per surface.
   */
  private watchGpu(s: Surface) {
    if (s.fence || this.failed) return;
    const gl = s.gl as unknown as WebGL2RenderingContext;
    if (typeof gl.fenceSync !== "function") return;
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (!fence) return;
    // Round 17d: no gl.flush() here. The browser submits the frame's commands (and the fence
    // with them) when it composites; an explicit flush submitted them synchronously inside
    // our frame and could block it on a busy GPU (65 ms once on the owner's PC).
    s.fence = fence;
    s.fenceAt = this.visibleNow();
    const epoch = this.hideEpoch;
    const drop = () => {
      gl.deleteSync(fence);
      s.fence = null;
    };
    const check = () => {
      if (this.failed || !this.surfaces.includes(s) || s.fence !== fence) return;
      if (gl.isContextLost()) return;
      if (gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.SIGNALED) return drop();
      // A frame that spans a hidden period never counts as slow: a hidden tab's
      // GPU work can wait until it is shown. Forget this fence; later frames get their own.
      if (document.hidden || this.hideEpoch !== epoch) return drop();
      const ms = this.visibleNow() - s.fenceAt;
      // The first frame carries the one-time shader compile: the 2s first-frame
      // rule (armFirstFrame) covers it. Frames in the first second after the
      // tab is shown again get 2s too (the browser repaints the whole page and
      // the GPU picks up again). Every other frame gets 200ms.
      const fresh = this.shownAt > 0 && s.fenceAt - this.shownAt < GUARD.showGraceMs;
      const limit = fresh ? GUARD.firstFrameMs : GUARD.frameMs;
      if (ms > limit && this.firstFrameAt) this.fail(`GPU frame over ${Math.round(ms)}ms`);
      // Still on (the guard is off for testing): keep polling until it signals.
      if (!this.failed) window.setTimeout(check, 50);
    };
    window.setTimeout(check, 50);
  }

  /** Keep rendering at full rate for the next `ms` milliseconds. */
  kick = (ms = 300) => {
    if (typeof window === "undefined") return;
    this.kickUntil = Math.max(this.kickUntil, performance.now() + ms);
    if (!this.raf) this.raf = requestAnimationFrame(this.frame);
  };

  // A crossfade running when the tab is hidden or shown again finishes at once:
  // frames don't run in a hidden tab, and two wallpapers must never stay blended.
  private onVisibility = () => {
    if (this.mix < 1) {
      this.mix = 1;
      this.emit();
    }
    // The safety net's clocks only run while the tab is shown.
    if (document.hidden) {
      if (!this.hiddenSince) this.hiddenSince = performance.now();
      this.hideEpoch++;
      window.clearTimeout(this.firstTimer);
    } else {
      if (this.hiddenSince) this.hiddenTotal += performance.now() - this.hiddenSince;
      this.hiddenSince = 0;
      this.shownAt = this.visibleNow();
      // The frame gap across the hidden period isn't a slow frame.
      this.lastFrame = 0;
      // A first frame drawn before the hide but not confirmed: draw it again now.
      if (!this.firstFrameAt && this.drewAt && this.drewEpoch !== this.hideEpoch) this.drewAt = 0;
      this.armFirstFrame();
    }
    if (!document.hidden) this.kick(200);
  };
  private onResize = () => this.kick(400);
  // Scrolling only changes the glass while the desktop is on screen. Further down
  // the page, re-rendering on every scroll event would keep the GPU busy for
  // nothing and can starve the browser's own painting.
  // Everything on the desktop scales together while the page scrolls, so the
  // last frame stays correct. Hold the wallpaper drift until scrolling stops,
  // which leaves the GPU to the browser's own scroll painting.
  private scrollingUntil = 0;
  private onScroll = () => {
    this.scrollingUntil = performance.now() + 180;
  };

  /** Queue the shaders and the links (two programs, see shader.ts); no status is read here, so nothing waits for the driver. */
  private build(gl: WebGLRenderingContext) {
    const one = (frag: string) => {
      const vs = gl.createShader(gl.VERTEX_SHADER);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      const prog = gl.createProgram();
      if (!vs || !fs || !prog) return null;
      gl.shaderSource(vs, VERT);
      gl.compileShader(vs);
      gl.shaderSource(fs, frag);
      gl.compileShader(fs);
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.bindAttribLocation(prog, 0, "aPos");
      gl.linkProgram(prog);
      return { vs, fs, prog };
    };
    const wallpaper = one(WALL_FRAG);
    const glass = one(FRAG);
    return wallpaper && glass ? { wallpaper, glass } : null;
  }

  /** Once compiled: check both links (and the shaders, on failure) and set up the one triangle. */
  private link(gl: WebGLRenderingContext, built: NonNullable<ReturnType<Engine["build"]>>) {
    for (const b of [built.wallpaper, built.glass]) {
      if (!gl.getProgramParameter(b.prog, gl.LINK_STATUS)) {
        console.warn("[glass] shader error", gl.getShaderInfoLog(b.vs), gl.getShaderInfoLog(b.fs), gl.getProgramInfoLog(b.prog));
        return null;
      }
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return { wallpaper: built.wallpaper.prog, glass: built.glass.prog };
  }

  /** Bind the two Scenes' textures. Binding is cheap; uploads happen once, in idle time. */
  private bindTextures(s: Surface) {
    const { gl } = s;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, s.tex[this.wallA] ?? s.texA);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, s.tex[this.wallB] ?? s.texB);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const active = now < this.kickUntil;
    // Round 44: a crossfade runs until the canvas has painted its last frame, not until the clock
    // says it ended (while the hero's canvas is the picture on screen).
    const transitioning = this.mix < 1 || (this.drawnMix < 1 && this.desktopShowing && this.deskVisible && !document.hidden);
    const drifting = !this.reduced && !this.driftHeld && this.mode === "webgl" && this.deskVisible && !document.hidden;

    if (transitioning) {
      // #31 (2026-12-22): a crossfade's clock starts once its new texture has been drawn. The first
      // draw with a texture just uploaded is a long frame (the GPU takes it on first use), and a
      // clock started before it jumped the fade from 0 to 0.76 in the next frame. Two frames at 0:
      // the warm-up draw, then the frame the clock starts from.
      if (this.fadeWarm > 0 && this.mix === 0) {
        this.fadeWarm--;
        this.mixStart = now;
      } else {
        const t = Math.max(0, Math.min((now - this.mixStart) / this.mixDur, 1));
        this.mix = t;
      }
    }
    this.updateScrim(transitioning);

    const shouldRender = active || transitioning || drifting;
    if (!shouldRender) return; // idle: no frames until something kicks the loop

    // Drift-only frames run at about 30fps, and pause while the page scrolls.
    const dt = now - this.lastFrame;
    const minGap = active || transitioning ? 0 : now < this.scrollingUntil ? Infinity : 31;
    if (dt >= minGap) {
      if (this.lastFrame) this.lastDt = dt;
      if (this.lastFrame && !document.hidden) {
        if (!this.reduced && this.mode === "webgl") this.timeAcc += Math.min(dt, 50) / 1000;
        this.trackPerf(dt, active || transitioning);
      }
      this.lastFrame = now;
      this.schedule();
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  /**
   * The crossfade scrim (XFADE_SCRIM_PEAK): follows the share of the new wallpaper on screen (the
   * canvas's painted share when WebGL draws the hero, the clock's when the CSS layers do), so it
   * peaks where the picture is mid-grey. Its colour comes from CSS (.hero-xfade under .desktop's
   * data-tone) and flips with the ink. An opacity on one element: no style recalculation elsewhere.
   */
  private updateScrim(transitioning: boolean) {
    // The engine drives the scrim only while its canvas is the picture on screen. With CSS glass
    // the CSS layers' own fade drives it (cssXfade.ts, on that layer's clock), and the engine's
    // clock can run ahead of it (the layer waits for its image).
    const owns = this.mode === "webgl" && this.desktopShowing;
    if (!owns) {
      if (this.scrimLevel && this.scrimEl) this.scrimEl.style.opacity = "";
      this.scrimLevel = 0;
      return;
    }
    const share = this.drawnShare;
    const peak = scrimPeak(this.toneChange, this.reduced);
    const level = transitioning && peak && !document.hidden ? peak * Math.sin(Math.PI * Math.max(0, Math.min(1, share))) : 0;
    if (Math.abs(level - this.scrimLevel) < 0.004 && !(level === 0 && this.scrimLevel !== 0)) return;
    if (!this.scrimEl || !this.scrimEl.isConnected) this.scrimEl = document.querySelector<HTMLElement>(".hero-xfade");
    if (!this.scrimEl) return;
    this.scrimLevel = level;
    this.scrimEl.style.opacity = level ? level.toFixed(3) : "";
  }

  private trackPerf(dt: number, active: boolean) {
    if (this.mode !== "webgl" || !active) return;
    // ?glassdebug&glassguard=off (testing on a software GPU) holds this net off too.
    if (this.debug && /[?&]glassguard=off\b/.test(window.location.search)) return;
    this.frameCount++;
    if (dt > 34) this.slowFrames++;
    if (this.frameCount >= 90) {
      // More than a third of active frames below 30fps: use CSS glass instead.
      if (this.slowFrames / this.frameCount > 0.35) this.setMode("css");
      this.frameCount = 0;
      this.slowFrames = 0;
    }
  }

  /*
   * Round 24b: each frame's DOM reads (boxes, sizes, radii, visibility) and its GL drawing
   * happen right after the browser's own style and layout pass for that frame, in a
   * ResizeObserver callback: a hidden 1px box changes width each frame we draw, and its
   * observer runs after layout, before paint, where reads are free. Before, the reads ran in
   * Framer's read step at the start of the frame; any React commit between frames (a Scene
   * switch, the clock, a rolling number) left layout dirty there, so the first read forced it
   * (20 to 40 ms on a switch). Without ResizeObserver: Framer's read and render steps.
   */
  private pending = false;
  private tickBox: HTMLDivElement | null = null;
  private tickN = 0;

  /** Ask for this frame's measure and draw after layout. False when it can't (no ResizeObserver, no body yet). */
  private afterLayout(): boolean {
    if (typeof ResizeObserver === "undefined" || !document.body) return false;
    if (!this.tickBox) {
      const el = document.createElement("div");
      el.setAttribute("aria-hidden", "true");
      el.style.cssText = "position:fixed;left:0;top:0;width:1px;height:1px;pointer-events:none;visibility:hidden;contain:strict";
      new ResizeObserver(() => {
        if (!this.pending) return;
        this.measure();
        this.draw();
      }).observe(el);
      document.body.appendChild(el);
      this.tickBox = el;
    }
    this.tickBox.style.width = `${(this.tickN++ % 2) + 1}px`;
    return true;
  }
  private measured: {
    desk: { x: number; y: number; w: number; h: number; scale: number; radius: number };
    surf: Map<Surface, { cssW: number; cssH: number; cr: DOMRect }>;
    panes: Map<Pane, { r: DOMRect; visual: number; radius: number; alpha: number }>;
  } | null = null;

  private schedule() {
    if (this.pending) return;
    this.pending = true;
    if (this.afterLayout()) return;
    frameloop.read(this.measure);
    frameloop.render(this.draw);
  }

  private measure = () => {
    if (!this.surfaces.length) return;
    const desk = this.desk;
    let d = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight, scale: 1, radius: 0 };
    if (desk) {
      const r = desk.getBoundingClientRect();
      const scale = desk.offsetWidth ? r.width / desk.offsetWidth : 1;
      d = { x: r.left, y: r.top, w: r.width, h: r.height, scale, radius: (parseFloat(desk.style.borderRadius || "0") || 0) * scale };
    }
    const surf = new Map<Surface, { cssW: number; cssH: number; cr: DOMRect }>();
    for (const s of this.surfaces) {
      if (s.layer === "desktop" && !this.deskVisible && s.w) continue;
      surf.set(s, { cssW: s.canvas.offsetWidth, cssH: s.canvas.offsetHeight, cr: s.canvas.getBoundingClientRect() });
    }
    const panes = new Map<Pane, { r: DOMRect; visual: number; radius: number; alpha: number }>();
    if (this.mode === "webgl") {
      for (const p of this.panes) {
        if (!p.el.isConnected) continue;
        const r = p.el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (p.el.checkVisibility && !p.el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const visual = p.el.offsetWidth ? r.width / p.el.offsetWidth : 1;
        const radius = (parseFloat(p.el.style.borderRadius || getComputedStyle(p.el).borderTopLeftRadius) || 0) * visual;
        const op = p.fade ? parseFloat(p.fade.style.opacity) : 1;
        const alpha = Number.isFinite(op) ? Math.min(1, Math.max(0, op)) : 1;
        if (alpha < 0.005) continue;
        panes.set(p, { r, visual, radius, alpha });
      }
    }
    this.measured = { desk: d, surf, panes };
    if (this.debug) this.lastPanes = [...panes].map(([p, { r }]) => ({ cls: String(p.el.className).slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }));
  };

  private draw = () => {
    this.pending = false;
    const m = this.measured;
    this.measured = null;
    if (!m || !this.surfaces.length || this.failed) return;
    const t0 = performance.now();
    // Round 24b: the ink changes in the frame the canvas paints the new wallpaper past half.
    // Round 25: before the paint, not after it: the panes read their tone (data-tone) as they
    // are drawn, so the glass's tint changes in the same frame as the ink, as one piece (after
    // it, the switch frame showed the new ink on the old tint).
    this.checkPainted();
    this.flushPrePaint();
    this.paint(m);
    this.syncPending();
    // Safety net: a frame whose drawing calls block the main thread for over
    // 200ms (a full command buffer waits on a stuck GPU) turns WebGL off.
    if (this.fault("frame") && !this.drewAt) {
      const until = performance.now() + GUARD.frameMs + 20;
      while (performance.now() < until);
    }
    const ms = performance.now() - t0;
    if (ms > GUARD.frameMs && this.fail(`frame ${Math.round(ms)}ms`)) return;
    if (!this.drewAt && !this.failed) {
      this.drewAt = performance.now();
      this.drewEpoch = this.hideEpoch;
      // The first frame is through once two more frames have run and, on WebGL2,
      // its own fences have signalled (watchGpu clears a signalled fence).
      const fences = this.surfaces.map((s) => [s, s.fence] as const);
      const mark = () => {
        if (this.failed || this.fault("first")) return;
        // Hidden before it was confirmed: the next frame after showing is the first frame again.
        if (this.hideEpoch !== this.drewEpoch) return;
        if (fences.some(([s, f]) => f && s.fence === f)) return void requestAnimationFrame(mark);
        this.onFirstFrame();
      };
      requestAnimationFrame(() => requestAnimationFrame(mark));
    }
  };

  /**
   * Round 25b: after a paint, a pane drawn for the first time on a canvas the hero shows drops
   * data-gl-pending (set when it registered): its CSS glass gives way to the WebGL pane in this
   * same frame. One way only: a pane fading out and back in (the desk widgets on every Scene
   * switch) never takes it back, which toggled a backdrop blur over the canvas (+45% style and
   * layout over 16 switches). No reads but the canvases' data-drawn attribute.
   */
  private syncPending() {
    let shown: Set<GlassLayer> | null = null;
    for (const p of this.panes) {
      // Round 25c: only a pane this frame actually drew (not one past MAX_RECTS, or off the canvas).
      if (p.drawn || !this.paintedPanes.has(p)) continue;
      if (!shown) {
        shown = new Set<GlassLayer>();
        for (const s of this.surfaces) if (s.canvas.dataset.drawn === "1") shown.add(s.layer);
      }
      if (!shown.has(p.layer)) continue;
      p.drawn = true;
      p.el.removeAttribute("data-gl-pending");
    }
  }

  /** The panes the last paint drew (syncPending). */
  private paintedPanes = new Set<Pane>();

  private paint(m: NonNullable<Engine["measured"]>) {
    this.paintedPanes.clear();
    const deskRect = m.desk;
    const deskScale = m.desk.scale;
    const deskRadius = m.desk.radius;

    const mix = this.share;
    const a = SCENE_BY_ID[this.sceneA];
    const b = SCENE_BY_ID[this.sceneB];
    const ua = sceneUniforms(this.sceneA);
    const ub = sceneUniforms(this.sceneB);
    const tintA = hexToRgb(this.tintOf(a.id));
    const tintB = hexToRgb(this.tintOf(b.id));
    const tint = tintA.map((v, i) => lerp(v, tintB[i], mix));
    const accA = hexToRgb(a.accent);
    const accB = hexToRgb(b.accent);
    const accent = accA.map((v, i) => lerp(v, accB[i], mix));
    let lx = lerp(a.light[0], b.light[0], mix);
    let ly = lerp(a.light[1], b.light[1], mix);
    const ll = Math.hypot(lx, ly) || 1;
    lx /= ll;
    ly /= ll;
    const styleN = { clear: 0, prism: 1, frost: 2, solid: 3 }[this.style];
    const glassOn = this.mode === "webgl";
    // The desktop's text ink: the picked wallpaper's, or the Scene's (light glass under dark text).
    const darkInk = (this.deskInk ?? b.ink) === "dark";
    const xs = this.share;

    for (const s of this.surfaces) {
      // The desktop canvas is off screen: skip it (its last frame stays put).
      const sm = m.surf.get(s);
      if (!sm) continue;
      const { gl, canvas, loc } = s;
      const { cssW, cssH, cr } = sm;
      if (!cssW || !cssH) continue;
      const dpr = window.devicePixelRatio || 1;
      let px = Math.min(dpr, s.layer === "dock" ? 2 : 1.5);
      // Cap the big canvas at about 2.4 megapixels.
      if (s.layer === "desktop") px = Math.min(px, Math.sqrt(2.4e6 / (cssW * cssH)));
      if (this.mode === "css" && s.layer === "desktop") px = Math.min(px, 1);
      // Warm-up (safety net): until the first frame is through the GPU, frames
      // draw at a quarter of the resolution (1/16 of the pixels) and stay
      // hidden, so a GPU that can't keep up is caught on a cheap frame and the
      // page never waits on a full one.
      const warm = !this.firstFrameAt;
      if (warm) px *= 0.25;
      const w = Math.max(1, Math.round(cssW * px));
      const h = Math.max(1, Math.round(cssH * px));
      if (w !== s.w || h !== s.h) {
        canvas.width = w;
        canvas.height = h;
        s.w = w;
        s.h = h;
        s.px = px;
        // Pass 1's texture follows the canvas size.
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, s.scene);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      }
      const canvasScale = cssW ? cr.width / cssW : 1;

      gl.viewport(0, 0, w, h);
      const common = (L: Surface["loc"]) => {
        gl.uniform2f(L.uCanvasPx, w, h);
        gl.uniform2f(L.uOrigin, cr.left, cr.top);
        gl.uniform1f(L.uPx, px);
        gl.uniform1f(L.uCanvasScale, canvasScale);
        gl.uniform4f(L.uDesk, deskRect.x, deskRect.y, deskRect.w, deskRect.h);
        gl.uniform1f(L.uDeskScale, deskScale);
        gl.uniform1f(L.uDeskRadius, deskRadius);
        gl.uniform1f(L.uMaskOutside, s.layer === "dock" ? 1 : 0);
      };

      // Pass 1: the wallpaper (the two Scenes, crossfading) into the scene texture.
      gl.bindFramebuffer(gl.FRAMEBUFFER, s.fbo);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, null);
      gl.useProgram(s.progW);
      this.bindTextures(s);
      const lw = s.locW;
      common(lw);
      gl.uniform1f(lw.uTime, this.timeAcc);
      gl.uniform1f(lw.uMix, mix);
      if (s.layer === "desktop") {
        this.drawnMix = this.mix;
        this.drawnShare = mix;
      }
      gl.uniform3fv(lw.uColA, ua.col);
      gl.uniform3fv(lw.uColB, ub.col);
      gl.uniform4fv(lw.uLayA, ua.lay);
      gl.uniform4fv(lw.uLayB, ub.lay);
      gl.uniform1i(lw.uTexA, 0);
      gl.uniform1i(lw.uTexB, 1);
      gl.uniform2f(lw.uTexInfoA, s.tex[this.wallA] ? 1 : 0, this.texAspect[this.wallA] ?? 1.78);
      gl.uniform2f(lw.uTexInfoB, s.tex[this.wallB] ? 1 : 0, this.texAspect[this.wallB] ?? 1.78);
      gl.uniform1f(lw.uKindA, a.kind === "landscape" ? 1 : 0);
      gl.uniform1f(lw.uKindB, b.kind === "landscape" ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // Pass 2: the wallpaper texture on the canvas, and the glass panes over it.
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.useProgram(s.prog);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, s.scene);
      common(loc);
      gl.uniform1i(loc.uScene, 2);
      gl.uniform3f(loc.uTint, tint[0], tint[1], tint[2]);
      gl.uniform3f(loc.uAccent, accent[0], accent[1], accent[2]);
      gl.uniform2f(loc.uLight, lx, ly);
      gl.uniform1f(loc.uStyle, styleN);

      const rects = new Float32Array(MAX_RECTS * 4);
      const params = new Float32Array(MAX_RECTS * 4);
      const alphas = new Float32Array(MAX_RECTS);
      let n = 0;
      if (glassOn) {
        const bootGuard = document.documentElement.hasAttribute("data-boot-guard");
        for (const p of this.panes) {
          if (p.layer !== s.layer || n >= MAX_RECTS) continue;
          const pm = m.panes.get(p);
          if (!pm) continue;
          const { r, visual, radius, alpha } = pm;
          if (r.bottom < cr.top - 40 || r.top > cr.bottom + 40) continue;
          rects.set([r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2], n * 4);
          const veil = darkInk ? this.deskVeil * p.lightVeil : this.deskVeil;
          // Glass Clear: 10% fill under dark text, 20% under light text, plus the veil a busy wallpaper needs.
          // Round 15 (hero legibility, Figma 454:25591): each pane's ink comes from the
          // wallpaper behind it. Round 25: its nearest tone (data-tone and data-tone-mix, lib/tone.ts;
          // docs/tone.md). Clear glass is 10% of the Light tone base under dark ink (a light tone),
          // 20% of the Dark one under light ink; a pane over a mixed patch gets one more fill
          // (glass/guard, 62% or 55%, in place of the clear fill). The sign tells the shader which tone base to use.
          const leg = p.el.closest<HTMLElement>("[data-tone]");
          const paneDark = leg ? leg.dataset.tone === "light" : darkInk;
          // Round 25c (owner): one glass, one guard. A pane takes glass/guard (tone.css --glass-guard:
          // a mode of the same top fill, so 62% or 55% in place of the clear glass) over a mixed patch, and a
          // floating surface (data-floating: the Scenes hint, a toast over whatever is there) is
          // one by definition, as the CSS floating surfaces are (tone.css).
          // Follow-up (24 Dec): html[data-boot-guard], a painted pick not measured yet: every pane guarded.
          const mixed = !!leg?.hasAttribute("data-tone-mix") || p.el.hasAttribute("data-floating") || bootGuard;
          // Follow-up (24 Dec): a mixed patch's own guard where it needs more (heroLegibility.ts,
          // guardFor; --leg-guard on the element, an inline style: no layout read).
          const own = mixed && leg ? Number(leg.style.getPropertyValue("--leg-guard")) || 0 : 0;
          const base = p.tint ?? (mixed ? Math.max(paneDark ? 0.62 : 0.55, own) : paneDark ? 0.1 : 0.2);
          // Round 25c (measured, kept): the guard rule in time. Without it, 14 (Light) and 25 (Dark)
          // measurements failed in the middle of the 16 switches at 1536 (the 25% to 75% window CI
          // leaves out), none with it.
          // Round 25b: while the wallpaper crossfades, the picture behind a pane is two
          // wallpapers at once (mixed content): clear glass takes up to 30% more of its tone base,
          // most at the half, none at the ends (4 s (1 - s) of the share). The ink, held on the
          // old wallpaper's tone until the half, read 4.3:1 a quarter of the way in on a slow machine.
          // Round 34 (owner: find why the Scenes hint sits on too little protection there): the
          // guard took no part in this. A guarded pane (a floating surface, a mixed patch) kept its
          // 55% while the two wallpapers mixed under it, so the floating Scenes hint, guarded by
          // definition, was the one pane with less protection mid-switch than at rest relative to
          // what was behind it: Game's red turning into Stream's bright teal under the hint's
          // light ink read 4.44:1 at 100 and 150 ms, every CI run at 1440. The guard takes the same
          // share now (up to 30% more of its tone base at the half, none at the ends).
          const xf = p.tint === null && this.mix > 0 && this.mix < 1 ? 1.2 * xs * (1 - xs) : 0;
          const amount = p.layer === "desktop" ? Math.min(0.9, base + (mixed ? 0 : veil) + xf) : base;
          params.set([radius, visual, paneDark || p.tint !== null ? amount : -amount, p.shadow], n * 4);
          alphas[n] = alpha;
          this.paintedPanes.add(p);
          n++;
        }
      }
      gl.uniform1i(loc.uCount, n);
      gl.uniform4fv(loc.uRect, rects);
      gl.uniform4fv(loc.uRectP, params);
      gl.uniform1fv(loc.uRectA, alphas);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      this.watchGpu(s);
      // Canvases stay hidden through the warm-up, so nothing flashes; the
      // desktop's also until the pick saved for the Scene on screen is on it,
      // so the canvas never shows the Scene's own wallpaper over the pick the
      // CSS layer (and the text's tone) already shows.
      const pickPending = s.layer === "desktop" && !!this.picks[this.sceneB] && this.wallB !== this.picks[this.sceneB];
      // Round 14: likewise a painted Scene wallpaper (Desktop's Glass sunrise) until
      // its texture is on the canvas: the CSS layer already shows the image.
      const ownPending = s.layer === "desktop" && b.kind === "image" && this.wallB === this.sceneB && !s.tex[this.sceneB];
      // Round 25b: nor while it keeps the last wallpaper for a Scene whose texture is on its way
      // (ownWaiting): a canvas never shown yet would show the old wallpaper (the night pair) over
      // the CSS layers that have already moved on to the new one, ink and all.
      const waitPending = s.layer === "desktop" && !!this.ownWaiting && this.ownWaiting === this.sceneB;
      // Round 25d: nor while a wallpaper change's ink is on its way (holdReveal): the ink follows
      // the CSS layers until then, and the canvas shows itself once it matches them.
      if (warm || ((pickPending || ownPending || waitPending || this.revealHolds > 0) && !canvas.dataset.drawn)) continue;
      // What the desktop's canvas shows (first-paint film, scripts/first-paint-film.mjs): written on a change only.
      if (s.layer === "desktop" && canvas.dataset.wall !== this.wallB) canvas.dataset.wall = this.wallB;
      // Round 25b: the desktop's canvas shows itself for the first time mid-crossfade (its
      // wallpaper's texture arrived during it): the CSS layers under it have already shown this
      // wallpaper, and the ink went with them (round 25d: always, holdReveal), so it shows the
      // end of its crossfade, not a step back to the last wallpaper (dark night under Focus's new ink).
      if (!canvas.dataset.drawn && s.layer === "desktop" && this.mix < 1) {
        this.mix = 1;
        canvas.dataset.drawn = "1";
        // Round 25b: the ink moment is this paint (the whole new wallpaper at once): its tone
        // writes land before it, as in draw(), so the ink and the panes' tint change with the
        // picture (left to the next frame, a slow machine showed Game under Focus's dark ink).
        this.checkPainted();
        this.flushPrePaint();
        this.paint(m);
        return;
      }
      if (!canvas.dataset.drawn) {
        canvas.dataset.drawn = "1";
        // The same for a first paint after the crossfade: a switch waiting on this canvas
        // (whenPainted) gets its moment in this paint, not the next (the engine may sleep).
        if (s.layer === "desktop" && this.halfWaiters.size) {
          this.checkPainted();
          this.flushPrePaint();
          this.paint(m);
          return;
        }
      }
      if (!this.ready && s.layer === "desktop") {
        this.ready = true;
        // Follow-up (24 Dec, painted picks at 4.5:1): the page's CSS glass goes once the canvas has
        // faded in (globals.css .gl, 300 ms), not in the frame it starts to. The CSS fill never
        // fades, so it dropped at once while the canvas, its guard with it, was still coming in:
        // every pane over Copper flow's copper read 1.7:1 for those frames. Both for 300 ms is
        // darker, never lighter.
        window.setTimeout(() => (document.documentElement.dataset.glass = this.effective), 320);
        this.emit();
      }
    }
  }
}

export const engine = new Engine();
if (typeof window !== "undefined" && /[?&]glassdebug\b/.test(window.location.search)) (window as unknown as { __kdGlass: Engine }).__kdGlass = engine;
