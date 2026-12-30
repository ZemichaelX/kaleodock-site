/**
 * KD-663 (owner, 30 Dec): the hero opens on the light Four petals for everyone, also on a dark
 * system. Four petals at night stays in the pickers, as a pick like any other. True brings round
 * 17's rule back (with .wall-pair's dark rule in globals.css): a dark system
 * (prefers-color-scheme: dark) gets Four petals at night as the Desktop's own wallpaper.
 * No "use client": the root layout's first-paint script (heroBoot.ts) reads these on the server too.
 */
export const NIGHT_FOLLOWS_SYSTEM: boolean = false;
export const NIGHT_DESKTOP_WALL = "four-petals-dark" as const;
export const NIGHT_DESKTOP_ID = "desktop/four-petals-night";
/**
 * KD-154 (round 1W): with scripts on only. Without them nothing gives the hero the night pair's
 * light ink, so the picture stays the light Four petals too (it showed dark text on the night
 * picture). A browser that doesn't know `scripting` takes the light pair as a whole as well.
 */
export const DARK_QUERY = NIGHT_FOLLOWS_SYSTEM ? "(prefers-color-scheme: dark) and (scripting: enabled)" : "not all";
