"use client";

import { useLayoutEffect, useRef } from "react";
import { useCustomWallpaper } from "@/lib/customWallpaper";
import { useScene } from "@/lib/state";

/**
 * The picked wallpaper on the hero desktop, over the Scene's own CSS wallpaper.
 * This is what CSS glass and ?nogl=1 show; with WebGL the canvas above it paints
 * the same image (engine.setOverride) and refracts it.
 *
 * It also marks the desktop with the wallpaper's tone (data-wall-ink), so text
 * on the glass stays readable: light ink on a dark wallpaper, dark on a light one.
 * It subscribes to the store itself, so picking a wallpaper re-renders only this.
 */
export function HeroCustomWall() {
  const custom = useCustomWallpaper();
  const wall = custom?.ready ? custom : null;
  const ref = useRef<HTMLDivElement>(null);
  const ink = wall?.tone ? (wall.tone === "dark" ? "light" : "dark") : null;

  // The top nav sits outside the desktop and keeps the Scene's ink; when the picked
  // wallpaper's tone is the opposite, its glass gets more opaque (data-wall-clash).
  const { ink: sceneInk } = useScene();
  const clash = !!ink && ink !== sceneInk;

  useLayoutEffect(() => {
    const desk = ref.current?.parentElement;
    if (!desk) return;
    if (ink) desk.dataset.wallInk = ink;
    else delete desk.dataset.wallInk;
  }, [ink]);

  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-wall-clash", clash);
    return () => document.documentElement.removeAttribute("data-wall-clash");
  }, [clash]);

  return (
    <div ref={ref} className="pointer-events-none absolute inset-0" aria-hidden>
      {wall && <div key={wall.id} className="hero-custom-wall absolute inset-0" style={{ backgroundImage: `url("${wall.src}")` }} />}
    </div>
  );
}
