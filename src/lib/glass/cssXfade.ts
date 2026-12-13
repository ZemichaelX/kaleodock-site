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
  const css = document.documentElement.dataset.glass === "css";
  const panes = css ? document.querySelectorAll<HTMLElement>("#top .desktop .glass:not([data-tone-mix])") : [];
  // Round 32: panes already on the guard that float over the hero (the Scenes hint) take half, as
  // the WebGL engine gives guard panes (engine.ts, xg), whenever CSS draws them: on the CSS-glass
  // path, and on WebGL while the pane is pending (the engine draws no pending pane). The hint can
  // turn pending after the fade starts (a new message registers it again), so it is animated on
  // every fade: its ::before only exists while CSS draws it (globals.css), and picks the running
  // animation up if it turns pending part way. CI read the hint at 4.44:1 mid Game to Stream.
  const floating = document.querySelectorAll<HTMLElement>(".scene-hint.glass");
  if (!panes.length && !floating.length) return;
  const s = bezier(ease);
  const curve = (k: number): Keyframe[] => {
    const frames: Keyframe[] = [];
    for (let i = 0; i <= 12; i++) {
      const share = s(i / 12);
      frames.push({ opacity: k * share * (1 - share), offset: i / 12 });
    }
    return frames;
  };
  const full = curve(1.2);
  const half = curve(0.6);
  for (const p of panes) p.animate(full, { duration: ms, easing: "linear", pseudoElement: "::before" });
  for (const p of floating) p.animate(half, { duration: ms, easing: "linear", pseudoElement: "::before" });
}
