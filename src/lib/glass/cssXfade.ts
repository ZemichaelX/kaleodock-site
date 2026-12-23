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

/**
 * #31's contrast check (2026-12-22): a crossfade between a light and a dark wallpaper passes
 * through mid-grey, where neither ink reads (2.33:1 measured on a real Focus-to-Desktop switch at
 * 1536, for about a quarter of a second). While it lasts, a soft scrim in the colour opposite the
 * ink (the hero card's veil: .hero-xfade, globals.css) sits over the wallpaper and under the
 * hero's text: sin(pi x share) x this peak, none at either end and this much at the ink's switch.
 * Measured on that switch, the frame just before the ink changes (124 ms of 250): 1.96:1 with no
 * scrim, 4.59 at a 0.35 peak, about 5.9 at 0.45; after the change the light ink reads above 10.
 * WebGL glass: the engine drives it from its painted share (engine.ts updateScrim). CSS glass:
 * cssCrossfadeFill below, on the CSS layer's own duration and curve.
 */
export const XFADE_SCRIM_PEAK = 0.45;
/**
 * The same scrim, lighter, for a crossfade that keeps the tone (dark to dark, light to light):
 * two wallpapers of one tone can still blend to a mid-tone under the text (390 dark, Code to
 * Create, 40% in: 4.24:1 for the subtitle, light ink on a green-grey). 0.3 covers it.
 */
export const XFADE_SCRIM_SAME_TONE = 0.3;
/** The scrim's peak for a crossfade: none with reduced motion, else by whether the tone changes. */
export const scrimPeak = (toneChange: boolean, reduced: boolean) => (reduced ? 0 : toneChange ? XFADE_SCRIM_PEAK : XFADE_SCRIM_SAME_TONE);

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

export function cssCrossfadeFill(ms: number, ease: Ease, peak = 0) {
  if (typeof document === "undefined" || ms <= 0) return;
  // The desk panes only on CSS glass (on WebGL the engine draws their fill).
  const css = document.documentElement.dataset.glass === "css";
  // The crossfade scrim (scrimPeak), on this fade's own clock. Not on WebGL glass, where the
  // canvas covers these layers and the engine drives the scrim from its painted share.
  const scrim = peak > 0 && document.documentElement.dataset.glass !== "webgl" ? document.querySelector<HTMLElement>("#top .hero-xfade") : null;
  if (scrim) {
    const se = bezier(ease);
    const sf: Keyframe[] = [];
    for (let i = 0; i <= 16; i++) sf.push({ opacity: peak * Math.sin(Math.PI * se(i / 16)), offset: i / 16 });
    scrim.animate(sf, { duration: ms, easing: "linear" });
  }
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
