export const INK = {
  dark: { ink: "#1B1F1D", rgb: "27 31 29" },
  light: { ink: "#F6F2EA", rgb: "246 242 234" },
};

/**
 * The ink tokens for one text colour on desk glass (round 12): dark text on light
 * glass, or light text on dark glass. Set on a widget whose own wallpaper patch
 * calls for it (Layers.tsx, wallLuma.ts), over the Scene's ink.
 */
export function inkTokens(ink: "dark" | "light"): Record<string, string | number> {
  const { ink: c, rgb } = INK[ink];
  return {
    "--ink": c,
    "--ink-rgb": rgb,
    "--ink-2": `rgb(${rgb} / 0.8)`,
    "--ink-3": `rgb(${rgb} / 0.58)`,
    "--ink-4": `rgb(${rgb} / 0.18)`,
    "--chip": `rgb(${rgb} / 0.08)`,
    // The selected segment's solid fill: the opposite of the text, as the page sets it per ink.
    "--chip-solid": ink === "light" ? "rgb(28 30 34)" : "rgb(250 247 240)",
    "--wq-pill": ink === "light" ? "rgb(255 253 248 / 0.2)" : "rgb(253 251 246)",
    "--wq-pill-edge": ink === "light" ? "rgb(255 253 248 / 0.1)" : "rgb(0 0 0 / 0.06)",
    "--glass-fb": ink === "light" ? "rgb(16 18 22 / 0.56)" : "rgb(250 247 240 / 0.66)",
    "--dg-bright": ink === "light" ? 0.8 : 1.35,
  };
}
