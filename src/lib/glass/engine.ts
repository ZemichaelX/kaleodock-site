"use client";

import { frame as frameloop } from "framer-motion";
import { FRAG, MAX_RECTS, VERT } from "./shader";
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
  tint: number;
  shadow: number;
};

type Surface = {
  canvas: HTMLCanvasElement;
  layer: GlassLayer;
  gl: WebGLRenderingContext;
  prog: WebGLProgram;
  loc: Record<string, WebGLUniformLocation | null>;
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

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

class Engine {
  mode: GlassMode = "webgl";
  /** True once the desktop canvas has drawn a frame. */
  ready = false;
  reduced = false;
  style: GlassStyle = "clear";
  sceneA: SceneId = "desktop";
  sceneB: SceneId = "desktop";
  mixStart = 0;
  mixDur = 520;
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
  private io: IntersectionObserver | null = null;
  private started = false;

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
    document.addEventListener("visibilitychange", this.onVisibility);
    window.addEventListener("resize", this.onResize);
    window.addEventListener("scroll", this.onScroll, { passive: true });
    this.kick(1200);
  }

  /** What the page should style for: CSS glass until WebGL has really drawn. */
  get effective(): GlassMode {
    return this.mode === "webgl" && this.ready ? "webgl" : "css";
  }

  setMode(mode: GlassMode) {
    if (this.mode === mode) return;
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
    const extra = veil === "near" ? DESK_VEIL.near : veil === "mid" ? DESK_VEIL.mid : ink === "light" ? 0.1 : 0;
    if (this.deskInk === ink && this.deskVeil === extra) return;
    this.deskInk = ink;
    this.deskVeil = extra;
    this.kick(200);
  }
  private tintOf(id: SceneId) {
    if (this.style === "solid") return "#0E1013";
    const s = SCENE_BY_ID[id];
    if (this.deskInk && this.deskInk !== s.ink) return this.deskInk === "light" ? "#14171C" : "#F6F2EA";
    return s.tint;
  }

  setScene(id: SceneId, instant = false) {
    if (id === this.sceneB && this.mix >= 1) return;
    // Continue from whatever is most visible right now.
    this.sceneA = this.mix > 0.5 ? this.sceneB : this.sceneA;
    this.sceneB = id;
    // Each Scene shows its own pick once its texture is on every canvas; until
    // then its own wallpaper, and the pick fades in when it's uploaded.
    this.wallA = this.mix > 0.5 ? this.wallB : this.wallA;
    const pick = this.picks[id];
    this.wallB = pick && this.uploaded(pick) ? pick : id;
    if (pick && this.wallB !== pick) this.loadCustom(pick, 1);
    this.mix = instant || document.hidden ? 1 : 0;
    this.mixStart = performance.now();
    this.mixDur = this.reduced ? 200 : 520;
    this.kick(this.mixDur + 200);
  }

  setWallpapers(files: Partial<Record<SceneId, string>>) {
    (Object.keys(files) as SceneId[]).forEach((id) => {
      const src = files[id];
      if (!src || this.texLoading[id]) return;
      this.texLoading[id] = true;
      // Fetch and decode in idle time, off the main thread where the browser can.
      whenIdle(() => {
        void this.decode(src).then((img) => {
          if (!img) return;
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
    const want = pick && this.uploaded(pick) ? pick : this.sceneB;
    if (want !== this.wallB) this.crossfadeTo(want);
  }

  private uploaded(key: string) {
    return this.surfaces.length > 0 && this.surfaces.every((s) => s.tex[key]);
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
    this.mixStart = performance.now();
    this.mixDur = 400;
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
        const blob = await (await fetch(src)).blob();
        return await createImageBitmap(blob);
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
  register(el: HTMLElement, layer: GlassLayer, opts: { tint?: number; shadow?: number } = {}) {
    const pane: Pane = { el, layer, tint: opts.tint ?? 0.12, shadow: opts.shadow ?? 0.22 };
    this.panes.add(pane);
    if (!this.paneRO && typeof ResizeObserver !== "undefined") this.paneRO = new ResizeObserver(() => this.kick(200));
    this.paneRO?.observe(el);
    this.kick(300);
    return () => {
      this.panes.delete(pane);
      this.paneRO?.unobserve(el);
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
    const gl = canvas.getContext("webgl", {
      alpha: layer === "dock",
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    }) as WebGLRenderingContext | null;
    if (!gl) {
      this.setMode("css");
      return () => {};
    }
    const prog = this.compile(gl);
    if (!prog) {
      this.setMode("css");
      return () => {};
    }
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
      "uTint",
      "uAccent",
      "uLight",
      "uStyle",
    ];
    const loc: Surface["loc"] = {};
    names.forEach((n) => (loc[n] = gl.getUniformLocation(prog, n)));
    const surface: Surface = {
      canvas,
      layer,
      gl,
      prog,
      loc,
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
    const onLost = (e: Event) => {
      e.preventDefault();
      this.setMode("css");
    };
    canvas.addEventListener("webglcontextlost", onLost);
    this.surfaces.push(surface);
    // Wallpapers decoded before this canvas existed: upload them to it too, in idle time.
    (Object.keys(this.textures) as SceneId[]).forEach((id) => this.queueUpload(surface, id));
    // Wallpapers picked while there was no canvas (a remount, a layout switch): load them now.
    for (const [scene, key] of Object.entries(this.picks)) if (key) this.loadCustom(key, scene === this.sceneB ? 1 : -1);
    this.kick(400);
    return () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      this.surfaces = this.surfaces.filter((s) => s !== surface);
      // No forced loseContext(): a remount (Strict Mode, layout switch) may reuse this canvas.
      // The context is freed with the canvas.
    };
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

  private compile(gl: WebGLRenderingContext) {
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("[glass] shader error", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = sh(gl.VERTEX_SHADER, VERT);
    const fs = sh(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return null;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn("[glass] link error", gl.getProgramInfoLog(prog));
      return null;
    }
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    return prog;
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
    const transitioning = this.mix < 1;
    const drifting = !this.reduced && !this.driftHeld && this.mode === "webgl" && this.deskVisible && !document.hidden;

    if (transitioning) {
      const t = Math.min((now - this.mixStart) / this.mixDur, 1);
      this.mix = t;
    }

    const shouldRender = active || transitioning || drifting;
    if (!shouldRender) return; // idle: no frames until something kicks the loop

    // Drift-only frames run at about 30fps, and pause while the page scrolls.
    const dt = now - this.lastFrame;
    const minGap = active || transitioning ? 0 : now < this.scrollingUntil ? Infinity : 31;
    if (dt >= minGap) {
      if (this.lastFrame && !document.hidden) {
        if (!this.reduced && this.mode === "webgl") this.timeAcc += Math.min(dt, 50) / 1000;
        this.trackPerf(dt, active || transitioning);
      }
      this.lastFrame = now;
      this.schedule();
    }
    this.raf = requestAnimationFrame(this.frame);
  };

  private trackPerf(dt: number, active: boolean) {
    if (this.mode !== "webgl" || !active) return;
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
   * Each frame is split in two, on Framer Motion's frame loop: every DOM read
   * (boxes, sizes, radii) happens in the read step, before anything on the
   * page writes styles, so it never forces a style or layout pass; the GL
   * drawing happens in the render step.
   */
  private pending = false;
  private measured: {
    desk: { x: number; y: number; w: number; h: number; scale: number; radius: number };
    surf: Map<Surface, { cssW: number; cssH: number; cr: DOMRect }>;
    panes: Map<Pane, { r: DOMRect; visual: number; radius: number }>;
  } | null = null;

  private schedule() {
    if (this.pending) return;
    this.pending = true;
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
    const panes = new Map<Pane, { r: DOMRect; visual: number; radius: number }>();
    if (this.mode === "webgl") {
      for (const p of this.panes) {
        if (!p.el.isConnected) continue;
        const r = p.el.getBoundingClientRect();
        if (r.width < 2 || r.height < 2) continue;
        if (p.el.checkVisibility && !p.el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const visual = p.el.offsetWidth ? r.width / p.el.offsetWidth : 1;
        const radius = (parseFloat(p.el.style.borderRadius || getComputedStyle(p.el).borderTopLeftRadius) || 0) * visual;
        panes.set(p, { r, visual, radius });
      }
    }
    this.measured = { desk: d, surf, panes };
    if (this.debug) this.lastPanes = [...panes].map(([p, { r }]) => ({ cls: String(p.el.className).slice(0, 40), x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }));
  };

  private draw = () => {
    this.pending = false;
    const m = this.measured;
    this.measured = null;
    if (!m || !this.surfaces.length) return;
    const deskRect = m.desk;
    const deskScale = m.desk.scale;
    const deskRadius = m.desk.radius;

    const mix = ease(this.mix);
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
      const w = Math.max(1, Math.round(cssW * px));
      const h = Math.max(1, Math.round(cssH * px));
      if (w !== s.w || h !== s.h) {
        canvas.width = w;
        canvas.height = h;
        s.w = w;
        s.h = h;
        s.px = px;
      }
      const canvasScale = cssW ? cr.width / cssW : 1;

      gl.viewport(0, 0, w, h);
      gl.useProgram(s.prog);
      this.bindTextures(s);
      gl.uniform2f(loc.uCanvasPx, w, h);
      gl.uniform2f(loc.uOrigin, cr.left, cr.top);
      gl.uniform1f(loc.uPx, px);
      gl.uniform1f(loc.uCanvasScale, canvasScale);
      gl.uniform4f(loc.uDesk, deskRect.x, deskRect.y, deskRect.w, deskRect.h);
      gl.uniform1f(loc.uDeskScale, deskScale);
      gl.uniform1f(loc.uDeskRadius, deskRadius);
      gl.uniform1f(loc.uMaskOutside, s.layer === "dock" ? 1 : 0);
      gl.uniform1f(loc.uTime, this.timeAcc);
      gl.uniform1f(loc.uMix, mix);
      gl.uniform3fv(loc.uColA, ua.col);
      gl.uniform3fv(loc.uColB, ub.col);
      gl.uniform4fv(loc.uLayA, ua.lay);
      gl.uniform4fv(loc.uLayB, ub.lay);
      gl.uniform1i(loc.uTexA, 0);
      gl.uniform1i(loc.uTexB, 1);
      gl.uniform2f(loc.uTexInfoA, s.tex[this.wallA] ? 1 : 0, this.texAspect[this.wallA] ?? 1.78);
      gl.uniform2f(loc.uTexInfoB, s.tex[this.wallB] ? 1 : 0, this.texAspect[this.wallB] ?? 1.78);
      gl.uniform1f(loc.uKindA, a.kind === "landscape" ? 1 : 0);
      gl.uniform1f(loc.uKindB, b.kind === "landscape" ? 1 : 0);
      gl.uniform3f(loc.uTint, tint[0], tint[1], tint[2]);
      gl.uniform3f(loc.uAccent, accent[0], accent[1], accent[2]);
      gl.uniform2f(loc.uLight, lx, ly);
      gl.uniform1f(loc.uStyle, styleN);

      const rects = new Float32Array(MAX_RECTS * 4);
      const params = new Float32Array(MAX_RECTS * 4);
      let n = 0;
      if (glassOn) {
        for (const p of this.panes) {
          if (p.layer !== s.layer || n >= MAX_RECTS) continue;
          const pm = m.panes.get(p);
          if (!pm) continue;
          const { r, visual, radius } = pm;
          if (r.bottom < cr.top - 40 || r.top > cr.bottom + 40) continue;
          rects.set([r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2], n * 4);
          params.set([radius, visual, p.layer === "desktop" ? Math.min(0.9, p.tint + this.deskVeil) : p.tint, p.shadow], n * 4);
          n++;
        }
      }
      gl.uniform1i(loc.uCount, n);
      gl.uniform4fv(loc.uRect, rects);
      gl.uniform4fv(loc.uRectP, params);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Canvases stay hidden until their first frame, so nothing flashes; the
      // desktop's also until the pick saved for the Scene on screen is on it,
      // so the canvas never shows the Scene's own wallpaper over the pick the
      // CSS layer (and the text's tone) already shows.
      const pickPending = s.layer === "desktop" && !!this.picks[this.sceneB] && this.wallB !== this.picks[this.sceneB];
      if (pickPending && !canvas.dataset.drawn) continue;
      if (!canvas.dataset.drawn) canvas.dataset.drawn = "1";
      if (!this.ready && s.layer === "desktop") {
        this.ready = true;
        document.documentElement.dataset.glass = this.effective;
        this.emit();
      }
    }
  };
}

export const engine = new Engine();
if (typeof window !== "undefined" && /[?&]glassdebug\b/.test(window.location.search)) (window as unknown as { __kdGlass: Engine }).__kdGlass = engine;
