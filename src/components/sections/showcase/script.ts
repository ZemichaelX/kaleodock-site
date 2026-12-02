/**
 * The showcase's script: a 1440 x 900 desktop and one deterministic loop.
 * Everything on screen is a pure function of the current step; the cursor
 * glides to each step's point. The last steps put the desk back exactly as
 * the first one has it, so the loop restarts without a cut.
 */

import { WIDGET_WIDTH } from "@/components/hero/widgets";
import type { AppId, WidgetId } from "@/lib/scenes";

export const VW = 1440;
export const VH = 900;

/* ---------- Dock geometry ---------- */

export const ICON = 44;
export const GAP = 6;
export const PAD = 10;
export const BAR = ICON + PAD * 2;
export const DOCK_MARGIN = 14;

export type DeskScene = "desktop" | "night";

/** The same dock in both Scenes; Night swaps two pinned apps in place. */
export const DOCK_APPS: Record<DeskScene, AppId[]> = {
  desktop: ["chrome", "vscode", "spotify", "discord", "steam", "notion", "figma"],
  night: ["chrome", "vscode", "spotify", "discord", "netflix", "obsidian", "notion"],
};
export const DOCK_WIDGETS: WidgetId[] = ["nowplaying", "weather", "clock"];

const ITEM_W = [ICON, 1, ...DOCK_APPS.desktop.map(() => ICON), 1, ...DOCK_WIDGETS.map((w) => WIDGET_WIDTH[w])];
export const DOCK_W = ITEM_W.reduce((a, b) => a + b, 0) + GAP * (ITEM_W.length - 1) + PAD * 2;
export const DOCK_X = Math.round((VW - DOCK_W) / 2);
export const DOCK_Y = VH - DOCK_MARGIN - BAR;

/** Centre of the k-th app in the dock. */
export function appCenter(k: number): [number, number] {
  const x = DOCK_X + PAD + ICON + GAP + 1 + GAP + k * (ICON + GAP) + ICON / 2;
  return [x, DOCK_Y + BAR / 2];
}

/* ---------- Windows ---------- */

export type WinId = "chrome" | "vscode" | "discord" | "spotify";
export const WIN: Record<WinId, { x: number; y: number; w: number; h: number }> = {
  chrome: { x: 668, y: 62, w: 690, h: 520 },
  vscode: { x: 118, y: 104, w: 870, h: 620 },
  discord: { x: 1004, y: 372, w: 404, h: 486 },
  spotify: { x: 352, y: 92, w: 840, h: 600 },
};

/** Where the Spotify window opens from: its dock icon. */
export const SPOTIFY_SLOT = DOCK_APPS.desktop.indexOf("spotify");

/* ---------- The loop ---------- */

export type IslandMoment = "code" | "music" | "toNight" | "night" | "toDesk";

/** Island widths per moment, fixed so a change never measures text. */
export const ISLAND_W: Record<IslandMoment, number> = {
  code: 318,
  music: 296,
  toNight: 196,
  night: 196,
  toDesk: 236,
};

export type Step = {
  at: number;
  scene: DeskScene;
  island: IslandMoment;
  front: WinId;
  spotify: boolean;
  /** Cursor target and how long it takes to glide there. */
  cursor: [number, number];
  glide: number;
  /** Dock app under the cursor, or -1. */
  hover: number;
  /** A click lands on this step. */
  click?: boolean;
  /** The cursor rests on Spotify's close button (it turns red). */
  hot?: boolean;
  /** Line under the frame. */
  caption: number;
};

const REST: [number, number] = [742, 436];
const ICON_AT = appCenter(SPOTIFY_SLOT);
const IN_SPOTIFY: [number, number] = [852, 424];
/** Spotify's close button: top right of its window. */
const CLOSE_AT: [number, number] = [WIN.spotify.x + WIN.spotify.w - 23, WIN.spotify.y + 16];

const base: Omit<Step, "at"> = {
  scene: "desktop",
  island: "code",
  front: "vscode",
  spotify: false,
  cursor: REST,
  glide: 0.9,
  hover: -1,
  caption: 0,
};

export const STEPS: Step[] = [
  { ...base, at: 0 },
  { ...base, at: 1.0, cursor: [ICON_AT[0], ICON_AT[1] - 2], glide: 1.15 },
  { ...base, at: 1.95, cursor: [ICON_AT[0], ICON_AT[1] - 2], glide: 0.2, hover: SPOTIFY_SLOT },
  { ...base, at: 2.5, cursor: [ICON_AT[0], ICON_AT[1] - 2], glide: 0.2, hover: SPOTIFY_SLOT, click: true, spotify: true, front: "spotify" },
  { ...base, at: 3.3, cursor: IN_SPOTIFY, glide: 1.0, spotify: true, front: "spotify", island: "music", caption: 1 },
  { ...base, at: 6.4, cursor: IN_SPOTIFY, spotify: true, front: "spotify", island: "toNight", caption: 2 },
  { ...base, at: 6.75, cursor: IN_SPOTIFY, spotify: true, front: "spotify", island: "toNight", scene: "night", caption: 2 },
  { ...base, at: 8.1, cursor: IN_SPOTIFY, spotify: true, front: "spotify", island: "night", scene: "night", caption: 2 },
  { ...base, at: 10.7, cursor: CLOSE_AT, glide: 1.1, spotify: true, front: "spotify", island: "night", scene: "night", caption: 3 },
  { ...base, at: 11.75, cursor: CLOSE_AT, glide: 0.1, spotify: true, front: "spotify", island: "night", scene: "night", caption: 3, hot: true },
  { ...base, at: 12.1, cursor: CLOSE_AT, glide: 0.1, click: true, island: "night", scene: "night", caption: 3 },
  { ...base, at: 12.8, cursor: CLOSE_AT, island: "toDesk", scene: "night", caption: 3 },
  { ...base, at: 13.15, cursor: CLOSE_AT, island: "toDesk", caption: 3 },
  { ...base, at: 14.5, cursor: REST, glide: 1.2, caption: 3 },
];
export const TOTAL = 17;

/** The still frame for reduced motion: Spotify open, the Island on the song. */
export const STILL = 4;

export const CAPTIONS = [
  "Open Spotify from the dock.",
  "The Island picks up the song.",
  "Alt + 5 turns the whole desk to Night, and notifications wait until 07:00.",
  "Close the window, Alt + 0, and you're back on your desktop.",
];

export function stepAt(t: number) {
  let i = 0;
  for (let k = 0; k < STEPS.length; k++) if (STEPS[k].at <= t) i = k;
  return i;
}
