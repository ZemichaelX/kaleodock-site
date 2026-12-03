"use client";

import { motionValue } from "framer-motion";
import { useSyncExternalStore } from "react";
import { saveSetup, type DockItem, type OverlaySize } from "./dockSetup";
import type { WidgetId } from "./scenes";

/** Edit mode and drag-and-drop state for "Build your dock". Not persisted. */

export type DragSource =
  | { from: "tray"; item: DockItem }
  | { from: "dock"; index: number; item: DockItem }
  | { from: "overlay"; uid: string; id: WidgetId; size: OverlaySize; dx: number; dy: number };

export type DropTarget = { kind: "dock"; index: number } | { kind: "desktop"; x: number; y: number } | { kind: "away" } | null;

export type DragState = { id: number; source: DragSource; x: number; y: number; target: DropTarget; touch: boolean };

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

/** Just whether edit mode is on: components that read only this don't re-render during a drag. */
export function useEditing(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state.editing,
    () => false,
  );
}

export const edit = {
  get: () => state,
  start() {
    if (state.editing) return;
    set({ editing: true, announce: "Editing the dock. Drag to reorder, the minus removes, the tray adds." });
  },
  /** Done: ends any drag without dropping it and saves the dock. */
  stop() {
    if (!state.editing) return;
    saveSetup();
    set({ editing: false, drag: null, announce: "Done. Your dock is saved." });
  },
  /** Drops nothing: the dragged item goes back where it was. */
  cancelDrag() {
    if (!state.drag) return;
    set({ drag: null, announce: "Move cancelled." });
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

/** The dock's flex gap, in px. */
export const DOCK_GAP = 4;

/** Elements the drag code hit-tests against. Registered by the components. */
export const zones: {
  dock: HTMLElement | null;
  /** Rendered dock items, keyed by their index in the layout. */
  dockItems: Map<number, HTMLElement>;
  /** The gap a drag from the tray or the desktop opens in the dock. */
  gap: HTMLElement | null;
  desktop: HTMLElement | null;
  tray: HTMLElement | null;
  vertical: boolean;
  /** Bumped by the dock whenever what it renders changes, so cached geometry is read again. */
  version: number;
} = { dock: null, dockItems: new Map(), gap: null, desktop: null, tray: null, vertical: false, version: 0 };

function inside(r: { left: number; top: number; right: number; bottom: number }, x: number, y: number, pad = 0) {
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

/* ---------- Geometry, read once per change of the dock ----------
 *
 * Hit-testing never reads animated rects: while neighbours spring apart their
 * transforms are mid-flight, and testing against them makes the gap jump back
 * and forth. Instead the dock's layout (offsets, which ignore transforms) is
 * read when a drag starts and again only after the dock re-renders, and the
 * element the drag inserted (the gap) is subtracted, so the slot under the
 * pointer comes from where the items rest, not from where they are drawn.
 */

type Geo = {
  version: number;
  vertical: boolean;
  box: { left: number; top: number; right: number; bottom: number };
  /** Resting centres of the rendered items (not the dragged one), as if no gap were open. The
   * dock is centred, so opening a gap moves every item half a gap out from here. */
  items: { i: number; c: number }[];
  tray: DOMRect | null;
  desktop: DOMRect | null;
};

function readGeo(source: DragSource, prev: Geo | null): Geo | null {
  const bar = zones.dock;
  const frame = bar?.parentElement;
  if (!bar || !frame) return null;
  const v = zones.vertical;
  // The wrapper hugs the dock's layout box; the dock's own transform (its layout animation) is not in it.
  const f = frame.getBoundingClientRect();
  const origin = v ? f.top : f.left;
  const at = (el: HTMLElement) => (v ? el.offsetTop + el.offsetHeight / 2 : el.offsetLeft + el.offsetWidth / 2);
  const size = (el: HTMLElement) => (v ? el.offsetHeight : el.offsetWidth);
  const skip = source.from === "dock" ? source.index : -1;
  const placeholder = skip >= 0 ? zones.dockItems.get(skip) : undefined;
  const inserted = placeholder?.isConnected ? placeholder : zones.gap?.isConnected ? zones.gap : null;
  const insAt = inserted ? at(inserted) : 0;
  const insW = inserted ? size(inserted) + DOCK_GAP : 0;
  const items: Geo["items"] = [];
  for (const [i, el] of zones.dockItems) {
    if (i === skip || !el.isConnected) continue;
    const m = at(el);
    items.push({ i, c: origin + m + (inserted ? insW / 2 - (m > insAt ? insW : 0) : 0) });
  }
  items.sort((a, b) => a.i - b.i);
  return {
    version: zones.version,
    vertical: v,
    box: { left: f.left, top: f.top, right: f.right, bottom: f.bottom },
    items,
    tray: prev ? prev.tray : (zones.tray?.getBoundingClientRect() ?? null),
    desktop: prev ? prev.desktop : (zones.desktop?.getBoundingClientRect() ?? null),
  };
}

/** Works out where a drop at (x, y) would land. Dock indexes leave out the dragged item. */
function hitGeo(geo: Geo, source: DragSource, x: number, y: number): DropTarget {
  const isWidget = source.from === "overlay" || source.item.k === "widget";
  if (inside(geo.box, x, y, 24)) {
    const p = geo.vertical ? y : x;
    // With the gap open before it, an item sits half a gap right of its
    // resting centre; with the gap after it, half a gap left. So the resting
    // centre is the midpoint: past it, the item goes before the gap.
    const skip = source.from === "dock" ? source.index : -1;
    const idx = (i: number) => (skip >= 0 && i > skip ? i - 1 : i);
    const before = geo.items.filter((it) => it.c < p);
    const next = geo.items[before.length];
    const index = next ? idx(next.i) : geo.items.length ? idx(geo.items[geo.items.length - 1].i) + 1 : 0;
    return { kind: "dock", index };
  }
  if (geo.tray && inside(geo.tray, x, y)) return { kind: "away" };
  if (isWidget && geo.desktop && inside(geo.desktop, x, y)) return { kind: "desktop", x: x - geo.desktop.left, y: y - geo.desktop.top };
  return { kind: "away" };
}

export function sameTarget(a: DropTarget, b: DropTarget) {
  if (!a || !b) return a === b;
  if (a.kind !== b.kind) return false;
  if (a.kind === "dock" && b.kind === "dock") return a.index === b.index;
  if (a.kind === "desktop" && b.kind === "desktop") return true;
  return true;
}

/* ---------- Touch: a long press picks the item up ---------- */

let touchDragging = false;

/**
 * For a non-passive touchmove listener on the document while editing: once a
 * long press has picked an item up, the finger drags it instead of scrolling
 * the page. Before that, and whenever nothing is held, the page scrolls.
 */
export function touchGuard(e: TouchEvent) {
  if (touchDragging && e.cancelable) e.preventDefault();
}

const LONG_PRESS = 380;
let nextId = 1;

/** A click right after a drag ends belongs to the drag, not to whatever is under the pointer. */
function swallowNextClick() {
  const stop = (e: MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
  };
  window.addEventListener("click", stop, { capture: true, once: true });
  window.setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 350);
}

/**
 * Starts tracking a press that may become a drag. Mouse and pen: below 5px of
 * movement it is a tap. Touch: a long press (380ms, without moving) picks the
 * item up; moving sooner leaves the gesture to the page, so it scrolls.
 */
export function beginDrag(
  e: { clientX: number; clientY: number; button: number; pointerType?: string; preventDefault?: () => void },
  source: DragSource,
  { onDrop, onTap }: { onDrop: (t: DropTarget, x: number, y: number) => void; onTap?: () => void },
) {
  if (e.button !== 0) return;
  const touch = e.pointerType === "touch";
  // Mouse and pen: no text selection starts from the press.
  if (!touch) e.preventDefault?.();
  // The grabbing cursor is flagged on the dock and the tray only, never on
  // <html>: a root attribute restyles the whole page as a drag starts and ends.
  let flagged: HTMLElement[] = [];
  const sx = e.clientX;
  const sy = e.clientY;
  let id = 0;
  let geo: Geo | null = null;
  let timer: number | undefined;

  const hit = (x: number, y: number) => {
    if (!geo || geo.version !== zones.version) geo = readGeo(source, geo);
    return geo ? hitGeo(geo, source, x, y) : ({ kind: "away" } as const);
  };

  const activate = (x: number, y: number) => {
    id = nextId++;
    geo = readGeo(source, null);
    touchDragging = touch;
    flagged = [zones.dock, zones.tray].filter((el): el is HTMLElement => !!el);
    flagged.forEach((el) => el.setAttribute("data-dragging", ""));
    pointer.x.set(x);
    pointer.y.set(y);
    if (touch) navigator.vibrate?.(10);
    edit.drag({ id, source, x, y, target: hit(x, y), touch });
  };

  const move = (ev: PointerEvent) => {
    if (!id) {
      const d = Math.hypot(ev.clientX - sx, ev.clientY - sy);
      if (touch) {
        // Moved before the long press: it's a scroll or a swipe, not a pick-up.
        if (d > 8) cleanup();
        return;
      }
      if (d < 5) return;
      activate(ev.clientX, ev.clientY);
      return;
    }
    if (state.drag?.id !== id) return;
    ev.preventDefault();
    pointer.x.set(ev.clientX);
    pointer.y.set(ev.clientY);
    const t = hit(ev.clientX, ev.clientY);
    const cur = state.drag;
    if (cur && !sameTarget(cur.target, t)) edit.drag({ ...cur, target: t });
  };

  const cleanup = () => {
    window.clearTimeout(timer);
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    touchDragging = false;
    flagged.forEach((el) => el.removeAttribute("data-dragging"));
    flagged = [];
  };

  const end = (ev: PointerEvent, cancelled: boolean) => {
    cleanup();
    if (!id) {
      // Touch taps are clicks; the element's own onClick handles them.
      if (!cancelled && !touch) onTap?.();
      return;
    }
    swallowNextClick();
    // Esc or Done during the drag already ended it: drop nothing.
    if (state.drag?.id !== id) return;
    // The geometry from the last move is current: no layout read on release.
    const t = cancelled || !geo ? null : hitGeo(geo, source, ev.clientX, ev.clientY);
    edit.drag(null);
    if (t) onDrop(t, ev.clientX, ev.clientY);
  };
  const up = (ev: PointerEvent) => end(ev, false);
  const cancel = (ev: PointerEvent) => end(ev, true);

  if (touch) timer = window.setTimeout(() => activate(sx, sy), LONG_PRESS);
  window.addEventListener("pointermove", move, { passive: false });
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", cancel);
}
