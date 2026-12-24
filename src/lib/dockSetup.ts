"use client";

import { DOCK_BARS } from "./heroMetrics";
import { useSyncExternalStore } from "react";
import { ALL_SCENES, GLASS_STYLES, SCENE_BY_ID, type AppId, type GlassStyle, type SceneId, type WidgetId } from "./scenes";

/**
 * "Build your dock": what's in the dock, where it sits, and widgets on the
 * desktop. Each scene keeps its own layout. Saved in localStorage and
 * shareable as a short setup code.
 */

export type DockItem = { k: "app"; id: AppId } | { k: "widget"; id: WidgetId };
export type OverlaySize = "S" | "M" | "L";
export type Overlay = { uid: string; id: WidgetId; x: number; y: number; size: OverlaySize };
export type Edge = "bottom" | "top" | "left" | "right";
export type DockSize = "S" | "M" | "L";
/** Round 16 (Figma 475:30120): the full-width dock, or the short pill (top and bottom edges only). */
export type DockShape = "full" | "pill";
/** Round 16: the battery tile's look (Figma Dock tile/Battery, Style). */
export type BatteryStyle = "liquid" | "ring" | "dots";
export type Layout = { items: DockItem[]; overlays: Overlay[] };

type Setup = {
  layouts: Partial<Record<SceneId, Layout>>;
  edge: Edge;
  size: DockSize;
  shape: DockShape;
  battery: BatteryStyle;
};

/** Every app and widget the tray offers. Order matters: it's the code alphabet. */
export const TRAY_APPS: AppId[] = [
  "chrome",
  "firefox",
  "vscode",
  "notion",
  "obsidian",
  "figma",
  "spotify",
  "ytmusic",
  "youtube",
  "netflix",
  "discord",
  "twitch",
  "obs",
  "steam",
  "epic",
  "xbox",
  // Added after launch of the codes: appended so older codes still decode.
  "terminal",
  "pinwall",
];
// Round 13: Game's and Stream's dock widgets, appended so older setup codes still decode.
export const TRAY_WIDGETS: WidgetId[] = ["clock", "weather", "nowplaying", "calendar", "system", "pomodoro", "fps", "gputemp", "livetimer", "viewers"];
/**
 * Round 42 (owner): no FPS tile anywhere (the FPS counter is coming soon). It stays in
 * TRAY_WIDGETS so setup codes keep their indices, but the tray never offers it and a
 * saved dock or a code drops it. 2026-12-22 (owner): Viewer count is coming soon, so its tile
 * goes the same way.
 */
export const RETIRED_WIDGETS: WidgetId[] = ["fps", "viewers"];
export const OFFERED_WIDGETS: WidgetId[] = TRAY_WIDGETS.filter((w) => !RETIRED_WIDGETS.includes(w));
const live = (l: Layout): Layout => ({
  items: l.items.filter((i) => !(i.k === "widget" && RETIRED_WIDGETS.includes(i.id))),
  overlays: l.overlays.filter((o) => !RETIRED_WIDGETS.includes(o.id)),
});

/**
 * Round 15 (Figma 392:21335): M is the Figma dock: 44px slots with 26px icons,
 * 6px apart, 9px in from the top and bottom of a 62px bar; an icon under the
 * cursor grows 1.35 times (max). S and L keep the same proportions.
 */
export const DOCK_SIZES: Record<DockSize, { icon: number; max: number; bar: number; pad: number; zoom: number }> = {
  // Round 17c (owner): the app's final bar heights, S 48, M 62, L 76. The icon, its
  // magnified size, the padding and the zoom of the chips and the tray scale with the bar
  // from M (44 / 59 / 9 / 1 at 62): x 48/62 for S, x 76/62 for L.
  S: { icon: 34, max: 46, bar: DOCK_BARS.S, pad: 7, zoom: 0.77 },
  M: { icon: 44, max: 59, bar: DOCK_BARS.M, pad: 9, zoom: 1 },
  L: { icon: 54, max: 72, bar: DOCK_BARS.L, pad: 11, zoom: 1.23 },
};

const KEY = "kaleo-dock-setup-v1";
/** Widgets the dock holds at once (the tray offers more than fit). */
export const MAX_WIDGETS_IN_DOCK = 8;

/** Everyday apps that fill each Scene's default dock up to six. */
const EVERYDAY: AppId[] = ["chrome", "vscode", "spotify", "notion", "discord", "figma", "obsidian", "steam", "firefox"];
const DEFAULT_APPS = 6;
/** Live widgets that fill each Scene's default dock up to five, after the Scene's own. */
// Round 14: no clock widget by default: the taskbar clock is in the status cluster (Figma dock).
const EVERYDAY_WIDGETS: WidgetId[] = ["weather", "nowplaying", "calendar", "pomodoro"];
const DEFAULT_WIDGETS = 5;
const DESKTOP_APPS: AppId[] = ["chrome", "vscode", "spotify", "discord", "figma", "notion", "obsidian", "steam"];
const DESKTOP_WIDGETS: WidgetId[] = ["pomodoro", "calendar", "nowplaying", "weather", "system", "github", "todos", "network"];
/**
 * Where each widget sits in a default dock, left to right: the work chips
 * (focus timer, system, next event), then music and weather, and the clock
 * last, beside the quick settings, as on a Windows taskbar.
 */
const WIDGET_ORDER: WidgetId[] = ["pomodoro", "fps", "gputemp", "livetimer", "viewers", "system", "calendar", "nowplaying", "weather", "clock"];

/**
 * A wide default dock (owner, round 9, B6): the Scene's own apps, filled up
 * to six with everyday ones, then five live widgets (the Scene's own, then
 * everyday ones). A saved dock is kept as it is: only the default changed, and
 * the stored format did not, so nothing in localStorage needs migrating.
 * Narrower screens scroll the apps.
 */
export function defaultLayout(scene: SceneId): Layout {
  const s = SCENE_BY_ID[scene];
  // Round 14: the Desktop dock is the Figma hero's: six apps, then the focus timer,
  // now playing and the weather (the clock lives in the status cluster).
  // Round 15: the Desktop dock is the Figma 1920 dock (392:21241): eight apps and
  // eight widgets; narrower screens drop them in the table's order (Dock.tsx).
  if (scene === "desktop")
    return { items: [...DESKTOP_APPS.map((id) => ({ k: "app" as const, id })), ...DESKTOP_WIDGETS.map((id) => ({ k: "widget" as const, id }))], overlays: [] };
  const apps = [...s.apps, ...EVERYDAY.filter((a) => !s.apps.includes(a))].slice(0, Math.max(DEFAULT_APPS, s.apps.length));
  // Launch check (owner: Scene lines match their desktops): the Scene's own widgets first, then
  // the everyday fill, each in the dock's order. A narrower dock drops widgets from the end, so it
  // drops the fill before the Scene's own (at 1440, Chill kept the focus timer and lost its weather).
  const byOrder = (a: WidgetId, b: WidgetId) => WIDGET_ORDER.indexOf(a) - WIDGET_ORDER.indexOf(b);
  const widgets = [...[...s.widgets].sort(byOrder), ...EVERYDAY_WIDGETS.filter((w) => !s.widgets.includes(w)).sort(byOrder)].slice(
    0,
    Math.max(DEFAULT_WIDGETS, s.widgets.length),
  );
  return {
    items: [...apps.map((id) => ({ k: "app" as const, id })), ...widgets.map((id) => ({ k: "widget" as const, id }))],
    overlays: [],
  };
}

let setup: Setup = { layouts: {}, edge: "bottom", size: "M", shape: "full", battery: "liquid" };
let loaded = false;
const listeners = new Set<() => void>();

/** Writes the setup to localStorage. Done in edit mode calls it too. */
export function saveSetup() {
  // Never write before the saved setup has been read, or it would be overwritten.
  if (!loaded) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(setup));
  } catch {
    // Private mode or blocked storage: the setup still works for this visit.
  }
}

function emit() {
  listeners.forEach((fn) => fn());
  saveSetup();
}

function update(fn: (s: Setup) => Setup) {
  // A change before the dock has mounted builds on the saved setup, not the default.
  loadSetup();
  setup = fn(setup);
  emit();
}

/** Whether the saved setup has been read (first paint: Hero.tsx shows a held-back dock then). */
export const setupLoaded = () => loaded;

/** Loads the saved setup once, on the client. */
export function loadSetup() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as Setup;
      if (s && typeof s === "object" && s.layouts)
        setup = {
          layouts: s.layouts,
          edge: EDGES.includes(s.edge) ? s.edge : "bottom",
          size: s.size ?? "M",
          shape: s.shape === "pill" ? "pill" : "full",
          battery: s.battery === "ring" || s.battery === "dots" ? s.battery : "liquid",
        };
      listeners.forEach((fn) => fn());
    }
  } catch {
    // ignore a broken or blocked store
  }
}

const SERVER: Setup = { layouts: {}, edge: "bottom", size: "M", shape: "full", battery: "liquid" };

export function useSetup(): Setup {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => setup,
    () => SERVER,
  );
}

/** The current setup, for event handlers. */
export function getSetup(): Setup {
  return setup;
}

export function layoutOf(s: Setup, scene: SceneId): Layout {
  const l = s.layouts[scene];
  return l ? live(l) : defaultLayout(scene);
}

function withLayout(scene: SceneId, fn: (l: Layout) => Layout) {
  update((s) => ({ ...s, layouts: { ...s.layouts, [scene]: fn(layoutOf(s, scene)) } }));
}

export const dock = {
  /** Adds an item; returns why it could not, if it could not. */
  insert(scene: SceneId, item: DockItem, at?: number): "ok" | "duplicate" | "full" {
    const l0 = layoutOf(setup, scene);
    if (l0.items.some((x) => x.k === item.k && x.id === item.id)) return "duplicate";
    if (item.k === "widget" && l0.items.filter((x) => x.k === "widget").length >= MAX_WIDGETS_IN_DOCK) return "full";
    withLayout(scene, (l) => {
      if (l.items.some((x) => x.k === item.k && x.id === item.id)) return l;
      if (item.k === "widget" && l.items.filter((x) => x.k === "widget").length >= MAX_WIDGETS_IN_DOCK) return l;
      const items = [...l.items];
      items.splice(at ?? items.length, 0, item);
      return { ...l, items };
    });
    return "ok";
  },
  remove(scene: SceneId, index: number) {
    withLayout(scene, (l) => ({ ...l, items: l.items.filter((_, i) => i !== index) }));
  },
  move(scene: SceneId, from: number, to: number) {
    withLayout(scene, (l) => {
      const items = [...l.items];
      const [x] = items.splice(from, 1);
      if (!x) return l;
      items.splice(Math.max(0, Math.min(to, items.length)), 0, x);
      return { ...l, items };
    });
  },
  addOverlay(scene: SceneId, id: WidgetId, x: number, y: number, size: OverlaySize = "M") {
    const uid = Math.random().toString(36).slice(2, 8);
    withLayout(scene, (l) => ({ ...l, overlays: [...l.overlays, { uid, id, x: snap(x), y: snap(y), size }] }));
    return uid;
  },
  moveOverlay(scene: SceneId, uid: string, x: number, y: number) {
    withLayout(scene, (l) => ({ ...l, overlays: l.overlays.map((o) => (o.uid === uid ? { ...o, x: snap(x), y: snap(y) } : o)) }));
  },
  resizeOverlay(scene: SceneId, uid: string, size: OverlaySize) {
    withLayout(scene, (l) => ({ ...l, overlays: l.overlays.map((o) => (o.uid === uid ? { ...o, size } : o)) }));
  },
  removeOverlay(scene: SceneId, uid: string) {
    withLayout(scene, (l) => ({ ...l, overlays: l.overlays.filter((o) => o.uid !== uid) }));
  },
  setEdge(edge: Edge) {
    update((s) => ({ ...s, edge }));
  },
  setSize(size: DockSize) {
    update((s) => ({ ...s, size }));
  },
  setShape(shape: DockShape) {
    update((s) => ({ ...s, shape }));
  },
  setBattery(battery: BatteryStyle) {
    update((s) => ({ ...s, battery }));
  },
  reset(scene: SceneId) {
    update((s) => {
      const layouts = { ...s.layouts };
      delete layouts[scene];
      return { ...s, layouts, edge: "bottom", size: "M", shape: "full" };
    });
  },
};

/** Desktop widgets snap to an 8px grid. */
export function snap(v: number) {
  return Math.round(v / 8) * 8;
}

/* ---------- Setup codes ----------
 * KD1-<scene><style><edge><size><items>[.<overlays>]
 * One base-36 character per choice and per dock item; overlays are
 * widget, x/8 (2 chars), y/8 (2 chars), size. Example: KD1-0010abcdgh.
 */

const ALPHA = "0123456789abcdefghijklmnopqrstuvwxyz";
// Round 16: "top" is appended and the pill adds 4 to the edge's digit, so older codes still decode.
const EDGES: Edge[] = ["bottom", "left", "right", "top"];
const SIZES: DockSize[] = ["S", "M", "L"];
const OSIZES: OverlaySize[] = ["S", "M", "L"];
const STYLES: GlassStyle[] = GLASS_STYLES.map((g) => g.id);

function itemCode(i: DockItem) {
  return ALPHA[i.k === "app" ? TRAY_APPS.indexOf(i.id) : 20 + TRAY_WIDGETS.indexOf(i.id)];
}
function two(n: number) {
  const v = Math.max(0, Math.min(1295, Math.round(n / 8)));
  return ALPHA[Math.floor(v / 36)] + ALPHA[v % 36];
}

export function encodeSetup(scene: SceneId, style: GlassStyle, s: Setup): string {
  const l = layoutOf(s, scene);
  const edge = EDGES.indexOf(s.edge) + (s.shape === "pill" && (s.edge === "bottom" || s.edge === "top") ? 4 : 0);
  const head = ALPHA[ALL_SCENES.findIndex((x) => x.id === scene)] + ALPHA[STYLES.indexOf(style)] + ALPHA[edge] + ALPHA[SIZES.indexOf(s.size)];
  const items = l.items.map(itemCode).join("");
  const overlays = l.overlays.map((o) => ALPHA[TRAY_WIDGETS.indexOf(o.id)] + two(o.x) + two(o.y) + ALPHA[OSIZES.indexOf(o.size)]).join("");
  return `KD1-${head}${items}${overlays ? "." + overlays : ""}`;
}

export type Decoded = { scene: SceneId; style: GlassStyle; edge: Edge; shape: DockShape; size: DockSize; layout: Layout };

export function decodeSetup(code: string): Decoded | null {
  const m = /^KD1-([0-9a-z]{4})([0-9a-z]*)(?:\.([0-9a-z]*))?$/.exec(code.trim().toLowerCase().replace(/^kd1-/, "KD1-"));
  if (!m) return null;
  const n = (c: string) => ALPHA.indexOf(c);
  const [sc, st, ed, sz] = m[1].split("").map(n);
  const scene = ALL_SCENES[sc]?.id;
  const style = STYLES[st];
  const edge = EDGES[ed % 4];
  const shape: DockShape = ed >= 4 ? "pill" : "full";
  const size = SIZES[sz];
  if (!scene || !style || !edge || !size || ed > 7) return null;
  const items: DockItem[] = [];
  for (const c of m[2]) {
    const v = n(c);
    if (v < 20 && TRAY_APPS[v]) items.push({ k: "app", id: TRAY_APPS[v] });
    else if (v >= 20 && TRAY_WIDGETS[v - 20]) items.push({ k: "widget", id: TRAY_WIDGETS[v - 20] });
    else return null;
  }
  const overlays: Overlay[] = [];
  const o = m[3] ?? "";
  if (o.length % 6) return null;
  for (let i = 0; i < o.length; i += 6) {
    const id = TRAY_WIDGETS[n(o[i])];
    const x = (n(o[i + 1]) * 36 + n(o[i + 2])) * 8;
    const y = (n(o[i + 3]) * 36 + n(o[i + 4])) * 8;
    const size = OSIZES[n(o[i + 5])];
    if (!id || !size) return null;
    overlays.push({ uid: Math.random().toString(36).slice(2, 8), id, x, y, size });
  }
  return { scene, style, edge, shape, size, layout: live({ items, overlays }) };
}

/** Applies a decoded code. The caller switches scene and style. */
export function applyDecoded(d: Decoded) {
  update((s) => ({ ...s, edge: d.edge, shape: d.shape, size: d.size, layouts: { ...s.layouts, [d.scene]: d.layout } }));
}
