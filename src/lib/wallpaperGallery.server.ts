import fs from "node:fs";
import path from "node:path";
import { GALLERY_TABS, type Gallery, type GalleryItem } from "./wallpaperGallery";

/**
 * Reads the gallery at build time (server only; page.tsx calls it).
 *
 * For each tab, in order of preference:
 * 1. public/wallpapers/<tab>/ (the owner's images: avif, webp, jpg, png), sorted
 *    by name. A file named <name>-thumb.<ext> next to one is used as its thumbnail;
 *    otherwise the image itself is.
 * 2. public/painted/<tab>/NN.webp and NN-thumb.webp, painted by
 *    scripts/paint-wallpapers.py, named from public/painted/manifest.json.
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

type Manifest = Record<string, { name: string; tone?: "light" | "dark" }[]>;

function readManifest(): Manifest {
  try {
    return JSON.parse(fs.readFileSync(path.join(process.cwd(), "public", "painted", "manifest.json"), "utf8")) as Manifest;
  } catch {
    return {};
  }
}

export function readGallery(): Gallery {
  const manifest = readManifest();
  const gallery: Gallery = {};
  for (const { id } of GALLERY_TABS) {
    const own = listDir(`wallpapers/${id}`)
      .filter((f) => IMAGE.test(f) && !/-thumb\.[a-z]+$/i.test(f))
      .sort((a, b) => a.localeCompare(b, "en", { numeric: true }));
    if (own.length) {
      const files = listDir(`wallpapers/${id}`);
      gallery[id] = own.map((f) => {
        const stem = f.replace(IMAGE, "");
        const thumb = files.find((x) => x.toLowerCase().startsWith(`${stem.toLowerCase()}-thumb.`) && IMAGE.test(x));
        return { id: `${id}/${stem}`, name: prettyName(f), full: `/wallpapers/${id}/${f}`, thumb: `/wallpapers/${id}/${thumb ?? f}` };
      });
      continue;
    }
    const painted = listDir(`painted/${id}`);
    const items: GalleryItem[] = [];
    for (const f of painted.filter((x) => /^\d+\.webp$/.test(x)).sort()) {
      const n = f.replace(".webp", "");
      const meta = manifest[id]?.[Number(n) - 1];
      items.push({
        id: `${id}/${n}`,
        name: meta?.name || `Wallpaper ${Number(n)}`,
        full: `/painted/${id}/${f}`,
        thumb: painted.includes(`${n}-thumb.webp`) ? `/painted/${id}/${n}-thumb.webp` : `/painted/${id}/${f}`,
        tone: meta?.tone,
      });
    }
    if (items.length) gallery[id] = items;
  }
  return gallery;
}
