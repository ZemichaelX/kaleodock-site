"use client";

import { engine } from "./glass/engine";
import { whenIdle } from "./idle";
import { DESKTOP, SCENES, type SceneId } from "./scenes";
import { onSceneSwitch } from "./state";
import { NIGHT_DESKTOP_WALL } from "./customWallpaper";
import { avifReady, clientHeroSrc, onHeroShown, predecode, type WallId } from "./wallImages";

/**
 * Round 17: every Scene's hero wallpaper, ready before it is asked for.
 *
 * 1. The Desktop's: once its <picture> has loaded (HeroSceneWall), the engine gets the
 *    very file the picture chose (currentSrc), so WebGL never downloads a second copy
 *    and nothing competes with the first paint.
 * 2. Then, at idle, one Scene per idle slice: its file for this screen is fetched and
 *    decoded (img.decode(), off the main thread), then handed to the engine (which reads
 *    it from the HTTP cache and decodes its own bitmap off the main thread). A Scene
 *    switch then shows a decoded image and an uploaded texture: no fetch, no decode.
 * 3. A switch to a Scene not ready yet moves it to the front of the queue.
 */
let started = false;
const queue: { id: SceneId; wall: WallId }[] = [];
const done = new Set<SceneId>();

function hand(id: SceneId, wall: WallId) {
  if (done.has(id)) return Promise.resolve();
  done.add(id);
  const src = clientHeroSrc(wall);
  return predecode(src).then(() => engine.setWallpapers({ [id]: src }));
}

function next() {
  const s = queue.shift();
  if (!s) return;
  void hand(s.id, s.wall).then(() => whenIdle(next, -1));
}

/*
 * Round 17c (owner): the idle prefetch of every Scene's file runs only on a fast connection:
 * not with Save-Data on, and only where the browser reports a 4g effective type (where it
 * reports nothing, as Safari and Firefox don't, the connection is taken as fast). Otherwise a
 * Scene's file is fetched the first time its key is pointed at or focused (warmSceneWall),
 * or when it is switched to.
 */
type Connection = { saveData?: boolean; effectiveType?: string };
function fastConnection(): boolean {
  const c = (navigator as Navigator & { connection?: Connection }).connection;
  if (!c) return true;
  if (c.saveData) return false;
  return !c.effectiveType || c.effectiveType === "4g";
}
let eager = true;

/** A Scene key was pointed at or focused: fetch and decode that Scene's file now (once). */
export function warmSceneWall(id: SceneId) {
  if (!started) return;
  const i = queue.findIndex((q) => q.id === id);
  if (i < 0) return;
  const [s] = queue.splice(i, 1);
  void hand(s.id, s.wall);
}

export function prepareHeroWalls() {
  if (started || typeof window === "undefined") return;
  started = true;
  eager = fastConnection();
  for (const s of SCENES) if (s.image) queue.push({ id: s.id, wall: s.image });
  // Round 17: the Desktop's <picture> shows Four petals, or on a dark system its night pair
  // (customWallpaper.ts): whichever it loads is the engine's Desktop file and starts the queue.
  const offs: (() => void)[] = [];
  const shown = (src: string) => {
    queueMicrotask(() => offs.forEach((off) => off()));
    if (done.has("desktop")) return;
    done.add("desktop");
    engine.setWallpapers({ desktop: src });
    if (eager) void avifReady().then(() => whenIdle(next, -1));
  };
  for (const id of [DESKTOP.image!, NIGHT_DESKTOP_WALL] as WallId[]) offs.push(onHeroShown(id, shown));
  onSceneSwitch((id) => {
    const i = queue.findIndex((q) => q.id === id);
    if (i < 0) return;
    const [s] = queue.splice(i, 1);
    void hand(s.id, s.wall);
  });
}
