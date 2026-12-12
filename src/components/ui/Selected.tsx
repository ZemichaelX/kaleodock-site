import type { CSSProperties } from "react";

/**
 * Round 25c (owner): one selected style for every single-select control on the site, outside
 * a drawn desk: the hero's Glass switch, the Scene keys, Try it's chapters, the widget filters
 * and sizes, "In use", the Docs, Changelog and Roadmap tabs and the legal tabs.
 *
 * Solid Figma accent/tile (626:87089) under accent/on-tile (820:250), the surface's tone tokens
 * --kd-tile and --kd-on-tile (src/app/tone.css, from the page's accent, lib/accent.ts): on a light
 * surface the Scene's chip under its on ink, on a dark one its accent/hi under the dark ink. Its
 * focus ring is 2px of the same tile, 2px out. The rules are in globals.css ("The one selected
 * style"); each control keeps its own size and radius.
 *
 * Three ways in, all the same style:
 * - `SEL_GROUP` on the group: its selected child (aria-checked, aria-pressed, aria-selected or
 *   aria-current) takes the fill, with no class of its own;
 * - `SEL` on the selected element itself;
 * - a separate pill (it slides, or sits under the label): `<SelectedPill />` under the label, and
 *   `SEL_INK` on the selected control for its text.
 */
export const SEL_GROUP = "kd-seg";
export const SEL = "kd-sel";
export const SEL_INK = "kd-sel-ink";

/** The fill under the selected option, for controls whose pill is its own element. */
export function SelectedPill({ radius, className = "", style }: { radius?: number; className?: string; style?: CSSProperties }) {
  return <span aria-hidden className={`${SEL} kd-sel-pill pointer-events-none absolute inset-0 ${className}`} style={radius === undefined ? style : { borderRadius: radius, ...style }} />;
}
