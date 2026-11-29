"use client";

import { useEffect, useRef, type RefObject } from "react";
import { engine, type GlassLayer } from "@/lib/glass/engine";

/** Registers an element as a glass pane drawn by the WebGL layer. */
export function useGlass(
  ref: RefObject<HTMLElement | null>,
  layer: GlassLayer,
  opts: { tint?: number; shadow?: number } = {},
) {
  const { tint, shadow } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return engine.register(el, layer, { tint, shadow });
  }, [ref, layer, tint, shadow]);
}

/** The canvas that draws a layer: wallpaper plus refraction for its panes. */
export function GlassCanvas({ layer, className = "" }: { layer: GlassLayer; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    return engine.attach(ref.current, layer);
  }, [layer]);
  return <canvas ref={ref} aria-hidden className={`gl pointer-events-none ${className}`} />;
}
