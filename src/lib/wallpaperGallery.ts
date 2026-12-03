import { SCENES, type SceneId } from "./scenes";

/**
 * The Wallpapers section's gallery: generic categories, then one tab per Scene.
 * Shared by the server (which reads the files, see wallpaperGallery.server.ts)
 * and the client (which renders the tabs).
 */

export type GenericCategory = "abstract" | "glass" | "nature" | "cities" | "space" | "minimal";
export type GalleryTab = GenericCategory | Exclude<SceneId, "desktop">;

export const GENERIC_CATEGORIES: { id: GenericCategory; label: string }[] = [
  { id: "abstract", label: "Abstract" },
  { id: "glass", label: "Glass" },
  { id: "nature", label: "Nature" },
  { id: "cities", label: "Cities" },
  { id: "space", label: "Space" },
  { id: "minimal", label: "Minimal" },
];

/** Every tab in order: the generic categories, then each Scene by name. */
export const GALLERY_TABS: { id: GalleryTab; label: string; scene?: true }[] = [
  ...GENERIC_CATEGORIES,
  ...SCENES.map((s) => ({ id: s.id as GalleryTab, label: s.name, scene: true as const })),
];

export type GalleryItem = {
  /** Unique across the gallery, e.g. "nature/03". */
  id: string;
  name: string;
  /** Full size, loaded only once the wallpaper is chosen. */
  full: string;
  /** About 480 x 300. */
  thumb: string;
  /** Light or dark overall, when known: picks the text colour on the hero's glass. */
  tone?: "light" | "dark";
};

export type Gallery = Partial<Record<GalleryTab, GalleryItem[]>>;
