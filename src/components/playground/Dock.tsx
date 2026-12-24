"use client";

import { KitChevronDown12 } from "@/components/icons/kitset/KitChevronDown12";
import { KitSearch20 } from "@/components/icons/kitset/KitSearch20";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitChevronLeft12 } from "@/components/icons/kitset/KitChevronLeft12";
import { KitChevronRight12 } from "@/components/icons/kitset/KitChevronRight12";
import { KitChevronUp12 } from "@/components/icons/kitset/KitChevronUp12";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitMinus12 } from "@/components/icons/kitset/KitMinus12";
import { KitSearch24 } from "@/components/icons/kitset/KitSearch24";
import { AnimatePresence, motion, motionValue, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import {
  memo,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { usePageStill, useRefraction } from "@/components/glass/refraction";
import { engine } from "@/lib/glass/engine";
import { DOCK_BOTTOM, DOCK_TOP, POPOVER_GAP } from "@/lib/trayHeight";
import { AppIcon, StartGlyph } from "@/components/icons";
import { SCENE_TRACK, WIDGET_COMPACT, WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { WidgetTile } from "@/components/widgets/Widgets";
import { DOCK_SIZES, MAX_WIDGETS_IN_DOCK, dock, layoutOf, loadSetup, useSetup, type DockItem, type Edge } from "@/lib/dockSetup";
import { DOCK_GAP, beginDrag, edit, offsetIn, pointer, rehitDrag, touchGuard, zones, useEditingLate, useDrag, useEditing } from "@/lib/editMode";
import { lockScroll } from "@/lib/smoothScroll";
import { useLaggedScene, useScene } from "@/lib/state";
import { music } from "@/lib/widgetState";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { applyDrop, itemName } from "./drop";
import { EditTray } from "./EditTray";
import { QuickSettingsOverlay } from "./QuickSettings";
import { AppFlyouts, AppMarks, appIconHandlers, appState, appStateLabel, useRunningApps } from "@/components/dock/AppExtras";
import { PillTray, SIDE_TRAY_LEN, SideTray, SystemTray, trayLength, type TrayPlan } from "@/components/dock/SystemTray";
import { collapseDock } from "@/components/dock/collapse";
import { PART_W, ShowDesktop } from "@/components/dock/TrayParts";
import { DockToast } from "@/components/dock/Toast";
import { useTileFlags } from "@/components/dock/store";
import { WallpaperButton } from "./WallpaperButton";
import { DockSearch } from "./DockSearch";

/**
 * The hero dock (round 9). It lives inside the hero desktop: it scales with
 * the framed desktop and scrolls away with it, and nothing of it is fixed to
 * the viewport. Start, Search, the widgets and the system group (Wallpaper,
 * Edit) stay put; the app icons sit in a scrollable app area when they don't
 * all fit. Magnification moves icons by transform only, and the dock's glass
 * grows by transform with it, so hovering never changes layout.
 */

type Metrics = (typeof DOCK_SIZES)["M"];

const GAP = DOCK_GAP;
/** Round 15: a widget chip in the bottom dock is 40px tall (Figma). */
const CHIP_H = 40;
const chipWidth = (id: WidgetId, slim: boolean) => (slim ? (WIDGET_COMPACT[id] ?? WIDGET_WIDTH[id]) : WIDGET_WIDTH[id]);
/** How far (px) either side of the pointer magnification reaches. */
const RANGE = 150;
/** Round 15 (Figma 392:21289, Dock hover): spring, stiffness 380, damping 30. */
const MAG_SPRING = { stiffness: 380, damping: 30 };
/** Room inside the app area's ends for the edit badges. */
const END_PAD = 8;
/** The soft edge's length (globals.css, Round 9: --dock-fade-a/b). */
const FADE = 30;
/** A side dock keeps this far from the desktop's top (below the top nav) and bottom. */
const SIDE_CLEAR = 80;

/** Extra size (px) of an icon at distance d from the pointer. */
const extraAt = (m: Metrics, d: number) => (m.max - m.icon) * Math.max(0, 1 - Math.abs(d) / RANGE);

/** The most a row of icons grows while magnified (the pointer on one icon of a long row). */
function maxGrowth(m: Metrics) {
  const pitch = m.icon + GAP;
  let e = extraAt(m, 0);
  for (let d = pitch; d < RANGE; d += pitch) e += 2 * extraAt(m, d);
  return Math.ceil(e);
}

/*
 * The viewport: `w` and `h` (window.innerWidth and innerHeight) pick the layout, as the
 * CSS media queries do; `room` is the layout viewport's width (the root's clientWidth),
 * what the dock is actually laid out in. They differ by a classic page scrollbar: the
 * site hides it on mouse and trackpad screens only, so a touch-screen laptop has one
 * (thin, about 10px), and a dock budgeted on innerWidth squeezed its group gaps under
 * 16px, with Edit next to go past its right end (round 17). Read on resize and on
 * subscribing (once per mount), never in render: a read of clientWidth while the
 * layout is dirty (a Scene switch's render) would force one.
 */
const SERVER_VP = "1440x900x1440";
let vpNow = SERVER_VP;
function readViewport() {
  vpNow = `${window.innerWidth}x${window.innerHeight}x${document.documentElement.clientWidth}`;
}
if (typeof window !== "undefined") readViewport();
// Module-level, so React subscribes once per mount, not on every render (each subscribe reads).
function subscribeViewport(cb: () => void) {
  const on = () => {
    const was = vpNow;
    readViewport();
    if (vpNow !== was) cb();
  };
  on();
  window.addEventListener("resize", on);
  return () => window.removeEventListener("resize", on);
}
const viewportNow = () => vpNow;
const viewportServer = () => SERVER_VP;

function useViewport() {
  const s = useSyncExternalStore(subscribeViewport, viewportNow, viewportServer);
  const [w, h, room] = s.split("x").map(Number);
  return { w, h, room };
}

/* ---------- Magnification, by transform only ----------
 *
 * Every icon keeps its layout slot. On pointer moves the dock works out each
 * icon's size and how far it moves along the dock so its neighbours make room,
 * and writes them into motion values that each icon springs to. Rest centres
 * are read once per hover (layout offsets, not rects), never per frame.
 *
 * - The apps fit: the whole row grows around the dock's centre, and the dock's
 *   glass scales with it.
 * - The apps scroll: Start and Search grow the dock as above; inside the app
 *   area the icon under the pointer stays put and the others move away from
 *   it, sliding under the area's soft edges. The area's size never changes.
 */

type Slot = { el: HTMLElement; app: boolean; size: MotionValue<number>; off: MotionValue<number> };

class DockMotion {
  slots = new Set<Slot>();
  /** The separator after Search. */
  sep = motionValue(0);
  /** The app area as a whole (only while it scrolls). */
  area = motionValue(0);
  /** Widgets and the system group (side docks). */
  right = motionValue(0);
  glass = motionValue(1);
  /** Bottom dock (round 15): the widget group's and the tray group's shift, and how much the glass grows on the right. */
  mid = motionValue(0);
  tray = motionValue(0);
  grow = motionValue(0);
  /** Bottom dock: how far each group gap can shrink before it reaches 16px. */
  private slack1 = 0;
  private slack2 = 0;
  bar: HTMLElement | null = null;
  scroller: HTMLElement | null = null;
  m: Metrics = DOCK_SIZES.M;
  vertical = false;
  scrolls = false;
  /** KD-011: a bottom dock as wide as its row: its glass has no room to grow, so the icons grow only into the free space inside it. */
  boxed = false;
  /** The app area's scroll offset, read at a measure after it scrolled or changed (never in the scroll event). */
  scroll = 0;
  scrollMax = 0;
  /** The app area changed since its scroll values were read: read them at the next measure. */
  private stale = true;
  markStale() {
    this.stale = true;
  }
  /** Reveals an element inside the app area (set by the app area). */
  reveal: (el: HTMLElement | null) => void = () => {};
  private geo: { start: number; k: number; len: number; scroll: number; spots: { s: Slot; c: number }[] } | null = null;
  private active = false;

  /** The dock's current shape (from a layout effect). */
  sync(bar: HTMLElement | null, m: Metrics, vertical: boolean, scrolls: boolean, boxed = false) {
    this.bar = bar;
    this.m = m;
    this.vertical = vertical;
    this.scrolls = scrolls;
    this.boxed = boxed;
  }
  /** The app area registers its scroll container and how to reveal an item in it. */
  attach(scroller: HTMLElement | null, reveal: (el: HTMLElement | null) => void) {
    this.scroller = scroller;
    this.reveal = reveal;
  }
  detach(scroller: HTMLElement | null) {
    if (this.scroller === scroller) this.scroller = null;
  }
  add(s: Slot) {
    this.slots.add(s);
    this.geo = null;
  }
  remove(s: Slot) {
    this.slots.delete(s);
    this.geo = null;
  }
  invalidate() {
    this.geo = null;
  }

  private measure() {
    const bar = this.bar;
    if (!bar) return null;
    const sc = this.scroller;
    if (this.stale && sc) {
      this.stale = false;
      this.scroll = this.vertical ? sc.scrollTop : sc.scrollLeft;
      this.scrollMax = this.vertical ? sc.scrollHeight - sc.clientHeight : sc.scrollWidth - sc.clientWidth;
    }
    const v = this.vertical;
    const r = bar.getBoundingClientRect();
    const len = (v ? bar.offsetHeight : bar.offsetWidth) || 1;
    const k = (v ? r.height : r.width) / len || 1;
    const spots: { s: Slot; c: number }[] = [];
    for (const s of this.slots) {
      if (!s.el.isConnected) continue;
      spots.push({ s, c: offsetIn(s.el, bar, v) + (v ? s.el.offsetHeight : s.el.offsetWidth) / 2 - (s.app ? this.scroll : 0) });
    }
    spots.sort((a, b) => a.c - b.c);
    if (!v) {
      // The group gaps, in layout px: the free space between the apps, the widgets and the tray.
      const g = (n: string) => bar.querySelector<HTMLElement>(`[data-g="${n}"]`)?.getBoundingClientRect() ?? null;
      const apps = g("apps");
      const wid = g("widgets");
      const tray = g("tray");
      if (apps && tray) {
        if (wid) {
          this.slack1 = Math.max(0, (wid.left - apps.right) / k - 16);
          this.slack2 = Math.max(0, (tray.left - wid.right) / k - 16);
        } else {
          this.slack1 = Math.max(0, (tray.left - apps.right) / k - 16);
          this.slack2 = -1;
        }
      }
    }
    this.geo = { start: v ? r.top : r.left, k, len, scroll: this.scroll, spots };
    return this.geo;
  }

  move(client: number) {
    const g = this.geo ?? this.measure();
    if (!g) return;
    this.active = true;
    const m = this.m;
    const pitch = m.icon + GAP;
    const p = (client - g.start) / g.k;
    const shift = g.scroll - this.scroll;
    const outer: { s: Slot; c: number; e: number }[] = [];
    const inner: { s: Slot; c: number; e: number }[] = [];
    for (const { s, c: c0 } of g.spots) {
      const c = s.app ? c0 + shift : c0;
      (s.app && this.scrolls ? inner : outer).push({ s, c, e: extraAt(m, p - c) });
    }
    let E = outer.reduce((a, x) => a + x.e, 0);
    // KD-011: a full-width bottom dock keeps its right margin. Its icons grow only into the free
    // space between its groups (down to 16px each); past that they grow less, all by the same
    // share, so the tray never moves and the glass never has to. Before, the tray moved right by
    // the rest and the glass's right cap was to follow it out of the dock's box: at 1366 Edit went
    // from 27px inside the glass's edge to on it (1307 to 1334).
    if (this.boxed && !this.vertical) {
      const room = this.slack1 + Math.max(0, this.slack2);
      if (E > room) {
        const f = E > 0 ? room / E : 0;
        for (const x of outer) x.e *= f;
        E = room;
      }
    }
    for (const x of [...outer, ...inner]) x.s.size.set(m.icon + x.e);
    let run = 0;
    let lead = 0;
    if (!this.vertical) {
      // Round 15, bottom dock: the apps grow to the right (Start keeps its place), into
      // the free space before the widgets; the widgets move only once that gap is down
      // to 16px, the tray only once the next one is too, and only then does the glass
      // grow (3-slice: its right cap follows the tray).
      for (const x of outer) {
        x.s.off.set(run + x.e / 2);
        run += x.e;
        if (!x.s.app) lead += x.e;
      }
      this.area.set(this.scrolls ? lead : 0);
      const mid = Math.max(0, E - this.slack1);
      const tray = this.slack2 < 0 ? mid : Math.max(0, mid - this.slack2);
      this.mid.set(mid);
      this.tray.set(tray);
      this.grow.set(tray);
      this.innerMove(inner, p, pitch);
      return;
    }
    for (const x of outer) {
      x.s.off.set(run + x.e / 2 - E / 2);
      run += x.e;
      if (!x.s.app) lead += x.e;
    }
    this.sep.set(lead - E / 2);
    this.area.set(this.scrolls ? lead - E / 2 : 0);
    this.right.set(E / 2);
    this.glass.set((g.len + E) / g.len);
    this.innerMove(inner, p, pitch);
  }

  private innerMove(inner: { s: Slot; c: number; e: number }[], p: number, pitch: number) {
    let run = 0;
    if (inner.length) {
      // The point under the pointer holds still: each icon left of it gives way by its own growth.
      let anchor = 0;
      for (const x of inner) anchor += x.e * Math.min(1, Math.max(0, (p - (x.c - pitch / 2)) / pitch));
      // At either end of the scroll there is no soft edge to slide under: the row grows away from that end.
      const En = inner.reduce((a, x) => a + x.e, 0);
      if (this.scroll <= 1) anchor = 0;
      else if (this.scroll >= this.scrollMax - 1) anchor = En;
      run = 0;
      for (const x of inner) {
        x.s.off.set(run + x.e / 2 - anchor);
        run += x.e;
      }
    }
  }

  reset() {
    this.geo = null;
    if (!this.active) return;
    this.active = false;
    for (const s of this.slots) {
      s.size.set(this.m.icon);
      s.off.set(0);
    }
    this.sep.set(0);
    this.area.set(0);
    this.right.set(0);
    this.glass.set(1);
    this.mid.set(0);
    this.tray.set(0);
    this.grow.set(0);
  }
}

/* ---------- One dock item ---------- */

/**
 * Entries only re-render when their own props change, not every time the dock
 * does (on hover, refraction on and off). A re-render of a layout-animated
 * item makes Framer Motion measure it, which forces layout.
 */
type EntryProps = {
  item: DockItem;
  index: number;
  count: number;
  m: Metrics;
  edge: Edge;
  dm: DockMotion;
  editing: boolean;
  touch: boolean;
  /** Widgets as square tiles (side docks). */
  compact: boolean;
  /** Round 15: the chip's compact form (its label hidden), when the bottom dock is tight. */
  slim: boolean;
  open: boolean;
  sceneId: SceneId;
  /** False for the first moments after load, while the saved setup and the real viewport settle: no layout or exit animations, so nothing slides over its neighbour. */
  settled: boolean;
  /** Being dragged: the item holds its slot as an empty gap that travels to where it will land. */
  placeholder: boolean;
  /** Changes whenever a neighbour moves, so this item re-renders and its layout animation runs. */
  flow: string;
  /** Round 17d: Framer layout animations on (edit mode only; see Dock). */
  layouts: boolean;
  reduced: boolean;
  /** #31: shown only while editing (past the live dock's widgets); hidden the moment editing ends. */
  editOnly?: boolean;
};

function sameEntry(a: EntryProps, b: EntryProps) {
  return (
    a.item.k === b.item.k &&
    a.item.id === b.item.id &&
    a.index === b.index &&
    a.count === b.count &&
    a.m === b.m &&
    a.edge === b.edge &&
    a.dm === b.dm &&
    a.editing === b.editing &&
    a.touch === b.touch &&
    a.compact === b.compact &&
    a.slim === b.slim &&
    a.open === b.open &&
    a.sceneId === b.sceneId &&
    a.settled === b.settled &&
    a.placeholder === b.placeholder &&
    a.flow === b.flow &&
    a.layouts === b.layouts &&
    a.editOnly === b.editOnly &&
    a.reduced === b.reduced
  );
}

/** An icon's slot: a fixed box that moves (along the dock) and scales its glyph, by transform only. */
function Magnify({ dm, app, vertical, m, children }: { dm: DockMotion; app: boolean; vertical: boolean; m: Metrics; children: (scale: MotionValue<number>) => ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useMotionValue(m.icon);
  const off = useMotionValue(0);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const s: Slot = { el, app, size, off };
    dm.add(s);
    return () => dm.remove(s);
  }, [dm, app, size, off]);
  useEffect(() => size.set(m.icon), [m.icon, size]);
  const sizeS = useSpring(size, MAG_SPRING);
  const offS = useSpring(off, MAG_SPRING);
  const scale = useTransform(sizeS, (s) => s / m.max);
  return (
    <motion.div ref={ref} className="relative" style={{ width: m.icon, height: m.icon, ...(vertical ? { y: offS } : { x: offS }) }}>
      {children(scale)}
    </motion.div>
  );
}

/** The label above (or beside) an icon, clear of the icon at its biggest. */
function Tip({ label, edge, m }: { label: string; edge: Edge; m: Metrics }) {
  const place = !isSide(edge) ? "left-1/2 -translate-x-1/2" : "top-1/2 -translate-y-1/2";
  const at = m.max + 8;
  const style = edge === "bottom" ? { bottom: at } : edge === "top" ? { top: at } : edge === "left" ? { left: at } : { right: at };
  return (
    <span className={`dock-tip pointer-events-none absolute z-20 whitespace-nowrap rounded-[8px] px-2 py-1 text-[12px] font-medium ${place}`} style={style}>
      {label}
    </span>
  );
}

/** Round 16: a dock on the left or right edge (top and bottom docks run along the screen). */
function isSide(edge: Edge) {
  return edge === "left" || edge === "right";
}

/** The run dot (Figma 464:27671); with attention it widens. */
function RunDot({ edge, wide }: { edge: Edge; wide?: boolean }) {
  const place =
    edge === "bottom"
      ? "-bottom-[6px] left-1/2 -translate-x-1/2"
      : edge === "top"
        ? "-top-[6px] left-1/2 -translate-x-1/2"
        : edge === "left"
          ? "-left-[6px] top-1/2 -translate-y-1/2"
          : "-right-[6px] top-1/2 -translate-y-1/2";
  return <span className={`td-run absolute rounded-full ${wide ? "is-wide" : ""} ${place} ${isSide(edge) ? "is-side" : ""}`} aria-hidden />;
}

function anchorFor(edge: Edge) {
  return edge === "bottom"
    ? { left: "50%", bottom: 0, x: "-50%", originX: 0.5, originY: 1 }
    : edge === "top"
      ? { left: "50%", top: 0, x: "-50%", originX: 0.5, originY: 0 }
      : edge === "left"
        ? { left: 0, top: "50%", y: "-50%", originX: 0, originY: 0.5 }
        : { right: 0, top: "50%", y: "-50%", originX: 1, originY: 0.5 };
}

/** The glyph at its biggest size, scaled down; it takes clicks at the size it is drawn. Round 16: badges, progress and attention scale with it. */
function AppGlyph({ item, box, scale, edge, marks }: { item: Extract<DockItem, { k: "app" }>; box: number; scale: MotionValue<number>; edge: Edge; marks?: ReactNode }) {
  return (
    <motion.span className="absolute grid place-items-center" style={{ width: box, height: box, scale, ...anchorFor(edge) }}>
      <AppIcon app={item.id} size={Math.round((box * 26) / 44)} />
      {marks}
    </motion.span>
  );
}

const ITEM_SPRING = { type: "spring" as const, stiffness: 420, damping: 32 };
const INSTANT = { duration: 0 };

/** Edit mode, on an item: tap or click the minus to remove it. */
/**
 * Round 24b (owner): the minus sits in the item's top-left corner, outside what it shows: for an
 * app, the corner of its slot (the icon is inset in it); for a widget chip, just above the
 * chip's rounded corner. Either way inside the dock's own padding, covering no text or icon.
 */
function RemoveBadge({ onRemove, touch, chip }: { onRemove: () => void; touch: boolean; chip: boolean }) {
  const at = chip ? (touch ? -12 : -10) : touch ? -8 : -6;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      // Never the start of a drag.
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onRemove}
      className={`remove-badge edit-badge absolute z-20 grid place-items-center rounded-full ${touch ? "is-touch" : ""}`}
      style={{ top: at, left: chip ? at + 2 : at }}
    >
      <KitMinus12 style={{ width: 9, height: 9 }} />
    </button>
  );
}

const DockEntry = memo(function DockEntry({
  item,
  index,
  count,
  m,
  edge,
  dm,
  editing,
  touch,
  compact,
  slim,
  open,
  sceneId,
  settled,
  placeholder,
  layouts,
  reduced,
  editOnly = false,
}: EntryProps) {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  const vertical = isSide(edge);
  const name = itemName(item);
  // #31 (CI on dc076d8, the edit overlay's first close frame): an edit-only chip (one the live dock
  // has no room for, shown only while editing) carries data-edit-only, which stays on its leaving
  // copy, and hides on the edit store's mark in the frame editing ends (globals.css), as the badges
  // do. Left to fade out, Framer kept it at its old place while the live chips took their saved
  // ones, over them (the dock clock's "4" at 1.52:1 under the GitHub streak chip).
  const editOnlyAttr = editOnly ? "" : undefined;

  useLayoutEffect(() => {
    const el = ref.current;
    if (el) zones.dockItems.set(index, el);
    return () => {
      if (zones.dockItems.get(index) === el) zones.dockItems.delete(index);
    };
  }, [index]);

  const removeHere = () => {
    const r = ref.current?.getBoundingClientRect();
    dock.remove(sceneId, index);
    if (r) edit.poof(r.left + r.width / 2, r.top + r.height / 2);
    edit.say(`Removed ${name}.`);
  };

  const onKey = (e: KeyboardEvent) => {
    const back = vertical ? "ArrowUp" : "ArrowLeft";
    const fwd = vertical ? "ArrowDown" : "ArrowRight";
    if (e.key === back || e.key === fwd) {
      e.preventDefault();
      const to = Math.max(0, Math.min(count - 1, index + (e.key === back ? -1 : 1)));
      if (to === index) return;
      dock.move(sceneId, index, to);
      edit.say(`${name}, position ${to + 1} of ${count}.`);
      // Keep the moved item in view inside the app area.
      requestAnimationFrame(() => requestAnimationFrame(() => dm.reveal(ref.current)));
    } else if (e.key === "Delete" || e.key === "Backspace") {
      e.preventDefault();
      // Keep focus in the dock: move it to the neighbour first.
      const next = zones.dockItems.get(index + 1) ?? zones.dockItems.get(index - 1);
      next?.querySelector<HTMLElement>("[data-handle]")?.focus();
      removeHere();
    }
  };

  // Edit mode: a handle covers the item so its own buttons don't fire. Mouse
  // and pen drag at once; touch picks the item up with a long press, so a
  // swipe still scrolls the page, or the app area along the dock.
  const handle = editing && (
    <button
      type="button"
      data-handle
      aria-label={`${name}. ${touch ? "Hold, then drag to move." : "Drag to move, or use arrow keys. Delete removes."}`}
      className={`dock-handle absolute inset-0 z-10 cursor-grab rounded-[12px] active:cursor-grabbing ${touch ? "touch-manipulation" : "touch-none"}`}
      onKeyDown={onKey}
      onFocus={() => dm.reveal(ref.current)}
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        const src = { from: "dock" as const, index, item };
        beginDrag(e, src, { onDrop: (t, x, y) => applyDrop(sceneId, src, t, x, y) });
      }}
    />
  );
  const live = editing && !placeholder;
  const badge = live && <RemoveBadge onRemove={removeHere} touch={touch} chip={item.k === "widget" && !vertical && !compact} />;
  // While dragged, the item keeps its size but shows as an empty slot.
  const slot = placeholder && <span className="drop-gap absolute inset-0 rounded-[12px]" aria-hidden />;

  const bounce = () => {
    if (!reduced) controls.start(vertical ? { x: edge === "left" ? [0, 8, 0, 2, 0] : [0, -8, 0, -2, 0] } : { y: [0, -10, 0, -3, 0] }, { duration: 0.55, ease: "easeOut" });
  };

  // Wiggle: a slightly different phase per item so the dock doesn't move as one.
  const wiggles = live && !reduced;
  const wiggle = wiggles ? { animationDelay: `${(index % 4) * -0.09}s` } : undefined;
  const transition = reduced ? INSTANT : ITEM_SPRING;

  // The widget itself only re-renders when it changes, not when its slot does.
  const isWidget = item.k === "widget";
  const widgetBody = useMemo(
    () =>
      !isWidget ? null : vertical || compact ? (
        <WidgetTile id={item.id} size={m.icon + 4} />
      ) : (
        <div style={{ zoom: m.zoom, width: chipWidth(item.id, slim), height: CHIP_H }}>
          <Widget id={item.id} scene={sceneId} compact={slim} />
        </div>
      ),
    [isWidget, item.id, vertical, compact, slim, m, sceneId],
  );

  if (item.k === "widget") {
    return (
      <motion.div
        ref={ref}
        layout={layouts ? "position" : false}
        data-dock-item={item.id}
        data-k="widget"
        role="group"
        aria-label={name}
        className="relative shrink-0 self-center"
        data-edit-only={editOnlyAttr}
        initial={settled ? { opacity: 0, scale: 0.7 } : false}
        animate={{ opacity: 1, scale: 1 }}
        exit={settled && editing ? { opacity: 0, scale: 0.6, transition: { duration: reduced ? 0 : 0.16 } } : undefined}
        transition={transition}
      >
        <div
          className={`${wiggles ? "wiggle is-wide" : ""} ${vertical || compact ? "" : "dock-chip gc-surface overflow-hidden rounded-[20px]"} ${placeholder ? "opacity-0" : ""}`}
          style={wiggle}
        >
          {widgetBody}
        </div>
        {slot}
        {handle}
        {badge}
      </motion.div>
    );
  }

  const icon = appIconHandlers(item.id, index, open);
  return (
    <motion.div
      ref={ref}
      layout={layouts ? "position" : false}
      data-dock-item={item.id}
      data-k="app"
      className="dock-item relative shrink-0"
      data-edit-only={editOnlyAttr}
      initial={settled ? { opacity: 0, scale: 0.6 } : false}
      animate={{ opacity: 1, scale: 1 }}
      exit={settled && editing ? { opacity: 0, scale: 0.6, transition: { duration: reduced ? 0 : 0.16 } } : undefined}
      transition={transition}
      {...(editing ? {} : icon.slot)}
    >
      <Magnify dm={dm} app vertical={vertical} m={m}>
        {(scale) => (
          <>
            <motion.div className={`absolute inset-0 ${wiggles ? "wiggle" : ""} ${placeholder ? "opacity-0" : ""}`} style={wiggle} animate={controls}>
              {!editing ? (
                <button
                  type="button"
                  aria-label={`${name}${appStateLabel(sceneId, item.id, open)}`}
                  // The app menu is a context menu (right-click, Shift+F10 or the Menu key), not what
                  // Enter opens, so no aria-haspopup (it promised a menu that a press never opens).
                  aria-keyshortcuts="Shift+F10"
                  className="absolute inset-0"
                  onClick={bounce}
                  onFocus={(e) => dm.reveal(e.currentTarget)}
                  {...icon.button}
                >
                  <AppGlyph item={item} box={m.max} scale={scale} edge={edge} marks={<AppMarks scene={sceneId} app={item.id} box={m.max} running={open} />} />
                </button>
              ) : (
                <AppGlyph item={item} box={m.max} scale={scale} edge={edge} />
              )}
            </motion.div>
            {!editing && <Tip label={name} edge={edge} m={m} />}
            {open && !editing && <RunDot edge={edge} wide={!!appState(sceneId, item.id)?.attention} />}
            {slot}
            {handle}
            {badge}
          </>
        )}
      </Magnify>
    </motion.div>
  );
}, sameEntry);

/* ---------- Fixed parts ---------- */

function Separator({ vertical, offset }: { vertical: boolean; offset?: MotionValue<number> }) {
  const style = offset ? (vertical ? { y: offset } : { x: offset }) : undefined;
  return vertical ? (
    <motion.span className="my-1 h-px w-6 shrink-0 self-center bg-[var(--ink-4)]" style={style} aria-hidden />
  ) : (
    <motion.span className="mx-1 mb-[6px] h-6 w-px shrink-0 self-end bg-[var(--ink-4)]" style={style} aria-hidden />
  );
}

/** Lifts a 40px control so its centre sits on the dock's centre line. */
function centerLift(m: Metrics, h = 40) {
  return m.bar / 2 - h / 2 - m.pad;
}

/** Edit and Done share one fixed width, so switching never resizes or shifts the dock. */
const EDIT_WIDE = 73;

function EditButton({ wide, vertical }: { wide: boolean; vertical: boolean; m?: Metrics }) {
  // Reads edit mode itself, so it flips in the click's own frame.
  const editing = useEditing();
  const btn = useRef<HTMLButtonElement>(null);
  // Done or Esc with focus in the panel: focus comes here in the commit that ends editing, before
  // the browser can see the panel inert with focus inside it (editMode.ts, focusEditPending).
  useLayoutEffect(() => {
    if (!editing && edit.takeFocus()) btn.current?.focus({ preventScroll: true });
  }, [editing]);
  return (
    <button
      ref={btn}
      type="button"
      data-edit-toggle
      onClick={() => (editing ? edit.stop() : edit.start())}
      aria-pressed={editing}
      aria-label={editing ? "Done editing the dock" : "Edit the dock"}
      className={`edit-btn flex shrink-0 items-center justify-center gap-1.5 rounded-[12px] leading-none ${
        vertical ? "h-10 w-10 self-center" : `dock-edit h-9 self-center ${wide ? "t-title pl-3 pr-3.5" : "w-10"}`
      } ${editing ? "is-on" : ""}`}
      style={vertical ? undefined : { width: wide ? EDIT_WIDE : undefined }}
    >
      {/* Round 24b (owner): Done is the word alone (its checkmark was cut off at this width); the
          narrow and side docks keep the checkmark, whole. */}
      {editing ? (!wide || vertical) && <KitCheck16 style={{ width: 16, height: 16 }} /> : <KitEdit16 style={{ width: 16, height: 16 }} />}
      {wide && !vertical && <span>{editing ? "Done" : "Edit"}</span>}
    </button>
  );
}

/* ---------- The app area ---------- */

const WHEEL_LINE = 16;
/** How long after the last wheel or drag step the area settles on an icon. */
const SETTLE_MS = 140;
/** Auto-scroll while dragging near the area's ends: zone width and top speed (px per frame). */
const EDGE_ZONE = 44;
const EDGE_SPEED = 11;

type AreaProps = {
  dm: DockMotion;
  bar: RefObject<HTMLDivElement | null>;
  m: Metrics;
  edge: Edge;
  /** The apps don't all fit: the area scrolls, `len` px long. */
  scrolls: boolean;
  len: number;
  /** An app is being dragged (from the dock or the tray). */
  dragApp: boolean;
  /** Ids of the apps in the area, to reveal one that was just added. */
  ids: string;
  settled: boolean;
  reduced: boolean;
  /** Round 17d: Framer layout animations on (edit mode only; see Dock). */
  layouts: boolean;
  children: ReactNode;
};

/**
 * The app icons, in a scroll container when they don't all fit. Wheel and
 * trackpad scroll it (a vertical wheel scrolls it along the dock), a mouse
 * drag scrolls it, focus follows arrow keys icon by icon, and it snaps per
 * icon (CSS scroll-snap). Soft edges and small chevrons show only where there
 * is more. While dragging an app in Edit mode, the area scrolls by itself near
 * its ends.
 */
function AppArea({ dm, bar, m, edge, scrolls, len, dragApp, ids, settled, reduced, layouts, children }: AreaProps) {
  const vertical = isSide(edge);
  const pitch = m.icon + GAP;
  const box = useRef<HTMLDivElement>(null);
  const sc = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLSpanElement>(null);
  const last = useRef<HTMLSpanElement>(null);
  const [more, setMore] = useState({ before: false, after: false });
  const areaS = useSpring(dm.area, MAG_SPRING);

  // One small engine for every way the area scrolls: a target the position eases
  // to, CSS snapping held off while it moves, then a settle onto an icon.
  const ctl = useRef({ pos: 0, target: 0, raf: 0, settle: 0, unfree: 0 });
  const api = useMemo(() => {
    const el = () => sc.current;
    const read = () => {
      const s = el();
      return s ? (vertical ? s.scrollTop : s.scrollLeft) : 0;
    };
    const write = (v: number) => {
      const s = el();
      if (!s) return;
      if (vertical) s.scrollTop = v;
      else s.scrollLeft = v;
    };
    const max = () => {
      const s = el();
      return s ? Math.max(0, vertical ? s.scrollHeight - s.clientHeight : s.scrollWidth - s.clientWidth) : 0;
    };
    const free = (on: boolean) => {
      const c = ctl.current;
      window.clearTimeout(c.unfree);
      el()?.classList.toggle("is-free", on);
    };
    const settle = (delay = SETTLE_MS) => {
      const c = ctl.current;
      window.clearTimeout(c.settle);
      c.settle = window.setTimeout(() => {
        if (c.raf) return;
        const s = el();
        if (!s) return;
        const at = read();
        // The nearest snap point: an item's start (as CSS snapping would pick), or the end.
        const end = max();
        let to = end;
        for (const item of s.querySelectorAll<HTMLElement>("[data-k]")) {
          const p = Math.min(end, Math.max(0, offsetIn(item, s, vertical) - END_PAD));
          if (Math.abs(p - at) < Math.abs(to - at)) to = p;
        }
        // Snapping comes back once the settle has landed (scrollend, or a timeout where it isn't supported).
        const unfree = () => {
          window.clearTimeout(c.unfree);
          s.removeEventListener("scrollend", unfree);
          s.classList.remove("is-free");
        };
        if (Math.abs(to - at) > 0.5 && !reduced) {
          s.addEventListener("scrollend", unfree, { once: true });
          c.unfree = window.setTimeout(unfree, 800);
          s.scrollTo({ [vertical ? "top" : "left"]: to, behavior: "smooth" });
        } else {
          if (Math.abs(to - at) > 0.5) s.scrollTo({ [vertical ? "top" : "left"]: to });
          unfree();
        }
      }, delay);
    };
    const step = () => {
      const c = ctl.current;
      const next = reduced ? c.target : c.pos + (c.target - c.pos) * 0.32;
      c.pos = Math.abs(c.target - next) < 0.5 ? c.target : next;
      write(c.pos);
      rehitDrag();
      if (c.pos === c.target) {
        c.raf = 0;
        if (!edit.get().drag) settle();
      } else c.raf = requestAnimationFrame(step);
    };
    /** Scrolls by d px (layout px), eased. */
    const nudge = (d: number) => {
      const c = ctl.current;
      if (!c.raf) c.pos = c.target = read();
      c.target = Math.max(0, Math.min(max(), c.target + d));
      free(true);
      window.clearTimeout(c.settle);
      if (!c.raf) c.raf = requestAnimationFrame(step);
    };
    /** Jumps to v at once (pointer drags and auto-scroll). */
    const jump = (v: number) => {
      const c = ctl.current;
      cancelAnimationFrame(c.raf);
      c.raf = 0;
      c.pos = c.target = Math.max(0, Math.min(max(), v));
      free(true);
      write(c.pos);
      rehitDrag();
    };
    /** Brings an element inside the area fully into view. */
    const reveal = (node: HTMLElement | null) => {
      const s = el();
      if (!node || !s || !s.contains(node) || !s.classList.contains("is-scroll")) return;
      const item = node.closest<HTMLElement>("[data-k]") ?? node;
      const a = offsetIn(item, s, vertical);
      const b = a + (vertical ? item.offsetHeight : item.offsetWidth);
      const at = read();
      const view = vertical ? s.clientHeight : s.clientWidth;
      // Clear of the soft edge on either side (snapping then rounds to an icon).
      const to = a - FADE < at ? a - FADE : b + FADE > at + view ? b + FADE - view : at;
      if (Math.abs(to - at) > 0.5) s.scrollTo({ [vertical ? "top" : "left"]: Math.max(0, to), behavior: reduced ? "auto" : "smooth" });
    };
    return { read, nudge, jump, settle, free, reveal, max };
  }, [vertical, reduced]);

  useLayoutEffect(() => {
    const el = sc.current;
    zones.apps = el;
    dm.attach(el, api.reveal);
    return () => {
      if (zones.apps === el) zones.apps = null;
      dm.detach(el);
    };
  }, [dm, api]);

  // The magnifier reads the scroll offset from here, never on pointer moves.
  useEffect(() => {
    const el = sc.current;
    if (!el) return;
    // Round 17c: no read in the scroll event either. A Scene switch changes the apps, the
    // row clamps its scroll, and the event came after the commit's writes and forced a
    // layout of the page. The offsets are read at the magnifier's next measure instead.
    const on = () => {
      dm.markStale();
      dm.invalidate();
    };
    // Round 15: no read here at all. Even a frame after a commit (a Scene switch
    // changes the apps) it forced a restyle and layout into its own long task. The
    // values are read where the dock measures anyway, on the pointer's first move
    // (DockMotion.measure), and on every scroll.
    dm.markStale();
    el.addEventListener("scroll", on, { passive: true });
    return () => {
      el.removeEventListener("scroll", on);
    };
  }, [dm, vertical, scrolls, len, ids]);

  // Soft edges and chevrons: two 1px markers at the ends of the row, watched by an observer.
  useEffect(() => {
    const root = sc.current;
    if (!scrolls || !root || !first.current || !last.current) {
      setMore({ before: false, after: false });
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        setMore((prev) => {
          let { before, after } = prev;
          for (const e of entries) {
            if (e.target === first.current) before = !e.isIntersecting;
            else if (e.target === last.current) after = !e.isIntersecting;
          }
          return before === prev.before && after === prev.after ? prev : { before, after };
        });
      },
      { root, rootMargin: vertical ? "-1px 0px" : "0px -1px" },
    );
    io.observe(first.current);
    io.observe(last.current);
    return () => io.disconnect();
  }, [scrolls, vertical, len]);

  // Wheel and trackpad, anywhere on the dock: along the dock, never the page.
  useEffect(() => {
    const el = bar.current;
    if (!el || !scrolls) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey) return;
      const unit = e.deltaMode === 1 ? WHEEL_LINE : e.deltaMode === 2 ? len : 1;
      const d = vertical ? e.deltaY || e.deltaX : Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (!d) return;
      e.preventDefault();
      e.stopPropagation();
      api.nudge(d * unit);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [bar, scrolls, vertical, len, api]);

  // Mouse or pen drag on the app area scrolls it. A press that starts an item
  // drag (Edit mode) is already taken: beginDrag prevents its default.
  const onPointerDown = (e: ReactPointerEvent) => {
    if (!scrolls || e.button !== 0 || e.pointerType === "touch" || e.defaultPrevented) return;
    const s = sc.current;
    if (!s) return;
    const start = vertical ? e.clientY : e.clientX;
    const k = (vertical ? s.getBoundingClientRect().height / (s.offsetHeight || 1) : s.getBoundingClientRect().width / (s.offsetWidth || 1)) || 1;
    const from = api.read();
    let dragging = false;
    const move = (ev: PointerEvent) => {
      const d = ((vertical ? ev.clientY : ev.clientX) - start) / k;
      if (!dragging && Math.abs(d) < 5) return;
      if (!dragging) {
        dragging = true;
        s.setAttribute("data-grabbing", "");
      }
      api.jump(from - d);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      if (!dragging) return;
      s.removeAttribute("data-grabbing");
      // The click that ends a drag is not a click on an icon.
      const stop = (ev: MouseEvent) => {
        ev.stopPropagation();
        ev.preventDefault();
      };
      window.addEventListener("click", stop, { capture: true, once: true });
      window.setTimeout(() => window.removeEventListener("click", stop, { capture: true }), 300);
      api.settle(0);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  // Dragging an app near the area's ends scrolls it, faster the closer to the edge.
  useEffect(() => {
    const el = box.current;
    if (!dragApp || !scrolls || !el) return;
    api.free(true);
    const r = el.getBoundingClientRect();
    const [a0, a1] = vertical ? [r.top, r.bottom] : [r.left, r.right];
    const [c0, c1] = vertical ? [r.left - 48, r.right + 48] : [r.top - 48, r.bottom + 48];
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Speed per 60fps frame, scaled by the real frame time, so slow frames don't slow it down.
      const dt = Math.min(3, Math.max(0, (now - last) / (1000 / 60)));
      last = now;
      const along = vertical ? pointer.y.get() : pointer.x.get();
      const across = vertical ? pointer.x.get() : pointer.y.get();
      let v = 0;
      if (across >= c0 && across <= c1) {
        if (along < a0 + EDGE_ZONE && along > a0 - 80) v = -EDGE_SPEED * Math.min(1, (a0 + EDGE_ZONE - along) / EDGE_ZONE);
        else if (along > a1 - EDGE_ZONE && along < a1 + 80) v = EDGE_SPEED * Math.min(1, (along - (a1 - EDGE_ZONE)) / EDGE_ZONE);
      }
      if (v) {
        const at = api.read();
        const to = Math.max(0, Math.min(api.max(), at + v * dt));
        if (to !== at) api.jump(to);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      api.settle(0);
    };
  }, [dragApp, scrolls, vertical, api]);

  // An app added from the tray lands at the end: bring it into view.
  const prevIds = useRef(ids);
  useEffect(() => {
    const before = new Set(prevIds.current.split(","));
    prevIds.current = ids;
    if (!settled || !scrolls) return;
    // Round 17c: one app added is an add; a Scene switch changes the whole row (no reveal,
    // no layout read in the switch).
    const fresh = ids.split(",").filter((id) => id && !before.has(id));
    if (fresh.length !== 1) return;
    const added = fresh[0];
    const t = window.setTimeout(() => api.reveal(sc.current?.querySelector<HTMLElement>(`[data-dock-item="${added}"]`) ?? null), 60);
    return () => window.clearTimeout(t);
  }, [ids, settled, scrolls, api]);

  // Room around the row inside the scroll box, so tips, magnified icons, run
  // dots and edit badges are never cut off; the margins take it back out.
  const across = m.max - m.icon + 44;
  const ext = vertical
    ? {
        marginTop: -END_PAD,
        marginBottom: -END_PAD,
        ...(scrolls ? { height: `calc(100% + ${2 * END_PAD}px)` } : {}),
        ...(edge === "left" ? { paddingLeft: 8, marginLeft: -8, paddingRight: 190, marginRight: -190 } : { paddingRight: 8, marginRight: -8, paddingLeft: 190, marginLeft: -190 }),
      }
    : edge === "top"
      ? { paddingBottom: across, marginBottom: -across, paddingTop: 8, marginTop: -8, marginLeft: -END_PAD, marginRight: -END_PAD }
      : { paddingTop: across, marginTop: -across, paddingBottom: 8, marginBottom: -8, marginLeft: -END_PAD, marginRight: -END_PAD };
  const row = vertical ? { paddingBlock: END_PAD, gap: GAP } : { paddingInline: END_PAD, gap: GAP };

  const by = (dir: -1 | 1) => {
    const s = sc.current;
    if (!s) return;
    api.free(false);
    const step = Math.max(pitch, Math.floor((len - pitch) / pitch) * pitch) * dir;
    s.scrollBy({ [vertical ? "top" : "left"]: step, behavior: reduced ? "auto" : "smooth" });
  };
  const Back = vertical ? KitChevronUp12 : KitChevronLeft12;
  const Fwd = vertical ? KitChevronDown12 : KitChevronRight12;

  return (
    <motion.div
      ref={box}
      layout={layouts ? "position" : false}
      // KD-031: no layout slide with reduced motion (the row slid about 20px on a Scene change in Edit).
      transition={reduced ? { layout: INSTANT } : undefined}
      className={`dock-apps relative shrink-0 ${vertical ? "is-vertical" : "self-end"} ${scrolls ? "is-scroll" : ""} ${more.before ? "more-before" : ""} ${more.after ? "more-after" : ""}`}
      style={scrolls ? (vertical ? { height: len, width: m.icon } : { width: len, height: m.icon }) : vertical ? { width: m.icon } : { height: m.icon }}
      onPointerDown={onPointerDown}
    >
      {/* No pointer events of its own: the scroller's negative top margin (room
          for magnified icons) collapses through this wrapper and lifts it 58px
          above the dock, where it covered the hero's Scene keys 4 to 7. The row inside takes the pointer. */}
      <motion.div className="pointer-events-none h-full w-full" style={vertical ? { y: areaS } : { x: areaS }}>
        <motion.div
          ref={sc}
          layoutScroll
          data-lenis-prevent
          className={`dock-scroller pointer-events-none relative ${scrolls ? "is-scroll" : ""} ${vertical ? "is-vertical" : ""}`}
          style={ext}
        >
          <div className={`dock-row pointer-events-auto relative flex ${vertical ? "w-max flex-col" : "w-max items-end"}`} style={row}>
            <span ref={first} className={`pointer-events-none absolute ${vertical ? "inset-x-0 top-0 h-px" : "inset-y-0 left-0 w-px"}`} aria-hidden />
            {children}
            <span ref={last} className={`pointer-events-none absolute ${vertical ? "inset-x-0 bottom-0 h-px" : "inset-y-0 right-0 w-px"}`} aria-hidden />
          </div>
        </motion.div>
      </motion.div>
      {scrolls && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-label={vertical ? "Scroll apps up" : "Scroll apps left"}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => by(-1)}
            className={`dock-chev is-back ${more.before ? "is-on" : ""}`}
          >
            <Back aria-hidden style={{ width: 10, height: 10 }} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label={vertical ? "Scroll apps down" : "Scroll apps right"}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => by(1)}
            className={`dock-chev is-fwd ${more.after ? "is-on" : ""}`}
          >
            <Fwd aria-hidden style={{ width: 10, height: 10 }} />
          </button>
        </>
      )}
    </motion.div>
  );
}

/* ---------- The dock ---------- */

/** No props: it re-renders for its own state (setup, edit mode, Scene, viewport), never for the hero's. */
export const Dock = memo(function Dock() {
  const { style, reduced } = useScene();
  // Round 15 (the Scene switch's long task): the dock takes a new Scene in its own
  // commit, a frame after the page's (useLaggedScene).
  const scene = useLaggedScene(1);
  const setup = useSetup();
  // Edit mode reaches the dock in a transition (badges, wiggle), after the frame
  // that shows the Edit button and the tray; a drag re-renders it at once.
  const editing = useEditingLate();
  const drag = useDrag();
  const vp = useViewport();
  const touch = vp.w < 768;
  const edge: Edge = touch ? "bottom" : setup.edge;
  const vertical = isSide(edge);
  // Round 16 (Figma 475:28875): the pill, on the top or bottom edge (never on phones).
  const pill = !touch && !vertical && setup.shape === "pill";
  const m = DOCK_SIZES[touch ? "M" : setup.size];
  const layer = useRef<HTMLDivElement>(null);

  const bar = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<HTMLDivElement>(null);
  // Round 16: the running apps (the Desktop Scene's sample, less any closed from their menu).
  const running = useRunningApps(scene.id);
  // Review switches (?tiles=full|icon, store.ts), re-read on a "kd-tiles" event.
  const tileFlagsNow = useTileFlags();
  // The pill's own width, for its glass (3-slice while magnified). A ResizeObserver, never per frame.
  const [pillW, setPillW] = useState(0);
  useEffect(() => {
    const el = bar.current;
    if (!el || !pill) return;
    const ro = new ResizeObserver(([e]) => setPillW(Math.round(e.borderBoxSize?.[0]?.inlineSize ?? e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [pill]);
  const [dm] = useState(() => new DockMotion());
  // Round 15: search opens inline in the dock (DockSearch.tsx).
  const searchBtn = useRef<HTMLButtonElement>(null);
  const [searching, setSearching] = useState(false);
  const closeSearch = useCallback(() => setSearching(false), []);
  const still = reduced || editing;
  // Hold layout animations until the saved setup and the real viewport are in.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), 600);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => loadSetup(), []);
  useEffect(() => music.select(SCENE_TRACK[scene.id]), [scene.id]);
  // Edit mode leaves the page scrollable. Only a drag holds it still, so the
  // drop zones stay where they were measured.
  const dragging = !!drag;
  useEffect(() => {
    if (!dragging) return;
    lockScroll(true);
    return () => lockScroll(false);
  }, [dragging]);
  // Esc: first cancels a drag, then means Done. #40 (kd "esc", CPU 4x): listening from mount and
  // asking the store at the key, not from the late edit flag (a frame and a transition after the
  // panel opens): on a slow PC an Esc pressed in that time did nothing.
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !edit.get().editing) return;
      if (edit.get().drag) return edit.cancelDrag();
      // KD tester (Esc in the Edit panel): focus was in the panel or on a dock item's handle,
      // both gone or inert once editing ends, so it fell to the page. It goes back to the Edit
      // button, as Done does, in the commit that ends editing (EditButton).
      const at = document.activeElement;
      const inside = !at || at === document.body || !!at.closest(".edit-tray, .kdock");
      edit.stop(inside);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => {
    if (!editing) return;
    // A long-pressed item follows the finger instead of the page scrolling.
    document.addEventListener("touchmove", touchGuard, { passive: false });
    return () => document.removeEventListener("touchmove", touchGuard);
  }, [editing]);
  // The dock's size, for the tray: it takes the dock's width and sits on its
  // top edge. Layout size only, so magnification (transforms) never changes it.
  useEffect(() => {
    const el = bar.current;
    const host = layer.current;
    if (!el || !host) return;
    const ro = new ResizeObserver(() => {
      // Round 24b: the box as drawn (a dock zoomed to fit while editing reports its unzoomed
      // size to the observer). Read in the observer's callback, after layout: free.
      const r = el.getBoundingClientRect();
      const w = r.width;
      const h = r.height;
      host.style.setProperty("--kdock-w", `${Math.round(w)}px`);
      host.style.setProperty("--kdock-h", `${Math.ceil(h)}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const layout = layoutOf(setup, scene.id);
  const items = layout.items;

  // While dragging, the dragged item keeps its slot as a placeholder; an item
  // from the tray or the desktop opens a fresh gap. Over the dock that slot
  // travels to the drop point; elsewhere it waits where it was.
  const src = drag?.source;
  const srcIndex = src?.from === "dock" ? src.index : -1;
  const srcItem: DockItem | null = !src ? null : src.from === "overlay" ? { k: "widget", id: src.id } : src.item;
  const target = drag?.target?.kind === "dock" ? drag.target.index : -1;
  const insertAt = target >= 0 ? target : srcIndex;
  const rest = srcIndex >= 0 ? items.filter((_, i) => i !== srcIndex) : items;
  const restIdx = rest.map((_, j) => (srcIndex >= 0 && j >= srcIndex ? j + 1 : j));

  // Sizes, from the metrics (nothing measured): what's fixed, the widgets, and
  // what's left for the apps. Room for the magnified dock to grow is kept free.
  const wide = vp.w >= 1280 && !vertical;
  const pitch = m.icon + GAP;
  const pad = 16;
  const lead = vp.w >= 640 ? 2 * pitch + 13 : 0;
  // The tray (from 640 up), Wallpaper and Edit, after a separator; Show desktop at the far end.
  const quick = vp.w >= 640;
  const sys = 13 + ((quick ? SIDE_TRAY_LEN + GAP : 0) + 40 + GAP + (wide ? EDIT_WIDE : 40) + GAP + PART_W.showDesktop) * m.zoom;
  // A side dock stays clear of the top nav's band, and centred.
  const space = vertical ? vp.h - 2 * SIDE_CLEAR : vp.w - 24;
  // The widgets in the dock, with the slot of one being dragged (its placeholder or a fresh gap).
  const widgetsShown: DockItem[] = [...rest.filter((i) => i.k === "widget"), ...(srcItem?.k === "widget" && insertAt >= 0 ? [srcItem] : [])];
  const span = (i: DockItem, asTiles: boolean) => (i.k === "app" ? m.icon : asTiles ? m.icon + 4 : WIDGET_WIDTH[i.id] * m.zoom) + GAP;
  const appCount = rest.filter((i) => i.k === "app").length + (srcItem?.k === "app" && insertAt >= 0 ? 1 : 0);
  const minApps = Math.min(appCount, 3) * pitch - GAP;
  const realWidgets = rest.filter((i) => i.k === "widget");
  // Side docks: widgets join the app area as tiles when they must (as in round 13).
  const own = (i: DockItem) => (scene.widgets as string[]).includes(i.id);
  const areaOrder = [...realWidgets.filter((i) => !own(i)), ...realWidgets.filter(own)];
  const fitSide = (grow: number) => {
    const room = space - grow;
    const fixedRoom = room - (pad + lead + GAP + widgetsShown.reduce((a, i) => a + span(i, true), 0) + sys);
    let appRoom = fixedRoom;
    let inArea = 0;
    while (appRoom < minApps && inArea < areaOrder.length) appRoom += span(areaOrder[inArea++], true);
    const areaLen = (appCount ? appCount * pitch - GAP : 0) + areaOrder.slice(0, inArea).reduce((a, i) => a + span(i, true), 0);
    const scrolls = areaLen > appRoom + 0.5;
    const len = Math.max(pitch - GAP, Math.floor((appRoom + GAP) / pitch) * pitch - GAP);
    return { tiles: true, inArea, scrolls, len, shown: widgetsShown.length, hide: null, slim: new Set<string>(), plan: plan0, fit: 1 };
  };

  /*
   * The bottom (and round 16: top) dock (Figma 392:21241). As wide as the nav: 32px
   * in from each screen edge (16px on phones). Three groups: apps on the left,
   * widgets in the middle, the tray and buttons on the right; the free space goes
   * between the groups. A label hides when a group gap would fall under 16px.
   *
   * Round 16 (Figma 429:23293, 466:27477): the tray holds the system tiles
   * (Battery, Wi-Fi, Sound, Clock) and the taskbar parts (privacy dots, the
   * overflow chevron, the language, the bell). Battery, Wi-Fi and Sound are
   * icon-only and the language and privacy hidden to start with; when it gets
   * tight the dock collapses in the order in dock/collapse.ts (round 32: the
   * Calendar goes first and whole; from 1280 the apps and the language outrank
   * the other widgets). Whatever room is left gives back the language and
   * privacy, then the full tiles. The Clock never drops (full from 1280, Compact
   * below). Phones (390): Start and three apps, no widgets and no tray (they sit
   * in the Control Center), no labels; Wallpaper and Edit stay.
   *
   * Round 32 results, size M, measured in the browser (apps shown, tray):
   *   1920  | every Scene keeps its widgets and the Calendar; the Desktop (8 apps)
   *         | gives the Calendar and GitHub streak for the language
   *   1536  | 5 or 6 apps, the language; no Calendar
   *   1366  | 5 apps, the language, in every Scene; no Calendar
   */
  const phone = vp.w < 640;
  const inset = vp.w >= 768 ? 32 : 16;
  // Laid out in the layout viewport (without a classic scrollbar), so the budget is too.
  const barW = vp.room - 2 * inset;
  // Padding: 10 + 1 (rim) on the left, 8 + 1 on the right.
  const inner = barW - 20;
  const forced = tileFlagsNow.tiles;
  // Something uses the camera and mic: the call on the Desktop calendar chip, the stream, a design review in Create.
  const privacyNow = scene.id === "desktop" || scene.id === "stream" || scene.id === "create";
  const plan0: TrayPlan = { tiles: forced ?? "icon", extras: false, privacy: privacyNow, clock: vp.w >= 1280 ? "full" : "compact" };
  // The tray group: the tray, a separator, Wallpaper (48), Edit, Show desktop (8), 6px apart.
  // Round 17c: the group is zoomed with the dock size (m.zoom), like the widget chips.
  const trayGroupW = (p: TrayPlan) => (phone ? 48 + GAP + 40 : trayLength(p, setup.battery) + GAP + 1 + GAP + 48 + GAP + (wide ? EDIT_WIDE : 40) + GAP + PART_W.showDesktop) * m.zoom;
  const fitBottom = (edit = editing) => {
    const apps = rest.filter((i) => i.k === "app");
    const ws = phone ? [] : widgetsShown.slice(0, MAX_WIDGETS_IN_DOCK);
    const appsW = (k: number) => (phone ? 1 : 2) * m.icon + k * m.icon + (phone ? k : k + 1) * GAP;
    const chipW = (id: string, slim: boolean) => chipWidth(id as WidgetId, slim) * m.zoom;
    // Round 24b (owner): while editing, every item in the dock is on screen: all its apps and
    // widgets, no hidden scroll. The tray goes to its smallest; if that still doesn't fit, the
    // dock is drawn smaller (fit, below) rather than hiding anything. Only Now playing has a
    // compact chip; the Calendar keeps its event (round 32).
    if (edit) {
      const a = apps.length;
      const n = ws.length;
      const slim = new Set<string>(["nowplaying"]);
      const plan: TrayPlan = { ...plan0, tiles: "icon", extras: false, privacy: false, clock: "compact" };
      const rowW = n ? ws.reduce((t, w) => t + chipW(w.id, slim.has(w.id)), 0) + 6 * (n - 1) : 0;
      const need = appsW(a) + rowW + trayGroupW(plan) + (n ? 2 * 16 + 2 : 16 + 1);
      const len = Math.max(m.icon, a * pitch - GAP);
      return { tiles: false, inArea: 0, scrolls: false, len, shown: n, hide: null as string | null, slim, plan, fit: Math.min(1, inner / need) };
    }
    // Phones: Start and three apps, no widgets, the smallest tray (it always fits).
    const r = phone
      ? { a: Math.min(3, apps.length), n: 0, slim: new Set<string>(), plan: plan0, dropped: false }
      : collapseDock({ apps: apps.length, widgets: ws, appsW, chipW, trayW: trayGroupW, inner, plan0, wide, fullTiles: forced ?? "full" });
    const len = Math.max(m.icon, r.a * pitch - GAP);
    return { tiles: false, inArea: 0, scrolls: apps.length > r.a, len, shown: r.n, hide: r.dropped ? "calendar" : null, slim: r.slim, plan: r.plan, fit: 1 };
  };
  /*
   * Round 16, the pill (Figma 475:28875, 475:29772): Start and up to five apps, the
   * Focus timer (or the dock's first widget), the Clock and the Battery; the rest
   * waits in the tray menu. Shrink-wrapped and centred; no search, no labels.
   */
  const fitPill = () => {
    const apps = rest.filter((i) => i.k === "app");
    const a = Math.min(5, apps.length);
    const len = Math.max(m.icon, a * pitch - GAP);
    return { tiles: false, inArea: 0, scrolls: apps.length > a, len, shown: Math.min(1, widgetsShown.length), hide: null, slim: new Set<string>(), plan: plan0, fit: 1 };
  };

  // While the apps scroll, only Start and Search grow the dock (the app area keeps
  // its size), so less room is kept free and the strip shows more of its icons.
  let fitted = vertical ? fitSide(maxGrowth(m)) : pill ? fitPill() : fitBottom();
  if (vertical && fitted.scrolls) {
    const tight = fitSide(lead ? Math.ceil(extraAt(m, 0) + extraAt(m, pitch)) : 0);
    if (tight.scrolls) fitted = tight;
  }
  const { tiles, inArea, scrolls, len, shown, hide, slim, plan, fit } = fitted;
  // Round 25c (owner): the dock's height while editing, known before Edit starts (the dock enters
  // its edit state a frame after the tray opens, and a dock too full for the width is then drawn
  // smaller). The tray sits on this height (--kdock-edit-h, EditTray.tsx), so it is the right size
  // from its first frame and never grows once visible (it grew 24px at 390, a visible jump).
  const editFit = vertical || pill ? 1 : fitBottom(true).fit;
  const editH = Math.ceil(m.bar * (editFit < 1 ? editFit : 1));
  // The apps group's width (bottom dock): Start, Search and the app strip.
  const appsGroupW = 2 * m.icon + 2 * GAP + len;

  const width = (i: DockItem) => span(i, tiles) - GAP;

  // Refraction: the dock bends what's behind it (always the hero's wallpaper now).
  const solid = style === "solid";
  const strength = style === "prism" ? 44 : style === "frost" ? 24 : 32;
  const blur = style === "frost" ? 7 : 0;
  // Only while everything is still: no scrolling, no magnification, no editing.
  // Moving backdrops make Chromium re-run the filter every frame.
  // Only listened for while the dock is on screen (it scrolls away with the hero).
  const [onScreen, setOnScreen] = useState(true);
  useEffect(() => {
    const el = bar.current;
    if (!el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const pageStill = usePageStill(220, onScreen);
  const [hover, setHover] = useState(false);
  const hoverRef = useRef(false);
  const glass = useRefraction(glassRef, { radius: 16, bevel: 16, strength, blur, enabled: !solid && pageStill && !hover && !editing && !drag });
  // While the dock refracts, hold the wallpaper drift so the backdrop stays static.
  useEffect(() => {
    engine.holdDrift(glass.active);
    return () => engine.holdDrift(false);
  }, [glass.active]);

  // Every entry re-renders when this changes, so each one runs its own layout animation.
  const flow = `${rest.map((x) => x.id).join(",")}|${insertAt}|${srcItem?.k ?? ""}|${edge}|${setup.size}|${vp.w}|${tiles}|${scrolls}|${inArea}|${shown}|${hide ?? ""}|${[...slim].join(",")}|${pill}`;
  // #31 (CI on fea40ca, 1366 home, first paint): the server renders the dock for a 1440x900 window
  // (SERVER_VP); at any other size the client's fit moved it after load (at 1366: Steam came in,
  // the timer moved 57px, Now playing left), in two passes (the viewport, then the chips' measured
  // widths). The dock layer stays transparent until its arrangement (flow) at the real viewport has
  // held for a frame, then fades in (globals.css, .dock-layer[data-fit]). Marked through the ref,
  // so the dock does not render again for it.
  const vpReal = `${vp.w}x${vp.h}x${vp.room}` === viewportNow();
  const flowNow = useRef(flow);
  useLayoutEffect(() => {
    flowNow.current = flow;
    const el = layer.current;
    if (!vpReal || !el || el.hasAttribute("data-fit")) return;
    const at = flow;
    const id = requestAnimationFrame(() => {
      if (flowNow.current === at) el.setAttribute("data-fit", "");
    });
    return () => cancelAnimationFrame(id);
  });
  // The net: shown after 1.5 s whatever the fit is doing, so the dock can never stay hidden.
  useEffect(() => {
    const id = window.setTimeout(() => layer.current?.setAttribute("data-fit", ""), 1500);
    return () => window.clearTimeout(id);
  }, []);
  // Round 17d: the dock's Framer layout animations (items sliding to their new places) run in
  // edit mode only, where the visitor rearranges it. Outside it the items aren't layout nodes:
  // a Scene switch swaps the dock's apps, and every item mounting or leaving made Framer
  // re-measure the page in the switch's frames (the owner's GPU: 10 to 30 ms, once 143 ms).
  // #31 (CI, the edit overlay's first close frames): and only while editing is still on now. Done
  // saves the dock, which re-renders it with its saved arrangement before the late flag
  // (useEditingLate) has turned off; the chips then slid to their places across each other, one
  // chip's glyphs (a Pause icon, a CPU "%") over its neighbour's contents (1.06 to 1.63:1). The
  // state is read, not subscribed to, so the Edit click's own frame does not re-render the dock.
  const layouts = settled && editing && edit.get().editing;
  // #31: which widgets are there only while editing: those past the live dock's (fitBottom
  // without edit), measured while editing; they hide the moment editing ends (DockEntry).
  const live = editing && !vertical && !pill ? fitBottom(false) : null;
  let liveSeen = 0;
  const editOnlyIds = new Set<string>();
  if (live) for (const item of rest) if (item.k === "widget" && (item.id === live.hide || liveSeen++ >= live.shown)) editOnlyIds.add(item.id);
  const entry = (item: DockItem, i: number, placeholder: boolean) => (
    <DockEntry
      editOnly={item.k === "widget" && editOnlyIds.has(item.id)}
      key={`${item.k}:${item.id}`}
      item={item}
      index={i}
      count={items.length}
      m={m}
      edge={edge}
      dm={dm}
      editing={editing}
      touch={touch}
      compact={tiles}
      slim={slim.has(item.id)}
      open={item.k === "app" && running.includes(item.id)}
      sceneId={scene.id}
      settled={settled}
      placeholder={placeholder}
      flow={flow}
      layouts={layouts}
      reduced={reduced}
    />
  );
  // Apps go to the app area, widgets to the fixed group, each in layout order;
  // the dragged item's slot (or a fresh gap) joins its own kind at the drop point.
  const insertion = !srcItem || insertAt < 0 ? null : srcIndex >= 0 ? entry(srcItem, srcIndex, true) : <DropGap key="gap" size={width(srcItem)} m={m} vertical={vertical} />;
  const appNodes: ReactNode[] = [];
  const areaWidgetNodes: ReactNode[] = [];
  const widgetNodes: ReactNode[] = [];
  let placed = !insertion;
  const inAreaIds = new Set(areaOrder.slice(0, inArea).map((i) => i.id));
  let widgetSeen = 0;
  rest.forEach((item, j) => {
    // Bottom dock: widgets past the ones that fit are left out (the collapse rules).
    // Round 32: the Calendar goes first when the dock is tight (fitBottom).
    if (!vertical && item.k === "widget" && (item.id === hide || widgetSeen++ >= shown)) return;
    const list = item.k === "app" ? appNodes : inAreaIds.has(item.id) ? areaWidgetNodes : widgetNodes;
    if (!placed && srcItem?.k === item.k && j >= insertAt) {
      list.push(insertion);
      placed = true;
    }
    list.push(entry(item, restIdx[j], false));
  });
  if (!placed && srcItem) (srcItem.k === "app" ? appNodes : inArea >= realWidgets.length && inArea > 0 ? areaWidgetNodes : widgetNodes).push(insertion);
  // Phones (Figma 127:1080): the Desktop Scene's dock leads with Chrome, Spotify and Discord.
  // Display order only, and never in Edit mode, where positions are the layout's.
  if (phone && !editing && scene.id === "desktop") {
    const first = ["app:chrome", "app:spotify", "app:discord"];
    const rank = (n: ReactNode) => {
      const k = (n as { key?: string } | null)?.key ?? "";
      const i = first.indexOf(k);
      return i < 0 ? first.length : i;
    };
    appNodes.sort((x, y) => rank(x) - rank(y));
  }
  const appIds = rest
    .filter((i) => i.k === "app")
    .map((i) => i.id)
    .join(",");

  const layoutKey = `${flow}|${editing}`;
  useLayoutEffect(() => {
    zones.dock = bar.current;
    zones.vertical = vertical;
    zones.count = items.length;
    dm.sync(bar.current, m, vertical, scrolls, !vertical && !pill);
  });
  // Whatever the dock renders changed: drags and the magnifier read its geometry again.
  useLayoutEffect(() => {
    zones.version++;
    dm.invalidate();
  }, [layoutKey, dm]);
  // Edit mode, or reduced motion: icons rest at their own size.
  useEffect(() => {
    if (still) dm.reset();
  }, [still, dm]);
  // The page scrolled under a resting pointer: the next move measures again.
  useEffect(() => {
    const off = () => dm.invalidate();
    window.addEventListener("scroll", off, { passive: true });
    window.addEventListener("resize", off);
    return () => {
      window.removeEventListener("scroll", off);
      window.removeEventListener("resize", off);
    };
  }, [dm]);

  const midS = useSpring(dm.mid, MAG_SPRING);
  const trayS = useSpring(dm.tray, MAG_SPRING);
  const growS = useSpring(dm.grow, MAG_SPRING);
  const rightS = useSpring(dm.right, MAG_SPRING);
  const glassS = useSpring(dm.glass, MAG_SPRING);

  // Arrow keys move focus along the dock, one control at a time (a toolbar).
  // In Edit mode the item handles use them to move items instead.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.defaultPrevented) return;
    const back = vertical ? "ArrowUp" : "ArrowLeft";
    const fwd = vertical ? "ArrowDown" : "ArrowRight";
    if (e.key !== back && e.key !== fwd && e.key !== "Home" && e.key !== "End") return;
    const t = e.target as HTMLElement;
    const el = bar.current;
    if (!el || t.tagName !== "BUTTON") return;
    const list = [...el.querySelectorAll<HTMLElement>("button:not([tabindex='-1']):not([disabled])")];
    const i = list.indexOf(t);
    if (i < 0) return;
    const to = e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : i + (e.key === back ? -1 : 1);
    if (to < 0 || to >= list.length || to === i) return;
    e.preventDefault();
    list[to].focus({ preventScroll: true });
    dm.reveal(list[to]);
  };

  const place = edge === "left" ? "inset-y-0 left-3 items-center" : "inset-y-0 right-3 items-center";
  const sideInset = DOCK_SIZES[setup.size].bar + 24;
  const onMouseMove = (e: ReactMouseEvent) => {
    // Only a pointer that really moves magnifies. The dock scrolls away with the
    // hero, so it passes under a resting cursor; Chrome then sends synthetic moves
    // (no movement) and enter/leave, which would magnify and re-render on every frame.
    if (e.movementX === 0 && e.movementY === 0) return;
    if (!hoverRef.current) {
      hoverRef.current = true;
      dm.invalidate();
      setHover(true);
    }
    if (!still) dm.move(vertical ? e.clientY : e.clientX);
  };
  const onMouseLeave = () => {
    if (!hoverRef.current) return;
    hoverRef.current = false;
    dm.reset();
    setHover(false);
  };
  const appArea = (
    <AppArea
      dm={dm}
      bar={bar}
      m={m}
      edge={edge}
      scrolls={scrolls}
      len={len}
      dragApp={!!drag && srcItem?.k === "app"}
      ids={appIds}
      settled={settled}
      reduced={reduced}
      layouts={layouts}
    >
      <AnimatePresence initial={false}>{[...appNodes, ...areaWidgetNodes]}</AnimatePresence>
    </AppArea>
  );
  const startIcon = (
    <FixedIcon label="Start" m={m} dm={dm} edge={edge} still={still}>
      <StartGlyph size={Math.round((m.max * 26) / 44)} />
    </FixedIcon>
  );
  const searchIcon = (
    <FixedIcon label="Search" m={m} dm={dm} edge={edge} still={still} btnRef={searchBtn} expanded={!vertical ? searching : undefined} onClick={vertical || editing ? undefined : () => setSearching((v) => !v)}>
      <SearchGlyph px={Math.round((m.max * 20) / 44)} />
    </FixedIcon>
  );

  // Round 16: the taskbar's flyouts that belong to the whole dock (app previews and menus, the toast).
  const dockEdgeY = DOCK_BOTTOM + m.bar + POPOVER_GAP;
  const toastPlace: CSSProperties =
    edge === "top"
      ? { top: DOCK_TOP + m.bar + POPOVER_GAP, right: inset }
      : edge === "left"
        ? { left: sideInset, bottom: 24 }
        : edge === "right"
          ? { right: sideInset, bottom: 24 }
          : pill
            ? { bottom: dockEdgeY, right: `max(${inset}px, calc(50% - var(--kdock-w, 640px) / 2))` }
            : { bottom: dockEdgeY, right: inset };
  const toastFrom = edge === "top" ? { y: -8 } : edge === "left" ? { x: -8 } : edge === "right" ? { x: 8 } : { y: 8 };
  const extras = (
    <>
      <AppFlyouts edge={edge} reduced={reduced} scene={scene.id} />
      <DockToast place={toastPlace} reduced={reduced} from={toastFrom} />
    </>
  );

  if (!vertical) {
    const sep = <span className="dock-sep block h-7 w-px shrink-0" aria-hidden />;
    const top = edge === "top";
    return (
      <div ref={layer} className={`dock-layer pointer-events-none absolute inset-0 z-30 ${top ? "is-top" : ""}`} style={{ "--kdock-edit-h": `${editH}px` } as CSSProperties}>
        {glass.filter}
        {/* The dock never moves for edit mode: the tray is its own panel above it (below a top dock), as wide as the dock. */}
        <EditTray side={null} sideInset={sideInset} top={top} wide={pill} />
        <div className={`absolute flex ${pill ? "justify-center" : ""}`} style={{ ...(top ? { top: DOCK_TOP } : { bottom: DOCK_BOTTOM }), left: inset, right: inset }}>
          {/* The frame: the dock's layout box, which never animates (drag hit-tests read it). */}
          <div className={`relative flex ${pill ? "max-w-full" : "w-full"}`}>
            <div
              ref={bar}
              onMouseMove={onMouseMove}
              onMouseLeave={onMouseLeave}
              onKeyDown={onKeyDown}
              className={`kdock is-wide pointer-events-auto relative flex items-center ${pill ? "is-pill gap-4" : "w-full justify-between"} ${top ? "is-top" : ""}`}
              // Round 24b: while editing, a dock too full for the width is drawn smaller, never cut.
              style={{ height: m.bar, paddingBlock: m.pad, paddingLeft: 11, paddingRight: 9, zoom: fit < 1 ? fit : undefined }}
              data-editing={editing ? "" : undefined}
              aria-label="Dock"
              role="toolbar"
              aria-orientation="horizontal"
            >
              <DockGlass glassRef={glassRef} active={glass.active} refraction={glass.style} grow={growS} width={pill ? pillW || 600 : barW} sliced={hover && !still} />
              <div data-g="apps" className={`dock-apps-group relative flex shrink-0 items-center ${searching ? "is-searching" : ""}`} style={{ gap: GAP }}>
                {startIcon}
                {!phone && !pill && searchIcon}
                {appArea}
                {!phone && !pill && (
                  <DockSearch
                    open={searching && !editing}
                    onClose={closeSearch}
                    returnTo={searchBtn}
                    left={m.icon + GAP}
                    width={Math.min(294, appsGroupW - m.icon - GAP)}
                    dockApps={rest.filter((i): i is Extract<DockItem, { k: "app" }> => i.k === "app").map((i) => i.id)}
                    reduced={reduced}
                    down={top}
                  />
                )}
              </div>
              {widgetNodes.length > 0 && (
                <motion.span className="flex shrink-0" style={{ x: midS }}>
                  {sep}
                </motion.span>
              )}
              {widgetNodes.length > 0 && (
                <motion.div data-g="widgets" className="flex shrink-0 items-center" style={{ gap: 6, x: midS }}>
                  <AnimatePresence initial={false}>{widgetNodes}</AnimatePresence>
                </motion.div>
              )}
              {!pill && (
                <motion.span className="flex shrink-0" style={{ x: trayS }}>
                  {sep}
                </motion.span>
              )}
              {/* The tray and buttons don't magnify their neighbours: pointing at Edit never
                  changes the size of the dock, so clicking it can't either. */}
              <motion.div
                ref={trayRef}
                data-g="tray"
                className="flex shrink-0 items-center"
                style={{ x: trayS }}
                onMouseMove={(e) => {
                  e.stopPropagation();
                  dm.reset();
                }}
              >
                {/* Round 17c: scaled with the dock size (zoom), inside the magnifier's transform. */}
                <div className="flex items-center" style={{ gap: 6, zoom: m.zoom }}>
                  {pill ? (
                    <PillTray edge={edge} reduced={reduced} still={editing} battery={setup.battery} />
                  ) : (
                    <>
                      {quick && <SystemTray plan={plan} edge={edge} reduced={reduced} still={editing} battery={setup.battery} />}
                      {quick && sep}
                      <WallpaperButton vertical={false} marginBottom={0} />
                      <EditButton wide={!phone} vertical={false} m={m} />
                      {/* Round 24b (owner): no Show desktop sliver while editing (it read as a scrollbar). */}
                      {quick && !editing && <ShowDesktop vertical={false} />}
                    </>
                  )}
                </div>
              </motion.div>
            </div>
          </div>
        </div>
        {extras}
        {/* Warm screen and brightness from quick settings act on the whole hero desktop. */}
        <QuickSettingsOverlay />
      </div>
    );
  }

  return (
    <div ref={layer} className="dock-layer pointer-events-none absolute inset-0 z-30">
      {glass.filter}
      {/* The dock never moves for edit mode: the tray is its own panel above it, as wide as the dock. */}
      <EditTray side={edge} sideInset={sideInset} />
      <div className={`absolute flex ${place}`}>
        {/* The frame: hugs the dock's layout box and never animates (drag hit-tests read it). */}
        <div className="relative flex max-w-full">
          <div
            ref={bar}
            onMouseMove={onMouseMove}
            onMouseLeave={onMouseLeave}
            onKeyDown={onKeyDown}
            className={`kdock pointer-events-auto relative flex max-w-full flex-col py-2 ${edge === "left" ? "items-start" : "items-end"}`}
            style={{ borderRadius: 16, gap: GAP, width: m.bar, paddingInline: (m.bar - m.icon) / 2 }}
            data-editing={editing ? "" : undefined}
            aria-label="Dock"
            role="toolbar"
            aria-orientation="vertical"
          >
            {/* The glass: its own layer, so it can grow with the magnified icons by transform. */}
            <motion.div className="pointer-events-none absolute inset-0 -z-10" style={{ borderRadius: 16, scaleY: glassS }} aria-hidden>
              <motion.div
                ref={glassRef}
                layout={layouts}
                transition={{ layout: reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 } }}
                className={`kdock-glass absolute inset-0 ${glass.active ? "is-refracting" : ""}`}
                style={{ borderRadius: 16, ...glass.style }}
              />
            </motion.div>

            {vp.w >= 640 && (
              <motion.div layout={layouts ? "position" : false} transition={reduced ? { layout: INSTANT } : undefined} className="flex shrink-0 flex-col items-center" style={{ gap: GAP }}>
                {startIcon}
                {searchIcon}
              </motion.div>
            )}

            {appArea}

            {/* Round 16 (Figma 475:28721): one line after the apps, then the widget tiles, the
                bell, Wi-Fi, Sound, Battery and the compact clock; Wallpaper, Edit and Show
                desktop close the dock. */}
            <motion.div layout={layouts ? "position" : false} transition={reduced ? { layout: INSTANT } : undefined} className="flex shrink-0 flex-col self-center">
              <motion.div className="flex flex-col items-center" style={{ gap: GAP, y: rightS }}>
                <Separator vertical />
                <AnimatePresence initial={false}>{widgetNodes}</AnimatePresence>
                <div
                  className="flex flex-col items-center"
                  style={{ gap: GAP, zoom: m.zoom }}
                  onMouseMove={(e) => {
                    e.stopPropagation();
                    dm.reset();
                  }}
                >
                  {quick && <SideTray edge={edge} reduced={reduced} still={editing} battery={setup.battery} />}
                  <WallpaperButton vertical marginBottom={centerLift(m)} />
                  <EditButton wide={false} vertical m={m} />
                  {quick && <ShowDesktop vertical />}
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
      {extras}
      {/* Warm screen and brightness from quick settings act on the whole hero desktop. */}
      <QuickSettingsOverlay />
    </div>
  );
});

/**
 * Round 15: the bottom dock's glass (Figma 392:21289, Dock hover). At rest it is
 * one layer (refracting while the page is still). While the pointer is on the
 * dock it is a 3-slice: two 24px end caps and the flat middle strip, each the
 * whole glass clipped to its part. When the magnified icons need more room than
 * the group gaps give, the right cap moves out by translateX and only the middle
 * strip scales on X, so the rounded ends never stretch.
 */
function DockGlass({
  glassRef,
  active,
  refraction,
  grow,
  width,
  sliced,
}: {
  glassRef: RefObject<HTMLDivElement | null>;
  active: boolean;
  refraction: CSSProperties | undefined;
  grow: MotionValue<number>;
  width: number;
  sliced: boolean;
}) {
  const CAP = 24;
  const span = Math.max(1, width - 2 * CAP);
  const midScale = useTransform(grow, (g) => (span + g) / span);
  if (!sliced)
    return (
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div ref={glassRef} className={`kdock-glass absolute inset-0 rounded-[24px] ${active ? "is-refracting" : ""}`} style={refraction} />
      </div>
    );
  return (
    <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
      <div className="kdock-glass absolute inset-0 rounded-[24px]" style={{ clipPath: `inset(-48px calc(100% - ${CAP}px) -48px -48px)` }} />
      <motion.div className="kdock-glass absolute inset-0 rounded-[24px]" style={{ clipPath: `inset(-48px ${CAP}px -48px ${CAP}px)`, scaleX: midScale, originX: `${CAP}px` }} />
      <motion.div className="kdock-glass absolute inset-0 rounded-[24px]" style={{ clipPath: `inset(-48px -48px -48px calc(100% - ${CAP}px))`, x: grow }} />
    </div>
  );
}

/**
 * The slot an item from the tray or the desktop will land in. It opens at its
 * full size at once (one layout change) and fades in; the neighbours spring
 * aside with transforms. It leaves at once too: the dropped item takes its place.
 */
function DropGap({ size, m, vertical }: { size: number; m: Metrics; vertical: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    zones.gap = el;
    return () => {
      if (zones.gap === el) zones.gap = null;
    };
  }, []);
  return (
    <motion.span
      ref={ref}
      className={`drop-gap shrink-0 rounded-[12px] ${vertical ? "self-center" : "self-end"}`}
      initial={{ opacity: 0, scale: 0.7 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
      style={vertical ? { width: m.icon, height: size } : { height: m.icon, width: size }}
      aria-hidden
    />
  );
}

function FixedIcon({
  label,
  m,
  dm,
  edge,
  still,
  children,
  onClick,
  btnRef,
  expanded,
}: {
  label: string;
  m: Metrics;
  dm: DockMotion;
  edge: Edge;
  still: boolean;
  children: ReactNode;
  onClick?: () => void;
  btnRef?: RefObject<HTMLButtonElement | null>;
  expanded?: boolean;
}) {
  const vertical = isSide(edge);
  return (
    <div className="dock-item relative shrink-0">
      <Magnify dm={dm} app={false} vertical={vertical} m={m}>
        {(scale) => (
          <>
            <button ref={btnRef} type="button" aria-label={label} aria-expanded={expanded} className="absolute inset-0" onClick={onClick}>
              <motion.span className="absolute grid place-items-center" style={{ width: m.max, height: m.max, scale, ...anchorFor(edge) }}>
                {children}
              </motion.span>
            </button>
            {!still && <Tip label={label} edge={edge} m={m} />}
          </>
        )}
      </Magnify>
    </div>
  );
}

/** Search at the dock's size: the Kitset drawing made for its box (16, 20 or 24), never scaled. */
function SearchGlyph({ px }: { px: number }) {
  const G = px <= 17 ? KitSearch16 : px <= 21 ? KitSearch20 : KitSearch24;
  return <G style={{ width: px, height: px, color: "var(--ink)" }} />;
}
