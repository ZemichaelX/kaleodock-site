"use client";

import { Checkmark16Regular, Edit16Regular, Search24Regular, Subtract12Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { usePageStill, useRefraction } from "@/components/glass/refraction";
import { engine } from "@/lib/glass/engine";
import { heroDockLift } from "@/lib/heroFrame"; // round 8 point 10
import { useTuck } from "@/lib/useTuck";
import { DOCK_BOTTOM } from "@/lib/trayHeight";
import { AppIcon, StartGlyph } from "@/components/icons";
import { SCENE_TRACK, WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { WidgetTile } from "@/components/widgets/Widgets";
import { DOCK_SIZES, dock, layoutOf, loadSetup, useSetup, type DockItem, type Edge } from "@/lib/dockSetup";
import { DOCK_GAP, beginDrag, edit, touchGuard, useEdit, zones } from "@/lib/editMode";
import { lockScroll } from "@/lib/smoothScroll";
import { useScene } from "@/lib/state";
import { music } from "@/lib/widgetState";
import type { SceneId } from "@/lib/scenes";
import { applyDrop, itemName } from "./drop";
import { WallpaperButton } from "./WallpaperButton";

type Metrics = (typeof DOCK_SIZES)["M"];

const GAP = DOCK_GAP;
const WIDGET_H = 44;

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

/* ---------- One dock item ---------- */

/**
 * Entries only re-render when their own props change, not every time the dock
 * does (on scroll start and stop, hover, refraction on and off). A re-render of
 * a layout-animated item makes Framer Motion measure it, which forces layout.
 */
type EntryProps = {
  item: DockItem;
  index: number;
  count: number;
  m: Metrics;
  edge: Edge;
  pos: MotionValue<number>;
  editing: boolean;
  touch: boolean;
  /** Phones: widgets as square tiles so more of the dock fits. */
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
    a.pos === b.pos &&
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

function Magnify({
  pos,
  vertical,
  m,
  still,
  children,
}: {
  pos: MotionValue<number>;
  vertical: boolean;
  m: Metrics;
  still: boolean;
  children: (scale: MotionValue<number>) => ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  // The icon's resting centre, measured once when the pointer enters the dock
  // (not on every render or scroll), and forgotten when it leaves.
  const center = useRef<number | null>(null);
  const dist = useTransform(pos, (p) => {
    if (!Number.isFinite(p)) {
      center.current = null;
      return 999;
    }
    if (center.current === null) {
      const b = ref.current?.getBoundingClientRect();
      if (!b) return 999;
      center.current = vertical ? b.top + b.height / 2 : b.left + b.width / 2;
    }
    return p - center.current;
  });
  const target = useTransform(dist, [-150, 0, 150], [m.icon, still ? m.icon : m.max, m.icon]);
  const size = useSpring(target, { mass: 0.1, stiffness: 190, damping: 15 });
  const scale = useTransform(size, (s) => s / m.max);
  return (
    <motion.div ref={ref} className="relative" style={{ width: size, height: size }}>
      {children(scale)}
    </motion.div>
  );
}

function Tip({ label, edge }: { label: string; edge: Edge }) {
  const place =
    edge === "bottom"
      ? "bottom-full left-1/2 mb-2.5 -translate-x-1/2"
      : edge === "left"
        ? "left-full top-1/2 ml-3 -translate-y-1/2"
        : "right-full top-1/2 mr-3 -translate-y-1/2";
  return <span className={`dock-tip pointer-events-none absolute z-20 whitespace-nowrap rounded-[8px] px-2 py-1 text-[12px] font-medium ${place}`}>{label}</span>;
}

function RunDot({ edge }: { edge: Edge }) {
  const place =
    edge === "bottom" ? "-bottom-[6px] left-1/2 -translate-x-1/2" : edge === "left" ? "-left-[6px] top-1/2 -translate-y-1/2" : "-right-[6px] top-1/2 -translate-y-1/2";
  return <span className={`absolute h-[3px] w-[3px] rounded-full bg-[var(--ink)] opacity-70 ${place}`} aria-hidden />;
}

function AppGlyph({ item, box, scale, edge }: { item: Extract<DockItem, { k: "app" }>; box: number; scale: MotionValue<number>; edge: Edge }) {
  const anchor =
    edge === "bottom"
      ? { left: "50%", bottom: 0, x: "-50%", originX: 0.5, originY: 1 }
      : edge === "left"
        ? { left: 0, top: "50%", y: "-50%", originX: 0, originY: 0.5 }
        : { right: 0, top: "50%", y: "-50%", originX: 1, originY: 0.5 };
  return (
    <motion.span className="pointer-events-none absolute grid place-items-center" style={{ width: box, height: box, scale, ...anchor }}>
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
      className={`remove-badge absolute z-20 grid place-items-center rounded-full ${touch ? "is-touch -left-2 -top-2" : "-left-1 -top-1"}`}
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
  pos,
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
  // swipe on the dock still scrolls the page.
  const handle = editing && (
    <button
      type="button"
      data-handle
      aria-label={`${name}. ${touch ? "Hold, then drag to move." : "Drag to move, or use arrow keys. Delete removes."}`}
      className={`dock-handle absolute inset-0 z-10 cursor-grab rounded-[12px] active:cursor-grabbing ${touch ? (vertical ? "touch-pan-x" : "touch-pan-y") : "touch-none"}`}
      onKeyDown={onKey}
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
      className="dock-item relative shrink-0"
      initial={settled ? { opacity: 0, scale: 0.6 } : false}
      animate={{ opacity: 1, scale: 1 }}
      exit={settled && editing ? { opacity: 0, scale: 0.6, transition: { duration: reduced ? 0 : 0.16 } } : undefined}
      transition={transition}
    >
      <Magnify pos={pos} vertical={vertical} m={m} still={reduced || editing}>
        {(scale) => (
          <>
            <motion.div className={`absolute inset-0 ${wiggles ? "wiggle" : ""} ${placeholder ? "opacity-0" : ""}`} style={wiggle} animate={controls}>
              {!editing ? (
                <button type="button" aria-label={name} className="absolute inset-0" onClick={bounce}>
                  <AppGlyph item={item} box={m.max} scale={scale} edge={edge} />
                </button>
              ) : (
                <AppGlyph item={item} box={m.max} scale={scale} edge={edge} />
              )}
            </motion.div>
            {!editing && <Tip label={name} edge={edge} />}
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

function Separator({ vertical }: { vertical: boolean }) {
  return vertical ? (
    <span className="my-1 h-px w-6 shrink-0 self-center bg-[var(--ink-4)]" aria-hidden />
  ) : (
    <span className="mx-1 mb-[6px] h-6 w-px shrink-0 self-end bg-[var(--ink-4)]" aria-hidden />
  );
}

/** Lifts a 40px control so its centre sits on the dock's centre line. */
function centerLift(m: Metrics, h = 40) {
  return m.bar / 2 - h / 2 - m.pad;
}

type Hidden = { item: DockItem; index: number };

/** One item inside the "+N" popover. In edit mode it can be dragged into the dock or removed. */
function OverflowItem({ it, m, editing, touch, sceneId }: { it: Hidden; m: Metrics; editing: boolean; touch: boolean; sceneId: SceneId }) {
  const name = itemName(it.item);
  const remove = () => {
    dock.remove(sceneId, it.index);
    edit.say(`Removed ${name}.`);
  };
  return (
    <span
      className={`group relative grid place-items-center rounded-[12px] p-1 hover:bg-[var(--chip)] ${editing ? `cursor-grab ${touch ? "touch-pan-y" : "touch-none"}` : ""}`}
      tabIndex={0}
      aria-label={editing ? `${name}. ${touch ? "Hold, then drag into the dock." : "Drag into the dock. Delete removes."}` : name}
      onContextMenu={editing ? (e) => e.preventDefault() : undefined}
      onPointerDown={
        editing
          ? (e) => {
              const src = { from: "dock" as const, index: it.index, item: it.item };
              beginDrag(e, src, { onDrop: (t, x, y) => applyDrop(sceneId, src, t, x, y) });
            }
          : undefined
      }
      onKeyDown={
        editing
          ? (e) => {
              if (e.key === "Delete" || e.key === "Backspace") {
                e.preventDefault();
                remove();
              }
            }
          : undefined
      }
    >
      <span className="pointer-events-none">
        {it.item.k === "app" ? <AppIcon app={it.item.id} size={m.icon} /> : <WidgetTile id={it.item.id} size={m.icon + 4} still />}
      </span>
      {editing && <RemoveBadge onRemove={remove} touch={touch} />}
      <span className="pointer-events-none absolute bottom-full mb-1.5 whitespace-nowrap rounded-[8px] bg-[rgb(16_18_22/0.86)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
        {name}
      </span>
    </span>
  );
}

/** "+N": the items that don't fit, in a glass popover above the dock. */
function OverflowChip({ items, m, edge, editing, touch, sceneId }: { items: Hidden[]; m: Metrics; edge: Edge; editing: boolean; touch: boolean; sceneId: SceneId }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const vertical = edge !== "bottom";
  const { drag } = useEdit();
  const dragging = !!drag;
  const shown = open && items.length > 0;
  useEffect(() => {
    if (!shown) return;
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    // Capture, so Esc closes the popover before the dock reads it as Done.
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      setOpen(false);
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey, { capture: true });
    };
  }, [shown]);
  // While something is dragged the popover fades out and lets the pointer
  // through, but stays mounted: on touch, the element a long press started on
  // must stay in the page or the browser ends the drag. It closes on the drop.
  const [wasDragging, setWasDragging] = useState(dragging);
  if (dragging !== wasDragging) {
    setWasDragging(dragging);
    if (!dragging) setOpen(false);
  }
  const place =
    edge === "bottom" ? "bottom-[calc(100%+14px)] left-1/2 -translate-x-1/2 origin-bottom" : edge === "left" ? "left-[calc(100%+14px)] bottom-0 origin-left" : "right-[calc(100%+14px)] bottom-0 origin-right";
  return (
    <div ref={box} className={`relative shrink-0 ${vertical ? "self-center" : "self-end"}`} style={vertical ? undefined : { marginBottom: centerLift(m, m.icon) }}>
      <button
        type="button"
        aria-expanded={shown}
        aria-label={`${items.length} more in the dock`}
        onClick={() => setOpen((o) => !o)}
        className={`overflow-chip grid place-items-center rounded-[12px] text-[12.5px] font-semibold tabular-nums ${shown ? "is-on" : ""}`}
        style={{ width: m.icon, height: m.icon }}
      >
        +{items.length}
      </button>
      <AnimatePresence>
        {shown && (
          <motion.div
            role="dialog"
            aria-label="More in the dock"
            // w-max: an absolute box next to a 36px chip would otherwise shrink and squeeze its columns.
            className={`overflow-pop absolute z-10 grid w-max gap-2 rounded-[16px] p-2.5 ${place} ${dragging ? "pointer-events-none" : ""}`}
            style={{ gridTemplateColumns: `repeat(${Math.min(touch ? 3 : 4, items.length)}, auto)` }}
            initial={{ opacity: 0, scale: 0.94, y: vertical ? 0 : 6 }}
            animate={{ opacity: dragging ? 0 : 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: vertical ? 0 : 4 }}
            transition={{ type: "spring", stiffness: 420, damping: 32 }}
          >
            {items.map((it) => (
              <OverflowItem key={`${it.item.k}:${it.item.id}`} it={it} m={m} editing={editing} touch={touch} sceneId={sceneId} />
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Edit and Done share one fixed width, so switching never resizes or shifts the dock. */
const EDIT_WIDE = 76;

function EditButton({ editing, wide, vertical, m }: { editing: boolean; wide: boolean; vertical: boolean; m: Metrics }) {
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

/* ---------- The dock ---------- */

/**
 * Which items fit, by priority: the first two apps, the first widget, then the
 * rest in order. `cost` is each item's width plus the gap after it.
 */
function fit(items: DockItem[], budget: number, cost: (i: DockItem) => number): boolean[] {
  const order = items.map((_, i) => i);
  const firstWidget = items.findIndex((i) => i.k === "widget");
  const head = [0, 1].filter((i) => i < items.length && items[i].k === "app");
  if (firstWidget >= 0) head.push(firstWidget);
  const rest = order.filter((i) => !head.includes(i));
  const show = items.map(() => false);
  let left = budget;
  for (const i of [...head, ...rest]) {
    const c = cost(items[i]);
    if (c <= left) {
      show[i] = true;
      left -= c;
    }
  }
  return show;
}

export function Dock({ scrolled }: { scrolled: boolean }) {
  const { scene, style, reduced } = useScene();
  const setup = useSetup();
  const { editing, drag } = useEdit();
  const vp = useViewport();
  // round 8 point 10: while the hero is framed the dock rises with the frame (a motion value, no renders).
  const liftY = useTransform(heroDockLift, (h) => -h);
  const touch = vp.w < 768;
  const sideOk = !touch && !scrolled;
  const edge: Edge = sideOk ? setup.edge : "bottom";
  const vertical = edge !== "bottom";
  const m = DOCK_SIZES[touch ? "M" : setup.size];
  const pos = useMotionValue(Infinity);
  const bar = useRef<HTMLDivElement>(null);
  // Hold layout animations until the saved setup and the real viewport are in.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setSettled(true), 600);
    return () => window.clearTimeout(id);
  }, []);
  // Over a section that shows its own desktop and dock, the site dock steps aside.
  const tucked = useTuck(!editing && !drag && edge === "bottom");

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
  // Tell the page how much room the dock takes at the bottom, so the footer
  // can clear it and the edit tray can sit just above it.
  useEffect(() => {
    const el = bar.current;
    if (!el || edge !== "bottom") return;
    const root = document.documentElement.style;
    const ro = new ResizeObserver(([e]) => {
      const h = e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height;
      root.setProperty("--site-dock-space", `${Math.ceil(h + 12 + 24)}px`);
      root.setProperty("--kdock-top", `${Math.ceil(h + DOCK_BOTTOM)}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [edge]);

  const layout = layoutOf(setup, scene.id);
  const items = layout.items;

  // Fit the items to the screen; the rest are counted in a "+N" chip.
  const wide = vp.w >= 1280;
  const tiles = vertical || vp.w < 640;
  const width = (i: DockItem) => (i.k === "app" ? m.icon : tiles ? m.icon + 4 : WIDGET_WIDTH[i.id] * m.zoom);
  // Padding, Start and Search, a separator, Wallpaper, Edit, and room for "+N".
  // The site's links live in the top nav, not in the dock.
  const fixed = 16 + (vp.w >= 640 ? 2 * (m.icon + GAP) + 13 : 0) + 13 + 40 + GAP + (wide && !vertical ? EDIT_WIDE + GAP : 44) + m.icon + GAP;
  const room = vertical ? vp.h - 24 : vp.w - 24;

  // While dragging, the dragged item and the gap it opens are in the budget
  // too, so a gap never pushes the dock past the screen edge.
  const src = drag?.source;
  const srcIndex = src?.from === "dock" ? src.index : -1;
  const srcItem: DockItem | null = !src ? null : src.from === "overlay" ? { k: "widget", id: src.id } : src.item;
  const target = drag?.target?.kind === "dock" ? drag.target.index : -1;
  const shownAtRest = fit(items, room - fixed, (i) => width(i) + GAP);
  const srcShown = srcIndex >= 0 && shownAtRest[srcIndex];
  // The dock item being dragged stays in the dock as a placeholder. Over the
  // dock it travels to the drop slot; elsewhere it waits in its own slot.
  const insertAt = target >= 0 ? target : srcShown ? srcIndex : -1;
  const rest = srcIndex >= 0 ? items.filter((_, i) => i !== srcIndex) : items;
  const restIdx = rest.map((_, j) => (srcIndex >= 0 && j >= srcIndex ? j + 1 : j));
  const reserve = srcItem && insertAt >= 0 ? width(srcItem) + GAP : 0;
  const showRest = drag ? fit(rest, room - fixed - reserve, (i) => width(i) + GAP) : shownAtRest;
  // The "+N" list. An item dragged out of it stays listed until the drop, so
  // the element the press started on stays mounted (see OverflowChip).
  const hiddenItems: Hidden[] = items
    .map((item, index) => ({ item, index }))
    .filter(({ index }) => (index === srcIndex ? !srcShown : !showRest[srcIndex >= 0 && index > srcIndex ? index - 1 : index]));

  // Refraction: the dock bends what's behind it. Over the page (scrolled) a
  // little blur keeps the icons readable over text.
  const solid = style === "solid";
  const strength = style === "prism" ? 44 : style === "frost" ? 24 : 32;
  const blur = style === "frost" ? 7 : scrolled ? 5 : 0;
  // Only while everything is still: no scrolling, no magnification, no editing.
  // Moving backdrops make Chromium re-run the filter every frame.
  const still = usePageStill();
  const [hover, setHover] = useState(false);
  const glass = useRefraction(bar, { radius: 16, bevel: 16, strength, blur, enabled: !solid && still && !hover && !editing && !drag });
  // While the dock refracts, hold the wallpaper drift so the backdrop stays static.
  useEffect(() => {
    engine.holdDrift(glass.active);
    return () => engine.holdDrift(false);
  }, [glass.active]);

  // Every entry re-renders when this changes, so each one runs its own layout animation.
  const flow = `${rest.map((x) => x.id).join(",")}|${showRest.join("")}|${insertAt}|${edge}|${setup.size}|${vp.w}`;
  // The rendered list: the items that fit, with the dragged item's slot (or a
  // fresh gap, for an item from the tray or the desktop) at the drop point.
  const entry = (item: DockItem, i: number, placeholder: boolean) => (
    <DockEntry
      key={`${item.k}:${item.id}`}
      item={item}
      index={i}
      count={items.length}
      m={m}
      edge={edge}
      pos={pos}
      editing={editing}
      touch={touch}
      compact={vp.w < 640}
      open={item.k === "app" && scene.open.includes(item.id)}
      sceneId={scene.id}
      settled={settled}
      placeholder={placeholder}
      flow={flow}
      reduced={reduced}
    />
  );
  const insertion = !srcItem || insertAt < 0 ? null : srcIndex >= 0 ? entry(srcItem, srcIndex, true) : <DropGap key="gap" size={width(srcItem)} m={m} vertical={vertical} />;
  const nodes: ReactNode[] = [];
  rest.forEach((item, j) => {
    if (j === insertAt && insertion) nodes.push(insertion);
    if (showRest[j]) nodes.push(entry(item, restIdx[j], false));
  });
  if (insertAt >= rest.length && insertion) nodes.push(insertion);

  const layoutKey = `${flow}|${editing}`;
  useLayoutEffect(() => {
    zones.dock = bar.current;
    zones.vertical = vertical;
  });
  // Whatever the dock renders changed: drags read its geometry again.
  useLayoutEffect(() => {
    zones.version++;
  }, [layoutKey]);

  const wrap =
    edge === "bottom"
      ? "inset-x-0 justify-center px-3"
      : edge === "left"
        ? "left-3 top-0 items-center"
        : "right-3 top-0 items-center";

  return (
    <>
      {glass.filter}
      {/* The dock never moves for edit mode: the tray is its own panel above it.
          While editing the dock layers over the tray (they never overlap), so
          the "+N" popover opens over the tray, not under it. */}
      <motion.div className={`pointer-events-none fixed flex ${editing ? "z-[61]" : "z-50"} ${wrap}`} style={edge === "bottom" ? { bottom: DOCK_BOTTOM, y: liftY } : { bottom: 0 }}>
        <motion.div
          className={`flex max-w-full justify-center ${tucked ? "pointer-events-none" : ""}`}
          initial={false}
          animate={tucked ? { y: 96, opacity: 0 } : { y: 0, opacity: 1 }}
          transition={reduced ? { duration: 0.15 } : { type: "spring", duration: 0.25, bounce: 0 }}
          aria-hidden={tucked || undefined}
          inert={tucked || undefined}
          data-tucked={tucked ? "" : undefined}
        >
        <motion.div
          ref={bar}
          layout={settled}
          // Only measure for a layout animation when the dock's contents or shape
          // change, not on every re-render (scroll start and stop, hover, glass on/off).
          layoutDependency={layoutKey}
          transition={{ layout: reduced ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 32 } }}
          onMouseMove={(e) => pos.set(vertical ? e.clientY : e.clientX)}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => {
            pos.set(Infinity);
            setHover(false);
          }}
          className={`kdock pointer-events-auto relative flex max-w-full ${glass.active ? "is-refracting" : ""} ${scrolled ? "is-over-page" : ""} ${
            vertical ? `flex-col py-2 ${edge === "left" ? "items-start" : "items-end"}` : "items-end px-2"
          }`}
          style={{
            borderRadius: 16,
            gap: GAP,
            ...(vertical ? { width: m.bar, paddingInline: (m.bar - m.icon) / 2 } : { height: m.bar, paddingBottom: m.pad }),
            ...glass.style,
          }}
          data-editing={editing ? "" : undefined}
          aria-label="Dock"
          role="toolbar"
          aria-orientation={vertical ? "vertical" : "horizontal"}
        >
          {vp.w >= 640 && (
            <>
              <FixedIcon label="Start" m={m} pos={pos} edge={edge} still={reduced || editing}>
                <StartGlyph size={Math.round(m.max * 0.6)} />
              </FixedIcon>
              <FixedIcon label="Search" m={m} pos={pos} edge={edge} still={reduced || editing}>
                <span className="grid place-items-center rounded-[12px] bg-[var(--chip)]" style={{ width: m.max * 0.84, height: m.max * 0.84 }}>
                  <Search24Regular style={{ width: m.max * 0.48, height: m.max * 0.48, color: "var(--ink)" }} />
                </span>
              </FixedIcon>
              <Separator vertical={vertical} />
            </>
          )}

          <AnimatePresence initial={false}>
            {nodes}
          </AnimatePresence>
          {hiddenItems.length > 0 && <OverflowChip items={hiddenItems} m={m} edge={edge} editing={editing} touch={touch} sceneId={scene.id} />}

          {/* The system group does not magnify its neighbours: pointing at Edit
              never changes the size of the dock, so clicking it can't either. */}
          <div
            className="contents"
            onMouseMove={(e) => {
              e.stopPropagation();
              pos.set(Infinity);
            }}
          >
            <Separator vertical={vertical} />
            <WallpaperButton vertical={vertical} marginBottom={centerLift(m)} />
            <EditButton editing={editing} wide={wide} vertical={vertical} m={m} />
          </div>
        </motion.div>
        </motion.div>
      </motion.div>
    </>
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

function FixedIcon({ label, m, pos, edge, still, children }: { label: string; m: Metrics; pos: MotionValue<number>; edge: Edge; still: boolean; children: ReactNode }) {
  const vertical = edge !== "bottom";
  const anchor =
    edge === "bottom"
      ? { left: "50%", bottom: 0, x: "-50%", originX: 0.5, originY: 1 }
      : edge === "left"
        ? { left: 0, top: "50%", y: "-50%", originX: 0, originY: 0.5 }
        : { right: 0, top: "50%", y: "-50%", originX: 1, originY: 0.5 };
  return (
    <div className="dock-item relative shrink-0">
      <Magnify pos={pos} vertical={vertical} m={m} still={still}>
        {(scale) => (
          <button type="button" aria-label={label} className="absolute inset-0">
            <motion.span className="pointer-events-none absolute grid place-items-center" style={{ width: m.max, height: m.max, scale, ...anchor }}>
              {children}
            </motion.span>
            {!still && <Tip label={label} edge={edge} />}
          </button>
        )}
      </Magnify>
    </div>
  );
}
