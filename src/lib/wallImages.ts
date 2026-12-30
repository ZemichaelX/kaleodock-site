import { AVIF_PROBE, WALL_FILES, type WallFiles, type WallId } from "./wallFiles";
import { DARK_QUERY, NIGHT_FOLLOWS_SYSTEM } from "./nightPair";

export type { WallId };

/**
 * Round 17: the wallpaper files and how the page picks one (scripts/wallpapers-build.mjs
 * writes them; wallFiles.ts says which exist).
 *
 * The hero shows a crop made for the viewport (the pack's hero crops): the sculpture
 * sits in the open space between the column, the widgets and the dock. The crop is
 * chosen by media query, first match wins, the same list for the <picture> on first
 * paint, the preload and the script that picks a file on a Scene switch:
 *
 *   390   phones (up to 767 wide), 390 x 1000
 *   2560  21:9 and wider (aspect 2 and up), 2560 x 1080
 *   4k    16:9 (aspect 1.7 to 2) at 2400 wide and up, or 1600 and up at 1.5x density and up
 *   1920  16:9 at 1600 wide and up, or at 1.2x density and up
 *   1366  16:9 below that
 *   1440  everything else (16:10 and taller): the default, 1440 x 900
 *
 * A wallpaper without a crop skips its band. Within a crop the width follows the screen
 * (sizes, 100vw; 160vh where a 16:10 crop is cropped at its sides), AVIF first, JPEG where
 * AVIF doesn't decode.
 *
 * Round 23 (owner): a wallpaper with the round 23 pack's three crops (390, 1440 and 1920, the
 * Scenes and the new pieces) takes them by width alone, as the pack's README says: 390 below
 * 768 wide, 1440 from 768 to 1599, 1920 from 1600. Four petals keeps the bands above.
 */

export type HeroCrop = "1440" | "390" | "1280" | "1366" | "1536" | "1920" | "2560" | "4k";
export type WallFormat = "avif" | "webp";

const A16 = "(min-aspect-ratio: 17/10)";
const A16X = `${A16} and (max-aspect-ratio: 1999/1000)`;

type Band = {
  crop: HeroCrop;
  /** For <source media> and matchMedia: first match wins. */
  media?: string;
  /** The same band, excluding every band before it (for preloads, which don't pick in order). */
  only: string;
  sizes: string;
};

/**
 * Round 32 (Design): the short desktop crop, 1536 x 832 (24:13), for 1280 to 1599 wide at 17:10 and
 * wider, where the 1440 crop (16:10) loses its top and bottom and the piece lands under the dock.
 */
const SHORT: Band = {
  crop: "1536",
  media: "(min-width: 1280px) and (max-width: 1599px) and (min-aspect-ratio: 17/10)",
  only: "(min-width: 1280px) and (max-width: 1599px) and (min-aspect-ratio: 17/10)",
  sizes: "(max-aspect-ratio: 24/13) 185vh, 100vw",
};

const BANDS: Band[] = [
  { crop: "390", media: "(max-width: 767px)", only: "(max-width: 767px)", sizes: "100vw" },
  { crop: "2560", media: "(min-aspect-ratio: 2/1)", only: "(min-width: 768px) and (min-aspect-ratio: 2/1)", sizes: "100vw" },
  /** Round 32 (Design): short desktops, 1280 to 1599 wide at 17:10 and wider (1536x816 and 1536x864 at 125%, 1366x768, 1280x720). */
  SHORT,
  {
    crop: "4k",
    media: `${A16} and (min-width: 2400px), ${A16} and (min-width: 1600px) and (min-resolution: 1.5dppx)`,
    only: `(min-width: 2400px) and ${A16X}, (min-width: 1600px) and (min-resolution: 1.5dppx) and ${A16X}`,
    sizes: "100vw",
  },
  {
    crop: "1920",
    media: `${A16} and (min-width: 1600px), ${A16} and (min-resolution: 1.2dppx)`,
    only: `(min-width: 1600px) and (max-width: 2399px) and (max-resolution: 1.49dppx) and ${A16X}, (min-width: 768px) and (max-width: 1279px) and (min-resolution: 1.2dppx) and ${A16X}`,
    sizes: "100vw",
  },
  { crop: "1366", media: A16, only: `(min-width: 768px) and (max-width: 1279px) and (max-resolution: 1.19dppx) and ${A16X}`, sizes: "100vw" },
  { crop: "1440", only: "(min-width: 768px) and (max-aspect-ratio: 1699/1000)", sizes: "(max-aspect-ratio: 8/5) 160vh, 100vw" },
];

/** Width / height of each crop, for "cover". */
const CROP_ASPECT: Record<HeroCrop, number> = { "1440": 1.6, "1536": 24 / 13, "390": 0.39, "1280": 1, "1366": 1366 / 768, "1920": 16 / 9, "2560": 2560 / 1080, "4k": 16 / 9 };

const files = (id: WallId): WallFiles => WALL_FILES[id];
/** One of a wallpaper's files: "<dir>/<name>.<fmt>?v=<version>" (cached for a year, next.config.ts). */
export const wallFile = (id: WallId, name: string, fmt: WallFormat | "jpg") => `${files(id).dir}/${name}.${fmt}?v=${files(id).v}`;
const url = wallFile;
const srcset = (id: WallId, use: string, widths: readonly number[], fmt: WallFormat | "jpg") => widths.map((w) => `${url(id, `${use}-${w}`, fmt)} ${w}w`).join(", ");
/** A crop's widths in a format: round 23's JPEG fallbacks have their own (wallFiles.ts heroJpg). */
const heroWidths = (id: WallId, crop: HeroCrop, fmt: WallFormat | "jpg"): number[] => ((fmt === "jpg" || fmt === "webp") && files(id).heroJpg?.[crop as "1440" | "390" | "1920"]) || files(id).hero[crop]!;
/** Round 17: the hero's files fall back to JPEG, not WebP (wallpapers-build.mjs: WebP banded). */
const heroExt = (fmt: WallFormat) => (fmt === "avif" ? "avif" : "jpg");

/** Round 23's three crops by width (wallpapersR23 README). */
const BANDS_R23: Band[] = [
  { crop: "390", media: "(max-width: 767px)", only: "(max-width: 767px)", sizes: "100vw" },
  { crop: "1920", media: "(min-width: 1600px)", only: "(min-width: 1600px)", sizes: "(max-aspect-ratio: 16/9) 178vh, 100vw" },
  { crop: "1440", only: "(min-width: 768px) and (max-width: 1599px)", sizes: "(max-aspect-ratio: 8/5) 160vh, 100vw" },
];

/**
 * Round 30b (Design): a fourth crop for the tablet band, square so one file covers portrait
 * and landscape tablets (only Focus has it): 390 below 768, 1280 from 768 to 1279, 1920 from
 * 1600, 1440 from 1280 to 1599 (the default).
 */
const BANDS_R30B: Band[] = [
  BANDS_R23[0],
  { crop: "1280", media: "(min-width: 768px) and (max-width: 1279px)", only: "(min-width: 768px) and (max-width: 1279px)", sizes: "(max-aspect-ratio: 1/1) 100vh, 100vw" },
  BANDS_R23[1],
  { ...BANDS_R23[2], only: "(min-width: 1280px) and (max-width: 1599px)" },
];

/** Round 32: the 1440 crop's exclusive range once the short crop takes 17:10 and wider from 1280 to 1599. */
const ONLY_1440_WITH_SHORT = "(min-width: 768px) and (max-width: 1279px), (min-width: 1280px) and (max-width: 1599px) and (max-aspect-ratio: 1699/1000)";
const BANDS_R32: Band[] = [BANDS_R23[0], BANDS_R23[1], SHORT, { ...BANDS_R23[2], only: ONLY_1440_WITH_SHORT }];
const BANDS_R32_FOCUS: Band[] = [BANDS_R30B[0], BANDS_R30B[1], BANDS_R30B[2], SHORT, { ...BANDS_R30B[3], only: "(min-width: 1280px) and (max-width: 1599px) and (max-aspect-ratio: 1699/1000)" }];

/** The bands a wallpaper has crops for, in order. The last one is the default (no media). */
function bandsOf(id: WallId): Band[] {
  const hero = files(id).hero;
  const crops = Object.keys(hero).sort().join(",");
  if (crops === "1440,1920,390") return BANDS_R23;
  if (crops === "1280,1440,1920,390") return BANDS_R30B;
  if (crops === "1440,1536,1920,390") return BANDS_R32;
  if (crops === "1280,1440,1536,1920,390") return BANDS_R32_FOCUS;
  // KD-391: the Desktop's square for tablets (768 to 1279 wide), first after the phone band at any
  // density or aspect, as the Scenes' is; every other band's preload starts at 1280 then, so a tablet
  // fetches one file.
  if (hero["1280"]) {
    const from1280 = (q: string) => q.split(",").map((p) => `${p.trim()} and (min-width: 1280px)`).join(", ");
    const rest = BANDS.filter((b) => hero[b.crop] && b.crop !== "390").map((b) => ({ ...b, only: from1280(b.only) }));
    const all = [BANDS[0], BANDS_R30B[1], ...rest];
    return all.map((b, i) => (i === all.length - 1 ? { ...b, media: undefined } : b));
  }
  const own = BANDS.filter((b) => hero[b.crop]);
  // Its own exclusive media: only the 1440 + 390 pair needs a simpler split than the full list.
  if (own.length === 2 && own[0].crop === "390") return [own[0], { ...own[1], media: undefined, only: "(min-width: 768px)" }];
  return own.map((b, i) => (i === own.length - 1 ? { ...b, media: undefined } : b));
}

export type HeroSource = { media?: string; type: string; srcSet: string; sizes: string };

/** The <source>s for a wallpaper's hero <picture>, AVIF then JPEG per band, first match wins. */
export function heroSources(id: WallId): HeroSource[] {
  return bandsOf(id).flatMap((b) =>
    (["avif", "jpg"] as const).map((fmt) => ({ media: b.media, type: fmt === "jpg" ? "image/jpeg" : "image/avif", srcSet: srcset(id, `hero-${b.crop}`, heroWidths(id, b.crop, fmt), fmt), sizes: b.sizes })),
  );
}

/** The <img> fallback inside the <picture>: the default crop's JPEG at 1440. */
export function heroFallback(id: WallId): string {
  const widths = heroWidths(id, "1440", "jpg");
  return url(id, `hero-1440-${widths.includes(1440) ? 1440 : widths[widths.length - 1]}`, "jpg");
}

/** Preloads for a wallpaper's hero: one per band, AVIF, with media that never overlap (only one is fetched). */
export function heroPreloads(id: WallId) {
  return bandsOf(id).map((b) => ({ href: url(id, `hero-${b.crop}-${files(id).hero[b.crop]![0]}`, "avif"), imageSrcSet: srcset(id, `hero-${b.crop}`, files(id).hero[b.crop]!, "avif"), imageSizes: b.sizes, media: b.only }));
}

/*
 * Round 17 (owner): a wallpaper with a dark pair (the Desktop's Four petals and Four
 * petals at night). The dark pair's sources come first, each band's media prefixed with
 * (prefers-color-scheme: dark), so the <picture> shows the right one on first paint with
 * no script. Preloads split the same way: only one file is fetched.
 */
// KD-154: the night pair only with scripts on (nightPair.ts, DARK_QUERY); the light preload's media
// stays the light scheme (a dark system without scripts takes the light picture unpreloaded).
const DARK = DARK_QUERY;
const LIGHT = "(prefers-color-scheme: light)";
/** "a, b" with "scheme and a, scheme and b" (a media list is OR'd: each part takes it). */
const withScheme = (scheme: string, media?: string) => (media ? media.split(/,\s*/).map((m) => `${scheme} and ${m}`).join(", ") : scheme);

export function heroSourcesPaired(id: WallId, dark: WallId): HeroSource[] {
  if (!NIGHT_FOLLOWS_SYSTEM) return heroSources(id);
  return [...heroSources(dark).map((s) => ({ ...s, media: withScheme(DARK, s.media) })), ...heroSources(id)];
}

export function heroPreloadsPaired(id: WallId, dark: WallId) {
  if (!NIGHT_FOLLOWS_SYSTEM) return heroPreloads(id);
  return [...heroPreloads(dark).map((p) => ({ ...p, media: withScheme(DARK, p.media) })), ...heroPreloads(id).map((p) => ({ ...p, media: withScheme(LIGHT, p.media) }))];
}

/** Which of a pair a loaded file belongs to (by its folder). */
export const pairOf = (src: string, id: WallId, dark: WallId): WallId => (src.includes(`${files(dark).dir}/`) ? dark : id);

/* ---------- Picking a file in script (a Scene switch, the engine, legibility) ---------- */

/** The crop the hero shows for this wallpaper on this screen (the <picture>'s own choice). */
export function heroCrop(id: WallId): HeroCrop {
  const bands = bandsOf(id);
  for (const b of bands) if (!b.media || mq(b.media).matches) return b.crop;
  return bands[bands.length - 1].crop;
}

const mqs = new Map<string, MediaQueryList>();
function mq(media: string) {
  let m = mqs.get(media);
  if (!m) mqs.set(media, (m = window.matchMedia(media)));
  return m;
}

/** The viewport a choice was made for: a new one asks again. */
const viewport = () => `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}`;

/** The file each wallpaper's <picture> actually showed (its currentSrc), for this viewport. */
const shown = new Map<WallId, { src: string; vp: string }>();
const shownListeners = new Map<WallId, Set<(src: string) => void>>();

/** The hero's <picture> has loaded this file for a wallpaper. */
export function noteHeroShown(id: WallId, src: string) {
  if (!src || shown.get(id)?.src === src) return;
  // The <picture> takes AVIF wherever it decodes: what it chose answers the probe.
  avif = isAvif(src);
  shown.set(id, { src, vp: viewport() });
  shownListeners.get(id)?.forEach((fn) => fn(src));
}

/** Calls back with the file the hero's <picture> loaded for a wallpaper (at once if it has). */
export function onHeroShown(id: WallId, fn: (src: string) => void): () => void {
  const s = shown.get(id);
  if (s) fn(s.src);
  let set = shownListeners.get(id);
  if (!set) shownListeners.set(id, (set = new Set()));
  set.add(fn);
  return () => set.delete(fn);
}

/** The file the hero shows for a wallpaper here: what its <picture> chose, else heroSrc(). */
export function clientHeroSrc(id: WallId): string {
  const s = shown.get(id);
  return s && s.vp === viewport() ? s.src : heroSrc(id);
}

/** For useSyncExternalStore: the hero's file changes with the viewport. */
export function subscribeViewport(fn: () => void) {
  window.addEventListener("resize", fn);
  return () => window.removeEventListener("resize", fn);
}

let avif: boolean | null = null;
let avifTest: Promise<boolean> | null = null;

/** Whether AVIF decodes here (a 1 x 1 probe, once). */
export function avifReady(): Promise<boolean> {
  if (avif !== null) return Promise.resolve(avif);
  avifTest ??= new Promise<boolean>((done) => {
    const img = new Image();
    img.onload = () => done((avif = img.naturalWidth > 0));
    img.onerror = () => done((avif = false));
    img.src = AVIF_PROBE;
  });
  return avifTest;
}

/** The format the page uses: AVIF unless the probe (or a failed file) said no. */
export function wallFormat(): WallFormat {
  return avif === false ? "webp" : "avif";
}

/** Whether a file URL is the AVIF one (URLs carry ?v=). */
export const isAvif = (src: string) => /\.avif(\?|$)/.test(src);
/**
 * The fallback twin of an AVIF file URL: JPEG for a hero file (round 17), WebP otherwise. Round 23's
 * hero JPEGs have their own width (wallFiles.ts heroJpg): the twin is that file.
 */
export function toFallback(src: string): string {
  const path = src.split("?")[0];
  const m = path.match(/^(.*)\/hero-(\d+)-(\d+)\.avif$/);
  if (!m) return src.replace(/\.avif(\?|$)/, ".webp$1");
  const own = Object.values(WALL_FILES).find((f) => f.dir === m[1]) as WallFiles | undefined;
  const jpg = own?.heroJpg?.[m[2] as "1440" | "390" | "1920"];
  return src.replace(/\/hero-(\d+)-(\d+)\.avif/, `/hero-$1-${jpg ? jpg[jpg.length - 1] : "$2"}.jpg`);
}

/** An AVIF file failed to decode: WebP from now on. */
export function avifFailed() {
  avif = false;
}

/**
 * First paint (24 Dec): how the head script works out a wallpaper's hero file for any screen, the
 * same way heroSrc does (AVIF): its folder, version, and per band its media (null for the default),
 * crop, widths and the crop's aspect. Saved with a pick (lib/bootPick.ts) so the hero opens on it.
 */
export function heroRecipe(id: WallId): { dir: string; ver: string; bands: [string | null, HeroCrop, number[], number][] } {
  return { dir: files(id).dir, ver: files(id).v, bands: bandsOf(id).map((b) => [b.media ?? null, b.crop, [...files(id).hero[b.crop]!], CROP_ASPECT[b.crop]]) };
}

/** The smallest width that covers `need` device pixels, else the largest. */
function widthFor(widths: readonly number[], need: number) {
  return widths.find((w) => w >= need * 0.96) ?? widths[widths.length - 1];
}

/**
 * The hero file for a wallpaper on this screen: its crop, the width the screen needs
 * (cover, at the device's density), the page's format. What a Scene switch shows,
 * what is decoded ahead at idle and what the engine draws: one file for all three.
 */
export function heroSrc(id: WallId, fmt: WallFormat = wallFormat()): string {
  const crop = heroCrop(id);
  const w = window.innerWidth;
  const h = window.innerHeight;
  const need = Math.max(w, h * CROP_ASPECT[crop]) * (window.devicePixelRatio || 1);
  return url(id, `hero-${crop}-${widthFor(heroWidths(id, crop, heroExt(fmt)), need)}`, heroExt(fmt));
}

/* ---------- Other uses ---------- */

export type WallUse = "desk" | "deskphone" | "wall";

/** srcset for a use (desk mocks, the gallery's full size), in a format. */
export function useSrcSet(id: WallId, use: WallUse, fmt: WallFormat): string | null {
  const f = files(id);
  const widths = use === "desk" ? f.desk : use === "deskphone" ? f.deskPhone : f.wall;
  return widths ? srcset(id, use, widths, fmt) : null;
}

/** One file for a use at a width (the nearest at or above it), in a format. */
export function useSrc(id: WallId, use: WallUse, width: number, fmt: WallFormat = "webp"): string {
  const f = files(id);
  const widths = (use === "desk" ? f.desk : use === "deskphone" ? f.deskPhone : null) ?? f.wall;
  const name = use === "desk" && f.desk ? "desk" : use === "deskphone" && f.deskPhone ? "deskphone" : "wall";
  return url(id, `${name}-${widthFor(widths, width)}`, fmt);
}

/**
 * The file a Scene desk mock shows here (the moods desk, the Try it desk, section wells):
 * the phone desk crop under 640 wide, else the 1280 x 720 desk crop (the gallery size for a
 * wallpaper without desk crops), at the width the frame needs (`frame`: its share of the
 * viewport, capped at the site container). Picked in script like the hero, so what is
 * decoded ahead is exactly what shows.
 */
export function deskSrc(id: WallId, frame = 0.95, fmt: WallFormat = wallFormat(), full = false, tour = false): string {
  const f = files(id);
  const dpr = window.devicePixelRatio || 1;
  if (mq("(max-width: 639px)").matches && f.deskPhone) return url(id, `deskphone-${widthFor(f.deskPhone, window.innerWidth * dpr)}`, fmt);
  // Round 30 (Design): the Try it desk's own crop, solved against its UI, from 640 wide.
  if (tour && f.tour) return url(id, `tour-${widthFor(f.tour, Math.min(window.innerWidth * frame, 1376) * dpr)}`, fmt);
  // Round 25c: `full`, the wallpaper's own 16:9 framing (the gallery size) in place of the desk crop.
  const desk = f.desk && !full;
  const widths = desk ? f.desk! : f.wall;
  return url(id, `${desk ? "desk" : "wall"}-${widthFor(widths, Math.min(window.innerWidth * frame, 1376) * dpr)}`, fmt);
}

/** The 480 x 300 thumbnail (tiles, cards) or the 192 x 120 swatch. */
export const thumbSrc = (id: WallId, fmt: WallFormat = "webp") => url(id, "thumb", fmt);
export const swatchSrc = (id: WallId, fmt: WallFormat = "webp") => url(id, "swatch", fmt);

/** CSS image-set of the two formats (AVIF first) for a single file name. */
export function imageSet(id: WallId, name: string): string {
  return `image-set(url("${url(id, name, "avif")}") type("image/avif"), url("${url(id, name, "webp")}") type("image/webp"))`;
}

export const wallColor = (id: WallId) => files(id).color;
export const wallBlur = (id: WallId) => files(id).blur;

/* ---------- Decoding ahead ---------- */

const decoded = new Map<string, Promise<void>>();
/** Kept so the decoded images stay in the browser's image cache. */
const held: HTMLImageElement[] = [];

/** Fetch and decode a file now (off the main thread where the browser can), once. */
export function predecode(src: string): Promise<void> {
  let p = decoded.get(src);
  if (!p) {
    const img = new Image();
    img.decoding = "async";
    img.src = src;
    held.push(img);
    p = img.decode().catch(() => {
      if (isAvif(src)) avifFailed();
    });
    decoded.set(src, p);
  }
  return p;
}
