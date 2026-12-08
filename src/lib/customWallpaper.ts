"use client";

import { useMemo, useSyncExternalStore } from "react";
import { whenIdle } from "./idle";
import { engine } from "./glass/engine";
import { SCENE_BY_ID, type SceneId } from "./scenes";
import { clientHeroSrc } from "./wallImages";
import type { Wallpaper } from "./wallpapers";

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
export type ScenePick = PickedWallpaper & { /** True once decoded: the hero shows it from then on. */ ready: boolean };

type State = { picks: Partial<Record<SceneId, PickedWallpaper>>; decoded: ReadonlySet<string> };

const STORAGE_KEY = "kaleo:wallpaper-picks:v1";
const EMPTY: State = { picks: {}, decoded: new Set() };
let state: State = EMPTY;
const listeners = new Set<() => void>();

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

function save() {
  try {
    const out: Partial<Record<SceneId, string>> = {};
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

/** True when a wallpaper is the Scene's own (Four petals on your desktop, Sage stones on Focus). */
export const isOwnWallpaper = (scene: SceneId, w: Pick<Wallpaper, "wall">) => !!w.wall && SCENE_BY_ID[scene].image === w.wall;

/** Put a wallpaper on a Scene (the one on screen, from the section or the picker). */
export function pickWallpaper(scene: SceneId, w: Wallpaper) {
  // The Scene's own wallpaper is no pick: back to it.
  if (isOwnWallpaper(scene, w)) return resetWallpaper(scene);
  if (state.picks[scene]?.id === w.id) return;
  const p = toPick(w);
  set({ picks: { ...state.picks, [scene]: p } });
  prepareWallpaper(p.src);
  engine.setPick(scene, p.src);
  save();
}

/** Back to the Scene's own wallpaper, for that Scene only. */
export function resetWallpaper(scene: SceneId) {
  if (!state.picks[scene]) return;
  const picks = { ...state.picks };
  delete picks[scene];
  set({ picks });
  engine.setPick(scene, null);
  save();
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
    let saved: Record<string, unknown> = {};
    try {
      saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") ?? {};
    } catch {
      saved = {};
    }
    const picks: Partial<Record<SceneId, PickedWallpaper>> = {};
    for (const [scene, id] of Object.entries(saved)) {
      const w = typeof id === "string" ? resolve(id) : undefined;
      if (w && !(scene in SCENE_BY_ID && isOwnWallpaper(scene as SceneId, w))) picks[scene as SceneId] = toPick(w);
    }
    if (Object.keys(picks).length) {
      set({ picks: { ...picks, ...state.picks } });
      for (const [scene, p] of Object.entries(state.picks) as [SceneId, PickedWallpaper][]) engine.setPick(scene, p.src);
    }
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
