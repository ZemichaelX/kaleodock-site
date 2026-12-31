"use client";

import { count, placeNow } from "@/lib/count";
import { useMemo, useSyncExternalStore } from "react";
import { whenIdle } from "./idle";
import { engine } from "./glass/engine";
import { SCENE_BY_ID, type SceneId } from "./scenes";
import { clientHeroSrc, onHeroShown, type WallId } from "./wallImages";
import type { Wallpaper } from "./wallpapers";
import { booted, releaseBoot, saveBootRecord } from "./bootPick";
import { DARK_QUERY, NIGHT_DESKTOP_ID, NIGHT_DESKTOP_WALL } from "./nightPair";
import { readLegibilityFrom, readLegibilitySoon } from "./heroLegibility";

/**
 * The wallpaper picked for each Scene: one shared store for the Wallpapers
 * section and the dock's wallpaper picker, so a pick in one shows in the other.
 *
 * - Each Scene remembers its own pick ({ sceneId: wallpaper }). Switching Scene
 *   shows that Scene's pick, or its own wallpaper when it has none. Resetting
 *   ("Use the Scene's wallpaper") clears the given Scene only.
 * - Saved in localStorage as { sceneId: wallpaperId }. Read once after
 *   hydration (WallpaperProvider calls hydratePicks with the gallery), so the
 *   server render and the first client render always match.
 * - The hero's CSS layer (HeroCustomWall) shows a pick once the browser has
 *   decoded it (img.decode() runs off the main thread), so it never paints half
 *   loaded. The WebGL glass refracts it too: the engine fetches and decodes it
 *   in idle time, uploads it in its own idle slice and crossfades (engine.setPick).
 */

export type PickedWallpaper = Pick<Wallpaper, "id" | "name" | "tone" | "veil" | "topTone" | "topVeil" | "thumb" | "wall"> & { src: string };
export type ScenePick = PickedWallpaper & {
  /** True once decoded: the hero shows it from then on. */
  ready: boolean;
  /** Round 17: not a visitor's pick but the Desktop's own for a dark system (Four petals at night). */
  system?: boolean;
};

/** `known` (round 18): the saved picks and the system's scheme have been read (hydratePicks). */
type State = { picks: Partial<Record<SceneId, PickedWallpaper>>; decoded: ReadonlySet<string>; dark: boolean; night: PickedWallpaper | null; known: boolean };

const STORAGE_KEY = "kaleo:wallpaper-picks:v1";
const EMPTY: State = { picks: {}, decoded: new Set(), dark: false, night: null, known: false };
let state: State = EMPTY;

// Round 24b: the engine asks a wallpaper's tone (a Scene's own, or a pick) to shorten the
// crossfade when the tone changes (lib/glass/engine.ts, fadeMs).
engine.toneOf = (key: string) => {
  if (key.startsWith("custom:")) {
    const src = key.slice("custom:".length);
    const p = [...Object.values(state.picks), state.night].find((x) => x?.src === src);
    return p?.tone ?? null;
  }
  return SCENE_BY_ID[key as SceneId]?.wallTone ?? null;
};
const listeners = new Set<() => void>();

// First paint (24 Dec): the head script put a saved Desktop pick on the hero (heroBoot.ts): the
// engine starts from that very file, so the canvas never draws the default first.
{
  const b = booted();
  if (b) engine.setPick("desktop", b.src);
}

function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/**
 * First paint (24 Dec): a saved Desktop pick with no valid first-paint record (saved before the
 * record existed, or on a build with other wallpaper data) is not put on the hero after load: the
 * visit opened on the default, and a wallpaper never replaces another after the first frame. It
 * stays saved, its record is written now, and the next visit opens on it.
 */
let held: Wallpaper | null = null;
/** The Desktop pick's full entry, for its first-paint record. */
let desktopPick: Wallpaper | null = null;

function save() {
  saveBootRecord(desktopPick ?? held);
  try {
    const out: Partial<Record<SceneId, string>> = {};
    if (held) out.desktop = held.id;
    for (const [scene, w] of Object.entries(state.picks) as [SceneId, PickedWallpaper][]) out[scene] = w.id;
    if (Object.keys(out).length) localStorage.setItem(STORAGE_KEY, JSON.stringify(out));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Private mode or storage full: the pick still works for this visit.
  }
}

const decoding = new Set<string>();

/** Decode a picked wallpaper for the hero's CSS layer, once. Cheap to call again. */
export function prepareWallpaper(src: string) {
  if (state.decoded.has(src) || decoding.has(src) || typeof window === "undefined") return;
  decoding.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  const done = () => {
    decoding.delete(src);
    if (state.decoded.has(src)) return;
    // KD-325: its inks from the same image, before it is shown (a painted picture's grid).
    readLegibilityFrom(src, img);
    set({ decoded: new Set(state.decoded).add(src) });
  };
  // Shown even if decode() fails (an older browser): the image is loaded by then.
  img.decode().then(done, () => (img.complete && img.naturalWidth ? done() : img.addEventListener("load", done, { once: true })));
}

const warmed = new Set<string>();

/**
 * Fetch a wallpaper into the HTTP cache ahead of a click (the picker calls it
 * when a thumbnail is pointed at or focused), so picking it shows at once. Low
 * priority, once per file; nothing is decoded until it is picked.
 */
export function warmWallpaper(src: string) {
  if (warmed.has(src) || state.decoded.has(src) || typeof window === "undefined") return;
  warmed.add(src);
  void fetch(src, { priority: "low" } as RequestInit).catch(() => warmed.delete(src));
}

/**
 * The file the hero shows for a wallpaper: its full size, or (round 17, the owner's pack)
 * its hero crop for this screen, the same file a Scene with it as its own would show.
 */
export function wallpaperSrc(w: Wallpaper): string {
  return w.wall && typeof window !== "undefined" ? clientHeroSrc(w.wall) : w.full;
}

const toPick = (w: Wallpaper): PickedWallpaper => ({
  id: w.id,
  name: w.name,
  tone: w.tone,
  veil: w.veil,
  topTone: w.topTone,
  topVeil: w.topVeil,
  thumb: w.thumb,
  wall: w.wall,
  src: wallpaperSrc(w),
});

/*
 * Round 17 (owner): the night pair. When the visitor's system is in dark mode
 * (prefers-color-scheme: dark), the Desktop's own wallpaper is Four petals at night
 * instead of Four petals; light-mode visitors keep Four petals. Everything that follows
 * a pick follows it: the hero's image and WebGL texture, the desktop's ink and tint, the
 * dock's tone and the legibility lookup (its grid is precomputed like every hero file).
 * The first paint shows it already: the hero's <picture> has a dark-scheme source.
 * A visitor's own pick still wins; picking Four petals in dark mode is a pick like any.
 */
export { NIGHT_DESKTOP_WALL, NIGHT_DESKTOP_ID };

/** The wallpaper a Scene wears with no pick: the Desktop's follows the system's dark mode. */
export function ownWall(scene: SceneId, dark = state.dark): WallId | undefined {
  return scene === "desktop" && dark ? NIGHT_DESKTOP_WALL : SCENE_BY_ID[scene].image;
}

/** True when a wallpaper is the Scene's own (Four petals on your desktop, Sage stones on Focus). */
export const isOwnWallpaper = (scene: SceneId, w: Pick<Wallpaper, "wall">) => !!w.wall && ownWall(scene) === w.wall;

/** The system's own Desktop pick in dark mode (none in light mode, or before hydration). */
const systemPick = (scene: SceneId): PickedWallpaper | null => (scene === "desktop" && state.dark ? state.night : null);

/**
 * Round 25b: what the hero wears for a Scene as its switch lands: the visitor's pick once
 * decoded, else the night pair on a dark system, else null (the Scene's own). No React.
 */
export function heroPickFor(scene: SceneId): PickedWallpaper | null {
  const p = state.picks[scene];
  if (p && state.decoded.has(p.src)) return p;
  return systemPick(scene);
}

/** The night pair's file on this screen, when the system is dark (null otherwise). */
export const nightPairSrc = () => (state.dark ? (state.night?.src ?? null) : null);

/** Round 18: whether the hero wears anything but the Scene's own wallpaper (a pick, or the night pair). No React. */
export const hasHeroPick = (scene: SceneId) => !!(state.picks[scene] ?? systemPick(scene));

/** The engine draws the visitor's pick, else the system's night pair, else the Scene's own. */
const engineSync = (scene: SceneId) => engine.setPick(scene, (state.picks[scene] ?? systemPick(scene))?.src ?? null);

/** Watches the system's colour scheme from hydration on. */
function watchScheme(resolve: (id: string) => Wallpaper | undefined) {
  const w = resolve(NIGHT_DESKTOP_ID);
  if (!w || typeof window.matchMedia !== "function") return;
  const mq = window.matchMedia(DARK_QUERY);
  const apply = () => {
    if (mq.matches === state.dark && state.night) return;
    // The file the hero's <picture> chose for the night pair on this screen.
    set({ dark: mq.matches, night: toPick(w) });
    // A pick of the Scene's own is no pick: Four petals at night stored while dark goes.
    const own = state.picks.desktop;
    if (own && isOwnWallpaper("desktop", own)) {
      const picks = { ...state.picks };
      delete picks.desktop;
      set({ picks });
      save();
    }
    // First paint (24 Dec): a pick the head script put on screen needs no night pair (not even
    // fetched); the engine keeps the pick it started from.
    if (booted()) return;
    const sys = systemPick("desktop");
    if (sys) prepareWallpaper(sys.src);
    engineSync("desktop");
  };
  apply();
  mq.addEventListener("change", () => {
    apply();
    // Back to light mid-visit: the engine's own Desktop file is Four petals again (it may
    // have started from the night pair's <picture>).
    if (!mq.matches) engine.setWallpapers({ desktop: clientHeroSrc(SCENE_BY_ID.desktop.image!) });
  });
  // Once the hero's <picture> has loaded the night pair, the pick is that very file (no
  // second download of another size or format).
  onHeroShown(NIGHT_DESKTOP_WALL, (src) => {
    if (!state.night || state.night.src === src) return;
    set({ night: { ...state.night, src } });
    if (state.dark) {
      prepareWallpaper(src);
      engineSync("desktop");
    }
  });
}

/** Put a wallpaper on a Scene (the one on screen, from the section or the picker). */
export function pickWallpaper(scene: SceneId, w: Wallpaper) {
  // The Scene's own wallpaper is no pick: back to it.
  if (isOwnWallpaper(scene, w)) return resetWallpaper(scene);
  if (state.picks[scene]?.id === w.id) return;
  count("Wallpaper Picked", { wallpaper: w.id, place: placeNow() });
  const p = toPick(w);
  if (scene === "desktop") {
    desktopPick = w;
    held = null;
  }
  set({ picks: { ...state.picks, [scene]: p } });
  prepareWallpaper(p.src);
  engine.setPick(scene, p.src);
  save();
}

/** Back to the Scene's own wallpaper, for that Scene only. */
export function resetWallpaper(scene: SceneId) {
  if (scene === "desktop" && held) {
    held = null;
    save();
  }
  if (!state.picks[scene]) return;
  if (scene === "desktop") desktopPick = null;
  const go = () => {
    const picks = { ...state.picks };
    delete picks[scene];
    set({ picks });
    engineSync(scene);
    save();
  };
  // The head script's wallpaper is the Desktop's own layer until now: the default picture under
  // it is shown, and the pick fades out once that has loaded (never the page colour between).
  if (scene === "desktop" && booted()) return releaseBoot(go);
  go();
}

let pickerOpen = false;

/**
 * True while the dock's wallpaper picker is open. For the phones-only Scene
 * loop in state.tsx: it should hold while this is true, or the Scene (and so
 * the wallpaper being picked for) changes under the open sheet.
 */
export const isWallpaperPickerOpen = () => pickerOpen;
export function setWallpaperPickerOpen(open: boolean) {
  pickerOpen = open;
}

/*
 * Round 10 (owner): a wallpaper picked in the home page's teaser or on
 * /wallpapers is shown where it lands. The page scrolls (or navigates) to the
 * hero, the pick goes on, and the dock's wallpaper picker opens with that
 * thumbnail highlighted and scrolled into view. The request is kept here for
 * the dock's wallpaper button (WallpaperButton), and in sessionStorage across
 * the move from /wallpapers to /.
 */
export type PickerRequest = { scene: SceneId; id: string };
const OPEN_KEY = "kaleo:open-wallpaper-picker";
let pendingOpen: PickerRequest | null = null;
const openListeners = new Set<() => void>();

/** Ask the dock's picker to open on the hero for this pick (now, or after navigating to /). */
export function requestPickerOpen(req: PickerRequest, { acrossPages = false } = {}) {
  pendingOpen = req;
  if (acrossPages) {
    try {
      sessionStorage.setItem(OPEN_KEY, JSON.stringify(req));
    } catch {}
  }
  openListeners.forEach((fn) => fn());
}

/** The pending request, taken once (and cleared from sessionStorage). */
export function takePickerRequest(): PickerRequest | null {
  let req = pendingOpen;
  pendingOpen = null;
  try {
    const raw = sessionStorage.getItem(OPEN_KEY);
    sessionStorage.removeItem(OPEN_KEY);
    if (!req && raw) req = JSON.parse(raw) as PickerRequest;
  } catch {}
  return req;
}

export function onPickerRequest(fn: () => void) {
  openListeners.add(fn);
  return () => {
    openListeners.delete(fn);
  };
}

let hydrated = false;
/** The home page, the only one whose hero opens on a pick (heroBoot.ts). */
const onHome = () => window.location.pathname === "/";

let decodedAll = false;

/**
 * Restore saved picks after hydration. Ids the gallery no longer has are dropped.
 *
 * `decode: false` is for /wallpapers, which has no hero desktop: the saved
 * picks are restored but not decoded ahead of time. A later call with decode
 * on (the home page, after a client-side move from /wallpapers) still decodes
 * them, once.
 */
export function hydratePicks(resolve: (id: string) => Wallpaper | undefined, { decode = true }: { decode?: boolean } = {}) {
  if (typeof window === "undefined") return;
  if (!hydrated) {
    hydrated = true;
    watchScheme(resolve);
    let saved: Record<string, unknown> = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") ?? {};
    } catch {
      saved = {};
    }
    const picks: Partial<Record<SceneId, PickedWallpaper>> = {};
    const boot = booted();
    for (const [scene, id] of Object.entries(saved)) {
      const w = typeof id === "string" ? resolve(id) : undefined;
      if (!w || (scene in SCENE_BY_ID && isOwnWallpaper(scene as SceneId, w))) continue;
      if (scene === "desktop" && onHome()) {
        if (boot?.id !== w.id) {
          // Saved before its record (or for other wallpaper data): next visit (see `held`).
          held = w;
          continue;
        }
        desktopPick = w;
        // The very file the head script put on screen (no second download), on screen already.
        picks.desktop = { ...toPick(w), src: boot.src };
        set({ decoded: new Set(state.decoded).add(boot.src) });
        // KD-325: its grid now, so a record without this screen's ink is put right as soon as it can be.
        readLegibilitySoon(boot.src);
        continue;
      }
      if (scene === "desktop") desktopPick = w;
      picks[scene as SceneId] = toPick(w);
    }
    if (Object.keys(picks).length) {
      set({ picks: { ...picks, ...state.picks } });
      for (const [scene, p] of Object.entries(state.picks) as [SceneId, PickedWallpaper][]) engine.setPick(scene, p.src);
    }
    // Brings the first-paint record up to date (or writes it for a held pick), once the picks are in.
    if (desktopPick || held) save();
    set({ known: true });
  }
  if (!decode || decodedAll) return;
  decodedAll = true;
  // Decode every Scene's pick in idle time, one at a time (img.decode() runs off
  // the main thread), so a Scene switch never waits on decoding: it crossfades.
  const srcs = Object.values(state.picks).map((p) => p!.src);
  const next = (i: number) => {
    if (i >= srcs.length) return;
    whenIdle(() => {
      prepareWallpaper(srcs[i]);
      next(i + 1);
    }, -1);
  };
  next(0);
}

/** The pick for a Scene, or null for its own wallpaper. Re-renders only when that Scene's pick or its decode changes. */
export function useScenePick(scene: SceneId): ScenePick | null {
  const p = useSyncExternalStore(
    subscribe,
    () => state.picks[scene],
    () => undefined,
  );
  const ready = useSyncExternalStore(
    subscribe,
    () => !!p && state.decoded.has(p.src),
    () => false,
  );
  return useMemo(() => (p ? { ...p, ready } : null), [p, ready]);
}

/**
 * What the hero wears for a Scene beyond its own: the visitor's pick, else (round 17) the
 * Desktop's night pair on a dark system, marked `system`. For the hero's image, ink, tint
 * and legibility; the pickers use useScenePick and ownWall.
 */
export function useHeroPick(scene: SceneId): ScenePick | null {
  const user = useScenePick(scene);
  const sys = useSyncExternalStore(
    subscribe,
    () => systemPick(scene),
    () => null,
  );
  const ready = useSyncExternalStore(
    subscribe,
    () => !!sys && state.decoded.has(sys.src),
    () => false,
  );
  return useMemo(() => user ?? (sys ? { ...sys, ready, system: true } : null), [user, sys, ready]);
}

/**
 * Round 18: the Desktop's night pair on a dark system, on its own (null otherwise). The hero's
 * <picture> shows it from the first paint, so the hero takes its ink from the start, even
 * while a visitor's pick is still decoding over it.
 */
export function useNightPair(scene: SceneId): PickedWallpaper | null {
  return useSyncExternalStore(
    subscribe,
    () => systemPick(scene),
    () => null,
  );
}

/** Round 18: false until the saved picks and the system's scheme are read (always false on the server). */
export function useHeroKnown(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.known,
    () => false,
  );
}

/** The system's dark mode as the pickers see it (false on the server and before hydration). */
export function useSystemDark(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => state.dark,
    () => false,
  );
}
