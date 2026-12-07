import type { WidgetCategory } from "@/lib/widgetCatalog";

/**
 * Each category's desk wears one of the site's own wallpapers (Figma, Widgets
 * page, matched by image): the Scene sets and the gallery categories in
 * public/painted. `dark` desks carry dark glass and light ink.
 */
export const DESK_WALL: Record<WidgetCategory, { src: string; dark?: boolean }> = {
  Builders: { src: "focus/02" },
  Utilities: { src: "chill/02" },
  Time: { src: "create/02" },
  Weather: { src: "focus/01" },
  // Calendar's Figma desk is a soft beige wash that isn't in the site set; Morning fog is the closest.
  Calendar: { src: "minimal/03" },
  Music: { src: "chill/01" },
  System: { src: "cities/03" },
  Productivity: { src: "create/01" },
  Gaming: { src: "nature/02" },
  Streaming: { src: "nature/05" },
  Social: { src: "cities/04" },
  Creative: { src: "abstract/02" },
  Code: { src: "minimal/04", dark: true },
  Health: { src: "minimal/06" },
  Home: { src: "glass/06" },
  Money: { src: "space/06", dark: true },
  Trading: { src: "abstract/06", dark: true },
  Travel: { src: "focus/03" },
  News: { src: "space/05", dark: true },
};

export const wallUrl = (src: string) => `/painted/${src}.webp`;
export const wallThumb = (src: string) => `/painted/${src}-thumb.webp`;
