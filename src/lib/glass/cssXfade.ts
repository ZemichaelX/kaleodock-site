/**
 * Round 25c (owner): the CSS glass behaves as the WebGL glass during a wallpaper crossfade.
 *
 * While the wallpaper crossfades, the picture behind a clear desk pane is two wallpapers at
 * once, and the ink holds the old wallpaper's tone until the half. The WebGL glass adds up to
 * 30% of the pane's tone base then (engine.ts paint, `xf`: 1.2 s (1 - s) of the crossfade's
 * share s, most at the half, none at the ends). This gives the CSS glass the same: each clear
 * desk pane's ::before (its tone base, globals.css) runs an opacity animation sampled from the
 * same curve over the same fade, with the fade's own duration and easing. Opacity on a pseudo
 * element only: no layout, no style recalc of the desk, on the compositor where it can be.
 * Panes over a mixed patch already wear the guard and are left alone, as on WebGL.
 */

type Ease = [number, number, number, number];

/** A cubic-bezier easing as a function of time (0..1). */
function bezier([x1, y1, x2, y2]: Ease) {
  const at = (a: number, b: number, u: number) => 3 * a * u * (1 - u) * (1 - u) + 3 * b * u * u * (1 - u) + u * u * u;
  return (t: number) => {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < t) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}

export function cssCrossfadeFill(ms: number, ease: Ease) {
  if (typeof document === "undefined" || ms <= 0) return;
  // The desk panes only on CSS glass (on WebGL the engine draws their fill).
  const css = document.documentElement.dataset.glass === "css";
  const panes = css ? document.querySelectorAll<HTMLElement>("#top .desktop .glass:not([data-tone-mix])") : [];
  // Round 34: the dock too, on CSS glass and on WebGL alike (its glass is CSS glass in both: the
  // engine never draws it). It was left out, so the
  // dock was the one surface with no more fill mid-crossfade than at rest: the language tile's
  // "ENG" (bare, on the dock's glass) read 3.95:1 at Code to Create, 200 ms, on CSS glass and
  // 4.32:1 at 100 ms on WebGL. The engine's crossfade runs on the same clock (250 or 300 ms).
  // Round 34b: on the dock itself (.kdock::after, globals.css), as --kd-xf. It was on the glass's
  // ::after, which is the glass's rim, masked to a 1px ring: the fill never showed.
  const docks = [...document.querySelectorAll<HTMLElement>("#top .desktop .kdock")].filter((d) => !d.closest("[data-tone-mix]") && d.querySelector(".kdock-glass"));
  if (!panes.length && !docks.length) return;
  const s = bezier(ease);
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 12; i++) {
    const share = s(i / 12);
    frames.push({ opacity: 1.2 * share * (1 - share), offset: i / 12 });
  }
  for (const p of panes) p.animate(frames, { duration: ms, easing: "linear", pseudoElement: "::before" });
  const dockFrames = frames.map((f) => ({ "--kd-xf": f.opacity, offset: f.offset }) as Keyframe);
  for (const d of docks) d.animate(dockFrames, { duration: ms, easing: "linear" });
}
