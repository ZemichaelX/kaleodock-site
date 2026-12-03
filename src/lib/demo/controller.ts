/**
 * The autoplay controller for scripted click demos.
 *
 * A script is an async function that drives a stage through `DemoApi`: move
 * to a target, press, ripple, then fire the same click a person would. Every
 * target is named (a `data-demo` attribute inside the demo root, an element,
 * or a function that finds one) and measured right before the cursor moves.
 * Before a click the controller checks with `elementFromPoint` that the
 * target (or something inside it) is what a real click at that point would
 * hit; if anything covers it, or it is missing or off screen, the step is
 * skipped and nothing is clicked through.
 *
 * The script runs only while the stage is on screen, the tab is visible,
 * motion isn't reduced and the visitor hasn't paused it. Any real input in
 * the stage (pointer down, touch, wheel, a real mouse move, a key) stops it
 * at once and hands over control; after 6 s without input the section resets
 * to a clean state and the script starts again.
 */

import { centerOf, inViewport, moveDuration, moveKeyframes, place, type CursorEls, type Point } from "./cursor";

export type Target = string | Element | null | undefined | (() => Element | null | undefined);

export type DemoApi = {
  signal: AbortSignal;
  /** A pause between actions. Rejects when the script is stopped. */
  wait(ms: number): Promise<void>;
  /** Move to the target, check it is really there, press, ripple, click. False if skipped. */
  click(target: Target, opts?: { beat?: number; label?: string; at?: (r: DOMRect) => Point }): Promise<boolean>;
  /** Move to the target as a real pointer would (pointer events along the way), and stay. */
  hover(target: Target, opts?: { label?: string; at?: (r: DOMRect) => Point; duration?: number }): Promise<boolean>;
  /** Move to a point given relative to an element's rect (0..1 on each axis), sending pointer moves. */
  glideOver(target: Target, from: Point, to: Point, duration: number, label?: string): Promise<boolean>;
  /** The pointer leaves whatever it was over (pointerout), as when the mouse moves off. */
  leave(): void;
  /** Move the cursor somewhere calm inside the root, relative (0..1) to the root. */
  rest(rel?: Point): Promise<void>;
  /** A state change that isn't a click (a key press, an incoming notification). */
  act(fn: () => void, label?: string): void;
};

export type DemoLog = {
  demo: string;
  step: string;
  kind: "click" | "hover" | "glide" | "act";
  ok: boolean;
  reason?: string;
  /** Target rect, client px, measured just before the press. */
  rect?: { x: number; y: number; w: number; h: number };
  /** Where the cursor's tip is, client px. */
  cursor?: Point;
};

export type DemoOptions = {
  name: string;
  /** The script; it may loop forever. Throws when stopped. */
  script: (api: DemoApi) => Promise<void>;
  /** Put the stage back into a clean state before the script (re)starts. */
  reset: () => void;
  /** Called when the run state changes (for a play/pause label, say). */
  onState?: (s: DemoState) => void;
  idleMs?: number;
};

export type DemoState = "off" | "idle" | "running" | "held";

class Stop extends Error {
  constructor() {
    super("demo stopped");
    this.name = "DemoStop";
  }
}

const isStop = (e: unknown) => e instanceof Stop || (e instanceof DOMException && e.name === "AbortError");

export class DemoController {
  private opts: DemoOptions;
  private root: HTMLElement | null = null;
  private els: CursorEls | null = null;
  private ac: AbortController | null = null;
  private running = false;
  private enabled = false;
  private visible = false;
  private held = false;
  /** Something ran (or was interrupted) since the last reset. */
  private dirty = false;
  private idleTimer: number | undefined;
  private pos: Point = { x: 0, y: 0 };
  private hoverEl: Element | null = null;
  private anims = new Set<Animation>();
  private lastMove: Point | null = null;
  private io: IntersectionObserver | null = null;
  private detach: (() => void) | null = null;
  state: DemoState = "off";

  constructor(opts: DemoOptions) {
    this.opts = opts;
  }

  setOptions(opts: DemoOptions) {
    this.opts = opts;
  }

  /** The cursor's elements, once they are on the page. */
  setCursor(els: CursorEls | null) {
    this.els = els;
    if (els) els.body.style.opacity = this.running ? "1" : "0";
  }

  /** Attach to the demo root (which receives input and frames the cursor); keys are listened for in `keyScope`. */
  attach(root: HTMLElement, keyScope: HTMLElement | null) {
    this.root = root;
    const onInput = (e: Event) => {
      if (!e.isTrusted) return;
      if (e.type === "pointermove") {
        const p = e as PointerEvent;
        if (p.pointerType !== "mouse") return;
        const last = this.lastMove;
        this.lastMove = { x: p.clientX, y: p.clientY };
        // A resting mouse gets fake moves after scrolling: only real travel counts.
        if (!last || Math.hypot(p.clientX - last.x, p.clientY - last.y) < 3) return;
      }
      this.interrupt();
    };
    const onLeave = () => {
      this.lastMove = null;
    };
    const opts = { passive: true, capture: true } as const;
    root.addEventListener("pointerdown", onInput, opts);
    root.addEventListener("touchstart", onInput, opts);
    root.addEventListener("wheel", onInput, opts);
    root.addEventListener("pointermove", onInput, opts);
    root.addEventListener("pointerleave", onLeave);
    const keys = keyScope ?? root;
    keys.addEventListener("keydown", onInput, { capture: true });
    // Keyboard focus arriving in the stage is the visitor taking over too.
    const onFocus = (e: FocusEvent) => {
      if ((e.target as Element | null)?.matches?.(":focus-visible")) this.interrupt();
    };
    root.addEventListener("focusin", onFocus);

    this.io = new IntersectionObserver(
      ([e]) => {
        this.visible = e.isIntersecting && e.intersectionRatio >= 0.55;
        this.update();
      },
      { threshold: [0, 0.55, 0.75, 1] },
    );
    this.io.observe(root);
    const onVis = () => this.update();
    document.addEventListener("visibilitychange", onVis);

    this.detach = () => {
      root.removeEventListener("pointerdown", onInput, opts);
      root.removeEventListener("touchstart", onInput, opts);
      root.removeEventListener("wheel", onInput, opts);
      root.removeEventListener("pointermove", onInput, opts);
      root.removeEventListener("pointerleave", onLeave);
      keys.removeEventListener("keydown", onInput, { capture: true });
      root.removeEventListener("focusin", onFocus);
      document.removeEventListener("visibilitychange", onVis);
      this.io?.disconnect();
    };
  }

  dispose() {
    this.stop();
    window.clearTimeout(this.idleTimer);
    this.detach?.();
    this.detach = null;
    this.root = null;
    this.els = null;
  }

  /** On when motion is allowed and the visitor hasn't paused the demo. */
  setEnabled(on: boolean) {
    if (on === this.enabled) return;
    this.enabled = on;
    if (!on) {
      window.clearTimeout(this.idleTimer);
      this.held = false;
    }
    this.update();
  }

  /** Real input: stop now, give control, and come back after a quiet spell. */
  interrupt() {
    if (!this.enabled) return;
    this.held = true;
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => {
      this.held = false;
      this.dirty = true;
      this.update();
    }, this.opts.idleMs ?? 6000);
    this.update();
  }

  /** Start the script again now (a chapter was picked): drops any hold. */
  restart() {
    window.clearTimeout(this.idleTimer);
    this.held = false;
    this.stop();
    this.dirty = false;
    this.update();
  }

  private setState(s: DemoState) {
    if (s === this.state) return;
    this.state = s;
    if (this.root) this.root.dataset.demoState = s;
    this.opts.onState?.(s);
  }

  private update() {
    const can = this.enabled && this.visible && !document.hidden && !this.held;
    if (can && !this.running) this.start();
    else if (!can && this.running) this.stop();
    this.setState(!this.enabled ? "off" : this.held ? "held" : this.running ? "running" : "idle");
  }

  private start() {
    if (!this.root) return;
    const ac = new AbortController();
    this.ac = ac;
    this.running = true;
    if (this.dirty) this.opts.reset();
    this.dirty = true;
    const api = this.api(ac.signal);
    const loop = async () => {
      // Let a reset render before the first move.
      await api.wait(500);
      if (this.els) {
        const r = this.root!.getBoundingClientRect();
        this.pos = { x: r.width * 0.62, y: r.height * 0.42 };
        place(this.els.body, this.pos);
        this.show(true);
      }
      while (!ac.signal.aborted) {
        await this.opts.script(api);
        await api.wait(400);
      }
    };
    loop()
      .catch((e) => {
        if (!isStop(e)) console.error(e);
      })
      .finally(() => {
        if (this.ac === ac) {
          this.running = false;
          this.ac = null;
          this.update();
        }
      });
  }

  private stop() {
    if (!this.ac) return;
    this.ac.abort();
    this.ac = null;
    this.running = false;
    this.anims.forEach((a) => a.cancel());
    this.anims.clear();
    this.leaveNow();
    this.show(false);
  }

  private show(on: boolean) {
    const b = this.els?.body;
    if (!b) return;
    b.style.opacity = on ? "1" : "0";
  }

  private log(entry: Omit<DemoLog, "demo">) {
    const detail: DemoLog = { demo: this.opts.name, ...entry };
    window.dispatchEvent(new CustomEvent("kaleo-demo", { detail }));
  }

  private resolve(t: Target): Element | null {
    if (!t) return null;
    if (typeof t === "function") return t() ?? null;
    if (typeof t === "string") return this.root?.querySelector(`[data-demo="${t}"]`) ?? null;
    return t;
  }

  private toLocal(p: Point): Point {
    const r = this.root!.getBoundingClientRect();
    return { x: p.x - r.left, y: p.y - r.top };
  }

  private toClient(p: Point): Point {
    const r = this.root!.getBoundingClientRect();
    return { x: p.x + r.left, y: p.y + r.top };
  }

  private track(a: Animation, signal: AbortSignal) {
    this.anims.add(a);
    const done = a.finished.finally(() => this.anims.delete(a));
    if (signal.aborted) a.cancel();
    return done;
  }

  /** Glide on the compositor (no pointer events). */
  private async moveTo(to: Point, signal: AbortSignal, duration?: number) {
    const body = this.els?.body;
    const from = this.pos;
    this.pos = to;
    if (!body) return;
    const ms = duration ?? moveDuration(from, to);
    const a = body.animate(moveKeyframes(from, to), { duration: ms, easing: "linear", fill: "forwards" });
    await this.track(a, signal);
    place(body, to);
    a.cancel();
  }

  /** Glide frame by frame, sending pointer events to whatever is under the tip, as a mouse does. */
  private moveWithPointer(to: Point, signal: AbortSignal, duration: number, path: (t: number) => Point) {
    const body = this.els?.body;
    return new Promise<void>((resolve, reject) => {
      const t0 = performance.now();
      let raf = 0;
      const onAbort = () => {
        cancelAnimationFrame(raf);
        reject(new Stop());
      };
      signal.addEventListener("abort", onAbort, { once: true });
      const frame = (now: number) => {
        const t = Math.min(1, (now - t0) / duration);
        const p = path(t);
        this.pos = p;
        if (body) place(body, p);
        this.emitAt(this.toClient(p));
        if (t < 1) raf = requestAnimationFrame(frame);
        else {
          signal.removeEventListener("abort", onAbort);
          this.pos = to;
          resolve();
        }
      };
      raf = requestAnimationFrame(frame);
    });
  }

  private emitAt(c: Point) {
    const el = inViewport(c) ? document.elementFromPoint(c.x, c.y) : null;
    const init = { bubbles: true, cancelable: true, composed: true, clientX: c.x, clientY: c.y, pointerType: "mouse", isPrimary: true, pointerId: 77 };
    if (el !== this.hoverEl) {
      this.hoverEl?.dispatchEvent(new PointerEvent("pointerout", { ...init, relatedTarget: el }));
      el?.dispatchEvent(new PointerEvent("pointerover", { ...init, relatedTarget: this.hoverEl }));
      this.hoverEl = el;
    }
    el?.dispatchEvent(new PointerEvent("pointermove", init));
  }

  private leaveNow() {
    if (!this.hoverEl) return;
    const c = this.toClientSafe(this.pos);
    this.hoverEl.dispatchEvent(new PointerEvent("pointerout", { bubbles: true, composed: true, clientX: c.x, clientY: c.y, pointerType: "mouse", relatedTarget: null }));
    this.hoverEl = null;
  }

  private toClientSafe(p: Point): Point {
    return this.root ? this.toClient(p) : p;
  }

  private async press(local: Point, signal: AbortSignal) {
    const els = this.els;
    if (!els) return;
    const down = els.arrow.animate([{ transform: "scale(1)" }, { transform: "scale(0.92)" }], { duration: 90, easing: "ease-out", fill: "forwards" });
    await this.track(down, signal);
    els.ripple.style.transform = `translate3d(${local.x}px, ${local.y}px, 0)`;
    const ring = els.ripple.firstElementChild as HTMLElement | null;
    if (ring) {
      const r = ring.animate(
        [
          { opacity: 0.85, transform: "scale(0.35)" },
          { opacity: 0, transform: "scale(1.25)" },
        ],
        { duration: 480, easing: "cubic-bezier(0.2, 0.7, 0.3, 1)" },
      );
      this.anims.add(r);
      r.finished.catch(() => {}).finally(() => this.anims.delete(r));
    }
    const up = els.arrow.animate([{ transform: "scale(0.92)" }, { transform: "scale(1)" }], { duration: 140, easing: "ease-out" });
    down.cancel();
    await this.track(up, signal);
  }

  private api(signal: AbortSignal): DemoApi {
    const check = () => {
      if (signal.aborted || !this.root) throw new Stop();
    };
    const wait = (ms: number) =>
      new Promise<void>((resolve, reject) => {
        if (signal.aborted) return reject(new Stop());
        const t = window.setTimeout(() => {
          signal.removeEventListener("abort", onAbort);
          resolve();
        }, ms);
        const onAbort = () => {
          window.clearTimeout(t);
          reject(new Stop());
        };
        signal.addEventListener("abort", onAbort, { once: true });
      });

    const measure = (el: Element | null, step: string, kind: DemoLog["kind"]) => {
      if (!el || !el.isConnected) {
        this.log({ step, kind, ok: false, reason: "missing" });
        return null;
      }
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) {
        this.log({ step, kind, ok: false, reason: "not visible" });
        return null;
      }
      return r;
    };
    const rectLog = (r: DOMRect) => ({ x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
    const nameOf = (t: Target, label?: string) => label ?? (typeof t === "string" ? t : "target");

    return {
      signal,
      wait,
      act: (fn, label = "act") => {
        check();
        fn();
        this.log({ step: label, kind: "act", ok: true });
      },
      leave: () => this.leaveNow(),
      rest: async (rel = { x: 0.62, y: 0.42 }) => {
        check();
        const r = this.root!.getBoundingClientRect();
        this.leaveNow();
        await this.moveTo({ x: r.width * rel.x, y: r.height * rel.y }, signal);
      },
      click: async (target, o = {}) => {
        check();
        const step = nameOf(target, o.label);
        const el = this.resolve(target);
        let r = measure(el, step, "click");
        if (!r) return false;
        const pt = (rr: DOMRect) => (o.at ? o.at(rr) : centerOf(rr));
        if (!inViewport(pt(r))) {
          this.log({ step, kind: "click", ok: false, reason: "off screen", rect: rectLog(r) });
          return false;
        }
        this.leaveNow();
        await this.moveTo(this.toLocal(pt(r)), signal);
        check();
        // Measure again where the cursor landed: the target may have moved.
        r = measure(el, step, "click");
        if (!r) return false;
        const c = pt(r);
        const local = this.toLocal(c);
        if (Math.hypot(local.x - this.pos.x, local.y - this.pos.y) > 2) await this.moveTo(local, signal, 160);
        const hit = inViewport(c) ? document.elementFromPoint(c.x, c.y) : null;
        if (!hit || !el!.contains(hit)) {
          this.log({ step, kind: "click", ok: false, reason: hit ? "covered" : "off screen", rect: rectLog(r), cursor: c });
          await wait(300);
          return false;
        }
        await this.press(local, signal);
        check();
        (el as HTMLElement).click();
        this.log({ step, kind: "click", ok: true, rect: rectLog(r), cursor: c });
        await wait(o.beat ?? 520);
        return true;
      },
      hover: async (target, o = {}) => {
        check();
        const step = nameOf(target, o.label);
        const el = this.resolve(target);
        const r = measure(el, step, "hover");
        if (!r) return false;
        const c = o.at ? o.at(r) : centerOf(r);
        if (!inViewport(c)) {
          this.log({ step, kind: "hover", ok: false, reason: "off screen", rect: rectLog(r) });
          return false;
        }
        const from = this.pos;
        const to = this.toLocal(c);
        const ms = o.duration ?? moveDuration(from, to);
        await this.moveWithPointer(to, signal, ms, (t) => {
          const e = t * t * (3 - 2 * t);
          return { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e };
        });
        this.log({ step, kind: "hover", ok: true, rect: rectLog(r), cursor: c });
        return true;
      },
      glideOver: async (target, a, b, duration, label) => {
        check();
        const step = nameOf(target, label);
        const el = this.resolve(target);
        const r = measure(el, step, "glide");
        if (!r) return false;
        const pa = { x: r.left + r.width * a.x, y: r.top + r.height * a.y };
        const pb = { x: r.left + r.width * b.x, y: r.top + r.height * b.y };
        if (!inViewport(pa) || !inViewport(pb)) {
          this.log({ step, kind: "glide", ok: false, reason: "off screen", rect: rectLog(r) });
          return false;
        }
        const la = this.toLocal(pa);
        const lb = this.toLocal(pb);
        // Arrive at the start like any move, then sweep at a steady hand's pace.
        const from = this.pos;
        await this.moveWithPointer(la, signal, moveDuration(from, la), (t) => {
          const e = t * t * (3 - 2 * t);
          return { x: from.x + (la.x - from.x) * e, y: from.y + (la.y - from.y) * e };
        });
        await this.moveWithPointer(lb, signal, duration, (t) => {
          const e = t - (Math.sin(2 * Math.PI * t) / (2 * Math.PI)) * 0.6;
          return { x: la.x + (lb.x - la.x) * e, y: la.y + (lb.y - la.y) * e };
        });
        this.log({ step, kind: "glide", ok: true, rect: rectLog(r), cursor: pb });
        return true;
      },
    };
  }
}
