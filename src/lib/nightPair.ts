/**
 * Round 17 (owner): the Desktop's night pair. A dark system (prefers-color-scheme: dark) gets
 * Four petals at night as the Desktop's own wallpaper. No "use client": the root layout's
 * first-paint script (heroBoot.ts) reads these on the server too.
 */
export const NIGHT_DESKTOP_WALL = "four-petals-dark" as const;
export const NIGHT_DESKTOP_ID = "desktop/four-petals-night";
export const DARK_QUERY = "(prefers-color-scheme: dark)";
