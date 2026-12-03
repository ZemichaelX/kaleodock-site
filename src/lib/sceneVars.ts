import type { CSSProperties } from "react";
import type { Scene } from "./scenes";

const INK = {
  dark: { ink: "#1B1F1D", rgb: "27 31 29" },
  light: { ink: "#F6F2EA", rgb: "246 242 234" },
};

/**
 * The page-wide Scene tokens: accent, inks, light direction and page colour, as
 * CSS custom properties on the one root element (.experience). Everything that
 * follows the Scene's colours reads them, so a Scene switch is one style write,
 * not a React re-render of every section.
 */
export function sceneVars(scene: Scene, ink: "dark" | "light"): Record<string, string | number> {
  const i = INK[ink];
  const pageInk = INK[scene.ink];
  return {
    "--accent": scene.accent,
    "--accent-ink": scene.accentInk,
    "--ink": i.ink,
    "--ink-rgb": i.rgb,
    "--light-angle": scene.lightAngle,
    "--lx": scene.light[0],
    "--ly": scene.light[1],
    "--hlx": `${Math.round(50 - scene.light[0] * 50)}%`,
    "--hly": `${Math.round(50 - scene.light[1] * 50)}%`,
    "--page": scene.page,
    "--page-ink": scene.pageInk,
    "--page-ink-rgb": pageInk.rgb,
  };
}

export const asStyle = (v: Record<string, string | number>) => v as CSSProperties;

/**
 * Writes a Scene's tokens and data attributes straight onto the root, at the
 * moment of the switch (no layout reads, no React). React writes the same
 * values when its own (deferred) render lands.
 */
export function applySceneToRoot(scene: Scene, ink: "dark" | "light") {
  if (typeof document === "undefined") return;
  const html = document.documentElement;
  html.style.background = scene.page;
  html.dataset.scene = scene.id;
  const root = document.querySelector<HTMLElement>(".experience");
  if (!root) return;
  const v = sceneVars(scene, ink);
  for (const k in v) root.style.setProperty(k, String(v[k]));
  root.dataset.ink = ink;
  root.dataset.pageTone = scene.ink === "dark" ? "light" : "dark";
}
