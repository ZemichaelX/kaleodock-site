"use client";

import { count, placeNow } from "@/lib/count";
import { motionValue } from "framer-motion";
import { startTransition, useEffect, useState, useSyncExternalStore } from "react";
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
  const was = state.editing;
  state = { ...state, ...next };
  // #31 (CI, the edit overlay's first close frame): the dock leaves edit mode on the late flag
  // (useEditingLate, a frame and a transition after), and its remove badges with it, each over the
  // neighbouring chip's last glyph (a CPU "%", a Pause icon) for those frames, on their dark disc.
  // The badges are edit-only: they go in the frame editing ends, keyed on this mark (globals.css).
  if (was !== state.editing && typeof document !== "undefined") document.documentElement.toggleAttribute("data-dock-editing", state.editing);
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

/** Just the drag in progress: the dock re-renders while something is dragged, not when edit mode flips. */
export function useDrag(): DragState | null {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state.drag,
    () => null,
  );
}

/**
 * Whether edit mode is on, for everything but the Edit button and the tray:
 * it follows in a transition, after the frame that shows the tray, so the
 * click's frame only flips the button and opens the (pre-rendered) tray.
 */
export function useEditingLate(): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    let last = state.editing;
    if (last) startTransition(() => setV(true));
    let raf = 0;
    let t: number | undefined;
    const fn = () => {
      if (state.editing === last) return;
      last = state.editing;
      const on = last;
      // After the frame that shows the button and the tray has been painted.
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
      raf = requestAnimationFrame(() => {
        t = window.setTimeout(() => startTransition(() => setV(on)), 0);
      });
    };
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
      cancelAnimationFrame(raf);
      window.clearTimeout(t);
    };
  }, []);
  return v;
}

// PR #40 (CI, kd "esc"): focus used to go back a frame later (requestAnimationFrame). Between the
// commit that makes the panel inert and that frame, focus sat on a button in the inert panel, and
// any style pass in the gap (a slow PC's long task, CI) moved it to the page body: a keyboard user
// lost their place. Set by stop(), taken by the Edit button in that same commit.
let focusEditPending = false;

export const edit = {
  get: () => state,
  start() {
    if (state.editing) return;
    focusEditPending = false;
    count("Edit Opened", { place: placeNow() });
    set({ editing: true, announce: "Editing the dock. Drag to reorder, the minus removes, the tray adds." });
  },
  /**
   * Done: ends any drag without dropping it and saves the dock. `focusEdit`: keyboard focus was in
   * the panel or on the dock (Done, Esc) and goes to the Edit button in the commit that ends
   * editing (EditButton's layout effect), the one that makes the panel inert.
   */
  stop(focusEdit = false) {
    if (!state.editing) return;
    saveSetup();
    focusEditPending = focusEdit;
    set({ editing: false, drag: null, announce: "Done. Your dock is saved." });
  },
  /** For the Edit button, in its layout effect: whether to take focus now (once). */
  takeFocus(): boolean {
    const v = focusEditPending;
    focusEditPending = false;
    return v;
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
export const DOCK_GAP = 6;

/** Elements the drag code hit-tests against. Registered by the components. */
export const zones: {
  dock: HTMLElement | null;
  /** The dock's app area: the scroll container the app icons live in. */
  apps: HTMLElement | null;
  /** Rendered dock items, keyed by their index in the layout. Each carries data-k ("app" or "widget"). */
  dockItems: Map<number, HTMLElement>;
  /** How many items the dock's layout holds. */
  count: number;
  /** The gap a drag from the tray or the desktop opens in the dock. */
  gap: HTMLElement | null;
  desktop: HTMLElement | null;
  tray: HTMLElement | null;
  vertical: boolean;
  /** Bumped by the dock whenever what it renders changes, so cached geometry is read again. */
  version: number;
} = { dock: null, apps: null, dockItems: new Map(), count: 0, gap: null, desktop: null, tray: null, vertical: false, version: 0 };

function inside(r: { left: number; top: number; right: number; bottom: number }, x: number, y: number, pad = 0) {
  return x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
}

/* ---------- Geometry, read once per change of the dock ----------
 *
 * Hit-testing never reads animated rects: while neighbours spring apart their
 * transforms are mid-flight, and testing against them makes the gap jump back
 * and forth. Instead the dock's layout (offsets, which ignore transforms) is
 * read when a drag starts and again only after the dock re-renders. Offsets
 * are where the items will rest with the current gap open, so the slot under
 * the pointer cannot flip back and forth: moving the gap past an item moves
 * that item away from the pointer, not under it.
 *
 * Apps and widgets are two groups (apps scroll, widgets stay put), so an item
 * lands among items of its own kind. Centres of items inside the app area (the
 * apps, and on a crowded phone dock its first widgets) are kept in the area's
 * own coordinates and its scroll offset is read at each hit, so auto-scrolling
 * during a drag moves the slot with the content.
 *
 * The hero desktop may be scaled (the framed state): offsets are layout px, so
 * they are converted with the scale read from the frame's rect.
 */

/** An item's centre: in the app area's unscrolled layout px when it sits in the area (s), else in frame layout px. */
type Spot = { i: number; c: number; s: boolean };

type Geo = {
  version: number;
  vertical: boolean;
  box: { left: number; top: number; right: number; bottom: number };
  /** Screen px per layout px (the hero frame's scale). */
  k: number;
  /** The frame's start on screen, along the dock's axis. */
  origin: number;
  widgets: Spot[];
  apps: Spot[];
  /** Where the app area starts, in frame layout px. */
  appsAt: number;
  tray: DOMRect | null;
  desktop: DOMRect | null;
};

/** Sum of layout offsets from el up to (not including) root, along one axis. Transforms are not in it. */
export function offsetIn(el: HTMLElement, root: HTMLElement, vertical: boolean) {
  let v = 0;
  let n: HTMLElement | null = el;
  while (n && n !== root) {
    v += vertical ? n.offsetTop : n.offsetLeft;
    n = n.offsetParent as HTMLElement | null;
  }
  return v;
}

function readGeo(source: DragSource, prev: Geo | null): Geo | null {
  const bar = zones.dock;
  const frame = bar?.parentElement;
  if (!bar || !frame) return null;
  const v = zones.vertical;
  // The wrapper hugs the dock's layout box and never animates; its rect does include the hero's scale.
  const f = frame.getBoundingClientRect();
  const k = (v ? f.height / (frame.offsetHeight || 1) : f.width / (frame.offsetWidth || 1)) || 1;
  const scroller = zones.apps && frame.contains(zones.apps) ? zones.apps : null;
  const skip = source.from === "dock" ? source.index : -1;
  const size = (el: HTMLElement) => (v ? el.offsetHeight : el.offsetWidth);
  const widgets: Spot[] = [];
  const apps: Spot[] = [];
  for (const [i, el] of zones.dockItems) {
    if (i === skip || !el.isConnected) continue;
    const s = !!scroller && scroller.contains(el);
    (el.dataset.k === "app" ? apps : widgets).push({ i, c: offsetIn(el, s && scroller ? scroller : frame, v) + size(el) / 2, s });
  }
  return {
    version: zones.version,
    vertical: v,
    box: { left: f.left, top: f.top, right: f.right, bottom: f.bottom },
    k,
    origin: v ? f.top : f.left,
    widgets,
    apps,
    appsAt: scroller ? offsetIn(scroller, frame, v) : 0,
    tray: prev ? prev.tray : (zones.tray?.getBoundingClientRect() ?? null),
    desktop: prev ? prev.desktop : (zones.desktop?.getBoundingClientRect() ?? null),
  };
}

/** Works out where a drop at (x, y) would land. Dock indexes leave out the dragged item. */
function hitGeo(geo: Geo, source: DragSource, x: number, y: number): DropTarget {
  const isWidget = source.from === "overlay" || source.item.k === "widget";
  if (inside(geo.box, x, y, 24)) {
    const skip = source.from === "dock" ? source.index : -1;
    const idx = (i: number) => (skip >= 0 && i > skip ? i - 1 : i);
    // Everything in frame layout px; items in the app area move with its scroll offset (read now).
    const p = ((geo.vertical ? y : x) - geo.origin) / geo.k;
    const scroller = zones.apps;
    const scroll = scroller ? (geo.vertical ? scroller.scrollTop : scroller.scrollLeft) : 0;
    const list = (isWidget ? geo.widgets : geo.apps).map((it) => ({ i: it.i, c: it.s ? geo.appsAt + it.c - scroll : it.c })).sort((a, b) => a.c - b.c);
    const n = list.filter((it) => it.c < p).length;
    const total = zones.count - (skip >= 0 ? 1 : 0);
    // Apps sit before widgets. Past the last of its kind an item goes right after it;
    // with none of its kind in the dock, an app goes first and a widget last.
    const index = n < list.length ? idx(list[n].i) : list.length ? idx(list[list.length - 1].i) + 1 : isWidget ? total : 0;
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
let rehit: (() => void) | null = null;

/** Works out the drop target again at the last pointer position (after the dock's app area scrolled). */
export function rehitDrag() {
  rehit?.();
}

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
  e: { clientX: number; clientY: number; button: number; pointerType?: string; pointerId?: number; target?: EventTarget | null; preventDefault?: () => void },
  source: DragSource,
  { onDrop, onTap }: { onDrop: (t: DropTarget, x: number, y: number) => void; onTap?: () => void },
) {
  if (e.button !== 0) return;
  const touch = e.pointerType === "touch";
  // Mouse and pen: no text selection starts from the press.
  if (!touch) e.preventDefault?.();
  // Round 24b (owner: no drag in real Chrome). Two things a synthetic test never meets:
  // - the browser's own drag and drop (an image, a link, a selection under the press) starts on
  //   the first move and cancels our pointer stream; it is refused for as long as this press lasts;
  // - the pointer leaving the element or the window mid-drag: the press captures the pointer, so
  //   moves and the release keep coming wherever it goes.
  const noNative = (ev: Event) => ev.preventDefault();
  window.addEventListener("dragstart", noNative, true);
  const cap = e.target instanceof Element && e.pointerId !== undefined ? e.target : null;
  try {
    if (cap && e.pointerId !== undefined) cap.setPointerCapture(e.pointerId);
  } catch {
    // An element that can't capture (already released): window listeners still see the moves.
  }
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
    // The dock's app area may scroll under a still pointer (auto-scroll near its edges).
    rehit = () => {
      const cur = state.drag;
      if (cur?.id !== id) return;
      const t = hit(pointer.x.get(), pointer.y.get());
      if (!sameTarget(cur.target, t)) edit.drag({ ...cur, target: t });
    };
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
    window.removeEventListener("dragstart", noNative, true);
    try {
      if (cap && e.pointerId !== undefined && cap.hasPointerCapture(e.pointerId)) cap.releasePointerCapture(e.pointerId);
    } catch {
      // Already released.
    }
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", cancel);
    touchDragging = false;
    rehit = null;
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
