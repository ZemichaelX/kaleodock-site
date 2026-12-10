import type { CSSProperties } from "react";
import { SCENE_BY_ID, type Scene, type SceneId } from "@/lib/scenes";

/**
 * Each section's own Scene wallpaper, so the page never repeats one: the
 * mountain landscape belongs to the hero alone. While no Scene is on ("Your
 * desktop") a section shows its own; once a Scene is on, every section takes
 * that Scene, as before.
 */
export const SECTION_WALL = {
  /** Seven moods: the Scene desk shows Game (Figma 123:185) until a Scene is picked. */
  moods: "game",
  island: "night",
  control: "focus",
  compare: "chill",
  tour: "code",
  styles: "create",
  /** Round 14: the small desk in "Set up in a minute", step 3 (Focus ribbons). */
  setup: "focus",
} as const satisfies Record<string, Exclude<SceneId, "desktop">>;

export type SectionWallKey = keyof typeof SECTION_WALL;

/** The Scene whose wallpaper a section shows. */
export function sectionScene(active: Scene, key: SectionWallKey): Scene {
  return active.id === "desktop" ? SCENE_BY_ID[SECTION_WALL[key]] : active;
}

/**
 * The glass text tone for that wallpaper (round 25: as data-tone; docs/tone.md) on the
 * section's desk (see "Round 9 (sections)" in globals.css), only where it
 * differs from the page's own: a dark Scene wallpaper while the page is on
 * the light desktop.
 */
export function sectionInk(active: Scene, key: SectionWallKey, pageInk: "dark" | "light"): "dark" | "light" | undefined {
  const s = sectionScene(active, key);
  return s === active || s.ink === pageInk ? undefined : s.ink;
}

/**
 * Round 14 (Figma Marketing site): the lower sections each wear a Scene's
 * accent while no Scene is on, as the sections above wear a Scene's wallpaper
 * (Try on a wallpaper: Chill, Four kinds of glass: Create, Light on your PC:
 * Night, Set up in a minute: Stream). Pricing and Questions keep the page's
 * own. Once a Scene is on, every section takes that Scene's accent.
 */
export const SECTION_ACCENT = {
  wallpapers: "chill",
  styles: "create",
  light: "night",
  setup: "stream",
} as const satisfies Record<string, Exclude<SceneId, "desktop">>;

export type SectionAccentKey = keyof typeof SECTION_ACCENT;

/** Relative luminance of a #RRGGBB colour. */
function luminance(hex: string) {
  const n = parseInt(hex.slice(1, 7), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/**
 * A section's accent tokens (Figma accent/mark, accent/on-mark, accent/text and
 * accent/glow) for its tone, as CSS custom properties on the section. On a dark
 * section a deep accent is lifted toward off-white so the mark reads on #101114
 * (Create's pink becomes a light pink) and takes dark text; a light accent
 * (Stream's lime, Night's amber) stays as it is. On a light section the mark is
 * the accent with its own ink, and text in the accent is darkened toward the
 * page ink so it holds AA.
 */
export function sectionAccentVars(active: Scene, key: SectionAccentKey | null, tone: "dark" | "light"): CSSProperties {
  const s = key && active.id === "desktop" ? SCENE_BY_ID[SECTION_ACCENT[key]] : active;
  const deep = luminance(s.accent) < 0.4;
  const mark = tone === "dark" && deep ? `color-mix(in oklch, ${s.accent} 38%, #f4f1ea)` : s.accent;
  const onMark = tone === "dark" ? "#16181b" : s.accentInk;
  const text = tone === "dark" ? mark : deep ? `color-mix(in oklch, ${s.accent} 82%, #16181b)` : `color-mix(in oklch, ${s.accent} 44%, #16181b)`;
  return {
    "--accent": s.accent,
    "--accent-ink": s.accentInk,
    "--kd-accent-chip": s.accentChip,
    "--kd-accent-on": s.accentInk,
    "--mark": mark,
    "--on-mark": onMark,
    "--mark-text": text,
    "--mark-glow": `color-mix(in srgb, ${mark} 55%, transparent)`,
  } as CSSProperties;
}
