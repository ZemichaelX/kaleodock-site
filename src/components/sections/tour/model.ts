/**
 * The tour's stage state: one small desk whose every change is an action a
 * click (or Alt + a number) makes. The scripted cursor fires the same clicks.
 */

import { INITIAL, reduce as ccReduce, type CCAction, type CCState } from "@/components/sections/control/model";
import type { AppId, SceneId, WidgetId } from "@/lib/scenes";
import { SECTION_WALL } from "@/lib/sectionWalls";

/** Dock widgets in the tour. Music and the timer are the stage's own, so the Island can follow them. */
export type TourWidget = "music" | "timer" | WidgetId;
/** What the Island shows: the Scene's own (idle), the song, the timer, Timer done ("note") or an app launched. */
export type Moment = "idle" | "music" | "timer" | "note" | "app";
export type DockSize = "S" | "M" | "L";
export type GlassStyle = "clear" | "prism" | "frost" | "solid";

export type TourState = {
  scene: SceneId;
  /** Apps the visitor added or removed in edit mode, on top of the Scene's own. */
  addedApps: AppId[];
  removedApps: AppId[];
  widgets: TourWidget[];
  editing: boolean;
  /** A dock widget opened above the dock. */
  popover: TourWidget | null;
  music: boolean;
  /** Tick when the focus timer started. */
  timerFrom: number | null;
  moment: Moment;
  /** What the Island showed before Timer done or an app launch came in. */
  before: Moment;
  /** The Island names the Scene for a moment after a switch. */
  hello: boolean;
  /** The Scene keys on screen (the Scenes chapter). */
  keys: boolean;
  cc: boolean;
  ccs: CCState;
  /** Items added this edit session pop in. */
  fresh: string[];
  /** The app the Island says just launched. */
  app: AppId | null;
  /** The edit tray's Size and Style (round 14). */
  dockSize: DockSize;
  glass: GlassStyle;
  /** The dock's own menu (right-click on the dock), as in the app: Widgets opens the tray. */
  menu: boolean;
  /** The tray was opened from the menu's Widgets: a phone's tray shows the widgets in the apps' place. */
  trayWidgets: boolean;
};

export type TourAction =
  | { type: "reset"; state: TourState }
  | { type: "scene"; id: SceneId }
  | { type: "helloDone" }
  | { type: "edit"; widgets?: boolean }
  | { type: "menu"; open: boolean }
  | { type: "toggleApp"; app: AppId; inDock: boolean }
  | { type: "toggleWidget"; w: TourWidget }
  | { type: "removeWidget"; w: TourWidget }
  | { type: "popover"; w: TourWidget }
  | { type: "music" }
  | { type: "timer"; tick: number }
  | { type: "note" }
  | { type: "snooze" }
  | { type: "cc" }
  | { type: "ccClose" }
  | { type: "closeAll" }
  | { type: "ccAct"; a: CCAction }
  | { type: "launch"; app: AppId }
  | { type: "launchDone" }
  | { type: "dockSize"; size: DockSize }
  | { type: "glass"; style: GlassStyle }
  | { type: "resetDock" };

export const BASE_WIDGETS: TourWidget[] = ["music", "timer", "weather"];
/** Round 14 (Figma 373:20524): the edit tray's apps and widgets. */
export const TRAY_APPS: AppId[] = ["chrome", "vscode", "spotify", "discord", "figma", "notion", "steam", "obs"];
export const TRAY_WIDGETS: TourWidget[] = ["clock", "weather", "music", "calendar", "system", "timer"];
/** The dock's apps on the tour's desk (Figma Try it desk): the same five on the desktop and on Code and Night glass. */
export const TOUR_APPS: AppId[] = ["chrome", "vscode", "notion", "discord", "spotify"];
/** On a phone the dock keeps two of them, so it fits inside the 358 desk (round 15, Figma 146:6077). */
export const PHONE_APPS: AppId[] = ["chrome", "spotify"];

export const BASE: TourState = {
  scene: "desktop",
  addedApps: [],
  removedApps: [],
  widgets: BASE_WIDGETS,
  editing: false,
  popover: null,
  music: false,
  timerFrom: null,
  moment: "idle",
  before: "idle",
  hello: false,
  keys: false,
  cc: false,
  ccs: INITIAL,
  fresh: [],
  app: null,
  dockSize: "M",
  glass: "clear",
  menu: false,
  trayWidgets: false,
};

/** Timer done and an app launch are passing moments: the Island goes back to what it showed before them. */
const passing = (m: Moment) => m === "note" || m === "app";

export function tourReduce(s: TourState, a: TourAction): TourState {
  switch (a.type) {
    case "reset":
      return a.state;
    case "scene":
      return { ...s, scene: a.id, hello: true, moment: passing(s.moment) ? s.before : s.moment, popover: null };
    case "helloDone":
      return { ...s, hello: false };
    case "edit":
      return s.editing
        ? { ...s, editing: false, fresh: [], menu: false, trayWidgets: false }
        : { ...s, editing: true, popover: null, cc: false, menu: false, trayWidgets: !!a.widgets };
    case "menu":
      return { ...s, menu: a.open, popover: a.open ? null : s.popover, cc: a.open ? false : s.cc };
    case "toggleApp":
      if (a.inDock) {
        return s.addedApps.includes(a.app) ? { ...s, addedApps: s.addedApps.filter((x) => x !== a.app) } : { ...s, removedApps: [...s.removedApps, a.app] };
      }
      return s.removedApps.includes(a.app)
        ? { ...s, removedApps: s.removedApps.filter((x) => x !== a.app), fresh: [...s.fresh, a.app] }
        : { ...s, addedApps: [...s.addedApps, a.app], fresh: [...s.fresh, a.app] };
    case "toggleWidget":
      return s.widgets.includes(a.w)
        ? { ...s, widgets: s.widgets.filter((x) => x !== a.w), popover: s.popover === a.w ? null : s.popover }
        : { ...s, widgets: [...s.widgets, a.w], fresh: [...s.fresh, `w:${a.w}`] };
    case "removeWidget":
      return { ...s, widgets: s.widgets.filter((x) => x !== a.w), popover: s.popover === a.w ? null : s.popover };
    case "popover":
      return { ...s, popover: s.popover === a.w ? null : a.w, cc: false };
    case "music": {
      const on = !s.music;
      // Playing takes the Island; pausing hands it back to the timer if one is running.
      const moment: Moment = on ? "music" : s.moment === "music" ? (s.timerFrom !== null ? "timer" : "idle") : s.moment;
      return { ...s, music: on, moment, before: passing(moment) ? s.before : moment };
    }
    case "timer": {
      const on = s.timerFrom === null;
      const moment: Moment = on ? "timer" : s.moment === "timer" ? (s.music ? "music" : "idle") : s.moment;
      return { ...s, timerFrom: on ? a.tick : null, moment, before: passing(moment) ? s.before : moment };
    }
    case "note":
      return s.moment === "note" ? s : { ...s, before: passing(s.moment) ? s.before : s.moment, moment: "note" };
    case "snooze":
      return { ...s, moment: s.before };
    case "launch":
      return { ...s, app: a.app, moment: "app", before: passing(s.moment) ? s.before : s.moment };
    case "launchDone":
      return s.moment === "app" ? { ...s, moment: s.before } : s;
    case "cc":
      return { ...s, cc: !s.cc, popover: null };
    case "ccClose":
      return s.cc ? { ...s, cc: false } : s;
    case "closeAll":
      return s.cc || s.popover || s.menu ? { ...s, cc: false, popover: null, menu: false } : s;
    case "ccAct":
      return { ...s, ccs: ccReduce(s.ccs, a.a) };
    case "dockSize":
      return { ...s, dockSize: a.size };
    case "glass":
      return { ...s, glass: a.style };
    case "resetDock":
      return { ...s, addedApps: [], removedApps: [], widgets: BASE_WIDGETS, fresh: [], dockSize: "M", glass: "clear" };
  }
}

/** Apps in the dock for this state: the Scene's own (up to `room`), less what was taken out, plus what was added. */
export function dockApps(s: TourState, room: number, sceneApps: AppId[]): AppId[] {
  const own = sceneApps.slice(0, room).filter((a) => !s.removedApps.includes(a));
  return [...own, ...s.addedApps.filter((a) => !own.includes(a))];
}

export type ChapterId = "island" | "scenes" | "edit" | "control";

export type Chapter = {
  id: ChapterId;
  title: string;
  short: string;
  caption: string;
  /** Where the chapter starts. */
  start: TourState;
  /** What it shows when motion is reduced: the chapter's point, still. */
  still: TourState;
  /** The wallpaper while no Scene is on (lib/sectionWalls.ts: Code for Scenes, Night for the rest). */
  wall: Exclude<SceneId, "desktop">;
};

export const CHAPTERS: Chapter[] = [
  {
    id: "scenes",
    title: "Scenes",
    short: "Scenes",
    caption: "Alt and a number switch the whole desk: wallpaper, dock, widgets and the Island. Alt + 0 brings your desktop back.",
    // Round 14 (Figma 145:4855): the chapter opens on Code, the key row naming it, the song playing.
    start: { ...BASE, keys: true, scene: "code", music: true },
    still: { ...BASE, keys: true, scene: "code", music: true },
    wall: SECTION_WALL.tour,
  },
  {
    id: "island",
    title: "The Island",
    short: "Island",
    caption: "The Island follows what's going on: the song you started, your focus timer, the app you just opened.",
    start: BASE,
    still: { ...BASE, music: true, moment: "music" },
    wall: SECTION_WALL.island,
  },
  {
    id: "control",
    title: "Control Center",
    short: "Control Center",
    caption: "Click the status icons in the dock for Control Center: Wi-Fi, Bluetooth, sound, brightness, Do not disturb and Warm screen.",
    start: BASE,
    still: { ...BASE, cc: true },
    wall: SECTION_WALL.island,
  },
  {
    id: "edit",
    // Truth check (Lane 5, row 2): the app has no edit mode; widgets come from its library.
    title: "Add widgets",
    short: "Widgets",
    caption: "Right-click the dock and choose Widgets.",
    start: BASE,
    still: { ...BASE, editing: true, trayWidgets: true },
    wall: SECTION_WALL.island,
  },
];
