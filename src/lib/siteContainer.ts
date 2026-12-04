/**
 * The one site-wide container (owner, round 10): side padding clamp(20px, 4.3vw, 96px)
 * (66px at 1536),
 * content at most 1600px wide, centred. Every section's header and visual sit on it;
 * the widget wall is the only thing that runs edge to edge.
 *
 * CSS: var(--site-pad), var(--site-max) and the .site-wrap class (globals.css).
 * JS: siteLeft() for things placed by script (the hero's desktop icons).
 */
export const SITE_MAX = 1600;

/** The side padding at a given viewport width: clamp(20px, 4.3vw, 96px). */
export function sitePad(vw: number) {
  return Math.min(96, Math.max(20, vw * 0.043));
}

/** The container's left content edge, in px from the viewport's left. */
export function siteLeft(vw: number) {
  const pad = sitePad(vw);
  return Math.max(pad, (vw - SITE_MAX) / 2);
}
