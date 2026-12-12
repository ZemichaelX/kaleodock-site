import type { Scene } from "./scenes";

/**
 * Round 25 (tone contract, docs/tone.md): a Scene's page ink as a tint of the tone tokens.
 * The Scene's page text has its own hue (Game's warm off-white, Chill's brown): on the root
 * it sets --tint-light-rgb (a light page) or --tint-dark-rgb (a dark page), which
 * src/app/tone.css uses in place of the neutral ink for that tone. The other tone keeps its
 * neutral ink ("initial": the custom property is unset, tone.css falls back). A colour value
 * for the tokens, never a choice of ink: the tone still comes from data-tone.
 */
export function tintVars(scene: Pick<Scene, "ink" | "pageInk">): Record<string, string> {
  const n = parseInt(scene.pageInk.slice(1, 7), 16);
  const rgb = `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`;
  return scene.ink === "dark" ? { "--tint-light-rgb": rgb, "--tint-dark-rgb": "initial" } : { "--tint-dark-rgb": rgb, "--tint-light-rgb": "initial" };
}
