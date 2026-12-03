"use client";

import { useSyncExternalStore } from "react";
import { engine } from "./glass/engine";

/**
 * A wallpaper picked in the Wallpapers section, shown on the hero desktop in
 * place of the Scene's own.
 *
 * - The hero's CSS background shows it once the browser has decoded it
 *   (img.decode() runs off the main thread), so it never paints half loaded.
 * - The WebGL glass refracts it too: the engine fetches and decodes it in idle
 *   time with createImageBitmap, uploads it in its own idle slice and then
 *   crossfades to it (engine.setOverride).
 * - Scene rule: picking a Scene yourself (a key cap, Alt + number, the Island's
 *   Scene keys) clears it, because in the app each Scene carries its own
 *   wallpaper and that's what you asked for. The phones-only Scene loop does
 *   not clear it, or a phone would drop your pick a few seconds after you
 *   scroll up to look at it. See SceneProvider.setScene.
 */

export type CustomWallpaper = {
  id: string;
  name: string;
  src: string;
  /** Light or dark overall, when known. */
  tone?: "light" | "dark";
  /** True once decoded: the hero shows it from then on. */
  ready: boolean;
};

let current: CustomWallpaper | null = null;
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((fn) => fn());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

/** Put a wallpaper on the hero desktop. */
export function setCustomWallpaper(w: { id: string; name: string; src: string; tone?: "light" | "dark" }) {
  if (current?.id === w.id) return;
  current = { ...w, ready: false };
  emit();
  engine.setOverride(w.src);
  const img = new Image();
  img.decoding = "async";
  img.src = w.src;
  const done = () => {
    if (current?.id !== w.id || current.ready) return;
    current = { ...current, ready: true };
    emit();
  };
  // Shown even if decode() fails (an older browser): the image is loaded by then.
  img.decode().then(done, () => (img.complete ? done() : img.addEventListener("load", done, { once: true })));
}

/** Back to the Scene's own wallpaper. */
export function clearCustomWallpaper() {
  if (!current) return;
  current = null;
  emit();
  engine.setOverride(null);
}

export function useCustomWallpaper(): CustomWallpaper | null {
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => null,
  );
}
