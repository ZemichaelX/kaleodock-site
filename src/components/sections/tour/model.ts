/**
 * The tour's stage state: one small desk whose every change is an action a
 * click (or Alt + a number) makes. The scripted cursor fires the same clicks.
 */

import { INITIAL, reduce as ccReduce, type CCAction, type CCState } from "@/components/sections/control/model";
import type { AppId, SceneId, WidgetId } from "@/lib/scenes";

/** Dock widgets in the tour. Music and the timer are the stage's own, so the Island can follow them. */
export type TourWidget = "music" | "timer" | WidgetId;
export type Moment = "idle" | "music" | "timer" | "note";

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
  /** What the Island showed before a reminder came in. */
  before: Moment;
  /** The Island names the Scene for a moment after a switch. */
  hello: boolean;
  /** The Scene keys on screen (the Scenes chapter). */
  keys: boolean;
  cc: boolean;
  ccs: CCState;
  /** Items added this edit session pop in. */
  fresh: string[];
};

export type TourAction =
  | { type: "reset"; state: TourState }
  | { type: "scene"; id: SceneId }
  | { type: "helloDone" }
  | { type: "edit" }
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
  | { type: "ccAct"; a: CCAction };

export const BASE_WIDGETS: TourWidget[] = ["music", "timer", "weather"];
export const TRAY_APPS: AppId[] = ["obsidian", "firefox", "spotify", "discord", "netflix", "twitch", "terminal", "figma"];
export const TRAY_WIDGETS: TourWidget[] = ["music", "timer", "weather", "clock", "calendar", "system"];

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
};

export function tourReduce(s: TourState, a: TourAction): TourState {
  switch (a.type) {
    case "reset":
      return a.state;
    case "scene":
      return { ...s, scene: a.id, hello: true, moment: s.moment === "note" ? s.before : s.moment, popover: null };
    case "helloDone":
      return { ...s, hello: false };
    case "edit":
      return s.editing ? { ...s, editing: false, fresh: [] } : { ...s, editing: true, popover: null, cc: false };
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
      return { ...s, music: on, moment, before: moment === "note" ? s.before : moment };
    }
    case "timer": {
      const on = s.timerFrom === null;
      const moment: Moment = on ? "timer" : s.moment === "timer" ? (s.music ? "music" : "idle") : s.moment;
      return { ...s, timerFrom: on ? a.tick : null, moment, before: moment };
    }
    case "note":
      return s.moment === "note" ? s : { ...s, before: s.moment, moment: "note" };
    case "snooze":
      return { ...s, moment: s.before };
    case "cc":
      return { ...s, cc: !s.cc, popover: null };
    case "ccClose":
      return s.cc ? { ...s, cc: false } : s;
    case "closeAll":
      return s.cc || s.popover ? { ...s, cc: false, popover: null } : s;
    case "ccAct":
      return { ...s, ccs: ccReduce(s.ccs, a.a) };
  }
}

/** Apps in the dock for this state and how many the frame has room for. */
export function dockApps(s: TourState, room: number, sceneApps: AppId[]): AppId[] {
  const own = sceneApps.slice(0, room).filter((a) => !s.removedApps.includes(a));
  return [...own, ...s.addedApps.filter((a) => !own.includes(a))];
}

export type ChapterId = "dock" | "island" | "scenes" | "edit" | "control";

export type Chapter = {
  id: ChapterId;
  title: string;
  short: string;
  caption: string;
  /** Where the chapter starts. */
  start: TourState;
  /** What it shows when motion is reduced: the chapter's point, still. */
  still: TourState;
};

export const CHAPTERS: Chapter[] = [
  {
    id: "dock",
    title: "The dock",
    short: "Dock",
    caption: "Glide along the dock and the icons grow under the cursor. Click a widget and it opens above the dock.",
    start: BASE,
    still: { ...BASE, popover: "weather" },
  },
  {
    id: "island",
    title: "The Island",
    short: "Island",
    caption: "The Island follows what's going on: the song you started, your focus timer, a meeting in five minutes.",
    start: BASE,
    still: { ...BASE, music: true, moment: "music" },
  },
  {
    id: "scenes",
    title: "Scenes",
    short: "Scenes",
    caption: "Alt and a number switch the whole desk: wallpaper, dock, widgets and the Island. Alt + 0 brings your desktop back.",
    start: { ...BASE, keys: true },
    still: { ...BASE, keys: true, scene: "game" },
  },
  {
    id: "edit",
    title: "Edit mode",
    short: "Edit",
    caption: "Press Edit and a tray rises above the dock. Click apps and widgets to add them, then Done.",
    start: BASE,
    still: { ...BASE, editing: true },
  },
  {
    id: "control",
    title: "Control Center",
    short: "Control",
    caption: "Click the status icons for Control Center: Wi-Fi, Bluetooth, sound, brightness, Do not disturb and Night light.",
    start: BASE,
    still: { ...BASE, cc: true },
  },
];
