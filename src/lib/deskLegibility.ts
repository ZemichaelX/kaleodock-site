/**
 * Round 32 (owner): what lies under the Try it desk's dock and Scene keys, read from the file
 * the desk shows. The grids are worked out at build time (wallLumaDesk.ts, from
 * scripts/wallpaper-luma-fine.mjs) and load with the desk; nothing is sampled in the page.
 *
 * The image's own box is where its pixels land (the desk draws it object-fit: fill at its
 * re-crop, or a cover), so a box on the page maps straight into the file.
 */
import { classify, decodeGrid, type Grid, type Leg } from "./heroLegibility";
import type { LumaGrid } from "./wallLumaFine";

let mod: Promise<Record<string, LumaGrid>> | null = null;
/** The grids, loaded once (a separate chunk). */
export const loadDeskGrids = () => (mod ??= import("./wallLumaDesk").then((m) => m.WALL_LUMA_DESK));

const decoded = new Map<string, Grid>();

/** "/wallpapers/desktop/four-petals-light/wall-2560.avif?v=..." to "four-petals-light:wall". */
const keyOf = (src: string) => {
  const m = /\/wallpapers\/[^/]+\/([^/]+)\/([a-z]+)-\d+\./.exec(src);
  return m ? `${m[1]}:${m[2]}` : null;
};

/** Where the image's pixels land on the page (object-fit fill, or cover at its object-position). */
function drawn(img: HTMLImageElement) {
  const r = img.getBoundingClientRect();
  const cs = getComputedStyle(img);
  if (cs.objectFit !== "cover" || !img.naturalWidth || !img.naturalHeight) return { x: r.left, y: r.top, w: r.width, h: r.height };
  const na = img.naturalWidth / img.naturalHeight;
  const ea = r.width / r.height;
  const [px, py] = cs.objectPosition.split(" ").map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : 0.5));
  if (na > ea) {
    const w = r.height * na;
    return { x: r.left + (r.width - w) * (px ?? 0.5), y: r.top, w, h: r.height };
  }
  const h = r.width / na;
  return { x: r.left, y: r.top + (r.height - h) * (py ?? 0.5), w: r.width, h };
}

/**
 * The patch under the boxes on the image: one ink, or mixed (part light, part dark: it takes
 * the guard). Null when the image or its grid isn't known.
 */
export async function legUnder(img: HTMLImageElement, boxes: DOMRect[]): Promise<Leg | null> {
  const key = keyOf(img.currentSrc || img.src);
  if (!key || !boxes.length) return null;
  let g = decoded.get(key);
  if (!g) {
    const all = await loadDeskGrids();
    if (!all[key]) return null;
    g = decodeGrid(all[key]);
    decoded.set(key, g);
  }
  // A cover image maps into the file by its natural size, which it doesn't know until it has
  // loaded: read before that and the boxes land on the wrong patch (on a slow device the desk's
  // widgets could go unguarded). Wait for it.
  if (!img.naturalWidth && getComputedStyle(img).objectFit === "cover") {
    try {
      await img.decode();
    } catch {
      return null;
    }
  }
  const d = drawn(img);
  if (!d.w || !d.h) return null;
  let ink: Leg["ink"] | null = null;
  let mixed = false;
  for (const b of boxes) {
    if (!b.width || !b.height) continue;
    const leg = classify(g, g.aspect, (b.left - d.x) / d.w, (b.top - d.y) / d.h, (b.right - d.x) / d.w, (b.bottom - d.y) / d.h);
    if (leg.mixed || (ink && leg.ink !== ink)) mixed = true;
    ink = leg.ink;
  }
  return ink ? { ink, mixed } : null;
}
