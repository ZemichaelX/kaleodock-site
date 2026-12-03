/**
 * The widget wall's drift: one transform per row, run as a linear, endless
 * Web Animation so the compositor moves it and the main thread does nothing
 * per frame. A row pauses while hovered, touched or focused, follows a drag
 * or a sideways trackpad swipe (by seeking its animation), then drifts on.
 * Rows run only while on screen, with the tab visible and no panel open.
 * Widths are measured on resize only.
 */

type Press = { id: number; x0: number; y0: number; from: number; moved: boolean; touch: boolean };

type Lane = {
  vp: HTMLElement;
  track: HTMLElement;
  first: HTMLElement | null;
  dir: 1 | -1;
  speed: number;
  /** Offset in px while there's no animation (and the last one set). */
  x: number;
  period: number;
  loop: boolean;
  visible: boolean;
  hover: boolean;
  focus: boolean;
  hold: number;
  holdTimer: number;
  press: Press | null;
  copies: number;
  setCopies: (n: number) => void;
  anim: Animation | null;
  ro: ResizeObserver;
  off: () => void;
};

/** How long a row rests after a drag, a swipe or a touch before it drifts again (ms). */
const REST_MOUSE = 1200;
const REST_TOUCH = 2600;

const idle = (fn: () => void) => {
  const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
  if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 300 });
  else window.setTimeout(fn, 32);
};

export class Marquee {
  private lanes = new Map<number, Lane>();
  private io: IntersectionObserver | null = null;
  private paused = false;
  private lastDrag = 0;
  private onVis = () => this.update();

  /** Touches no DOM, so it can be built during render; the observer starts with the first row. */
  constructor(private still: boolean) {}

  private start() {
    if (this.io) return this.io;
    this.io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        for (const l of this.lanes.values()) if (l.vp === e.target) l.visible = e.isIntersecting;
      }
      this.update();
    });
    document.addEventListener("visibilitychange", this.onVis);
    return this.io;
  }

  /** Stops everything. Adding a row afterwards starts it again (strict mode remounts effects). */
  destroy() {
    this.io?.disconnect();
    this.io = null;
    document.removeEventListener("visibilitychange", this.onVis);
    for (const l of this.lanes.values()) this.drop(l);
    this.lanes.clear();
  }

  /** True right after a drag, so the drag's closing click doesn't open a widget. */
  dragged() {
    return performance.now() - this.lastDrag < 300;
  }

  /** A panel is open: everything stops. */
  setPaused(p: boolean) {
    this.paused = p;
    this.update();
  }

  add(i: number, vp: HTMLElement, track: HTMLElement, setCopies: (n: number) => void) {
    const l: Lane = {
      vp,
      track,
      first: null,
      dir: i % 2 ? 1 : -1,
      speed: [15, 12, 17][i % 3],
      x: 0,
      period: 0,
      loop: false,
      visible: false,
      hover: false,
      focus: false,
      hold: 0,
      holdTimer: 0,
      press: null,
      copies: 1,
      setCopies,
      anim: null,
      ro: new ResizeObserver(() => this.measure(l)),
      off: () => {},
    };
    const io = this.start();
    this.lanes.set(i, l);
    l.ro.observe(vp);
    io.observe(vp);
    if (!this.still) l.off = this.bind(l);
    // The first copy may have mounted before the row was added.
    const first = track.querySelector<HTMLElement>('[data-copy="0"]');
    if (first) this.setFirst(i, first);
    return () => {
      this.drop(l);
      io.unobserve(vp);
      if (this.lanes.get(i) === l) this.lanes.delete(i);
    };
  }

  /** The row's first copy, once it has mounted. */
  setFirst(i: number, el: HTMLElement | null) {
    const l = this.lanes.get(i);
    if (!l || l.first === el) return;
    if (l.first) l.ro.unobserve(l.first);
    l.first = el;
    if (el) l.ro.observe(el);
  }

  private drop(l: Lane) {
    l.ro.disconnect();
    l.off();
    window.clearTimeout(l.holdTimer);
    l.anim?.cancel();
    l.anim = null;
  }

  private measure(l: Lane) {
    if (!l.first) return;
    const cs = getComputedStyle(l.track);
    const gap = parseFloat(cs.columnGap) || 0;
    const pad = parseFloat(cs.paddingLeft) || 0;
    const w = l.first.offsetWidth;
    const vw = l.vp.clientWidth;
    const x = this.pos(l);
    l.period = w + gap;
    l.loop = !this.still && w > vw - pad * 2;
    const copies = l.loop ? Math.ceil((vw - pad) / l.period) + 1 : 1;
    this.build(l, l.loop ? this.wrap(l, x) : 0);
    if (copies !== l.copies) {
      l.copies = copies;
      // The extra copies mount in idle time, not in the frame that measured.
      idle(() => l.setCopies(copies));
    }
  }

  /** One endless animation per looping row, rebuilt when its width changes. */
  private build(l: Lane, x: number) {
    l.anim?.cancel();
    l.anim = null;
    l.x = x;
    if (!l.loop || typeof l.track.animate !== "function") {
      l.track.style.transform = x ? `translate3d(${x}px,0,0)` : "";
      return;
    }
    l.track.style.transform = "";
    const a = "translate3d(0px,0,0)";
    const b = `translate3d(${-l.period}px,0,0)`;
    l.anim = l.track.animate([{ transform: l.dir < 0 ? a : b }, { transform: l.dir < 0 ? b : a }], {
      duration: this.dur(l),
      iterations: Infinity,
      easing: "linear",
    });
    l.anim.pause();
    this.seek(l, x);
    this.sync(l);
  }

  private dur(l: Lane) {
    return (l.period / l.speed) * 1000;
  }

  /** Where the row is now, in px (0 to -period while looping). */
  private pos(l: Lane) {
    const a = l.anim;
    if (!a || l.period <= 0) return l.x;
    const d = this.dur(l);
    const t = Number(a.currentTime) || 0;
    const f = (((t % d) + d) % d) / d;
    return l.dir < 0 ? -l.period * f : -l.period * (1 - f);
  }

  /** Moves the row to x px (the animation is paused whenever this is called by an interaction). */
  private seek(l: Lane, x: number) {
    l.x = x;
    if (!l.anim) {
      l.track.style.transform = x ? `translate3d(${x}px,0,0)` : "";
      return;
    }
    const f = l.dir < 0 ? -x / l.period : 1 + x / l.period;
    l.anim.currentTime = f * this.dur(l);
  }

  private wrap(l: Lane, x: number) {
    if (!l.loop || l.period <= 0) return x;
    while (x <= -l.period) x += l.period;
    while (x > 0) x -= l.period;
    return x;
  }

  /** Plays or pauses one row's animation to match its state. */
  private sync(l: Lane) {
    const a = l.anim;
    if (!a) return;
    const run = !this.still && !this.paused && !document.hidden && l.loop && l.visible && !l.hover && !l.focus && !l.press && performance.now() >= l.hold;
    if (run && a.playState !== "running") a.play();
    else if (!run && a.playState === "running") a.pause();
  }

  private update() {
    for (const l of this.lanes.values()) this.sync(l);
  }

  /** Let a row rest, then drift on by itself. */
  private rest(l: Lane, ms: number) {
    l.hold = performance.now() + ms;
    window.clearTimeout(l.holdTimer);
    l.holdTimer = window.setTimeout(() => this.sync(l), ms + 16);
    this.sync(l);
  }

  /** Stop on a whole pixel, so text stays crisp while someone reads it. */
  private settle(l: Lane) {
    this.sync(l);
    this.seek(l, Math.round(this.pos(l)));
  }

  private bind(l: Lane) {
    const { vp } = l;
    const enter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      l.hover = true;
      this.settle(l);
    };
    const leave = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      l.hover = false;
      this.sync(l);
    };
    const down = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const touch = e.pointerType === "touch";
      l.press = { id: e.pointerId, x0: e.clientX, y0: e.clientY, from: 0, moved: false, touch };
      this.settle(l);
      l.press.from = l.x;
    };
    const move = (e: PointerEvent) => {
      const p = l.press;
      if (!p || e.pointerId !== p.id) return;
      const dx = e.clientX - p.x0;
      if (!p.moved) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - p.y0)) return;
        p.moved = true;
        p.from = l.x - dx;
        try {
          vp.setPointerCapture(p.id);
        } catch {
          // ignore: capture is a nicety
        }
        vp.setAttribute("data-dragging", "");
      }
      if (!l.loop) return;
      // While dragging, wrap and move the drag's origin with it, so the row never runs out.
      const raw = p.from + dx;
      const x = this.wrap(l, raw);
      p.from += x - raw;
      this.seek(l, x);
    };
    const up = (e: PointerEvent) => {
      const p = l.press;
      if (!p || e.pointerId !== p.id) return;
      l.press = null;
      if (p.moved) {
        this.lastDrag = performance.now();
        vp.removeAttribute("data-dragging");
        this.seek(l, Math.round(l.x));
      }
      this.rest(l, p.touch ? REST_TOUCH : REST_MOUSE);
    };
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || !l.loop) return;
      e.preventDefault();
      e.stopPropagation();
      l.hold = performance.now() + REST_MOUSE;
      this.sync(l);
      this.seek(l, this.wrap(l, Math.round(this.pos(l) - e.deltaX)));
      this.rest(l, REST_MOUSE);
    };
    const focusIn = (e: FocusEvent) => {
      l.focus = true;
      this.sync(l);
      const card = (e.target as HTMLElement | null)?.closest?.<HTMLElement>(".wcard");
      if (!card || !l.loop) return;
      // Bring the focused widget into view inside its row (offsetLeft is relative to the track).
      const pad = parseFloat(getComputedStyle(l.track).paddingLeft) || 0;
      const left = card.offsetLeft;
      const vw = vp.clientWidth;
      let x = this.pos(l);
      if (left + x < pad) x = pad - left;
      else if (left + card.offsetWidth + x > vw - pad) x = vw - pad - left - card.offsetWidth;
      // A first-copy card always fits inside one period, so this stays in the loop's range.
      this.seek(l, Math.round(this.wrap(l, x)));
    };
    const focusOut = (e: FocusEvent) => {
      if (vp.contains(e.relatedTarget as Node | null)) return;
      l.focus = false;
      this.rest(l, REST_MOUSE);
    };
    const drag = (e: DragEvent) => e.preventDefault();
    vp.addEventListener("pointerenter", enter);
    vp.addEventListener("pointerleave", leave);
    vp.addEventListener("pointerdown", down);
    vp.addEventListener("pointermove", move);
    vp.addEventListener("pointerup", up);
    vp.addEventListener("pointercancel", up);
    vp.addEventListener("wheel", wheel, { passive: false });
    vp.addEventListener("focusin", focusIn);
    vp.addEventListener("focusout", focusOut);
    vp.addEventListener("dragstart", drag);
    return () => {
      vp.removeEventListener("pointerenter", enter);
      vp.removeEventListener("pointerleave", leave);
      vp.removeEventListener("pointerdown", down);
      vp.removeEventListener("pointermove", move);
      vp.removeEventListener("pointerup", up);
      vp.removeEventListener("pointercancel", up);
      vp.removeEventListener("wheel", wheel);
      vp.removeEventListener("focusin", focusIn);
      vp.removeEventListener("focusout", focusOut);
      vp.removeEventListener("dragstart", drag);
    };
  }
}
