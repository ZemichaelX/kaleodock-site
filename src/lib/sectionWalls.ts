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
} as const satisfies Record<string, Exclude<SceneId, "desktop">>;

export type SectionWallKey = keyof typeof SECTION_WALL;

/** The Scene whose wallpaper a section shows. */
export function sectionScene(active: Scene, key: SectionWallKey): Scene {
  return active.id === "desktop" ? SCENE_BY_ID[SECTION_WALL[key]] : active;
}

/**
 * The glass text tone for that wallpaper, set as data-wall-ink on the
 * section's desk (see "Round 9 (sections)" in globals.css), only where it
 * differs from the page's own: a dark Scene wallpaper while the page is on
 * the light desktop.
 */
export function sectionInk(active: Scene, key: SectionWallKey, pageInk: "dark" | "light"): "dark" | "light" | undefined {
  const s = sectionScene(active, key);
  return s === active || s.ink === pageInk ? undefined : s.ink;
}
