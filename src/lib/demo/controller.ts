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
 * When the script runs is decided by one state machine (./machine.ts): it
 * plays while at least 40% of the stage is on screen, the tab is visible,
 * motion isn't reduced and the visitor hasn't paused it. Any real use of the
 * stage (a click or tap, a key, a real mouse move, keyboard focus) stops it at
 * once and hands over control; after 6 s without input the section resets to
 * a clean state and the script starts again. Scrolling the page past the
 * stage (wheel, a swipe, the mouse resting while the page moves) is not input.
 */

import { centerOf, inViewport, moveDuration, moveKeyframes, place, type CursorEls, type Point } from "./cursor";
import { watchInView } from "./inView";
import { DEMO_INITIAL, IN_VIEW, demoTransition, type DemoEvent, type DemoMachine } from "./machine";

export type Target = string | Element | null | undefined | (() => Element | null | undefined);

export type DemoApi = {
  signal: AbortSignal;
  /** A pause between actions. Rejects when the script is stopped. */
  wait(ms: number): Promise<void>;
  /** Move to the target, check it is really there, press, ripple, click (or, with right, a right-click). False if skipped. */
  click(target: Target, opts?: { beat?: number; label?: string; at?: (r: DOMRect) => Point; right?: boolean }): Promise<boolean>;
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
  idleMs?: number;
};

class Stop extends Error {
  constructor() {
    super("demo stopped");
    this.name = "DemoStop";
  }
}

const isStop = (e: unknown) => e instanceof Stop || (e instanceof DOMException && e.name === "AbortError");

/** The section's own play/pause button: using it is not taking over the stage. */
const isControl = (e: Event) => (e.target as Element | null)?.closest?.("[data-demo-control]") != null;

/** Keys that move focus or are half of a shortcut, not a use of the stage. */
const PASSIVE_KEYS = new Set(["Tab", "Shift", "Alt", "Control", "Meta", "CapsLock"]);

export class DemoController {
  private opts: DemoOptions;
  private root: HTMLElement | null = null;
  private els: CursorEls | null = null;
  private ac: AbortController | null = null;
  private running = false;
  /** The machine's `run` the script was started for. */
  private runOf = -1;
  /** Something ran (or was interrupted) since the last reset. */
  private dirty = false;
  private idleTimer: number | undefined;
  private retryTimer: number | undefined;
  private pos: Point = { x: 0, y: 0 };
  private hoverEl: Element | null = null;
  /** The target showing its hover state ([data-demo-hover]). */
  private hoverTarget: Element | null = null;
  /** The cursor is on screen (it fades out whenever it isn't on a real target). */
  private visible = false;
  private anims = new Set<Animation>();
  private lastMove: Point | null = null;
  private detach: (() => void) | null = null;
  private listeners = new Set<() => void>();
  private m: DemoMachine = DEMO_INITIAL;

  constructor(opts: DemoOptions) {
    this.opts = opts;
  }

  setOptions(opts: DemoOptions) {
    this.opts = opts;
  }

  /** For useSyncExternalStore: the machine's current state, and change notices. */
  getSnapshot = () => this.m;
  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  };

  /** The cursor's elements, once they are on the page. */
  setCursor(els: CursorEls | null) {
    this.els = els;
    if (els) els.body.style.opacity = this.running ? "1" : "0";
  }

  /**
   * Feed the machine one event, then make the script match its new status:
   * running exactly while `playing`, started over (from a clean state) when
   * the run number changes, and the idle timer armed only in `userControl`.
   */
  send = (e: DemoEvent) => {
    const prev = this.m;
    const next = demoTransition(prev, e);
    this.m = next;

    if (e.type === "chapterSelect") this.dirty = false; // the section has just shown the chapter's first state
    if (e.type === "userInput" && next.ready) this.dirty = true; // the visitor changed the stage

    if (next.status === "userControl") {
      if (e.type === "userInput" || prev.status !== "userControl") this.armIdle();
    } else window.clearTimeout(this.idleTimer);

    if (next.status === "playing") {
      if (!this.running) this.start(next.run);
      else if (this.runOf !== next.run) {
        this.stop();
        this.start(next.run);
      }
    } else if (this.running) this.stop();

    if (next !== prev) {
      if (this.root) this.root.dataset.demoState = next.status;
      this.listeners.forEach((fn) => fn());
    }
  };

  private armIdle() {
    window.clearTimeout(this.idleTimer);
    this.idleTimer = window.setTimeout(() => this.send({ type: "idleTimeout" }), this.opts.idleMs ?? 6000);
  }

  /** The stage is mounted and motion isn't reduced (or no longer). */
  setReady(on: boolean) {
    this.send({ type: "ready", on });
  }

  /**
   * Attach to the demo root (which receives input and frames the cursor); keys are listened for in
   * `keyScope`, and `stage` (the desk itself, the root by default) is what must be 40% in view.
   */
  attach(root: HTMLElement, keyScope: HTMLElement | null, stage: HTMLElement = root) {
    this.root = root;
    root.dataset.demoState = this.m.status;
    const input = () => this.send({ type: "userInput" });

    // Page scrolling moves the stage under a resting mouse: moves right after a scroll aren't the visitor's.
    let lastScroll = -Infinity;
    const onScroll = () => {
      lastScroll = performance.now();
    };
    // A touch counts when it ends as a tap or a press; a swipe that scrolls the page is cancelled by the browser.
    let touchId: number | null = null;
    const onPointer = (ev: Event) => {
      const e = ev as PointerEvent;
      if (!e.isTrusted || isControl(e)) return;
      if (e.pointerType === "mouse") {
        if (e.type === "pointerdown") return input();
        if (e.type !== "pointermove") return;
        const last = this.lastMove;
        this.lastMove = { x: e.clientX, y: e.clientY };
        // A resting mouse gets fake moves after scrolling: only real travel counts.
        if (!last || Math.hypot(e.clientX - last.x, e.clientY - last.y) < 3) return;
        if (performance.now() - lastScroll < 200) return;
        return input();
      }
      if (e.type === "pointerdown") touchId = e.pointerId;
      else if (e.type === "pointercancel") touchId = null;
      else if (e.type === "pointerup" && touchId === e.pointerId) {
        touchId = null;
        input();
      }
    };
    // The wheel scrolls the page past the stage; it counts only inside the stage's own scrolling parts.
    const onWheel = (e: Event) => {
      if (!e.isTrusted) return;
      const inner = (e.target as Element | null)?.closest?.("[data-lenis-prevent]");
      if (inner && root.contains(inner)) input();
    };
    const onKey = (e: Event) => {
      if (!e.isTrusted || isControl(e) || PASSIVE_KEYS.has((e as KeyboardEvent).key)) return;
      input();
    };
    const onLeave = () => {
      this.lastMove = null;
    };
    // Keyboard focus arriving in the stage is the visitor taking over too.
    const onFocus = (e: FocusEvent) => {
      if (!isControl(e) && (e.target as Element | null)?.matches?.(":focus-visible")) input();
    };
    const opts = { passive: true, capture: true } as const;
    const kinds = ["pointerdown", "pointermove", "pointerup", "pointercancel"] as const;
    for (const k of kinds) root.addEventListener(k, onPointer, opts);
    root.addEventListener("wheel", onWheel, opts);
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("focusin", onFocus);
    const keys = keyScope ?? root;
    keys.addEventListener("keydown", onKey, { capture: true });
    window.addEventListener("scroll", onScroll, { passive: true });

    // At least 40% of the stage in view (or 40% of the viewport filled by it). The observer answers as
    // soon as it starts, and is re-checked when the page stops scrolling, so arriving by an anchor or
    // reloading mid-page (both smooth scrolls here) is seen too.
    const stopView = watchInView(stage, { ratio: IN_VIEW }, (on) => this.send({ type: on ? "visible" : "hidden" }));
    const onVis = () => this.send({ type: document.visibilityState === "hidden" ? "tabHidden" : "tabVisible" });
    document.addEventListener("visibilitychange", onVis);
    onVis();

    this.detach = () => {
      for (const k of kinds) root.removeEventListener(k, onPointer, opts);
      root.removeEventListener("wheel", onWheel, opts);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("focusin", onFocus);
      keys.removeEventListener("keydown", onKey, { capture: true });
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", onVis);
      stopView();
    };
  }

  dispose() {
    this.detach?.();
    this.detach = null;
    // Off screen until an observer says otherwise, should it attach again.
    this.send({ type: "hidden" });
    this.stop();
    window.clearTimeout(this.idleTimer);
    window.clearTimeout(this.retryTimer);
    this.root = null;
  }

  private start(run: number) {
    if (!this.root) return;
    window.clearTimeout(this.retryTimer);
    const ac = new AbortController();
    this.ac = ac;
    this.running = true;
    this.runOf = run;
    if (this.dirty) this.opts.reset();
    this.dirty = true;
    const api = this.api(ac.signal);
    const loop = async () => {
      // Let a reset render before the first move.
      await api.wait(250);
      // The cursor stays hidden until its first move: it appears near its first target, never on empty space.
      if (this.els) this.show(false);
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
        if (this.ac !== ac) return;
        // The script broke rather than being stopped: try again in a moment if it should still play.
        this.stop();
        this.retryTimer = window.setTimeout(() => {
          if (this.m.status === "playing" && !this.running) this.start(this.m.run);
        }, 1000);
      });
  }

  private stop() {
    this.running = false;
    this.clearHover();
    if (!this.ac) return;
    this.ac.abort();
    this.ac = null;
    this.anims.forEach((a) => a.cancel());
    this.anims.clear();
    this.leaveNow();
    this.show(false);
  }

  private show(on: boolean) {
    this.visible = on;
    const b = this.els?.body;
    if (!b) return;
    b.style.transition = "opacity 180ms ease";
    b.style.opacity = on ? "1" : "0";
  }

  /** The target shows its hover state, and pointer events reach what's under the tip (for hover done in script, like the dock's magnification). */
  private setHover(el: Element, c: Point) {
    this.clearHover();
    el.setAttribute("data-demo-hover", "");
    this.hoverTarget = el;
    this.emitAt(c);
  }

  private clearHover() {
    this.hoverTarget?.removeAttribute("data-demo-hover");
    this.hoverTarget = null;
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
      // Between chapters the cursor steps away: it fades out rather than parking on empty space.
      rest: async () => {
        check();
        this.clearHover();
        this.leaveNow();
        this.show(false);
        await wait(180);
      },
      /*
       * One step (round 10, owner): the target is a real element; its centre is
       * measured from getBoundingClientRect right before the move and checked
       * with elementFromPoint, before moving and again on arrival. Covered,
       * missing or off screen: the step is skipped, with no move and no pause.
       * The move is an eased arc (400 to 700 ms); on arrival the target shows
       * its hover state, then the press, then the real action. While the beat
       * plays the cursor stays on the target; if the target goes away (a tray
       * closing), the cursor fades out instead of waiting on empty space.
       */
      click: async (target, o = {}) => {
        check();
        const step = nameOf(target, o.label);
        const el = this.resolve(target);
        let r = measure(el, step, "click");
        if (!r) return false;
        const pt = (rr: DOMRect) => (o.at ? o.at(rr) : centerOf(rr));
        let c = pt(r);
        const onTop = (p: Point) => {
          const hit = inViewport(p) ? document.elementFromPoint(p.x, p.y) : null;
          return hit && el!.contains(hit) ? hit : null;
        };
        if (!inViewport(c) || !onTop(c)) {
          this.log({ step, kind: "click", ok: false, reason: inViewport(c) ? "covered" : "off screen", rect: rectLog(r) });
          return false;
        }
        this.clearHover();
        this.leaveNow();
        let to = this.toLocal(c);
        if (!this.visible && this.els) {
          // Appear a short way below and right of the target, then glide in.
          const rr = this.root!.getBoundingClientRect();
          this.pos = { x: Math.min(rr.width - 24, to.x + 90), y: Math.min(rr.height - 24, to.y + 70) };
          place(this.els.body, this.pos);
          this.show(true);
        }
        await this.moveTo(to, signal);
        check();
        // Measure again where the cursor landed: the target may have moved.
        r = measure(el, step, "click");
        if (!r) {
          this.show(false);
          return false;
        }
        c = pt(r);
        to = this.toLocal(c);
        if (Math.hypot(to.x - this.pos.x, to.y - this.pos.y) > 2) await this.moveTo(to, signal, 160);
        if (!onTop(c)) {
          this.log({ step, kind: "click", ok: false, reason: "covered", rect: rectLog(r), cursor: c });
          this.show(false);
          return false;
        }
        this.setHover(el!, c);
        await wait(200);
        await this.press(to, signal);
        check();
        // A right-click is what a mouse sends for one: contextmenu at the cursor, bubbling to the stage.
        if (o.right) el!.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true, button: 2, buttons: 2, clientX: c.x, clientY: c.y, view: window }));
        else (el as HTMLElement).click();
        this.log({ step, kind: "click", ok: true, rect: rectLog(r), cursor: c });
        // The beat: on the target while it is there; gone, the cursor fades out.
        const until = performance.now() + (o.beat ?? 520);
        while (performance.now() < until) {
          await wait(Math.min(120, Math.max(0, until - performance.now())));
          if (this.visible && (!el!.isConnected || !onTop(c))) {
            this.clearHover();
            this.leaveNow();
            this.show(false);
          }
        }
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
