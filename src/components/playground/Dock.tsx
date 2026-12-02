"use client";

import { Checkmark16Regular, Edit16Regular, Search24Regular, Subtract12Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { memo, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type KeyboardEvent, type ReactNode } from "react";
import { BuyButton, TrialButton } from "@/components/BuyButton";
import { usePageStill, useRefraction } from "@/components/glass/refraction";
import { engine } from "@/lib/glass/engine";
import { FanLockup, FanMark } from "@/components/brand/Fan";
import { useTuck } from "@/lib/useTuck";
import { AppIcon, StartGlyph } from "@/components/icons";
import { SCENE_TRACK, WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { WidgetTile } from "@/components/widgets/Widgets";
import { DOCK_SIZES, dock, layoutOf, loadSetup, useSetup, type DockItem, type Edge } from "@/lib/dockSetup";
import { beginDrag, edit, useEdit, zones } from "@/lib/editMode";
import { lockScroll, scrollToY } from "@/lib/smoothScroll";
import { useScene } from "@/lib/state";
import { music } from "@/lib/widgetState";
import { applyDrop, itemName } from "./drop";

type Metrics = (typeof DOCK_SIZES)["M"];

const GAP = 4;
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
  sceneId: Parameters<typeof dock.remove>[0];
  /** False for the first moments after load, while the saved setup and the real viewport settle: no layout or exit animations, so nothing slides over its neighbour. */
  settled: boolean;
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
    a.settled === b.settled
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
}: EntryProps) {
  const { reduced } = useScene();
  const ref = useRef<HTMLDivElement>(null);
  const controls = useAnimationControls();
  const vertical = edge !== "bottom";
  const name = itemName(item);
  const press = useRef<number | undefined>(undefined);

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

  // Edit mode: a handle covers the item so its own buttons don't fire.
  const handle = editing && (
    <button
      type="button"
      data-handle
      aria-label={`${name}. ${touch ? "Long-press to remove." : `Drag to move, or use arrow keys. Delete removes.`}`}
      className="absolute inset-0 z-10 cursor-grab touch-none rounded-[12px] active:cursor-grabbing"
      onKeyDown={onKey}
      onContextMenu={(e) => touch && e.preventDefault()}
      onPointerDown={(e) => {
        if (touch) {
          const x = e.clientX;
          const y = e.clientY;
          press.current = window.setTimeout(() => {
            press.current = undefined;
            navigator.vibrate?.(12);
            removeHere();
          }, 450);
          const clear = (ev: PointerEvent) => {
            if (ev.type === "pointermove" && Math.hypot(ev.clientX - x, ev.clientY - y) < 8) return;
            window.clearTimeout(press.current);
            window.removeEventListener("pointermove", clear);
            window.removeEventListener("pointerup", clear);
            window.removeEventListener("pointercancel", clear);
          };
          window.addEventListener("pointermove", clear);
          window.addEventListener("pointerup", clear);
          window.addEventListener("pointercancel", clear);
          return;
        }
        beginDrag(e, { from: "dock", index, item }, { onDrop: (t, x, y) => applyDrop(sceneId, { from: "dock", index, item }, t, x, y) });
      }}
    />
  );
  const badge = editing && !touch && (
    <button
      type="button"
      tabIndex={-1}
      aria-hidden
      onClick={removeHere}
      className="remove-badge absolute -left-1 -top-1 z-20 grid place-items-center rounded-full"
    >
      <Subtract12Filled style={{ width: 9, height: 9 }} />
    </button>
  );

  const bounce = () => {
    if (!reduced) controls.start(vertical ? { x: edge === "left" ? [0, 8, 0, 2, 0] : [0, -8, 0, -2, 0] } : { y: [0, -10, 0, -3, 0] }, { duration: 0.55, ease: "easeOut" });
  };

  // Wiggle: a slightly different phase per item so the dock doesn't move as one.
  const wiggle = editing && !reduced ? { animationDelay: `${(index % 4) * -0.09}s` } : undefined;

  if (item.k === "widget") {
    const body = vertical || compact ? (
      <WidgetTile id={item.id} size={m.icon + 4} />
    ) : (
      <div style={{ zoom: m.zoom, width: WIDGET_WIDTH[item.id], height: WIDGET_H }}>
        <Widget id={item.id} scene={sceneId} />
      </div>
    );
    const offset = vertical ? 0 : compact ? -(m.pad - (m.bar - m.icon - 4) / 2) : -(m.pad - (m.bar - WIDGET_H * m.zoom) / 2);
    return (
      <motion.div
        ref={ref}
        layout={settled ? "position" : false}
        data-dock-item
        className={`relative shrink-0 ${vertical ? "self-center" : "self-end"}`}
        style={{ marginBottom: offset }}
        initial={settled ? { opacity: 0, scale: 0.7 } : false}
        animate={{ opacity: 1, scale: 1 }}
        exit={settled ? { opacity: 0, scale: 0.6, transition: { duration: 0.16 } } : undefined}
        transition={{ type: "spring", stiffness: 420, damping: 32 }}
      >
        <div className={`${editing ? "wiggle" : ""} ${vertical || compact ? "" : "widget-chip overflow-hidden rounded-[12px]"}`} style={wiggle}>
          {body}
        </div>
        {handle}
        {badge}
      </motion.div>
    );
  }

  return (
    <motion.div
      ref={ref}
      layout={settled ? "position" : false}
      data-dock-item
      className="dock-item relative shrink-0"
      initial={settled ? { opacity: 0, scale: 0.6 } : false}
      animate={{ opacity: 1, scale: 1 }}
      exit={settled ? { opacity: 0, scale: 0.6, transition: { duration: 0.16 } } : undefined}
      transition={{ type: "spring", stiffness: 420, damping: 30 }}
    >
      <Magnify pos={pos} vertical={vertical} m={m} still={reduced || editing}>
        {(scale) => (
          <>
            <motion.div className={`absolute inset-0 ${editing ? "wiggle" : ""}`} style={wiggle} animate={controls}>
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

const SITE = [
  { label: "Scenes", href: "#scenes" },
  { label: "Widgets", href: "#widgets" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

function SiteGroup() {
  const { ink } = useScene();
  return (
    <nav aria-label="Site" className="site-group -mb-[2px] flex h-10 shrink-0 items-center gap-0.5 self-end rounded-[12px] px-1">
      <a href="#top" aria-label="Kaleo Dock, back to top" className="flex h-8 items-center rounded-[8px] px-2 hover:bg-[var(--chip)]">
        <FanLockup fontSize={15} tone={ink === "dark" ? "light" : "dark"} intro />
      </a>
      {SITE.map((s) => (
        <a key={s.href} href={s.href} className="rounded-[8px] px-2 py-1.5 text-[12.5px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--chip)]">
          {s.label}
        </a>
      ))}
    </nav>
  );
}

function SiteMenu({ edge }: { edge: Edge }) {
  const [open, setOpen] = useState(false);
  const { ink } = useScene();
  const place =
    edge === "bottom" ? "bottom-[calc(100%+12px)] left-1/2 -translate-x-1/2" : edge === "left" ? "left-[calc(100%+12px)] bottom-0" : "right-[calc(100%+12px)] bottom-0";
  return (
    <div className={`relative shrink-0 ${edge === "bottom" ? "-mb-[2px] self-end" : "self-center"}`}>
      <button
        type="button"
        aria-expanded={open}
        aria-label="Site menu"
        onClick={() => setOpen((o) => !o)}
        className="site-group grid h-10 w-10 place-items-center rounded-[12px]"
      >
        <FanMark size={24} tone={ink === "dark" ? "light" : "dark"} intro />
      </button>
      <AnimatePresence>
        {open && (
          <motion.nav
            aria-label="Site"
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className={`menu-sheet absolute w-[196px] rounded-[16px] p-1.5 ${place}`}
          >
            {SITE.map((s) => (
              <a key={s.href} href={s.href} onClick={() => setOpen(false)} className="block rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
                {s.label}
              </a>
            ))}
            <BuyButton onOpened={() => setOpen(false)} theme="dark" className="mt-1 block rounded-[12px] bg-[var(--accent)] px-3 py-2.5 text-[14px] font-semibold text-[var(--accent-ink)]">
              Buy for $6.99
            </BuyButton>
            <TrialButton onClick={() => setOpen(false)} className="mt-1 block rounded-[12px] px-3 py-2.5 text-[14px] font-semibold text-[var(--menu-ink)] hover:bg-[var(--menu-chip)]">
              Download free trial
            </TrialButton>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
}

function EditButton({ editing, wide, vertical }: { editing: boolean; wide: boolean; vertical: boolean }) {
  const toggle = () => {
    if (editing) {
      edit.stop();
      return;
    }
    if (window.scrollY > 0) scrollToY(0, { immediate: true });
    edit.start();
  };
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={editing}
      aria-label={editing ? "Done editing the dock" : "Edit the dock"}
      className={`edit-btn flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-[12px] text-[12.5px] font-semibold ${
        vertical ? "w-10 self-center" : `-mb-[2px] self-end ${wide ? "px-3" : "w-10"}`
      } ${editing ? "is-on" : ""}`}
    >
      {editing ? <Checkmark16Regular style={{ width: 16, height: 16 }} /> : <Edit16Regular style={{ width: 16, height: 16 }} />}
      {wide && !vertical && <span>{editing ? "Done" : "Edit"}</span>}
    </button>
  );
}

/* ---------- The dock ---------- */

/** Which items fit, by priority: the first two apps, the first widget, then the rest in order. */
function fit(items: DockItem[], budget: number, m: Metrics, tiles: boolean): boolean[] {
  const cost = (i: DockItem) => (i.k === "app" ? m.icon : tiles ? m.icon + 4 : WIDGET_WIDTH[i.id] * m.zoom) + GAP;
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
  useEffect(() => {
    lockScroll(editing);
    const onKey = (e: globalThis.KeyboardEvent) => e.key === "Escape" && edit.stop();
    if (editing) window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [editing]);
  useLayoutEffect(() => {
    zones.dock = bar.current;
    zones.vertical = vertical;
  });
  // Tell the page how much room the dock takes at the bottom, so the footer can clear it.
  useEffect(() => {
    const el = bar.current;
    if (!el || edge !== "bottom") return;
    const ro = new ResizeObserver(([e]) => {
      const h = e.borderBoxSize?.[0]?.blockSize ?? e.contentRect.height;
      document.documentElement.style.setProperty("--site-dock-space", `${Math.ceil(h + 12 + 24)}px`);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [edge]);

  const layout = layoutOf(setup, scene.id);
  const items = layout.items;

  // Fit the items to the screen; the rest are counted in a "+N" chip.
  const wide = vp.w >= 1280;
  // Padding, Start and Search, two separators, the site group or menu, Edit, and room for "+N".
  const fixed = 16 + (vp.w >= 640 ? 2 * (m.icon + GAP) + 13 : 0) + 13 + (wide && !vertical ? 344 : 44) + (wide && !vertical ? 80 : 44) + m.icon + GAP;
  const room = vertical ? vp.h - 24 : vp.w - 24;
  const show = fit(items, room - fixed, m, vertical || vp.w < 640);
  const hidden = show.filter((s) => !s).length;

  const target = drag?.target?.kind === "dock" ? drag.target.index : -1;
  const src = drag?.source;
  const srcWidget = !src ? null : src.from === "overlay" ? src.id : src.item.k === "widget" ? src.item.id : null;
  const gapSize = !src ? 0 : srcWidget ? (vertical || vp.w < 640 ? m.icon + 4 : WIDGET_WIDTH[srcWidget] * m.zoom) : m.icon;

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

  // Build the rendered list with a drop gap at the target slot.
  const nodes: ReactNode[] = [];
  let slot = 0;
  items.forEach((item, i) => {
    const isSource = src?.from === "dock" && src.index === i;
    if (!isSource && slot === target) nodes.push(<DropGap key="gap" size={gapSize} m={m} vertical={vertical} />);
    if (isSource) return;
    slot++;
    if (!show[i]) return;
    nodes.push(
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
      />,
    );
  });
  if (target >= slot) nodes.push(<DropGap key="gap" size={gapSize} m={m} vertical={vertical} />);

  const layoutKey = `${items.map((x) => x.id).join(",")}|${show.join("")}|${edge}|${setup.size}|${editing}|${scrolled}|${target}|${vp.w}`;

  const wrap =
    edge === "bottom"
      ? "inset-x-0 justify-center px-3"
      : edge === "left"
        ? "left-3 top-0 items-center"
        : "right-3 top-0 items-center";

  return (
    <>
      {glass.filter}
      <div
        className={`pointer-events-none fixed z-50 flex ${wrap}`}
        style={
          edge === "bottom"
            ? {
                bottom: editing ? `calc(var(--tray-h, 0px) + 24px)` : 12,
                // The dock lifts first; on Done it waits for the tray to leave.
                transition: reduced ? undefined : `bottom 0.42s cubic-bezier(0.2,0.8,0.2,1) ${editing ? "0s" : "0.14s"}`,
              }
            : { bottom: 0 }
        }
      >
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
          transition={{ layout: reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 } }}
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
          {hidden > 0 && (
            <span
              className={`grid shrink-0 place-items-center rounded-[12px] bg-[var(--chip)] text-[12px] font-semibold tabular-nums text-[var(--ink-2)] ${vertical ? "self-center" : "self-end"}`}
              style={{ width: m.icon, height: m.icon }}
              title={`${hidden} more in the dock on a wider screen`}
            >
              +{hidden}
            </span>
          )}

          <Separator vertical={vertical} />
          {wide && !vertical ? <SiteGroup /> : <SiteMenu edge={edge} />}
          <EditButton editing={editing} wide={wide} vertical={vertical} />
        </motion.div>
        </motion.div>
      </div>
    </>
  );
}

function DropGap({ size, m, vertical }: { size: number; m: Metrics; vertical: boolean }) {
  return (
    <motion.span
      layout
      className={`drop-gap shrink-0 rounded-[12px] ${vertical ? "self-center" : "self-end"}`}
      initial={{ opacity: 0, [vertical ? "height" : "width"]: 0 }}
      animate={{ opacity: 1, [vertical ? "height" : "width"]: size }}
      exit={{ opacity: 0, [vertical ? "height" : "width"]: 0 }}
      transition={{ type: "spring", stiffness: 500, damping: 40 }}
      style={vertical ? { width: m.icon } : { height: m.icon }}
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
