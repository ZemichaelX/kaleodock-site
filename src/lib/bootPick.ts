import { heroRecipe, wallColor } from "./wallImages";
import type { Wallpaper } from "./wallpapers";

/**
 * First paint (owner, 24 Dec): the first painted frame already is what the visitor chose, never
 * another wallpaper first, not even for one frame.
 *
 * When the Desktop's wallpaper is picked, what the first paint needs is saved next to the pick:
 * how to work out its hero file for any screen (or its one file), its tones and veils and its page
 * colour, with a version of the wallpaper data. The head script (heroBoot.ts) reads it before the
 * body, sets the tones and the page colour, preloads the file and paints it as the hero's wallpaper
 * (the page colour until it has arrived; the default <picture> is never shown nor fetched). A
 * changed or removed wallpaper changes the version: the record is ignored, the visit opens on the
 * default from its first frame, and the pick waits for the next visit (customWallpaper.ts).
 */
export const BOOT_KEY = "kaleo:first-paint:v1";

/**
 * The version of the record's ink alone (BootRecord.iv). Follow-up (24 Dec, orchestrator): since then
 * an item's index counts the shown elements only (heroLegibility.ts inkOf). A record whose ink is
 * keyed the old way keeps its wallpaper from the first frame; only its ink is dropped (and measured
 * again on that visit), so nobody's pick waits a visit for this change.
 */
// KD-294 (25 Dec): "shown-2". The hero's Download free and Buy row is a legibility target of its
// own now (heroLegibility TARGETS), so a record's item indices moved by one after the text block.
export const INK_VERSION = "shown-2";

/** The version of the wallpaper data this page was built with (bootVersion.ts, set by the head script). */
const bootVersion = () => (typeof window === "undefined" ? null : ((window as unknown as { __kdBootV?: string }).__kdBootV ?? null));

export type BootRecord = {
  v: string;
  /** The pick's id, as in kaleo:wallpaper-picks:v1. */
  id: string;
  /** The owner's pack: its WallId and how to find its hero file. Painted: its one file. */
  wall?: string;
  recipe?: ReturnType<typeof heroRecipe>;
  src?: string;
  tone: string;
  veil: string;
  topTone: string;
  topVeil: string;
  page: string;
  /** Kept for records saved before the follow-up; a painted pick's legibility key is now its file (`src`). */
  thumb?: string;
  /** The hero's measured ink over the pick, by viewport and band (noteBootInk). */
  ink?: Record<string, BootInk>;
  /** The ink's own version (INK_VERSION); ink of another version is not used. */
  iv?: string;
};

/**
 * The nav's own patch ([tone, mixed], or 0 when it follows the desktop) and the measured items:
 * "<selector>|<index>" (an item's tone, "light:1" when mixed, "" for none of its own),
 * "<selector>|<index>|dock" (a wide dock's split: fills and cuts, "" for none) and
 * "<selector>|<index>|<group>" (a dock group's own tone, as an item's).
 */
export type BootInk = { nav: [string, 0 | 1] | 0; items: Record<string, string> };

/** The record for a Desktop pick. */
export function bootRecordFor(w: Wallpaper): BootRecord | null {
  const v = bootVersion();
  if (!v) return null;
  return {
    v,
    id: w.id,
    ...(w.wall ? { wall: w.wall, recipe: heroRecipe(w.wall) } : { src: w.full }),
    tone: w.tone ?? "light",
    veil: w.veil ?? "near",
    topTone: w.topTone ?? w.tone ?? "light",
    topVeil: w.topVeil ?? "near",
    page: w.wall ? wallColor(w.wall) : (w.strip ?? "#8a8f96"),
  };
}

/** What the head script put on screen, if anything: the pick's id and the very file. */
export type Booted = { id: string; src: string };
export function booted(): Booted | null {
  if (typeof window === "undefined") return null;
  const b = (window as unknown as { __kdBoot?: Booted }).__kdBoot;
  return b && document.documentElement.hasAttribute("data-boot-pick") ? b : null;
}

/**
 * Back to the Desktop's own wallpaper after a booted pick: the default picture under the pick is
 * shown (until now hidden and never fetched), and `then` runs once it has loaded and decoded, so
 * the pick fades out over the default, never over the page colour.
 */
export function releaseBoot(then: () => void) {
  const html = document.documentElement;
  html.removeAttribute("data-boot-pick");
  const img = document.querySelector<HTMLImageElement>("#top .wall-first img");
  if (!img) return then();
  img.loading = "eager";
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    then();
  };
  const ready = () => img.decode().then(go, go);
  if (img.complete && img.naturalWidth) ready();
  else {
    img.addEventListener("load", ready, { once: true });
    img.addEventListener("error", go, { once: true });
  }
  // A line that never answers: back to the default's placeholder after 4 s rather than never.
  window.setTimeout(go, 4000);
}

/** Saves (or, with null, removes) the Desktop pick's first-paint record. */
export function saveBootRecord(w: Wallpaper | null) {
  try {
    const r = w && bootRecordFor(w);
    // The nav patches measured for this same pick and build stay.
    const old = r ? (JSON.parse(localStorage.getItem(BOOT_KEY) || "null") as BootRecord | null) : null;
    if (r && old?.id === r.id && old.v === r.v && old.ink && old.iv === INK_VERSION) Object.assign(r, { ink: old.ink, iv: INK_VERSION });
    recordKey = undefined;
    if (r) localStorage.setItem(BOOT_KEY, JSON.stringify(r));
    else localStorage.removeItem(BOOT_KEY);
    recordKey = undefined;
  } catch {
    // Private mode or storage full: the next visit opens on the default, then the pick waits.
  }
}

let noted = "";
/** The saved record's legibility key, read once (and again after a save). */
let recordKey: { id: string; wall?: string; src?: string } | null | undefined;
const mineFor = (src: string) => {
  if (recordKey === undefined) {
    try {
      const r = JSON.parse(localStorage.getItem(BOOT_KEY) || "null") as BootRecord | null;
      recordKey = r ? { id: r.id, wall: r.wall, src: r.src } : null;
    } catch {
      recordKey = null;
    }
  }
  const r = recordKey;
  // The owner's pack by its crop key; a painted pick by its file (heroLegibility reads its grid from it).
  return !!r && (r.wall ? src.startsWith(`wall:${r.wall}:`) : src === r.src);
};

/**
 * Follow-up (24 Dec, orchestrator): a painted pick whose record has no ink yet (its first visit after a
 * change of INK_VERSION, or one not measured yet at this size) opens with html[data-boot-guard]: every
 * hero surface on its guard (globals.css, engine.ts) until the picture is measured. Off with the first
 * measured ink for the saved pick (heroLegibility.ts, write).
 */
export function endBootGuard(src: string): boolean {
  const h = document.documentElement;
  if (!h.hasAttribute("data-boot-guard") || !mineFor(src)) return false;
  h.removeAttribute("data-boot-guard");
  return true;
}

/**
 * The hero's measured ink over its wallpaper (legibility key `src`): the nav's own patch and every
 * measured item's tone (heroLegibility.ts, `inkOf`), kept in the record when that wallpaper is the
 * saved Desktop pick, by viewport ("1440x900") and by band ("n" under 768 wide, "w" from 768), so
 * the next visit's first frame has them too (heroBoot.ts).
 */
export function noteBootInk(src: string, leg: { tone: string; mixed: boolean } | null, ink: () => Record<string, string>) {
  if (!mineFor(src)) return;
  const vp = `${window.innerWidth}x${window.innerHeight}`;
  const value: BootInk = { nav: leg ? [leg.tone, leg.mixed ? 1 : 0] : 0, items: ink() };
  const key = `${src}|${vp}|${JSON.stringify(value)}`;
  if (key === noted) return;
  noted = key;
  try {
    const r = JSON.parse(localStorage.getItem(BOOT_KEY) || "null") as BootRecord | null;
    if (!r) return;
    const all = r.iv === INK_VERSION ? { ...(r.ink ?? {}) } : {};
    delete all[vp];
    // The latest few viewports, then the bands.
    const vps = Object.keys(all).filter((k) => k.includes("x"));
    for (const k of vps.slice(0, Math.max(0, vps.length - 4))) delete all[k];
    all[vp] = value;
    all[window.innerWidth < 768 ? "n" : "w"] = value;
    localStorage.setItem(BOOT_KEY, JSON.stringify({ ...r, ink: all, iv: INK_VERSION }));
  } catch {
    // ignore: the hero measures again after load
  }
}
