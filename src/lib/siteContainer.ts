/**
 * The one site-wide container. Round 14 (Figma): side padding 16px on phones, and
 * clamp(20px, 5.56vw, 96px) from 768 up (80px at 1440),
 * content at most 1600px wide, centred. Every section's header and visual sit on it;
 * the widget wall is the only thing that runs edge to edge.
 *
 * CSS: var(--site-pad), var(--site-max) and the .site-wrap class (globals.css).
 * JS: siteLeft() for things placed by script (the hero's desktop icons).
 */
export const SITE_MAX = 1600;

/** The side padding at a given viewport width: 16px below 768, else clamp(20px, 5.56vw, 96px). */
export function sitePad(vw: number) {
  if (vw < 768) return 16;
  return Math.min(96, Math.max(20, vw * 0.0556));
}

/** The container's left content edge, in px from the viewport's left. */
export function siteLeft(vw: number) {
  const pad = sitePad(vw);
  return Math.max(pad, (vw - SITE_MAX) / 2);
}
