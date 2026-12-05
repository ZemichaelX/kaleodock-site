/**
 * The scripted cursor: one DOM element moved with transforms only.
 *
 * Positions are local to the demo root (the element the cursor layer covers),
 * so they are measured as client rects minus the root's rect at the moment of
 * use. Nothing here knows about React.
 */

export type Point = { x: number; y: number };

export type CursorEls = {
  /** Moves (translate). */
  body: HTMLElement;
  /** Presses (scale), inside body, origin at the arrow's tip. */
  arrow: HTMLElement;
  /** The soft ring where a click lands. */
  ripple: HTMLElement;
};

/** Cubic bezier easing, like CSS cubic-bezier(x1, y1, x2, y2). */
function bezierEase(x1: number, y1: number, x2: number, y2: number) {
  const a = (a1: number, a2: number) => 1 - 3 * a2 + 3 * a1;
  const b = (a1: number, a2: number) => 3 * a2 - 6 * a1;
  const c = (a1: number) => 3 * a1;
  const at = (t: number, a1: number, a2: number) => ((a(a1, a2) * t + b(a1, a2)) * t + c(a1)) * t;
  const slope = (t: number, a1: number, a2: number) => 3 * a(a1, a2) * t * t + 2 * b(a1, a2) * t + c(a1);
  return (x: number) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) {
      const s = slope(t, x1, x2);
      if (Math.abs(s) < 1e-6) break;
      t -= (at(t, x1, x2) - x) / s;
    }
    return at(t, y1, y2);
  };
}

/** A hand's glide: a soft start, most of the travel early, a careful landing. */
export const glide = bezierEase(0.42, 0, 0.18, 1);

/** 400 to 700 ms, longer for longer trips (round 10, owner). */
export function moveDuration(from: Point, to: Point) {
  const d = Math.hypot(to.x - from.x, to.y - from.y);
  return Math.round(Math.min(700, Math.max(400, 360 + d * 0.42)));
}

/**
 * A gentle arc from `a` to `b`: a quadratic curve whose control point sits a
 * little to one side of the straight line, like a wrist turning.
 */
export function arcPoint(a: Point, b: Point, t: number): Point {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 1;
  const bend = Math.min(56, d * 0.12);
  // The normal that points up the screen, so every trip bows the same way, like one hand's habit.
  let nx = -dy / d;
  let ny = dx / d;
  if (ny > 0) {
    nx = -nx;
    ny = -ny;
  }
  const c = { x: (a.x + b.x) / 2 + nx * bend, y: (a.y + b.y) / 2 + ny * bend };
  const u = 1 - t;
  return { x: u * u * a.x + 2 * u * t * c.x + t * t * b.x, y: u * u * a.y + 2 * u * t * c.y + t * t * b.y };
}

export function place(el: HTMLElement, p: Point) {
  el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0)`;
}

/**
 * Keyframes along the arc, sampled through the easing, so the browser can run
 * the whole move on the compositor with linear timing between samples.
 */
export function moveKeyframes(a: Point, b: Point, samples = 18): Keyframe[] {
  const frames: Keyframe[] = [];
  for (let i = 0; i <= samples; i++) {
    const p = arcPoint(a, b, glide(i / samples));
    frames.push({ transform: `translate3d(${p.x}px, ${p.y}px, 0)` });
  }
  return frames;
}

/** Centre of a client rect, as a client point. */
export function centerOf(r: DOMRect): Point {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

export function inViewport(p: Point) {
  return p.x >= 0 && p.y >= 0 && p.x < window.innerWidth && p.y < window.innerHeight;
}
