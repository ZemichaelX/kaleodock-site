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

/*
 * Round 25c (owner): accent stays inside its mock. The lower sections no longer wear a Scene's
 * accent of their own while no Scene is on (round 14's SECTION_ACCENT: Chill on Try on a
 * wallpaper, Create on Four kinds of glass, Night on Light on your PC, Stream on Set up): their
 * controls read the page's accent (lib/accent.ts) and their tone's tokens (--kd-tile,
 * --kd-on-tile, --kd-accent-fg in src/app/tone.css; .lw's --mark family in globals.css).
 */
