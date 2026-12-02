/**
 * The tour's script: geometry of the simulated 1280 x 800 desktop and one
 * deterministic timeline per chapter. Everything on screen is a pure function
 * of (chapter, seconds into the chapter): discrete state comes from `frameAt`,
 * moving things (cursor, drag, resize, key presses) from the helpers below.
 */

import { WIDGET_WIDTH } from "@/components/hero/widgets";
import type { AppId, GlassStyle, SceneId, WidgetId } from "@/lib/scenes";

export const VW = 1280;
export const VH = 800;

/* ---------- Dock geometry ---------- */

export const ICON = 44;
const GAP = 6;
const PAD = 10;
/** Distance from the screen edge to the dock. */
const MARGIN = 16;
const EDIT_W = 72;
export const BAR = ICON + PAD * 2;
/** The left dock shows this many apps and widgets; the rest go into "+N". */
const SIDE_APPS = 6;
const SIDE_WIDGETS = 2;

export type Edge = "bottom" | "left";

export type DockItem =
  | { key: string; k: "start" }
  | { key: string; k: "sep" }
  | { key: string; k: "app"; app: AppId }
  | { key: string; k: "widget"; widget: WidgetId }
  | { key: string; k: "more"; n: number }
  | { key: string; k: "edit" };

export type Box = { x: number; y: number; w: number; h: number; hidden?: boolean };
export type DockLayout = { items: DockItem[]; boxes: Record<string, Box>; bg: Box };

/** Dock contents in order. Apps and widgets keep their slot keys, so a Scene swaps them in place. */
export function dockItems(f: Frame): DockItem[] {
  return [
    { key: "start", k: "start" },
    { key: "sep1", k: "sep" },
    ...f.apps.map((app, i) => ({ key: `a${i}`, k: "app" as const, app })),
    ...f.widgets.map((widget, i) => ({ key: `w${i}`, k: "widget" as const, widget })),
    { key: "more", k: "more", n: f.more },
    { key: "sep2", k: "sep" },
    { key: "edit", k: "edit" },
  ];
}

function size(it: DockItem, edge: Edge): [number, number] {
  if (it.k === "sep") return edge === "bottom" ? [1, 28] : [28, 1];
  if (edge === "bottom" && it.k === "widget") return [WIDGET_WIDTH[it.widget], ICON];
  if (edge === "bottom" && it.k === "edit") return [EDIT_W, ICON];
  return [ICON, ICON];
}

export function layoutDock(f: Frame): DockLayout {
  const items = dockItems(f);
  const edge = f.edge;
  // The side dock hides what doesn't fit and counts it in "+N".
  const hide = new Set<string>();
  if (edge === "left") {
    items.forEach((it) => {
      if (it.k === "app" && Number(it.key.slice(1)) >= SIDE_APPS) hide.add(it.key);
      if (it.k === "widget" && Number(it.key.slice(1)) >= SIDE_WIDGETS) hide.add(it.key);
    });
    const more = items.find((i) => i.k === "more");
    if (more && more.k === "more") more.n += hide.size;
  }
  const shown = items.filter((i) => !hide.has(i.key));
  const sizes = shown.map((i) => size(i, edge));
  const along = sizes.reduce((s, [w, h]) => s + (edge === "bottom" ? w : h), 0) + GAP * (shown.length - 1) + PAD * 2;
  const boxes: Record<string, Box> = {};
  let bg: Box;
  if (edge === "bottom") {
    bg = { x: Math.round(VW / 2 - along / 2), y: VH - MARGIN - BAR, w: along, h: BAR };
    let x = bg.x + PAD;
    shown.forEach((it, i) => {
      const [w, h] = sizes[i];
      boxes[it.key] = { x, y: bg.y + (BAR - h) / 2, w, h };
      x += w + GAP;
    });
  } else {
    bg = { x: MARGIN, y: Math.round(VH / 2 + 12 - along / 2), w: BAR, h: along };
    let y = bg.y + PAD;
    shown.forEach((it, i) => {
      const [w, h] = sizes[i];
      boxes[it.key] = { x: bg.x + (BAR - w) / 2, y, w, h };
      y += h + GAP;
    });
  }
  // Hidden items fold into the "+N" chip.
  const m = boxes.more;
  hide.forEach((k) => (boxes[k] = { ...m, hidden: true }));
  return { items, boxes, bg };
}

export function center(b: Box): [number, number] {
  return [b.x + b.w / 2, b.y + b.h / 2];
}

/* ---------- Magnification (bottom dock only) ---------- */

const MAG_MAX = 0.5;
const MAG_R = 80;

export type Mag = { dx: Record<string, number>; s: Record<string, number>; bg: number };
export const NO_MAG: Mag = { dx: {}, s: {}, bg: 1 };

/** Icons grow under the cursor and push their neighbours out, like a real dock. */
export function magnify(l: DockLayout, x: number, amount: number): Mag {
  if (amount < 0.001) return NO_MAG;
  const dx: Record<string, number> = {};
  const s: Record<string, number> = {};
  const extra: number[] = [];
  const keys: string[] = [];
  for (const it of l.items) {
    const b = l.boxes[it.key];
    if (b.hidden) continue;
    const grows = it.k === "app" || it.k === "start";
    const d = (b.x + b.w / 2 - x) / MAG_R;
    const sc = grows ? 1 + MAG_MAX * amount * Math.exp(-d * d) : 1;
    s[it.key] = sc;
    extra.push(b.w * (sc - 1));
    keys.push(it.key);
  }
  const total = extra.reduce((a, b) => a + b, 0);
  let acc = 0;
  keys.forEach((k, i) => {
    dx[k] = acc + extra[i] / 2 - total / 2;
    acc += extra[i];
  });
  return { dx, s, bg: (l.bg.w + total) / l.bg.w };
}

/** True while the cursor is over the bottom dock. */
export function overDock(l: DockLayout, x: number, y: number) {
  const b = l.bg;
  return x > b.x - 8 && x < b.x + b.w + 8 && y > b.y - 12 && y < b.y + b.h + 8;
}

/* ---------- Other on-screen furniture ---------- */

/** The Edit tray, in desktop pixels. */
export const TRAY = { x: 260, y: 412, w: 760, h: 288 };
export const TRAY_APPS: AppId[] = ["chrome", "spotify", "discord", "obsidian", "firefox", "twitch", "netflix", "terminal"];
export const TRAY_WIDGETS: WidgetId[] = ["clock", "weather", "nowplaying", "calendar", "system", "pomodoro"];
export const TRAY_APP_TILE = { x: 20, y: 96, w: 54, h: 66, gap: 7.5 };
export const TRAY_WIDGET_TILE = { x: 20, y: 196, w: 75, h: 66, gap: 6 };
export const TRAY_SEG = { x: 532, y: 96, w: 66, h: 32 };
export const TRAY_DONE = { x: TRAY.w - 20 - 80, y: 20, w: 80, h: 36 };
export const EDGES: { id: Edge | "right"; label: string }[] = [
  { id: "bottom", label: "Bottom" },
  { id: "left", label: "Left" },
  { id: "right", label: "Right" },
];

export function trayAppBox(app: AppId): Box {
  const i = TRAY_APPS.indexOf(app);
  const t = TRAY_APP_TILE;
  return { x: TRAY.x + t.x + i * (t.w + t.gap), y: TRAY.y + t.y, w: t.w, h: t.h };
}
export function trayWidgetBox(w: WidgetId): Box {
  const i = TRAY_WIDGETS.indexOf(w);
  const t = TRAY_WIDGET_TILE;
  return { x: TRAY.x + t.x + i * (t.w + t.gap), y: TRAY.y + t.y, w: t.w, h: t.h };
}
export function traySegBox(i: number): Box {
  return { x: TRAY.x + TRAY_SEG.x + 2 + i * TRAY_SEG.w, y: TRAY.y + TRAY_SEG.y + 2, w: TRAY_SEG.w, h: TRAY_SEG.h };
}

/** The glass picker on the desktop, top right. */
export const PICKER_ORDER: GlassStyle[] = ["clear", "prism", "frost", "solid"];
export const PICKER = { label: 80, btn: 60, h: 40, pad: 4 };
export const PICKER_W = PICKER.pad * 2 + PICKER.label + 9 + PICKER.btn * 4;
export const PICKER_X = VW - 24 - PICKER_W;
export const PICKER_Y = 76;
export function pickerBtn(g: GlassStyle): [number, number] {
  const i = PICKER_ORDER.indexOf(g);
  return [PICKER_X + PICKER.pad + PICKER.label + 9 + i * PICKER.btn + PICKER.btn / 2, PICKER_Y + PICKER.h / 2];
}

/** Where the widget lands on the desktop in the Widgets chapter (top left of the widget). */
export const OVERLAY_AT: [number, number] = [872, 214];
export const WSIZE = { S: { w: 176, h: 88 }, M: { w: 352, h: 176 } };

/** The window behind everything. */
export const WINDOW = { x: 196, y: 92, w: 600, h: 640 };

/* ---------- Discrete state ---------- */

export type Frame = {
  scene: SceneId;
  island: SceneId;
  glass: GlassStyle;
  apps: AppId[];
  widgets: WidgetId[];
  more: number;
  edge: Edge;
  editing: boolean;
  /** A dock widget opened above the dock. */
  popover: WidgetId | null;
  /** A widget being dragged off the dock. */
  drag: WidgetId | null;
  /** A widget on the desktop. */
  overlay: { id: WidgetId; size: "S" | "M" } | null;
  /** The desktop widget shows its resize handle. */
  selected: boolean;
  /** Alt + digit on screen. */
  keys: { digit: number; name: string } | null;
  picker: boolean;
  /** Tray tiles marked as just added. */
  added: (AppId | WidgetId)[];
};

/** The dock per Scene: 8 apps and 2 widgets, plus 3 more in "+N". */
export const SCENE_DOCK: Record<SceneId, { apps: AppId[]; widgets: WidgetId[] }> = {
  desktop: { apps: ["chrome", "vscode", "notion", "spotify", "discord", "steam", "figma", "obs"], widgets: ["nowplaying", "weather"] },
  focus: { apps: ["chrome", "vscode", "notion", "obsidian", "spotify", "firefox", "figma", "discord"], widgets: ["pomodoro", "calendar"] },
  game: { apps: ["steam", "epic", "xbox", "discord", "spotify", "chrome", "obs", "twitch"], widgets: ["system", "nowplaying"] },
  stream: { apps: ["obs", "twitch", "youtube", "discord", "chrome", "spotify", "steam", "figma"], widgets: ["system", "clock"] },
  chill: { apps: ["spotify", "netflix", "ytmusic", "chrome", "figma", "youtube", "discord", "obsidian"], widgets: ["nowplaying", "weather"] },
  night: { apps: ["firefox", "obsidian", "notion", "spotify", "netflix", "chrome", "discord", "ytmusic"], widgets: ["clock", "weather"] },
  code: { apps: ["vscode", "terminal", "chrome", "notion", "spotify", "figma", "discord", "firefox"], widgets: ["system", "clock"] },
  create: { apps: ["figma", "pinwall", "chrome", "spotify", "notion", "discord", "obs", "firefox"], widgets: ["nowplaying", "pomodoro"] },
};

function sceneFrame(scene: SceneId, extra: Partial<Frame> = {}): Frame {
  return {
    scene,
    island: scene,
    glass: "clear",
    ...SCENE_DOCK[scene],
    more: 3,
    edge: "bottom",
    editing: false,
    popover: null,
    drag: null,
    overlay: null,
    selected: false,
    keys: null,
    picker: false,
    added: [],
    ...extra,
  };
}

/* ---------- Chapters ---------- */

type Ease = "glide" | "sweep" | "drag";
/** Cursor keyframe: time, x, y, and how it gets there from the previous one. */
type Key = [number, number, number, Ease?];

export type Chapter = {
  title: string;
  caption: string;
  duration: number;
  initial: Frame;
  events: [number, Partial<Frame>][];
  cursor: Key[];
  clicks: number[];
  /** Mouse button held: [from, to]. */
  holds: [number, number][];
  /** A widget follows the cursor, held at this point. */
  drag?: { from: number; to: number; grab: [number, number]; w: number; h: number };
  /** The widget's corner follows the cursor. */
  resize?: { from: number; to: number };
  /** Key press times for the key caps. */
  presses?: number[];
  /** Frames after each event, precomputed. */
  frames: Frame[];
  times: number[];
};

function chapter(c: Omit<Chapter, "frames" | "times">): Chapter {
  const frames = [c.initial];
  for (const [, patch] of c.events) frames.push({ ...frames[frames.length - 1], ...patch });
  return { ...c, frames, times: c.events.map(([t]) => t) };
}

/* 1. The dock */
const F1 = sceneFrame("desktop");
const L1 = layoutDock(F1);
const c1 = (k: string) => center(L1.boxes[k]);
const npX = c1("w0")[0];
const DOCK_Y = c1("a0")[1];

const CH_DOCK = chapter({
  title: "Dock",
  caption: "Glide along the dock and it grows under the cursor. Click a widget and it opens above the dock.",
  duration: 7.6,
  initial: F1,
  events: [
    [5.05, { popover: "nowplaying" }],
    [5.35, { island: "chill" }],
  ],
  cursor: [
    [0, 1010, 440],
    [1.1, c1("start")[0] + 4, DOCK_Y, "glide"],
    [3.9, c1("a7")[0], DOCK_Y, "sweep"],
    [4.7, npX, DOCK_Y, "glide"],
    [5.5, npX, DOCK_Y],
    [6.3, npX + 70, VH - 16 - BAR - 70, "glide"],
  ],
  clicks: [5.0],
  holds: [],
});

/* 2. Widgets: drag one off the dock, then resize it */
const F2 = sceneFrame("desktop");
const L2 = layoutDock(F2);
const weather = center(L2.boxes.w1);
const ww = WIDGET_WIDTH.weather;
const drop: [number, number] = [OVERLAY_AT[0] + WSIZE.S.w / 2, OVERLAY_AT[1] + WSIZE.S.h / 2];
const cornerS: [number, number] = [OVERLAY_AT[0] + WSIZE.S.w, OVERLAY_AT[1] + WSIZE.S.h];
const cornerM: [number, number] = [OVERLAY_AT[0] + WSIZE.M.w, OVERLAY_AT[1] + WSIZE.M.h];

const CH_WIDGETS = chapter({
  title: "Widgets",
  caption: "Drag a widget off the dock and it stays on the desktop. Pull its corner to make it bigger.",
  duration: 8.4,
  initial: F2,
  events: [
    [1.35, { drag: "weather", widgets: ["nowplaying"] }],
    [3.15, { drag: null, overlay: { id: "weather", size: "S" } }],
    [3.5, { selected: true }],
    [5.25, { overlay: { id: "weather", size: "M" } }],
    [6.6, { selected: false }],
  ],
  cursor: [
    [0, 980, 470],
    [1.0, weather[0], weather[1], "glide"],
    [1.35, weather[0], weather[1]],
    [3.1, drop[0], drop[1], "drag"],
    [3.4, drop[0], drop[1]],
    [4.2, cornerS[0], cornerS[1], "glide"],
    [4.4, cornerS[0], cornerS[1]],
    [6.0, cornerM[0], cornerM[1], "drag"],
    [6.3, cornerM[0], cornerM[1]],
    [7.2, 760, 560, "glide"],
  ],
  clicks: [1.35, 4.4],
  holds: [
    [1.35, 3.1],
    [4.4, 6.0],
  ],
  drag: { from: 1.35, to: 3.15, grab: [ww / 2, ICON / 2], w: ww, h: ICON },
  resize: { from: 4.4, to: 6.0 },
});

/* 3. Scenes: Alt + 1, 2, 4, 6 */
const sceneSwap = (scene: SceneId, digit: number, name: string): Partial<Frame> => ({
  scene,
  island: scene,
  ...SCENE_DOCK[scene],
  keys: { digit, name },
});
const PRESSES = [0.7, 2.7, 4.7, 6.7];

const CH_SCENES = chapter({
  title: "Scenes",
  caption: "Alt and a number switch the whole desk: wallpaper, dock, glass tint and the Island.",
  duration: 8.8,
  initial: sceneFrame("desktop"),
  events: [
    [PRESSES[0], sceneSwap("focus", 1, "Focus")],
    [PRESSES[1], sceneSwap("game", 2, "Game")],
    [PRESSES[2], sceneSwap("chill", 4, "Chill")],
    [PRESSES[3], sceneSwap("code", 6, "Code")],
  ],
  cursor: [[0, 1060, 520]],
  clicks: [],
  holds: [],
  presses: PRESSES,
});

/* 4. Glass */
const GLASS_CLICKS = [0.95, 2.4, 3.85, 5.3];

const CH_GLASS = chapter({
  title: "Glass",
  caption: "Clear, Prism, Frost or Solid. The dock and the Island change material together.",
  duration: 7.2,
  initial: sceneFrame("create", { glass: "frost", picker: true }),
  events: PICKER_ORDER.map((g, i) => [GLASS_CLICKS[i] + 0.05, { glass: g }] as [number, Partial<Frame>]),
  cursor: [
    [0, 900, 420],
    [0.85, ...pickerBtn("clear"), "glide"],
    [1.3, ...pickerBtn("clear")],
    [2.3, ...pickerBtn("prism"), "glide"],
    [2.75, ...pickerBtn("prism")],
    [3.75, ...pickerBtn("frost"), "glide"],
    [4.2, ...pickerBtn("frost")],
    [5.2, ...pickerBtn("solid"), "glide"],
    [5.7, ...pickerBtn("solid")],
    [6.5, 1010, 330, "glide"],
  ],
  clicks: GLASS_CLICKS,
  holds: [],
});

/* 5. Build your dock */
const F5 = sceneFrame("desktop");
const L5 = layoutDock(F5);
const edit = center(L5.boxes.edit);
const addApp = center(trayAppBox("obsidian"));
const addWidget = center(trayWidgetBox("pomodoro"));
const left = center(traySegBox(1));
const done: [number, number] = [TRAY.x + TRAY_DONE.x + TRAY_DONE.w / 2, TRAY.y + TRAY_DONE.y + TRAY_DONE.h / 2];

const CH_BUILD = chapter({
  title: "Build your dock",
  caption: "Press Edit, click apps and widgets to add them, pick an edge, then Done.",
  duration: 9.4,
  initial: F5,
  events: [
    [1.15, { editing: true }],
    [2.45, { apps: [...F5.apps, "obsidian"], added: ["obsidian"] }],
    [3.75, { widgets: [...F5.widgets, "pomodoro"], added: ["obsidian", "pomodoro"] }],
    [5.05, { edge: "left" }],
    [6.75, { editing: false }],
  ],
  cursor: [
    [0, 980, 440],
    [1.0, edit[0], edit[1], "glide"],
    [1.3, edit[0], edit[1]],
    [2.3, addApp[0], addApp[1] - 6, "glide"],
    [2.6, addApp[0], addApp[1] - 6],
    [3.6, addWidget[0], addWidget[1] - 6, "glide"],
    [3.9, addWidget[0], addWidget[1] - 6],
    [4.9, left[0], left[1], "glide"],
    [5.6, left[0], left[1]],
    [6.6, done[0], done[1], "glide"],
    [6.95, done[0], done[1]],
    [7.9, 700, 300, "glide"],
  ],
  clicks: [1.1, 2.4, 3.7, 5.0, 6.7],
  holds: [],
});

export const CHAPTERS: Chapter[] = [CH_DOCK, CH_WIDGETS, CH_SCENES, CH_GLASS, CH_BUILD];
export const TOTAL = CHAPTERS.reduce((s, c) => s + c.duration, 0);

/* ---------- Pure functions of time ---------- */

export function stepAt(ch: Chapter, t: number) {
  let i = 0;
  while (i < ch.times.length && ch.times[i] <= t) i++;
  return i;
}

const easeInOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
/** Steady pace in the middle, soft at both ends: for sweeping along the dock. */
const easeSweep = (p: number) => p - (Math.sin(2 * Math.PI * p) / (2 * Math.PI)) * 0.6;
/** A hand dragging something: quick start, careful landing. */
const easeDrag = (p: number) => 1 - Math.pow(1 - p, 2.4);

/** Cursor position. With `jump`, it snaps to each point when the glide would have arrived. */
export function cursorAt(ch: Chapter, t: number, jump: boolean): [number, number] {
  const k = ch.cursor;
  if (t <= k[0][0]) return [k[0][1], k[0][2]];
  for (let i = 1; i < k.length; i++) {
    const [t1, x1, y1, ease] = k[i];
    if (t < t1) {
      const [t0, x0, y0] = k[i - 1];
      if (jump) return [x0, y0];
      const p = (t - t0) / (t1 - t0);
      const e = ease === "sweep" ? easeSweep(p) : ease === "drag" ? easeDrag(p) : easeInOut(p);
      return [x0 + (x1 - x0) * e, y0 + (y1 - y0) * e];
    }
  }
  const last = k[k.length - 1];
  return [last[1], last[2]];
}

/** Click ring: 0..1 through the 0.45s after the latest click, or -1. */
export function ringAt(ch: Chapter, t: number): number {
  for (let i = ch.clicks.length - 1; i >= 0; i--) {
    const d = t - ch.clicks[i];
    if (d >= 0) return d < 0.45 ? d / 0.45 : -1;
  }
  return -1;
}

/** Whether the mouse button is down (the cursor shrinks a touch). */
export function pressedAt(ch: Chapter, t: number): boolean {
  if (ch.holds.some(([a, b]) => t >= a && t <= b)) return true;
  return ch.clicks.some((c) => t >= c - 0.04 && t <= c + 0.12);
}

/** Key cap travel, 0..1, for the latest key press. */
export function keyPressAt(ch: Chapter, t: number): number {
  for (const p of ch.presses ?? []) {
    const d = t - p;
    if (d >= -0.08 && d < 0.22) return Math.sin(((d + 0.08) / 0.3) * Math.PI);
  }
  return 0;
}

/** The desktop widget's size while it's being resized (its top left stays put). */
export function overlaySizeAt(ch: Chapter, t: number, jump: boolean): [number, number] {
  const r = ch.resize;
  if (!r || t < r.from) return [WSIZE.S.w, WSIZE.S.h];
  if (t >= r.to) return [WSIZE.M.w, WSIZE.M.h];
  const [x, y] = cursorAt(ch, t, jump);
  return [Math.max(WSIZE.S.w, x - OVERLAY_AT[0]), Math.max(WSIZE.S.h, y - OVERLAY_AT[1])];
}
