"use client";

import { createContext, useContext, useSyncExternalStore } from "react";
import { NOTE_GROUPS, DEMO_TOAST, type NoteGroup } from "./sample";

/**
 * Round 16: small stores for the dock's taskbar parts. Only the components that
 * read one re-render when it changes; the dock itself never does.
 */

function createStore<T>(initial: T) {
  let v = initial;
  const ls = new Set<() => void>();
  return {
    get: () => v,
    set(next: T | ((p: T) => T)) {
      const n = typeof next === "function" ? (next as (p: T) => T)(v) : next;
      if (n === v) return;
      v = n;
      ls.forEach((fn) => fn());
    },
    subscribe(fn: () => void) {
      ls.add(fn);
      return () => ls.delete(fn);
    },
    initial,
  };
}
type Store<T> = ReturnType<typeof createStore<T>>;
export function useStore<T>(s: Store<T>): T {
  return useSyncExternalStore(s.subscribe, s.get, () => s.initial);
}

/* ---------- One flyout open at a time ---------- */

export const flyoutStore = createStore<string | null>(null);
/** Flyout.tsx places a flyout against its button here, in the click, before it renders open. */
let beforeOpen: (id: string) => void = () => {};
export function onBeforeOpen(fn: (id: string) => void) {
  beforeOpen = fn;
}
export const flyouts = {
  open: (id: string) => {
    if (flyoutStore.get() !== id) beforeOpen(id);
    flyoutStore.set(id);
  },
  close: (id?: string) => flyoutStore.set((cur) => (id && cur !== id ? cur : null)),
  toggle: (id: string) => {
    if (flyoutStore.get() === id) return flyoutStore.set(null);
    beforeOpen(id);
    flyoutStore.set(id);
  },
};
/**
 * Round 24b (C): a dock drawn as a picture (DockFace on a section's desk). Its tray tiles
 * are the hero's own, but they open nothing: no flyout mounts inside it (Flyout.tsx), so
 * the hero's flyouts keep their one anchor each, and none of its tiles shows as open.
 */
export const DockPicture = createContext(false);
const noSubscribe = () => () => {};
export function useFlyoutOpen(id: string) {
  const picture = useContext(DockPicture);
  return useSyncExternalStore(picture ? noSubscribe : flyoutStore.subscribe, () => !picture && flyoutStore.get() === id, () => false);
}

/* ---------- Notifications ---------- */

export type Notes = { groups: NoteGroup[]; unread: number };
export const notesStore = createStore<Notes>({ groups: NOTE_GROUPS, unread: 3 });
export const notes = {
  clearGroup: (id: string) => notesStore.set((n) => ({ ...n, groups: n.groups.filter((g) => g.id !== id) })),
  clearAll: () => notesStore.set({ groups: [], unread: 0 }),
  seen: () => notesStore.set((n) => (n.unread ? { ...n, unread: 0 } : n)),
  /** The demo toast lands in the list (once). */
  land: () =>
    notesStore.set((n) => {
      const g = n.groups.find((x) => x.id === DEMO_TOAST.group);
      if (g?.items.some((i) => i.id === DEMO_TOAST.id)) return n;
      const item = { id: DEMO_TOAST.id, title: DEMO_TOAST.title, body: DEMO_TOAST.short, when: "now" };
      const groups = g
        ? [{ ...g, items: [item, ...g.items] }, ...n.groups.filter((x) => x !== g)]
        : [{ id: DEMO_TOAST.group, app: DEMO_TOAST.app, mark: { logo: DEMO_TOAST.logo }, items: [item] }, ...n.groups];
      return { groups, unread: n.unread + 1 };
    }),
};

/* ---------- The toast ---------- */

export type ToastState = { phase: "idle" | "shown" | "gone"; hover: boolean; /** The dock's tone when it showed (round 25: the toast is its own surface in that tone). */ tone?: string; lift?: number };
export const toastStore = createStore<ToastState>({ phase: "idle", hover: false });

/* ---------- Review switches (like ?island=): hold a tile on one state ---------- */

export type TileFlags = {
  battery: number;
  charging: boolean;
  wifi: "strong" | "weak" | "connecting" | "off" | null;
  sound: "playing" | "idle" | "muted" | null;
  output: "speakers" | "headphones" | null;
  /** Force the tiles' layout: "full" or "icon" (otherwise the dock's collapse rules decide). */
  tiles: "full" | "icon" | null;
  /** Show the toast at once and keep it (review screenshots). */
  toast: "hold" | "now" | null;
};

const DEFAULT_FLAGS: TileFlags = { battery: 82, charging: false, wifi: null, sound: null, output: null, tiles: null, toast: null };
let flags: TileFlags | null = null;

/**
 * `?battery=22&charging=1&wifi=connecting&sound=muted&output=headphones&tiles=full&toast=hold`
 * hold the hero's dock tiles on one state, for review screenshots. Client-only and
 * harmless, like `?island=`. `?island=charging` plugs the battery in too.
 */
export function tileFlags(): TileFlags {
  if (flags) return flags;
  if (typeof window === "undefined") return DEFAULT_FLAGS;
  flags = { ...DEFAULT_FLAGS };
  try {
    const q = new URLSearchParams(window.location.search);
    const b = Number(q.get("battery"));
    if (q.has("battery") && Number.isFinite(b)) flags.battery = Math.max(0, Math.min(100, Math.round(b)));
    flags.charging = q.get("charging") === "1" || q.get("island") === "charging";
    const w = q.get("wifi");
    if (w === "strong" || w === "weak" || w === "connecting" || w === "off") flags.wifi = w;
    const s = q.get("sound");
    if (s === "playing" || s === "idle" || s === "muted") flags.sound = s;
    const o = q.get("output");
    if (o === "speakers" || o === "headphones") flags.output = o;
    const t = q.get("tiles");
    if (t === "full" || t === "icon") flags.tiles = t;
    const to = q.get("toast");
    if (to === "hold" || to === "now") flags.toast = to;
  } catch {
    // no URL: the defaults
  }
  return flags;
}

/** Re-read on a "kd-tiles" event (a review script swaps the state with replaceState), like the Island's "kd-island". */
function subscribeFlags(cb: () => void) {
  const on = () => {
    flags = null;
    cb();
  };
  window.addEventListener("kd-tiles", on);
  return () => window.removeEventListener("kd-tiles", on);
}
/** The tiles' held states (the battery: one value for the hero desk, 82%, about 5h 10m left, as the Control Center). */
export function useTileFlags() {
  return useSyncExternalStore(subscribeFlags, tileFlags, () => DEFAULT_FLAGS);
}
export const useBatteryFlags = useTileFlags;
