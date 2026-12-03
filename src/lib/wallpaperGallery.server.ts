import fs from "node:fs";
import path from "node:path";
import { CATEGORIES, mergeOwnerWallpapers, type Gallery, type Wallpaper } from "./wallpapers";

/**
 * Reads the gallery at build time (server only; page.tsx calls it).
 *
 * The list is wallpapers.ts. For each category, the owner's images in
 * public/wallpapers/<category>/ (avif, webp, jpg, png), sorted by name, replace
 * the painted ones. A file named <name>-thumb.<ext> next to one is used as its
 * thumbnail; otherwise the image itself is.
 */

const IMAGE = /\.(avif|webp|jpe?g|png)$/i;

function listDir(dir: string) {
  try {
    return fs.readdirSync(path.join(process.cwd(), "public", dir));
  } catch {
    return [];
  }
}

/** "night-harbour_2.jpg" -> "Night harbour 2" */
function prettyName(file: string) {
  const base = file.replace(IMAGE, "").replace(/[-_]+/g, " ").trim();
  return base ? base[0].toUpperCase() + base.slice(1) : file;
}

export function readGallery(): Gallery {
  const owner: Gallery = {};
  for (const { id } of CATEGORIES) {
    const files = listDir(`wallpapers/${id}`);
    const own = files.filter((f) => IMAGE.test(f) && !/-thumb\.[a-z]+$/i.test(f)).sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (!own.length) continue;
    owner[id] = own.map((f): Wallpaper => {
      const stem = f.replace(IMAGE, "");
      const thumb = files.find((x) => x.toLowerCase().startsWith(`${stem.toLowerCase()}-thumb.`) && IMAGE.test(x));
      return { id: `${id}/${stem}`, name: prettyName(f), category: id, full: `/wallpapers/${id}/${f}`, thumb: `/wallpapers/${id}/${thumb ?? f}`, source: "owner" };
    });
  }
  return mergeOwnerWallpapers(owner);
}
