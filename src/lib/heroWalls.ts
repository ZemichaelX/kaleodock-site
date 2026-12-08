"use client";

import { engine } from "./glass/engine";
import { whenIdle } from "./idle";
import { DESKTOP, SCENES, type SceneId } from "./scenes";
import { onSceneSwitch } from "./state";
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

export function prepareHeroWalls() {
  if (started || typeof window === "undefined") return;
  started = true;
  for (const s of SCENES) if (s.image) queue.push({ id: s.id, wall: s.image });
  const desk = DESKTOP.image!;
  const off = onHeroShown(desk, (src) => {
    queueMicrotask(() => off());
    if (done.has("desktop")) return;
    done.add("desktop");
    engine.setWallpapers({ desktop: src });
    void avifReady().then(() => whenIdle(next, -1));
  });
  onSceneSwitch((id) => {
    const i = queue.findIndex((q) => q.id === id);
    if (i < 0) return;
    const [s] = queue.splice(i, 1);
    void hand(s.id, s.wall);
  });
}
