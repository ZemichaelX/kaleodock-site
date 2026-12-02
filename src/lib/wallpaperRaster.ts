"use client";

import { whenIdle } from "./idle";
import { ALL_SCENES, landscapeSvgUrl, setWallpaperBitmap } from "./scenes";

type Step = () => Step | void;

let started = false;

/**
 * Run once the page hasn't scrolled for a moment, so even the small restyle of
 * the swap never lands mid-scroll.
 */
function whenStill(fn: () => void, quiet = 400) {
  let t = window.setTimeout(done, quiet);
  function onScroll() {
    window.clearTimeout(t);
    t = window.setTimeout(done, quiet);
  }
  function done() {
    window.removeEventListener("scroll", onScroll);
    window.removeEventListener("wheel", onScroll);
    fn();
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("wheel", onScroll, { passive: true });
}

/**
 * Render each SVG wallpaper to a bitmap once the page is idle, decode it ahead
 * of time, and swap it in: as the background of the elements already showing
 * it, and through wallpaperCss() for anything rendered later. Cards, previews and the Island visual then paint a
 * decoded image instead of re-rendering an SVG on the main thread whenever a
 * section first comes into view.
 */
export function rasterizeWallpapers() {
  if (started || typeof window === "undefined" || !("OffscreenCanvas" in window || "HTMLCanvasElement" in window)) return;
  started = true;
  for (const scene of ALL_SCENES) {
    if (scene.kind !== "landscape") continue;
    const color = scene.wall[1];
    whenIdle(() => {
      const svg = new Image();
      svg.src = landscapeSvgUrl(scene);
      void svg
        .decode()
        .then(
          () =>
            new Promise<void>((done) => {
              // Draw in four strips, each in its own idle slice; the encode runs off the main thread.
              const w = Math.min(2560, Math.max(1600, Math.round(window.screen.width * Math.min(window.devicePixelRatio || 1, 1.5))));
              const h = Math.round(w / 1.6);
              const c = document.createElement("canvas");
              c.width = w;
              c.height = h;
              const ctx = c.getContext("2d");
              if (!ctx) return done();
              const strips = 4;
              let i = 0;
              const strip = (): Step | void => {
                // Clip to the strip and draw the whole SVG at full size: it stays a
                // vector draw (sharp), and only the strip's pixels are rasterised.
                ctx.save();
                ctx.beginPath();
                ctx.rect(0, (i * h) / strips, w, h / strips);
                ctx.clip();
                ctx.drawImage(svg, 0, 0, w, h);
                ctx.restore();
                i++;
                if (i < strips) return strip;
                c.toBlob(
                  (blob) => {
                    if (!blob) return done();
                    const url = URL.createObjectURL(blob);
                    const img = new Image();
                    img.src = url;
                    // Decode before swapping, so the first paint of the bitmap is free.
                    void img
                      .decode()
                      .then(() =>
                        whenStill(() => {
                          const css = `url("${url}") center / cover no-repeat, ${color}`;
                          setWallpaperBitmap(scene.id, css);
                          // Only the elements showing this wallpaper restyle: their own background,
                          // not an inherited custom property that would restyle everything inside them.
                          document.querySelectorAll<HTMLElement>(`[style*="--wall-${scene.id}"]`).forEach((el) => {
                            el.style.background = css;
                          });
                        }),
                      )
                      .catch(() => {})
                      .finally(done);
                  },
                  "image/webp",
                  0.92,
                );
              };
              whenIdle(strip, -2);
            }),
        )
        .catch(() => {});
    }, -2);
  }
}
