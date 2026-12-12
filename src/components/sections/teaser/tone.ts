import type { CSSProperties } from "react";
import { SCENE_BY_ID, type SceneId } from "@/lib/scenes";
import { chipPairs } from "@/lib/accent";

/**
 * Round 14: the Figma "Kaleo - Tone" modes for glass on a wallpaper. A dark
 * wallpaper takes the Dark tone (smoky clear glass, off-white ink, the Scene's
 * accent lifted to a light "mark"); a light one takes the Light tone (milky
 * glass, near-black ink, the accent as it is). The vars are the ones the kit's
 * glass (.kg in globals.css) and the older pieces (Panel, Ring, Waveform, the
 * hero's dock chips) read: --ink, --ink-2, --ink-rgb, --accent, --accent-ink.
 */
export type Tone = "dark" | "light";

/** The tone a Scene's wallpaper asks for (light ink on a dark wallpaper). */
export const toneOf = (id: SceneId): Tone => (SCENE_BY_ID[id].ink === "light" ? "dark" : "light");

/** The accent mark on the Dark tone: the Scene's accent lifted toward off-white (Code's #8B7CF6 to about #CFC8FF). */
export const darkMark = (accent: string) => `color-mix(in oklch, ${accent} 56%, #f4f1ea)`;

export function toneVars(id: SceneId, tone: Tone = toneOf(id)): CSSProperties {
  const s = SCENE_BY_ID[id];
  const mark = tone === "dark" ? darkMark(s.accent) : s.accent;
  return {
    "--accent": mark,
    "--accent-ink": tone === "dark" ? "#16181b" : s.accentInk,
    // Round 22 accent/chip: the Scene's chip on the Light tone; on the Dark tone chips wear the mark.
    "--kd-accent-chip": tone === "dark" ? mark : s.chipLight,
    "--kd-accent-on": tone === "dark" ? "#16181b" : s.onChip,
    // Round 25c: both tones' pairs, for the tone tokens inside the desk (tone.css).
    ...chipPairs(s, { chip: darkMark(s.accent), on: "#16181b" }),
    // Round 25c: the mock's own accent/hi (accent/tile on the dark tone), so its selected pieces stay its Scene's.
    "--kd-accent-hi": mark,
    "--accent-text": tone === "dark" ? mark : `color-mix(in oklch, ${s.accent} 62%, #16181b)`,
    "--accent-soft": `color-mix(in srgb, ${s.accent} ${tone === "dark" ? 22 : 18}%, transparent)`,
  } as CSSProperties;
}

/** The class that sets a tone's glass and ink vars (globals.css, Round 14 block). */
export const toneClass = (tone: Tone) => (tone === "dark" ? "kt-dark" : "kt-light");
