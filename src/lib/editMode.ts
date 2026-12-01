"use client";

import { motionValue } from "framer-motion";
import { useSyncExternalStore } from "react";
import type { DockItem, OverlaySize } from "./dockSetup";
import type { WidgetId } from "./scenes";

/** Edit mode and drag-and-drop state for "Build your dock". Not persisted. */

export type DragSource =
  | { from: "tray"; item: DockItem }
  | { from: "dock"; index: number; item: DockItem }
  | { from: "overlay"; uid: string; id: WidgetId; size: OverlaySize; dx: number; dy: number };

export type DropTarget = { kind: "dock"; index: number } | { kind: "desktop"; x: number; y: number } | { kind: "away" } | null;

export type DragState = { source: DragSource; x: number; y: number; target: DropTarget };

type Poof = { id: number; x: number; y: number };

type State = { editing: boolean; drag: DragState | null; poofs: Poof[]; announce: string };

let state: State = { editing: false, drag: null, poofs: [], announce: "" };
const listeners = new Set<() => void>();
function set(next: Partial<State>) {
  state = { ...state, ...next };
  listeners.forEach((fn) => fn());
}

export function useEdit(): State {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
}

export const edit = {
  get: () => state,
  start() {
    set({ editing: true, announce: "Editing the dock. Drag apps and widgets in or out." });
  },
  stop() {
    set({ editing: false, drag: null, announce: "Done editing." });
  },
  drag(d: DragState | null) {
    set({ drag: d });
  },
  say(announce: string) {
    set({ announce });
  },
  poof(x: number, y: number) {
    const id = Date.now() + Math.random();
    set({ poofs: [...state.poofs, { id, x, y }] });
    window.setTimeout(() => set({ poofs: state.poofs.filter((p) => p.id !== id) }), 700);
  },
};

/** Pointer position while dragging, kept out of React state so the ghost moves at 60fps. */
export const pointer = { x: motionValue(0), y: motionValue(0) };

/** Elements the drag code hit-tests against. Registered by the components. */
export const zones: {
  dock: HTMLElement | null;
  /** Rendered dock items, keyed by their index in the layout. */
  dockItems: Map<number, HTMLElement>;
  desktop: HTMLElement | null;
  tray: HTMLElement | null;
  vertical: boolean;
} = { dock: null, dockItems: new Map(), desktop: null, tray: null, vertical: false };

function inside(r: DOMRect, x: number, y: number, pad = 0) {
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

/** Works out where a drop at (x, y) would land. Dock indexes leave out the dragged item. */
export function hitTest(source: DragSource, x: number, y: number): DropTarget {
  const isWidget = source.from === "overlay" || source.item.k === "widget";
  if (zones.dock && inside(zones.dock.getBoundingClientRect(), x, y, 24)) {
    const skip = source.from === "dock" ? source.index : -1;
    let index = 0;
    for (const [i, el] of [...zones.dockItems.entries()].sort((a, b) => a[0] - b[0])) {
      if (i === skip || !el.isConnected) continue;
      const r = el.getBoundingClientRect();
      const c = zones.vertical ? r.top + r.height / 2 : r.left + r.width / 2;
      if ((zones.vertical ? y : x) > c) index++;
    }
    return { kind: "dock", index };
  }
  if (zones.tray && inside(zones.tray.getBoundingClientRect(), x, y)) return { kind: "away" };
  if (isWidget && zones.desktop && inside(zones.desktop.getBoundingClientRect(), x, y)) {
    const r = zones.desktop.getBoundingClientRect();
    return { kind: "desktop", x: x - r.left, y: y - r.top };
  }
  return { kind: "away" };
}

export function sameTarget(a: DropTarget, b: DropTarget) {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === "dock" && b.kind === "dock") return a.index === b.index;
  return true;
}

/**
 * Starts tracking a press that may become a drag. Below 5px of movement it is
 * a tap. Works for mouse, pen and touch through pointer events.
 */
export function beginDrag(
  e: { clientX: number; clientY: number; button: number; pointerId: number; currentTarget: EventTarget | null },
  source: DragSource,
  { onDrop, onTap }: { onDrop: (t: DropTarget, x: number, y: number) => void; onTap?: () => void },
) {
  if (e.button !== 0) return;
  const sx = e.clientX;
  const sy = e.clientY;
  let active = false;
  const move = (ev: PointerEvent) => {
    if (!active) {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 5) return;
      active = true;
      document.documentElement.dataset.dragging = "";
      pointer.x.set(ev.clientX);
      pointer.y.set(ev.clientY);
      edit.drag({ source, x: ev.clientX, y: ev.clientY, target: hitTest(source, ev.clientX, ev.clientY) });
      return;
    }
    ev.preventDefault();
    pointer.x.set(ev.clientX);
    pointer.y.set(ev.clientY);
    const t = hitTest(source, ev.clientX, ev.clientY);
    const cur = state.drag;
    if (cur && !sameTarget(cur.target, t)) edit.drag({ ...cur, target: t });
  };
  const end = (ev: PointerEvent, cancelled: boolean) => {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    delete document.documentElement.dataset.dragging;
    if (!active) {
      if (!cancelled) onTap?.();
      return;
    }
    const t = cancelled ? null : hitTest(source, ev.clientX, ev.clientY);
    edit.drag(null);
    if (t) onDrop(t, ev.clientX, ev.clientY);
  };
  const up = (ev: PointerEvent) => end(ev, false);
  const cancel = (ev: PointerEvent) => end(ev, true);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
}
