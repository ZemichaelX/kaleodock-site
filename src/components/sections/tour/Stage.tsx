"use client";

import { Checkmark16Regular, Drop16Regular, Edit16Regular, Folder24Filled } from "@fluentui/react-icons";
import { AnimatePresence, animate, motion, useMotionValue, useMotionValueEvent, useSpring, useTransform, type MotionValue } from "framer-motion";
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { IslandLive } from "@/components/hero/Island";
import { DesktopIcons, ExplorerApp, GradientIcon, TabBar } from "@/components/hero/desktopApps";
import { Widget, WIDGET_WIDTH } from "@/components/hero/widgets";
import { AppIcon, StartGlyph } from "@/components/icons";
import { WIDGET_NAMES, WidgetCard, WidgetTile } from "@/components/widgets/Widgets";
import { APP_LABELS, SCENE_BY_ID, wallpaperCss, type AppId, type GlassStyle, type SceneId, type WidgetId } from "@/lib/scenes";
import {
  EDGES,
  ICON,
  NO_MAG,
  OVERLAY_AT,
  PICKER,
  PICKER_ORDER,
  PICKER_W,
  PICKER_X,
  PICKER_Y,
  TRAY,
  TRAY_APPS,
  TRAY_APP_TILE,
  TRAY_DONE,
  TRAY_SEG,
  TRAY_WIDGETS,
  TRAY_WIDGET_TILE,
  VW,
  WINDOW,
  WSIZE,
  center,
  cursorAt,
  keyPressAt,
  layoutDock,
  magnify,
  overDock,
  overlaySizeAt,
  pressedAt,
  ringAt,
  stepAt,
  trayAppBox,
  trayWidgetBox,
  type Box,
  type Chapter,
  type DockItem,
  type DockLayout,
  type Frame,
  type Mag,
} from "./script";

const GLASS: Record<GlassStyle, string> = { clear: "is-clear", prism: "is-prism", frost: "is-frost", solid: "is-solid" };
const MOVE = { type: "spring" as const, stiffness: 260, damping: 30 };
const SNAP = { duration: 0 };

/** Local ink, accent and glass colours for the simulated desktop. */
function frameVars(scene: SceneId, glass: GlassStyle): CSSProperties {
  const s = SCENE_BY_ID[scene];
  const light = s.ink === "light" || glass === "solid";
  const rgb = light ? "246 242 234" : "27 31 29";
  const fb = light ? "rgb(16 18 22 / 0.4)" : "rgb(250 247 240 / 0.46)";
  return {
    "--ink": light ? "#F6F2EA" : "#1B1F1D",
    "--ink-rgb": rgb,
    "--ink-2": `rgb(${rgb} / 0.72)`,
    "--ink-3": `rgb(${rgb} / 0.5)`,
    "--ink-4": `rgb(${rgb} / 0.18)`,
    "--chip": `rgb(${rgb} / 0.08)`,
    "--accent": s.accent,
    "--accent-ink": s.accentInk,
    "--glass-fb": fb,
    // Desktop widgets follow the tour's glass, not the page's.
    "--kw-bg": glass === "solid" ? "rgb(18 20 24 / 0.9)" : light ? `rgb(16 18 22 / ${glass === "frost" ? 0.72 : 0.6})` : `rgb(250 247 240 / ${glass === "frost" ? 0.86 : 0.76})`,
  } as CSSProperties;
}

function inkIsLight(f: Frame) {
  return SCENE_BY_ID[f.scene].ink === "light" || f.glass === "solid";
}

/** Re-renders only when the chapter moves to its next discrete step. */
function useStep(t: MotionValue<number>, ch: Chapter) {
  const [step, setStep] = useState(() => stepAt(ch, t.get()));
  useMotionValueEvent(t, "change", (v) => {
    const n = stepAt(ch, v);
    setStep((s) => (s === n ? s : n));
  });
  return step;
}

/* ---------- The stage: one chapter, remounted per chapter ---------- */

export function Stage({ ch, t, reduced, scale }: { ch: Chapter; t: MotionValue<number>; reduced: boolean; scale: number }) {
  const step = useStep(t, ch);
  const f = ch.frames[step];
  const l = useMemo(() => layoutDock(f), [f]);
  const cx = useTransform(t, (v) => cursorAt(ch, v, reduced)[0]);
  const cy = useTransform(t, (v) => cursorAt(ch, v, reduced)[1]);
  const lightInk = inkIsLight(f);

  return (
    <div
      className="absolute inset-0 overflow-hidden [&_.kwidget]:[background:var(--kw-bg)]! [&_.kwidget]:[backdrop-filter:blur(16px)_saturate(1.4)]"
      style={frameVars(f.scene, f.glass)}
    >
      <Wallpaper scene={f.scene} reduced={reduced} />

      <motion.div className="absolute left-3 top-3" initial={false} animate={{ x: f.edge === "left" ? 84 : 0 }} transition={reduced ? SNAP : MOVE}>
        <DesktopIcons />
      </motion.div>

      <section className="app-window theme-light absolute flex flex-col overflow-hidden" style={{ left: WINDOW.x, top: WINDOW.y, width: WINDOW.w, height: WINDOW.h }}>
        <TabBar title="Documents" icon={<GradientIcon icon={Folder24Filled} from="#FFD97A" to="#F0A92A" size={16} />} />
        <div className="relative min-h-0 flex-1">
          <ExplorerApp />
        </div>
      </section>

      {f.overlay && <DesktopWidget f={f} ch={ch} t={t} reduced={reduced} />}

      <IslandPill f={f} reduced={reduced} />
      {f.picker && <GlassPicker glass={f.glass} reduced={reduced} />}
      <Popover f={f} l={l} reduced={reduced} />
      <Tray f={f} reduced={reduced} lightInk={lightInk} />
      <Dock f={f} l={l} cx={cx} cy={cy} reduced={reduced} lightInk={lightInk} />
      {f.drag && ch.drag && <DragChip id={f.drag} scene={f.scene} glass={f.glass === "solid" ? "is-solid" : "is-frost"} grab={ch.drag.grab} cx={cx} cy={cy} />}
      <KeyCaps f={f} ch={ch} t={t} reduced={reduced} />
      <Cursor ch={ch} t={t} cx={cx} cy={cy} scale={scale} />
    </div>
  );
}

/* ---------- Wallpaper and glass tint ---------- */

function Wallpaper({ scene, reduced }: { scene: SceneId; reduced: boolean }) {
  return (
    <AnimatePresence initial={false}>
      <motion.div
        key={scene}
        className="absolute inset-0"
        style={{ background: wallpaperCss(SCENE_BY_ID[scene]) }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.7, delay: reduced ? 0 : 0.1 } }}
        transition={{ duration: reduced ? 0 : 0.6 }}
      />
    </AnimatePresence>
  );
}

/** A faint wash of the Scene's accent inside a glass surface; crossfades when the Scene changes. */
function Tint({ scene, glass }: { scene: SceneId; glass: GlassStyle }) {
  if (glass === "solid" || glass === "prism") return null;
  return (
    <AnimatePresence initial={false}>
      <motion.span
        key={scene}
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        style={{ background: `color-mix(in srgb, ${SCENE_BY_ID[scene].accent} 11%, transparent)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.5 }}
      />
    </AnimatePresence>
  );
}

/* ---------- Island ---------- */

function IslandPill({ f, reduced }: { f: Frame; reduced: boolean }) {
  return (
    <div className="absolute inset-x-0 top-[14px] z-20 flex justify-center">
      <motion.div
        layout
        layoutDependency={f.island}
        className={`demo-glass ${GLASS[f.glass]} grid h-10 items-center overflow-hidden px-4 text-[13px]`}
        style={{ borderRadius: 16 }}
        transition={reduced ? SNAP : { type: "spring", stiffness: 260, damping: 28 }}
      >
        <Tint scene={f.scene} glass={f.glass} />
        <AnimatePresence initial={false}>
          <motion.span
            key={f.island}
            layout="position"
            layoutDependency={f.island}
            className="flex justify-center [grid-area:1/1]"
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: reduced ? 0 : 0.3 }}
          >
            <IslandLive scene={f.island} compact />
          </motion.span>
        </AnimatePresence>
      </motion.div>
    </div>
  );
}

/* ---------- Dock ---------- */

function Dock({ f, l, cx, cy, reduced, lightInk }: { f: Frame; l: DockLayout; cx: MotionValue<number>; cy: MotionValue<number>; reduced: boolean; lightInk: boolean }) {
  const enabled = f.edge === "bottom" && !f.editing && !f.drag;
  const over = useTransform<number, number>([cx, cy], ([x, y]) => (enabled && overDock(l, x, y) ? 1 : 0));
  // The dock answers the cursor with a spring, like the real one.
  const hx = useSpring(cx, { stiffness: 520, damping: 42 });
  const amount = useSpring(over, { stiffness: 300, damping: 28 });
  const mag = useTransform<number, Mag>(reduced ? [cx, over] : [hx, amount], ([x, a]) => (enabled ? magnify(l, x, a) : NO_MAG));
  const grow = useTransform(mag, (m) => m.bg);
  const flat = useMotionValue(1);

  // New items fly in from the tray tile they were added from.
  const from = (it: DockItem): Box | undefined => {
    if (it.k === "app" && f.added.includes(it.app)) return trayAppBox(it.app);
    if (it.k === "widget" && f.added.includes(it.widget)) return trayWidgetBox(it.widget);
    return undefined;
  };

  return (
    <div className="absolute inset-0 z-30" aria-hidden>
      <AnimatePresence initial={false}>
        <DockBg key={f.edge} box={l.bg} f={f} grow={f.edge === "bottom" ? grow : flat} reduced={reduced} />
      </AnimatePresence>
      {l.items.map((it, i) => (
        <DockSlot key={it.key} it={it} index={i} box={l.boxes[it.key]} f={f} mag={mag} from={from(it)} reduced={reduced} lightInk={lightInk} />
      ))}
    </div>
  );
}

function DockBg({ box, f, grow, reduced }: { box: Box; f: Frame; grow: MotionValue<number>; reduced: boolean }) {
  // FLIP: the box changes size once per step; the change plays as a scale.
  const fx = useMotionValue(1);
  const fy = useMotionValue(1);
  const prev = useRef(box);
  useLayoutEffect(() => {
    const p = prev.current;
    prev.current = box;
    if (reduced || (p.w === box.w && p.h === box.h)) return;
    fx.set(p.w / box.w);
    fy.set(p.h / box.h);
    const a = animate(fx, 1, MOVE);
    const b = animate(fy, 1, MOVE);
    return () => {
      a.stop();
      b.stop();
    };
  }, [box, fx, fy, reduced]);
  const sx = useTransform<number, number>([fx, grow], ([x, g]) => x * g);
  return (
    <motion.div
      className={`demo-glass ${GLASS[f.glass]} absolute`}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h, borderRadius: 16, scaleX: sx, scaleY: fy }}
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94 }}
      transition={{ duration: reduced ? 0 : 0.35 }}
    >
      <Tint scene={f.scene} glass={f.glass} />
    </motion.div>
  );
}

function DockSlot({
  it,
  index,
  box,
  f,
  mag,
  from,
  reduced,
  lightInk,
}: {
  it: DockItem;
  index: number;
  box: Box;
  f: Frame;
  mag: MotionValue<Mag>;
  from?: Box;
  reduced: boolean;
  lightInk: boolean;
}) {
  // Only read on mount: a slot that appears mid-chapter starts at its tray tile.
  const [start] = useState(() => (from ? { x: from.x + (from.w - ICON) / 2, y: from.y + 6, scale: 0.9, opacity: 1 } : null));
  const dx = useTransform(mag, (m) => m.dx[it.key] ?? 0);
  const s = useTransform(mag, (m) => m.s[it.key] ?? 1);
  const vertical = f.edge === "left";
  return (
    <motion.div
      className="absolute left-0 top-0"
      initial={start ?? false}
      animate={{ x: box.x, y: box.y, opacity: box.hidden ? 0 : 1, scale: box.hidden ? 0.4 : 1 }}
      // A small stagger, so a big move (like switching edges) reads as the dock travelling.
      transition={reduced ? SNAP : start ? { type: "spring", stiffness: 170, damping: 22 } : { ...MOVE, delay: index * 0.014 }}
    >
      <motion.div
        className={f.editing && it.k !== "edit" && it.k !== "sep" ? "wiggle" : ""}
        style={{ x: dx, scale: s, originY: 1, width: box.w, height: box.h, animationDelay: `${(index % 5) * -0.07}s` }}
      >
        <SlotContent it={it} f={f} vertical={vertical} reduced={reduced} lightInk={lightInk} />
      </motion.div>
    </motion.div>
  );
}

function Swap({ k, reduced, children, className = "" }: { k: string; reduced: boolean; children: ReactNode; className?: string }) {
  return (
    <div className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.div
          key={k}
          className="[grid-area:1/1]"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={{ duration: reduced ? 0 : 0.28 }}
        >
          {children}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function SlotContent({ it, f, vertical, reduced, lightInk }: { it: DockItem; f: Frame; vertical: boolean; reduced: boolean; lightInk: boolean }) {
  switch (it.k) {
    case "start":
      return (
        <span className="grid h-11 w-11 place-items-center">
          <StartGlyph size={26} />
        </span>
      );
    case "sep":
      return <span className="block h-full w-full rounded-[1px] bg-[var(--ink-4)]" />;
    case "app": {
      const open = SCENE_BY_ID[f.scene].open.includes(it.app);
      return (
        <span className="relative block h-11 w-11">
          <Swap k={it.app} reduced={reduced}>
            <AppIcon app={it.app} size={ICON} onDark={lightInk} />
          </Swap>
          {open && <span className="absolute -bottom-[7px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--ink-2)]" />}
        </span>
      );
    }
    case "widget":
      return (
        <span className="relative block">
          <motion.span className="absolute left-0 top-0 block" initial={false} animate={{ opacity: vertical ? 0 : 1 }} transition={{ duration: reduced ? 0 : 0.2 }}>
            <Swap k={it.widget} reduced={reduced}>
              <span className="block h-11 overflow-hidden rounded-[12px] bg-[var(--chip)]" style={{ width: WIDGET_WIDTH[it.widget] }}>
                <Widget id={it.widget} scene={f.scene} />
              </span>
            </Swap>
          </motion.span>
          <motion.span className="absolute left-0 top-0 block" initial={false} animate={{ opacity: vertical ? 1 : 0 }} transition={{ duration: reduced ? 0 : 0.2 }}>
            <WidgetTile id={it.widget} size={ICON} still />
          </motion.span>
        </span>
      );
    case "more":
      return (
        <span className="grid h-11 w-11 place-items-center rounded-[12px] bg-[var(--chip)] text-[13px] font-semibold tabular-nums text-[var(--ink-2)]">
          <Swap k={String(it.n)} reduced={reduced}>
            +{it.n}
          </Swap>
        </span>
      );
    case "edit":
      return (
        <span
          className={`flex h-11 w-full items-center justify-center gap-1.5 rounded-[12px] text-[13px] font-semibold ${
            f.editing ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--chip)] text-[var(--ink)] shadow-[inset_0_0_0_1px_var(--ink-4)]"
          }`}
        >
          {f.editing ? <Checkmark16Regular /> : <Edit16Regular />}
          {!vertical && <span>{f.editing ? "Done" : "Edit"}</span>}
        </span>
      );
  }
}

/* ---------- A widget opened from the dock ---------- */

function Popover({ f, l, reduced }: { f: Frame; l: DockLayout; reduced: boolean }) {
  const id = f.popover;
  const b = l.boxes.w0;
  const { w, h } = WSIZE.M;
  const x = b ? Math.min(Math.max(center(b)[0] - w / 2, 24), VW - 24 - w) : 0;
  const y = l.bg.y - 14 - h;
  return (
    <AnimatePresence initial={false}>
      {id && (
        <motion.div
          key={id}
          className="absolute z-30"
          style={{ left: x, top: y, width: w, height: h, originY: 1 }}
          initial={{ opacity: 0, y: 14, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 10, scale: 0.95 }}
          transition={reduced ? SNAP : { type: "spring", stiffness: 380, damping: 30 }}
        >
          <WidgetCard id={id} size="M" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Dragging a widget off the dock ---------- */

function DragChip({ id, scene, glass, grab, cx, cy }: { id: WidgetId; scene: SceneId; glass: string; grab: [number, number]; cx: MotionValue<number>; cy: MotionValue<number> }) {
  const x = useTransform(cx, (v) => v - grab[0]);
  const y = useTransform(cy, (v) => v - grab[1]);
  return (
    <motion.div className="absolute left-0 top-0 z-40" style={{ x, y }}>
      <motion.div
        className={`demo-glass ${glass} h-11 overflow-hidden`}
        style={{ width: WIDGET_WIDTH[id], borderRadius: 12 }}
        initial={{ scale: 1, rotate: 0 }}
        animate={{ scale: 1.06, rotate: -2 }}
        transition={{ type: "spring", stiffness: 400, damping: 24 }}
      >
        <Widget id={id} scene={scene} />
      </motion.div>
    </motion.div>
  );
}

/* ---------- The widget on the desktop, with its resize handle ---------- */

function DesktopWidget({ f, ch, t, reduced }: { f: Frame; ch: Chapter; t: MotionValue<number>; reduced: boolean }) {
  const o = f.overlay!;
  const [ox, oy] = OVERLAY_AT;
  const chipW = ch.drag?.w ?? 120;
  const chipH = ch.drag?.h ?? 44;
  return (
    <div className="absolute z-10" style={{ left: ox, top: oy }}>
      <AnimatePresence initial={false}>
        <motion.div
          key={o.size}
          className="absolute left-0 top-0"
          style={{ width: WSIZE[o.size].w, height: WSIZE[o.size].h, originX: o.size === "S" ? 0.5 : 0, originY: o.size === "S" ? 0.5 : 0 }}
          // Dropped: the dock chip opens up into the desktop widget. Resized: the bigger one fades in.
          initial={o.size === "S" ? { opacity: 0.4, scaleX: chipW / WSIZE.S.w, scaleY: chipH / WSIZE.S.h } : { opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scaleX: 1, scaleY: 1, scale: 1 }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.18 } }}
          transition={reduced ? SNAP : { type: "spring", stiffness: 320, damping: 26 }}
        >
          <WidgetCard id={o.id} size={o.size} />
        </motion.div>
      </AnimatePresence>
      <AnimatePresence>{f.selected && <ResizeFrame ch={ch} t={t} reduced={reduced} />}</AnimatePresence>
    </div>
  );
}

const MAXW = 400;
const MAXH = 220;

/** Selection outline: four crisp edges and a handle, moved with transforms only. */
function ResizeFrame({ ch, t, reduced }: { ch: Chapter; t: MotionValue<number>; reduced: boolean }) {
  const w = useTransform(t, (v) => overlaySizeAt(ch, v, reduced)[0]);
  const h = useTransform(t, (v) => overlaySizeAt(ch, v, reduced)[1]);
  const sx = useTransform(w, (v) => v / MAXW);
  const sy = useTransform(h, (v) => v / MAXH);
  const hx = useTransform(w, (v) => v - 7);
  const hy = useTransform(h, (v) => v - 7);
  const line = "absolute left-0 top-0 bg-[var(--accent)]";
  return (
    <motion.div className="pointer-events-none absolute -left-[3px] -top-[3px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      <motion.span className="absolute left-0 top-0 origin-top-left bg-[color-mix(in_srgb,var(--accent)_10%,transparent)]" style={{ width: MAXW, height: MAXH, scaleX: sx, scaleY: sy }} />
      <motion.span className={`${line} origin-left`} style={{ width: MAXW, height: 2, scaleX: sx }} />
      <motion.span className={`${line} origin-left`} style={{ width: MAXW, height: 2, scaleX: sx, y: h }} />
      <motion.span className={`${line} origin-top`} style={{ width: 2, height: MAXH, scaleY: sy }} />
      <motion.span className={`${line} origin-top`} style={{ width: 2, height: MAXH, scaleY: sy, x: w }} />
      <motion.span className="absolute left-[3px] top-[3px] h-4 w-4 rounded-[4px] border-2 border-[var(--accent)] bg-[#F6F3EC] shadow-[0_2px_6px_rgb(0_0_0/0.3)]" style={{ x: hx, y: hy }} />
    </motion.div>
  );
}

/* ---------- Alt + digit ---------- */

function KeyCaps({ f, ch, t, reduced }: { f: Frame; ch: Chapter; t: MotionValue<number>; reduced: boolean }) {
  const travel = useTransform(t, (v) => keyPressAt(ch, v) * 5);
  const shadow = useTransform(travel, (v) => `inset 0 ${-4 + v * 0.6}px 0 rgb(0 0 0 / 0.12), 0 ${10 - v}px 24px -8px rgb(0 0 0 / 0.45)`);
  const k = f.keys;
  const cap = "tour-key grid h-[68px] place-items-center rounded-[12px] font-sans text-[24px] font-semibold";
  return (
    <AnimatePresence initial={false}>
      {k && (
        <motion.div
          className="absolute left-1/2 top-[236px] z-40 flex -translate-x-1/2 flex-col items-center gap-3 rounded-[16px] bg-[rgb(14_16_19/0.5)] px-7 pb-4 pt-6 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.55)] backdrop-blur-[18px]"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.25 }}
        >
          <div className="flex items-center gap-3">
            <motion.kbd className={`${cap} min-w-[96px] px-4`} style={{ y: travel, boxShadow: shadow }}>
              Alt
            </motion.kbd>
            <span className="text-[24px] font-medium text-[rgb(246_243_236/0.8)]">+</span>
            <motion.kbd className={`${cap} w-[68px]`} style={{ y: travel, boxShadow: shadow }}>
              <Swap k={String(k.digit)} reduced={reduced}>
                {k.digit}
              </Swap>
            </motion.kbd>
          </div>
          <Swap k={k.name} reduced={reduced}>
            <span className="block text-[15px] font-semibold text-[#F6F3EC]">
              {k.name} <span className="font-medium text-[rgb(246_243_236/0.62)]">scene</span>
            </span>
          </Swap>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------- Glass picker ---------- */

const GLASS_LABEL: Record<GlassStyle, string> = { clear: "Clear", prism: "Prism", frost: "Frost", solid: "Solid" };

function GlassPicker({ glass, reduced }: { glass: GlassStyle; reduced: boolean }) {
  const i = PICKER_ORDER.indexOf(glass);
  return (
    <div className={`demo-glass ${GLASS[glass]} absolute z-20 flex items-center`} style={{ left: PICKER_X, top: PICKER_Y, width: PICKER_W, height: PICKER.h, paddingInline: PICKER.pad, borderRadius: 12 }}>
      <span className="flex items-center justify-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-2)]" style={{ width: PICKER.label }}>
        <Drop16Regular style={{ width: 14, height: 14 }} />
        Glass
      </span>
      <span className="mx-1 h-4 w-px bg-[var(--ink-4)]" />
      <span className="relative flex">
        <motion.span
          className="absolute top-0 h-8 rounded-[8px] bg-[var(--accent)]"
          style={{ width: PICKER.btn - 4, left: 2 }}
          initial={false}
          animate={{ x: i * PICKER.btn }}
          transition={reduced ? SNAP : { type: "spring", stiffness: 420, damping: 34 }}
        />
        {PICKER_ORDER.map((g) => (
          <span key={g} className={`relative grid h-8 place-items-center text-[13px] font-semibold ${g === glass ? "text-[var(--accent-ink)]" : "text-[var(--ink)]"}`} style={{ width: PICKER.btn }}>
            {GLASS_LABEL[g]}
          </span>
        ))}
      </span>
    </div>
  );
}

/* ---------- Edit tray ---------- */

function Tray({ f, reduced, lightInk }: { f: Frame; reduced: boolean; lightInk: boolean }) {
  const inDock = (id: AppId | WidgetId) => (f.apps as string[]).includes(id) || (f.widgets as string[]).includes(id);
  const edgeIndex = EDGES.findIndex((e) => e.id === f.edge);
  const label = "absolute text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-2)]";
  return (
    <AnimatePresence initial={false}>
      {f.editing && (
        <motion.div
          // The tray is always frosted (or solid), so its tiles read over any window.
          className={`demo-glass ${f.glass === "solid" ? "is-solid" : "is-frost"} absolute z-30`}
          style={{ left: TRAY.x, top: TRAY.y, width: TRAY.w, height: TRAY.h, borderRadius: 16, originY: 1 }}
          initial={{ opacity: 0, y: 36, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 28, scale: 0.97 }}
          transition={reduced ? SNAP : { type: "spring", stiffness: 300, damping: 30 }}
        >
          <span className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-[linear-gradient(180deg,color-mix(in_srgb,var(--accent)_16%,transparent),color-mix(in_srgb,var(--accent)_5%,transparent)_60%)]" />
          <div className="absolute left-5 top-[18px]">
            <p className="font-display text-[19px] font-medium leading-[24px] tracking-[-0.01em] text-[var(--ink)]">Edit your dock</p>
            <p className="mt-0.5 text-[12.5px] leading-[16px] text-[var(--ink-2)]">Click to add, drag to place. Each Scene keeps its own dock.</p>
          </div>
          <span
            className="absolute grid place-items-center rounded-[12px] bg-[var(--accent)] text-[13.5px] font-semibold text-[var(--accent-ink)]"
            style={{ left: TRAY_DONE.x, top: TRAY_DONE.y, width: TRAY_DONE.w, height: TRAY_DONE.h }}
          >
            Done
          </span>

          <span className={label} style={{ left: TRAY_APP_TILE.x, top: TRAY_APP_TILE.y - 20 }}>
            Apps
          </span>
          {TRAY_APPS.map((a, i) => (
            <TrayTile key={a} x={TRAY_APP_TILE.x + i * (TRAY_APP_TILE.w + TRAY_APP_TILE.gap)} y={TRAY_APP_TILE.y} w={TRAY_APP_TILE.w} h={TRAY_APP_TILE.h} on={inDock(a)} fresh={f.added.includes(a)} name={APP_LABELS[a]}>
              <AppIcon app={a} size={30} onDark={lightInk} />
            </TrayTile>
          ))}

          <span className={label} style={{ left: TRAY_WIDGET_TILE.x, top: TRAY_WIDGET_TILE.y - 20 }}>
            Widgets
          </span>
          {TRAY_WIDGETS.map((w, i) => (
            <TrayTile key={w} x={TRAY_WIDGET_TILE.x + i * (TRAY_WIDGET_TILE.w + TRAY_WIDGET_TILE.gap)} y={TRAY_WIDGET_TILE.y} w={TRAY_WIDGET_TILE.w} h={TRAY_WIDGET_TILE.h} on={inDock(w)} fresh={f.added.includes(w)} name={WIDGET_NAMES[w]}>
              <WidgetTile id={w} size={30} still />
            </TrayTile>
          ))}

          <span className="absolute w-px bg-[var(--ink-4)]" style={{ left: TRAY_SEG.x - 24, top: TRAY_APP_TILE.y - 20, height: TRAY_WIDGET_TILE.y + TRAY_WIDGET_TILE.h - TRAY_APP_TILE.y + 20 }} />
          <span className={label} style={{ left: TRAY_SEG.x, top: TRAY_SEG.y - 20 }}>
            Edge
          </span>
          <Segmented x={TRAY_SEG.x} y={TRAY_SEG.y} w={TRAY_SEG.w} h={TRAY_SEG.h} index={edgeIndex} reduced={reduced}>
            {EDGES.map((e, i) => (
              <span key={e.id} className={`relative flex items-center justify-center gap-1 text-[12px] font-semibold ${i === edgeIndex ? "text-[var(--accent-ink)]" : "text-[var(--ink)]"}`} style={{ width: TRAY_SEG.w, height: TRAY_SEG.h }}>
                <EdgeGlyph edge={e.id} />
                {e.label}
              </span>
            ))}
          </Segmented>
          <span className={label} style={{ left: TRAY_SEG.x, top: TRAY_SEG.y + 60 }}>
            Size
          </span>
          <Segmented x={TRAY_SEG.x} y={TRAY_SEG.y + 80} w={TRAY_SEG.w} h={TRAY_SEG.h} index={1} reduced={reduced}>
            {["Small", "Medium", "Large"].map((s, i) => (
              <span key={s} className={`relative grid place-items-center text-[12px] font-semibold ${i === 1 ? "text-[var(--accent-ink)]" : "text-[var(--ink)]"}`} style={{ width: TRAY_SEG.w, height: TRAY_SEG.h }}>
                {s}
              </span>
            ))}
          </Segmented>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Segmented({ x, y, w, h, index, reduced, children }: { x: number; y: number; w: number; h: number; index: number; reduced: boolean; children: ReactNode }) {
  return (
    <div className="absolute flex rounded-[12px] bg-[var(--chip)] p-0.5 shadow-[inset_0_0_0_1px_var(--ink-4)]" style={{ left: x, top: y }}>
      <motion.span
        className="absolute left-0.5 top-0.5 rounded-[8px] bg-[var(--accent)]"
        style={{ width: w, height: h }}
        initial={false}
        animate={{ x: index * w }}
        transition={reduced ? SNAP : { type: "spring", stiffness: 420, damping: 34 }}
      />
      {children}
    </div>
  );
}

function EdgeGlyph({ edge }: { edge: string }) {
  const bar = edge === "bottom" ? { x: 5, y: 11, w: 8, h: 2 } : edge === "left" ? { x: 3, y: 4, w: 2, h: 7 } : { x: 13, y: 4, w: 2, h: 7 };
  return (
    <svg width="16" height="14" viewBox="0 0 18 16" aria-hidden>
      <rect x="1" y="1.5" width="16" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <rect {...bar} rx="1" fill="currentColor" />
    </svg>
  );
}

function TrayTile({ x, y, w, h, on, fresh, name, children }: { x: number; y: number; w: number; h: number; on: boolean; fresh: boolean; name: string; children: ReactNode }) {
  return (
    <motion.span
      className={`absolute flex flex-col items-center justify-center gap-1.5 rounded-[12px] px-1 ${
        on ? "bg-[color-mix(in_srgb,var(--accent)_16%,transparent)] shadow-[inset_0_0_0_1.5px_color-mix(in_srgb,var(--accent)_70%,transparent)]" : "bg-[var(--chip)]"
      }`}
      style={{ left: x, top: y, width: w, height: h }}
      initial={false}
      animate={fresh ? { scale: [0.92, 1] } : { scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      {children}
      <span className="w-full truncate text-center text-[10.5px] font-medium leading-[13px] text-[var(--ink-2)]">{name}</span>
      {on && (
        <span className="absolute right-1 top-1 grid h-4 w-4 place-items-center rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">
          <Checkmark16Regular style={{ width: 10, height: 10 }} />
        </span>
      )}
    </motion.span>
  );
}

/* ---------- Cursor ---------- */

function Cursor({ ch, t, cx, cy, scale }: { ch: Chapter; t: MotionValue<number>; cx: MotionValue<number>; cy: MotionValue<number>; scale: number }) {
  // Big enough to follow when the desktop is drawn small.
  const size = Math.round(Math.min(46, Math.max(24, 13 / Math.max(scale, 0.01))));
  const ring = useTransform(t, (v) => ringAt(ch, v));
  const ringScale = useTransform(ring, (r) => (r < 0 ? 0.3 : 0.35 + r * 0.95));
  const ringOpacity = useTransform(ring, (r) => (r < 0 ? 0 : (1 - r) * 0.95));
  const press = useTransform(t, (v) => (pressedAt(ch, v) ? 0.86 : 1));
  return (
    <motion.div className="pointer-events-none absolute left-0 top-0 z-50" style={{ x: cx, y: cy }} aria-hidden>
      <motion.span
        className="absolute rounded-full border-[2.5px] border-[#F6F3EC] bg-[rgb(246_243_236/0.18)] shadow-[0_0_0_1px_rgb(0_0_0/0.25),0_2px_8px_rgb(0_0_0/0.3)]"
        style={{ width: size * 1.6, height: size * 1.6, left: -size * 0.8, top: -size * 0.8, scale: ringScale, opacity: ringOpacity }}
      />
      <motion.svg width={size} height={size} viewBox="0 0 22 22" className="absolute drop-shadow-[0_2px_3px_rgb(0_0_0/0.4)]" style={{ left: (-3 * size) / 22, top: (-2 * size) / 22, scale: press, originX: 0.14, originY: 0.1 }}>
        <path d="M3 2 L3 18 L7.5 14 L10.5 20.5 L13 19.4 L10 13 L16 13 Z" fill="#F6F3EC" stroke="#14171A" strokeWidth="1.2" strokeLinejoin="round" />
      </motion.svg>
    </motion.div>
  );
}
