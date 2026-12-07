"use client";

import {
  Checkmark16Regular,
  ChevronDown12Filled,
  ChevronLeft12Filled,
  ChevronRight12Filled,
  ChevronUp12Filled,
  Edit16Regular,
  Search24Regular,
  Subtract12Filled,
} from "@fluentui/react-icons";
import { AnimatePresence, motion, motionValue, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import {
  memo,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { usePageStill, useRefraction } from "@/components/glass/refraction";
import { engine } from "@/lib/glass/engine";
import { DOCK_BOTTOM } from "@/lib/trayHeight";
import { AppIcon, StartGlyph } from "@/components/icons";
import { SCENE_TRACK, WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { WidgetTile } from "@/components/widgets/Widgets";
import { DOCK_SIZES, dock, layoutOf, loadSetup, useSetup, type DockItem, type Edge } from "@/lib/dockSetup";
import { DOCK_GAP, beginDrag, edit, offsetIn, pointer, rehitDrag, touchGuard, zones, useEditingLate, useDrag, useEditing } from "@/lib/editMode";
import { sitePad } from "@/lib/siteContainer";
import { lockScroll } from "@/lib/smoothScroll";
import { useScene } from "@/lib/state";
import { music } from "@/lib/widgetState";
import type { SceneId } from "@/lib/scenes";
import { applyDrop, itemName } from "./drop";
import { EditTray } from "./EditTray";
import { QS_CLOCK, QS_LEN, QuickSettings, QuickSettingsOverlay } from "./QuickSettings";
import { WallpaperButton } from "./WallpaperButton";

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
const WIDGET_H = 44;
/** How far (px) either side of the pointer magnification reaches. */
const RANGE = 150;
const MAG_SPRING = { mass: 0.1, stiffness: 190, damping: 15 };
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

function useViewport() {
  const s = useSyncExternalStore(
    (cb) => {
      window.addEventListener("resize", cb);
      return () => window.removeEventListener("resize", cb);
    },
    () => `${window.innerWidth}x${window.innerHeight}`,
    () => "1440x900",
  );
  const [w, h] = s.split("x").map(Number);
  return { w, h };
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
  /** Widgets and the system group. */
  right = motionValue(0);
  glass = motionValue(1);
  bar: HTMLElement | null = null;
  scroller: HTMLElement | null = null;
  m: Metrics = DOCK_SIZES.M;
  vertical = false;
  scrolls = false;
  /** The app area's scroll offset, kept from its scroll events (no reads on pointer moves). */
  scroll = 0;
  scrollMax = 0;
  /** Reveals an element inside the app area (set by the app area). */
  reveal: (el: HTMLElement | null) => void = () => {};
  private geo: { start: number; k: number; len: number; scroll: number; spots: { s: Slot; c: number }[] } | null = null;
  private active = false;

  /** The dock's current shape (from a layout effect). */
  sync(bar: HTMLElement | null, m: Metrics, vertical: boolean, scrolls: boolean) {
    this.bar = bar;
    this.m = m;
    this.vertical = vertical;
    this.scrolls = scrolls;
  }
  /** The app area registers its scroll container and how to reveal an item in it. */
  attach(scroller: HTMLElement | null, reveal: (el: HTMLElement | null) => void) {
    this.scroller = scroller;
    this.reveal = reveal;
  }
  detach(scroller: HTMLElement | null) {
    if (this.scroller === scroller) this.scroller = null;
  }
  setScroll(v: number, max: number) {
    this.scroll = v;
    this.scrollMax = max;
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
      const e = extraAt(m, p - c);
      s.size.set(m.icon + e);
      (s.app && this.scrolls ? inner : outer).push({ s, c, e });
    }
    const E = outer.reduce((a, x) => a + x.e, 0);
    let run = 0;
    let lead = 0;
    for (const x of outer) {
      x.s.off.set(run + x.e / 2 - E / 2);
      run += x.e;
      if (!x.s.app) lead += x.e;
    }
    this.sep.set(lead - E / 2);
    this.area.set(this.scrolls ? lead - E / 2 : 0);
    this.right.set(E / 2);
    this.glass.set((g.len + E) / g.len);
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
  /** Widgets as square tiles (phones, side docks, or when full widgets would crowd out the apps). */
  compact: boolean;
  open: boolean;
  sceneId: SceneId;
  /** False for the first moments after load, while the saved setup and the real viewport settle: no layout or exit animations, so nothing slides over its neighbour. */
  settled: boolean;
  /** Being dragged: the item holds its slot as an empty gap that travels to where it will land. */
  placeholder: boolean;
  /** Changes whenever a neighbour moves, so this item re-renders and its layout animation runs. */
  flow: string;
  reduced: boolean;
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
    a.open === b.open &&
    a.sceneId === b.sceneId &&
    a.settled === b.settled &&
    a.placeholder === b.placeholder &&
    a.flow === b.flow &&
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
  const place = edge === "bottom" ? "left-1/2 -translate-x-1/2" : "top-1/2 -translate-y-1/2";
  const at = m.max + 8;
  const style = edge === "bottom" ? { bottom: at } : edge === "left" ? { left: at } : { right: at };
  return (
    <span className={`dock-tip pointer-events-none absolute z-20 whitespace-nowrap rounded-[8px] px-2 py-1 text-[12px] font-medium ${place}`} style={style}>
      {label}
    </span>
  );
}

function RunDot({ edge }: { edge: Edge }) {
  const place =
    edge === "bottom" ? "-bottom-[6px] left-1/2 -translate-x-1/2" : edge === "left" ? "-left-[6px] top-1/2 -translate-y-1/2" : "-right-[6px] top-1/2 -translate-y-1/2";
  return <span className={`absolute h-[3px] w-[3px] rounded-full bg-[var(--ink)] opacity-70 ${place}`} aria-hidden />;
}

function anchorFor(edge: Edge) {
  return edge === "bottom"
    ? { left: "50%", bottom: 0, x: "-50%", originX: 0.5, originY: 1 }
    : edge === "left"
      ? { left: 0, top: "50%", y: "-50%", originX: 0, originY: 0.5 }
      : { right: 0, top: "50%", y: "-50%", originX: 1, originY: 0.5 };
}

/** The glyph at its biggest size, scaled down; it takes clicks at the size it is drawn. */
function AppGlyph({ item, box, scale, edge }: { item: Extract<DockItem, { k: "app" }>; box: number; scale: MotionValue<number>; edge: Edge }) {
  return (
    <motion.span className="absolute grid place-items-center" style={{ width: box, height: box, scale, ...anchorFor(edge) }}>
      <AppIcon app={item.id} size={Math.round(box * 0.84)} />
    </motion.span>
  );
}

const ITEM_SPRING = { type: "spring" as const, stiffness: 420, damping: 32 };
const INSTANT = { duration: 0 };

/** Edit mode, on an item: tap or click the minus to remove it. */
function RemoveBadge({ onRemove, touch }: { onRemove: () => void; touch: boolean }) {
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      // Never the start of a drag.
      onPointerDown={(e) => e.stopPropagation()}
      onClick={onRemove}
      className={`remove-badge absolute left-0.5 top-0.5 z-20 grid place-items-center rounded-full ${touch ? "is-touch" : ""}`}
    >
      <Subtract12Filled style={{ width: 9, height: 9 }} />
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
  open,
  sceneId,
  settled,
  placeholder,
  reduced,
}: EntryProps) {
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  const vertical = edge !== "bottom";
  const name = itemName(item);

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
  const badge = live && <RemoveBadge onRemove={removeHere} touch={touch} />;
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
        <div style={{ zoom: m.zoom, width: WIDGET_WIDTH[item.id], height: WIDGET_H }}>
          <Widget id={item.id} scene={sceneId} />
        </div>
      ),
    [isWidget, item.id, vertical, compact, m, sceneId],
  );

  if (item.k === "widget") {
    const offset = vertical ? 0 : compact ? -(m.pad - (m.bar - m.icon - 4) / 2) : -(m.pad - (m.bar - WIDGET_H * m.zoom) / 2);
    return (
      <motion.div
        ref={ref}
        layout={settled ? "position" : false}
        data-dock-item={item.id}
        data-k="widget"
        className={`relative shrink-0 ${vertical ? "self-center" : "self-end"}`}
        style={{ marginBottom: offset }}
        initial={settled ? { opacity: 0, scale: 0.7 } : false}
        animate={{ opacity: 1, scale: 1 }}
        exit={settled && editing ? { opacity: 0, scale: 0.6, transition: { duration: reduced ? 0 : 0.16 } } : undefined}
        transition={transition}
      >
        <div
          className={`${wiggles ? "wiggle is-wide" : ""} ${vertical || compact ? "" : "widget-chip overflow-hidden rounded-[12px]"} ${placeholder ? "opacity-0" : ""}`}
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

  return (
    <motion.div
      ref={ref}
      layout={settled ? "position" : false}
      data-dock-item={item.id}
      data-k="app"
      className="dock-item relative shrink-0"
      initial={settled ? { opacity: 0, scale: 0.6 } : false}
      animate={{ opacity: 1, scale: 1 }}
      exit={settled && editing ? { opacity: 0, scale: 0.6, transition: { duration: reduced ? 0 : 0.16 } } : undefined}
      transition={transition}
    >
      <Magnify dm={dm} app vertical={vertical} m={m}>
        {(scale) => (
          <>
            <motion.div className={`absolute inset-0 ${wiggles ? "wiggle" : ""} ${placeholder ? "opacity-0" : ""}`} style={wiggle} animate={controls}>
              {!editing ? (
                <button type="button" aria-label={name} className="absolute inset-0" onClick={bounce} onFocus={(e) => dm.reveal(e.currentTarget)}>
                  <AppGlyph item={item} box={m.max} scale={scale} edge={edge} />
                </button>
              ) : (
                <AppGlyph item={item} box={m.max} scale={scale} edge={edge} />
              )}
            </motion.div>
            {!editing && <Tip label={name} edge={edge} m={m} />}
            {open && !editing && <RunDot edge={edge} />}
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
const EDIT_WIDE = 76;

function EditButton({ wide, vertical, m }: { wide: boolean; vertical: boolean; m: Metrics }) {
  // Reads edit mode itself, so it flips in the click's own frame.
  const editing = useEditing();
  return (
    <button
      type="button"
      data-edit-toggle
      onClick={() => (editing ? edit.stop() : edit.start())}
      aria-pressed={editing}
      aria-label={editing ? "Done editing the dock" : "Edit the dock"}
      className={`edit-btn flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[12px] text-[13px] font-semibold leading-none ${
        vertical ? "w-10 self-center" : `self-end ${wide ? "" : "w-10"}`
      } ${editing ? "is-on" : ""}`}
      style={vertical ? undefined : { marginBottom: centerLift(m), width: wide ? EDIT_WIDE : undefined }}
    >
      {editing ? <Checkmark16Regular style={{ width: 16, height: 16 }} /> : <Edit16Regular style={{ width: 16, height: 16 }} />}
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
  layoutKey: string;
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
function AppArea({ dm, bar, m, edge, scrolls, len, dragApp, ids, settled, reduced, layoutKey, children }: AreaProps) {
  const vertical = edge !== "bottom";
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
    const on = () => {
      dm.setScroll(vertical ? el.scrollTop : el.scrollLeft, vertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth);
    };
    // The first read waits for the next frame: read right after a commit (a Scene
    // switch changes the apps), it forced the page's restyle into its own long task.
    const first = requestAnimationFrame(on);
    el.addEventListener("scroll", on, { passive: true });
    return () => {
      cancelAnimationFrame(first);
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
    const added = ids.split(",").find((id) => id && !before.has(id));
    if (!added) return;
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
    : { paddingTop: across, marginTop: -across, paddingBottom: 8, marginBottom: -8, marginLeft: -END_PAD, marginRight: -END_PAD };
  const row = vertical ? { paddingBlock: END_PAD, gap: GAP } : { paddingInline: END_PAD, gap: GAP };

  const by = (dir: -1 | 1) => {
    const s = sc.current;
    if (!s) return;
    api.free(false);
    const step = Math.max(pitch, Math.floor((len - pitch) / pitch) * pitch) * dir;
    s.scrollBy({ [vertical ? "top" : "left"]: step, behavior: reduced ? "auto" : "smooth" });
  };
  const Back = vertical ? ChevronUp12Filled : ChevronLeft12Filled;
  const Fwd = vertical ? ChevronDown12Filled : ChevronRight12Filled;

  return (
    <motion.div
      ref={box}
      layout={settled ? "position" : false}
      layoutDependency={layoutKey}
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
  const { scene, style, reduced } = useScene();
  const setup = useSetup();
  // Edit mode reaches the dock in a transition (badges, wiggle), after the frame
  // that shows the Edit button and the tray; a drag re-renders it at once.
  const editing = useEditingLate();
  const drag = useDrag();
  const vp = useViewport();
  const touch = vp.w < 768;
  const edge: Edge = touch ? "bottom" : setup.edge;
  const vertical = edge !== "bottom";
  const m = DOCK_SIZES[touch ? "M" : setup.size];
  const layer = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const [dm] = useState(() => new DockMotion());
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
  useEffect(() => {
    if (!editing) return;
    // Esc: first cancels a drag, then means Done.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (edit.get().drag) edit.cancelDrag();
      else edit.stop();
    };
    window.addEventListener("keydown", onKey);
    // A long-pressed item follows the finger instead of the page scrolling.
    document.addEventListener("touchmove", touchGuard, { passive: false });
    return () => {
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("touchmove", touchGuard);
    };
  }, [editing]);
  // The dock's size, for the tray: it takes the dock's width and sits on its
  // top edge. Layout size only, so magnification (transforms) never changes it.
  useEffect(() => {
    const el = bar.current;
    const host = layer.current;
    if (!el || !host) return;
    const ro = new ResizeObserver(([e]) => {
      const w = e.borderBoxSize?.[0]?.inlineSize ?? e.contentRect.width;
      const h = e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height;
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
  // Quick settings (from 640 up), Wallpaper and Edit, after a separator.
  const quick = vp.w >= 640;
  const qsClock = !vertical && vp.w >= 1024;
  const sys = 13 + (quick ? QS_LEN + (qsClock ? QS_CLOCK : 0) + GAP : 0) + 40 + GAP + (wide ? EDIT_WIDE : 40);
  // A side dock stays clear of the top nav's band, and centred. At the bottom it
  // stays inside the site container (side padding clamp(20px, 4.3vw, 96px));
  // on touch screens it keeps 12px a side, so the dock stays at least as wide
  // as the edit tray's phone minimum and the tray matches it.
  const space = vertical ? vp.h - 2 * SIDE_CLEAR : touch ? vp.w - 24 : vp.w - 2 * sitePad(vp.w);
  // The widgets in the dock, with the slot of one being dragged (its placeholder or a fresh gap).
  const widgetsShown: DockItem[] = [...rest.filter((i) => i.k === "widget"), ...(srcItem?.k === "widget" && insertAt >= 0 ? [srcItem] : [])];
  const span = (i: DockItem, asTiles: boolean) => (i.k === "app" ? m.icon : asTiles ? m.icon + 4 : WIDGET_WIDTH[i.id] * m.zoom) + GAP;
  const appCount = rest.filter((i) => i.k === "app").length + (srcItem?.k === "app" && insertAt >= 0 ? 1 : 0);
  const minApps = Math.min(appCount, 3) * pitch - GAP;
  const realWidgets = rest.filter((i) => i.k === "widget");
  // When widgets must join the app area (phones), the everyday ones go first, so the
  // Scene's own (Game's FPS and GPU, Stream's live timer and viewers) stay in view (round 13).
  const own = (i: DockItem) => (scene.widgets as string[]).includes(i.id);
  const areaOrder = [...realWidgets.filter((i) => !own(i)), ...realWidgets.filter(own)];
  /** How the dock fits when `grow` px are kept free for it to grow while magnified. */
  const fit = (grow: number) => {
    const room = space - grow;
    const fixedRoom = (asTiles: boolean) => room - (pad + lead + GAP + widgetsShown.reduce((a, i) => a + span(i, asTiles), 0) + sys);
    // Full widgets give way to tiles before the apps get squeezed under three icons.
    const tiles = vertical || vp.w < 640 || fixedRoom(false) < minApps;
    // On a phone with several widgets even tiles leave room for one app: then the first
    // widgets join the end of the app area (still in order), so three apps show.
    let appRoom = fixedRoom(tiles);
    let inArea = 0;
    while (appRoom < minApps && inArea < areaOrder.length) appRoom += span(areaOrder[inArea++], tiles);
    const areaLen = (appCount ? appCount * pitch - GAP : 0) + areaOrder.slice(0, inArea).reduce((a, i) => a + span(i, tiles), 0);
    const scrolls = areaLen > appRoom + 0.5;
    // Whole icons only: the area is a whole number of icons long.
    const len = Math.max(pitch - GAP, Math.floor((appRoom + GAP) / pitch) * pitch - GAP);
    return { tiles, inArea, scrolls, len };
  };
  // While the apps scroll, only Start and Search grow the dock (the app area keeps
  // its size), so less room is kept free and the strip shows more of its icons.
  let fitted = fit(touch ? 0 : maxGrowth(m));
  if (fitted.scrolls && !touch) {
    const tight = fit(lead ? Math.ceil(extraAt(m, 0) + extraAt(m, pitch)) : 0);
    if (tight.scrolls) fitted = tight;
  }
  const { tiles, inArea, scrolls, len } = fitted;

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
  const flow = `${rest.map((x) => x.id).join(",")}|${insertAt}|${srcItem?.k ?? ""}|${edge}|${setup.size}|${vp.w}|${tiles}|${scrolls}|${inArea}`;
  const entry = (item: DockItem, i: number, placeholder: boolean) => (
    <DockEntry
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
      open={item.k === "app" && scene.open.includes(item.id)}
      sceneId={scene.id}
      settled={settled}
      placeholder={placeholder}
      flow={flow}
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
  rest.forEach((item, j) => {
    const list = item.k === "app" ? appNodes : inAreaIds.has(item.id) ? areaWidgetNodes : widgetNodes;
    if (!placed && srcItem?.k === item.k && j >= insertAt) {
      list.push(insertion);
      placed = true;
    }
    list.push(entry(item, restIdx[j], false));
  });
  if (!placed && srcItem) (srcItem.k === "app" ? appNodes : inArea >= realWidgets.length && inArea > 0 ? areaWidgetNodes : widgetNodes).push(insertion);
  const appIds = rest
    .filter((i) => i.k === "app")
    .map((i) => i.id)
    .join(",");

  const layoutKey = `${flow}|${editing}`;
  useLayoutEffect(() => {
    zones.dock = bar.current;
    zones.vertical = vertical;
    zones.count = items.length;
    dm.sync(bar.current, m, vertical, scrolls);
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

  const sepS = useSpring(dm.sep, MAG_SPRING);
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

  const place =
    edge === "bottom"
      ? "inset-x-0 justify-center px-3"
      : edge === "left"
        ? "inset-y-0 left-3 items-center"
        : "inset-y-0 right-3 items-center";
  const sideInset = DOCK_SIZES[setup.size].bar + 24;

  return (
    <div ref={layer} className="dock-layer pointer-events-none absolute inset-0 z-30">
      {glass.filter}
      {/* The dock never moves for edit mode: the tray is its own panel above it, as wide as the dock. */}
      <EditTray side={vertical ? edge : null} sideInset={sideInset} />
      <div className={`absolute flex ${place}`} style={edge === "bottom" ? { bottom: DOCK_BOTTOM } : undefined}>
        {/* The frame: hugs the dock's layout box and never animates (drag hit-tests read it). */}
        <div className="relative flex max-w-full">
          <div
            ref={bar}
            // Only a pointer that really moves magnifies. The dock scrolls away with the
            // hero, so it passes under a resting cursor; Chrome then sends synthetic moves
            // (no movement) and enter/leave, which would magnify and re-render on every frame.
            onMouseMove={(e) => {
              if (e.movementX === 0 && e.movementY === 0) return;
              if (!hoverRef.current) {
                hoverRef.current = true;
                dm.invalidate();
                setHover(true);
              }
              if (!still) dm.move(vertical ? e.clientY : e.clientX);
            }}
            onMouseLeave={() => {
              if (!hoverRef.current) return;
              hoverRef.current = false;
              dm.reset();
              setHover(false);
            }}
            onKeyDown={onKeyDown}
            className={`kdock pointer-events-auto relative flex max-w-full ${vertical ? `flex-col py-2 ${edge === "left" ? "items-start" : "items-end"}` : "items-end px-2"}`}
            style={{
              borderRadius: 16,
              gap: GAP,
              ...(vertical ? { width: m.bar, paddingInline: (m.bar - m.icon) / 2 } : { height: m.bar, paddingBottom: m.pad }),
            }}
            data-editing={editing ? "" : undefined}
            aria-label="Dock"
            role="toolbar"
            aria-orientation={vertical ? "vertical" : "horizontal"}
          >
            {/* The glass: its own layer, so it can grow with the magnified icons by transform. */}
            <motion.div className="pointer-events-none absolute inset-0 -z-10" style={{ borderRadius: 16, ...(vertical ? { scaleY: glassS } : { scaleX: glassS }) }} aria-hidden>
              <motion.div
                ref={glassRef}
                layout={settled}
                layoutDependency={layoutKey}
                transition={{ layout: reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 } }}
                className={`kdock-glass absolute inset-0 ${glass.active ? "is-refracting" : ""}`}
                style={{ borderRadius: 16, ...glass.style }}
              />
            </motion.div>

            {vp.w >= 640 && (
              <motion.div layout={settled ? "position" : false} layoutDependency={layoutKey} className={`flex shrink-0 ${vertical ? "flex-col items-center" : "items-end self-end"}`} style={{ gap: GAP }}>
                <FixedIcon label="Start" m={m} dm={dm} edge={edge} still={still}>
                  <StartGlyph size={Math.round(m.max * 0.6)} />
                </FixedIcon>
                <FixedIcon label="Search" m={m} dm={dm} edge={edge} still={still}>
                  <span className="grid place-items-center rounded-[12px] bg-[var(--chip)]" style={{ width: m.max * 0.84, height: m.max * 0.84 }}>
                    <Search24Regular style={{ width: m.max * 0.48, height: m.max * 0.48, color: "var(--ink)" }} />
                  </span>
                </FixedIcon>
                <Separator vertical={vertical} offset={sepS} />
              </motion.div>
            )}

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
              layoutKey={layoutKey}
            >
              <AnimatePresence initial={false}>{[...appNodes, ...areaWidgetNodes]}</AnimatePresence>
            </AppArea>

            {/* Widgets and the system group stay put. The system group does not
                magnify its neighbours: pointing at Edit never changes the size
                of the dock, so clicking it can't either. */}
            <motion.div layout={settled ? "position" : false} layoutDependency={layoutKey} className={`flex shrink-0 ${vertical ? "flex-col self-center" : "self-end"}`}>
              <motion.div className={`flex ${vertical ? "flex-col items-center" : "items-end"}`} style={{ gap: GAP, ...(vertical ? { y: rightS } : { x: rightS }) }}>
                <AnimatePresence initial={false}>{widgetNodes}</AnimatePresence>
                <div
                  className="contents"
                  onMouseMove={(e) => {
                    e.stopPropagation();
                    dm.reset();
                  }}
                >
                  <Separator vertical={vertical} />
                  {quick && <QuickSettings vertical={vertical} edge={edge} marginBottom={centerLift(m)} lift={(m.bar - 40) / 2} clock={qsClock} />}
                  <WallpaperButton vertical={vertical} marginBottom={centerLift(m)} />
                  <EditButton wide={wide} vertical={vertical} m={m} />
                </div>
              </motion.div>
            </motion.div>
          </div>
        </div>
      </div>
      {/* Night light and brightness from quick settings act on the whole hero desktop. */}
      <QuickSettingsOverlay />
    </div>
  );
});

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

function FixedIcon({ label, m, dm, edge, still, children }: { label: string; m: Metrics; dm: DockMotion; edge: Edge; still: boolean; children: ReactNode }) {
  const vertical = edge !== "bottom";
  return (
    <div className="dock-item relative shrink-0">
      <Magnify dm={dm} app={false} vertical={vertical} m={m}>
        {(scale) => (
          <>
            <button type="button" aria-label={label} className="absolute inset-0">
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
