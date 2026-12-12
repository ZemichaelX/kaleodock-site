import type { Scene } from "./scenes";

/**
 * Round 25c (owner): the page's accent, one token path.
 *
 * The page root (.experience) carries the current Scene's accent, and nothing below it
 * overrides these for a page control: the home page writes them with the Scene
 * (sceneVars.ts, applySceneToRoot), every other page writes the Desktop's (PageShell.tsx,
 * #2D62C9, chip #2A5BBA). A drawn Scene (a desk mock: the Scenes section's desks, the Try it
 * desk, a drawn dock) may set its own Scene's accent on the mock's own element, never on the
 * section around it.
 *
 * src/app/tone.css turns these into each surface's tone tokens:
 * - --kd-tile, --kd-on-tile (Figma accent/tile 626:87089, accent/on-tile 820:250): the selected
 *   style. Light: accent/chip under accent/on. Dark: accent/hi under the dark ink.
 * - --kd-accent-fg: the accent as text on that tone (Figma accent/text: text-on-light, text-on-dark).
 * Primary buttons keep the chip pairing (--kd-accent-chip under --kd-accent-on) on every tone.
 */
export function accentVars(s: Pick<Scene, "accent" | "accentInk" | "accentChip" | "accentHi" | "accentText" | "accentTextDark">): Record<string, string> {
  return {
    "--accent": s.accent,
    "--accent-ink": s.accentInk,
    // Round 22 accent/chip, the fill for chips and primary buttons that carry accent/on text.
    "--kd-accent-chip": s.accentChip,
    "--kd-accent-on": s.accentInk,
    "--kd-accent-hi": s.accentHi,
    // Figma accent/text-on-light and accent/text-on-dark.
    "--kd-accent-text": s.accentText,
    "--kd-accent-text-dark": s.accentTextDark,
  };
}
