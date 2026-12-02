"use client";

import { FRAG, MAX_RECTS, VERT } from "./shader";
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
  texA: WebGLTexture | null;
  texB: WebGLTexture | null;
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
  private textures: Partial<Record<SceneId, HTMLImageElement>> = {};
  private texReady: Partial<Record<SceneId, boolean>> = {};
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

  setScene(id: SceneId, instant = false) {
    if (id === this.sceneB && this.mix >= 1) return;
    // Continue from whatever is most visible right now.
    this.sceneA = this.mix > 0.5 ? this.sceneB : this.sceneA;
    this.sceneB = id;
    this.mix = instant ? 1 : 0;
    this.mixStart = performance.now();
    this.mixDur = this.reduced ? 200 : 520;
    this.kick(this.mixDur + 200);
  }

  setWallpapers(files: Partial<Record<SceneId, string>>) {
    (Object.keys(files) as SceneId[]).forEach((id) => {
      const src = files[id];
      if (!src || this.textures[id]) return;
      const img = new Image();
      img.decoding = "async";
      img.onload = () => {
        this.texReady[id] = true;
        this.surfaces.forEach((s) => this.bindTextures(s, true));
        this.kick(200);
      };
      img.src = src;
      this.textures[id] = img;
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

  register(el: HTMLElement, layer: GlassLayer, opts: { tint?: number; shadow?: number } = {}) {
    const pane: Pane = { el, layer, tint: opts.tint ?? 0.12, shadow: opts.shadow ?? 0.22 };
    this.panes.add(pane);
    this.kick(300);
    return () => {
      this.panes.delete(pane);
    };
  }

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

  private onVisibility = () => {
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

  private boundA: SceneId | null = null;
  private boundB: SceneId | null = null;
  private bindTextures(s: Surface, force = false) {
    const { gl } = s;
    const put = (tex: WebGLTexture | null, id: SceneId, unit: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      const img = this.textures[id];
      if (img && this.texReady[id]) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      }
    };
    if (force || this.boundA !== this.sceneA) put(s.texA, this.sceneA, 0);
    if (force || this.boundB !== this.sceneB) put(s.texB, this.sceneB, 1);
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
      this.render();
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

  private render() {
    if (!this.surfaces.length) return;
    const desk = this.desk;
    let deskRect = { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight };
    let deskScale = 1;
    let deskRadius = 0;
    if (desk) {
      const r = desk.getBoundingClientRect();
      deskRect = { x: r.left, y: r.top, w: r.width, h: r.height };
      deskScale = desk.offsetWidth ? r.width / desk.offsetWidth : 1;
      deskRadius = (parseFloat(desk.style.borderRadius || "0") || 0) * deskScale;
    }

    const mix = ease(this.mix);
    const a = SCENE_BY_ID[this.sceneA];
    const b = SCENE_BY_ID[this.sceneB];
    const ua = sceneUniforms(this.sceneA);
    const ub = sceneUniforms(this.sceneB);
    const tintA = hexToRgb(this.style === "solid" ? "#0E1013" : a.tint);
    const tintB = hexToRgb(this.style === "solid" ? "#0E1013" : b.tint);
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
      if (s.layer === "desktop" && !this.deskVisible && s.w) continue;
      const { gl, canvas, loc } = s;
      const cssW = canvas.offsetWidth;
      const cssH = canvas.offsetHeight;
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
      const cr = canvas.getBoundingClientRect();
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
      const ia = this.textures[this.sceneA];
      const ib = this.textures[this.sceneB];
      gl.uniform2f(loc.uTexInfoA, this.texReady[this.sceneA] ? 1 : 0, ia ? ia.naturalWidth / ia.naturalHeight || 1.78 : 1.78);
      gl.uniform2f(loc.uTexInfoB, this.texReady[this.sceneB] ? 1 : 0, ib ? ib.naturalWidth / ib.naturalHeight || 1.78 : 1.78);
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
          const r = p.el.getBoundingClientRect();
          if (r.width < 2 || r.height < 2) continue;
          if (r.bottom < cr.top - 40 || r.top > cr.bottom + 40) continue;
          const visual = p.el.offsetWidth ? r.width / p.el.offsetWidth : 1;
          const radius = (parseFloat(p.el.style.borderRadius || getComputedStyle(p.el).borderTopLeftRadius) || 0) * visual;
          rects.set([r.left + r.width / 2, r.top + r.height / 2, r.width / 2, r.height / 2], n * 4);
          params.set([radius, visual, p.tint, p.shadow], n * 4);
          n++;
        }
      }
      gl.uniform1i(loc.uCount, n);
      gl.uniform4fv(loc.uRect, rects);
      gl.uniform4fv(loc.uRectP, params);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // Canvases stay hidden until their first frame, so nothing flashes.
      if (!canvas.dataset.drawn) canvas.dataset.drawn = "1";
      if (!this.ready && s.layer === "desktop") {
        this.ready = true;
        document.documentElement.dataset.glass = this.effective;
        this.emit();
      }
    }
    this.boundA = this.sceneA;
    this.boundB = this.sceneB;
  }
}

export const engine = new Engine();
