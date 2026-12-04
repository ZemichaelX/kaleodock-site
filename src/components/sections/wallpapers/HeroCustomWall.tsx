"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { prepareWallpaper, useScenePick } from "@/lib/customWallpaper";
import { useScene } from "@/lib/state";

type Layer = { src: string; out?: boolean };

/** The crossfade between wallpapers, as in the engine. */
const FADE_MS = 400;

/**
 * The wallpaper picked for the Scene on screen, over the Scene's own CSS
 * wallpaper. This is what CSS glass and ?nogl=1 show; with WebGL the canvas
 * above it paints the same image (engine.setPick) and refracts it.
 *
 * A new pick fades in over the old one (400ms, opacity only, nothing moves);
 * going back to the Scene's own fades the pick out. With reduced motion the
 * swap is instant.
 *
 * It also marks the desktop with the wallpaper's tone (data-wall-ink), so text
 * on the glass stays readable: light ink on a dark wallpaper, dark on a light one.
 */
export function HeroCustomWall() {
  const { scene, ink: sceneInk, reduced } = useScene();
  const pick = useScenePick(scene.id);
  const ref = useRef<HTMLDivElement>(null);
  const cur = pick?.ready ? pick.src : null;

  // A pick restored from the last visit is decoded once its Scene is on screen.
  useEffect(() => {
    if (pick && !pick.ready) prepareWallpaper(pick.src);
  }, [pick]);

  // Layers: the one showing, plus any still fading out under or over it.
  const [shown, setShown] = useState<string | null>(null);
  const [layers, setLayers] = useState<Layer[]>([]);
  if (cur !== shown) {
    setShown(cur);
    setLayers((prev) => (cur ? [...prev.filter((l) => l.src !== cur && !l.out), { src: cur }] : prev.map((l) => ({ ...l, out: true }))));
  }
  useEffect(() => {
    if (layers.length < 2 && !layers.some((l) => l.out)) return;
    const t = window.setTimeout(() => setLayers((prev) => prev.filter((l) => !l.out && l.src === shown)), reduced ? 0 : FADE_MS + 40);
    return () => window.clearTimeout(t);
  }, [layers, shown, reduced]);

  const tone = pick?.ready ? pick.tone : undefined;
  const ink = tone ? (tone === "dark" ? "light" : "dark") : null;
  // The top nav sits outside the desktop and keeps the Scene's ink; when the picked
  // wallpaper's tone is the opposite, its glass gets more opaque (data-wall-clash).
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
      {layers.map((l) => (
        <div key={l.src} className={`hero-custom-wall absolute inset-0 ${l.out ? "is-out" : ""}`} style={{ backgroundImage: `url("${l.src}")` }} />
      ))}
    </div>
  );
}
