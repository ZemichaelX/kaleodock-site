"use client";

/**
 * The demo desk: the pieces the showcase and the tour build their stages
 * from. A Scene's wallpaper (crossfading), the dock (magnifies, re-tints,
 * swaps apps in place), the Island (its glass morphs to each moment's width)
 * and desktop widgets that swap per Scene.
 *
 * These are demo instances, not the site's own dock: their state is local to
 * the stage. Glass is a solid fill with a rim (no backdrop-filter), and every
 * change animates transform or opacity only.
 */

import { accentVars } from "@/lib/accent";
import { KitSearch20 } from "@/components/icons/kitset/KitSearch20";
import { AnimatePresence, motion, motionValue, useAnimationControls, useMotionValue, useSpring, useTransform, type MotionValue } from "framer-motion";
import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type RefObject } from "react";
import { AppIcon, StartGlyph } from "@/components/icons";
import { WidgetCard } from "@/components/widgets/Widgets";
import { DeskWallImg } from "@/components/sections/wallpapers/DeskWallImg";
import "@/components/sections/wallpapers/wallCrop.css";
import { subjectVars, TOUR_WALL } from "@/lib/wallCrop";
import { WALL_FILES, type WallFiles, type WallId } from "@/lib/wallFiles";
import { subscribeViewport } from "@/lib/wallImages";
import { whenIdle } from "@/lib/idle";
import { toneForInk } from "@/lib/tone";
import { ALL_SCENES, APP_LABELS, SCENE_BY_ID, wallpaperCss, type AppId, type SceneId, type WidgetId } from "@/lib/scenes";
import type { Gallery } from "@/lib/wallpaperGallery";

export type SizeClass = "sm" | "md" | "lg";
export type Box = { w: number; h: number; scale: number; size: SizeClass };

export const ICON = 44;
export const BAR = 64;
export const DOCK_PAD = 10;
export const DOCK_GAP = 6;
export const DOCK_BOTTOM = 14;
export const SNAP = { duration: 0 };

/* ---------- Scene colours ---------- */

/**
 * Accent and glass colours for a Scene, as local CSS variables. Round 25 (docs/tone.md): the
 * ink is the desk's tone (deskTone, data-tone on the same element; src/app/tone.css), so the
 * selected segment and solid chips follow the desk, not the page's Scene.
 */
export const deskTone = (id: SceneId) => toneForInk(SCENE_BY_ID[id].ink);
export function deskVars(id: SceneId): CSSProperties {
  const s = SCENE_BY_ID[id];
  const light = s.ink === "light";
  return {
    // Round 25c: a drawn desk keeps its Scene's accent on itself (lib/accent.ts).
    ...accentVars(s),
    "--glass-fb": light ? "rgb(16 18 22 / 0.56)" : "rgb(250 247 240 / 0.66)",
  } as CSSProperties;
}

export const onDark = (id: SceneId) => SCENE_BY_ID[id].ink === "light";

/* ---------- Stage box: drawn at a design size, scaled down only on small frames ---------- */

/**
 * Measures the frame. Wide frames draw the desk at its real size; frames
 * narrower than `minW` draw it at `minW` and scale it down, like a screenshot.
 */
export function useStageBox(minW: number): [RefObject<HTMLDivElement | null>, Box | null] {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const fw = e.contentRect.width;
      const fh = e.contentRect.height;
      if (!fw || !fh) return;
      const w = Math.round(Math.max(fw, minW));
      const scale = fw / w;
      const h = Math.round(fh / scale);
      const size: SizeClass = w >= 960 ? "lg" : w >= 720 ? "md" : "sm";
      setBox((b) => (b && b.w === w && b.h === h && Math.abs(b.scale - scale) < 0.001 ? b : { w, h, scale, size }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [minW]);
  return [ref, box];
}

/** The desk's design-size layer inside the frame. */
export function DeskLayer({ box, children, style }: { box: Box; children: ReactNode; style?: CSSProperties }) {
  return (
    <div
      className="absolute left-0 top-0 origin-top-left overflow-hidden"
      style={{
        width: box.w,
        height: box.h,
        transform: box.scale < 0.999 ? `scale(${box.scale})` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/* ---------- Crossfades ---------- */

/** A keyed layer that crossfades: the new one fades in on top, the old one goes after it has. */
export function Fade({ k, reduced, className, style, children, duration = 0.6 }: { k: string; reduced: boolean; className: string; style?: CSSProperties; children?: ReactNode; duration?: number }) {
  return (
    <AnimatePresence initial={false}>
      <motion.span
        key={k}
        className={className}
        style={style}
        initial={{ opacity: 0, zIndex: 1 }}
        animate={{
          opacity: 1,
          zIndex: 1,
          transition: {
            duration: reduced ? 0 : duration,
            ease: [0.4, 0, 0.2, 1],
          },
        }}
        exit={{
          opacity: 0,
          zIndex: 0,
          transition: {
            opacity: {
              duration: reduced ? 0 : 0.2,
              delay: reduced ? 0 : duration,
            },
            zIndex: { duration: 0 },
          },
        }}
      >
        {children}
      </motion.span>
    </AnimatePresence>
  );
}

/* ---------- Wallpaper ---------- */

export type WallSources = Partial<Record<SceneId, string>>;

/**
 * A file named after a Scene directly in public/wallpapers (page.tsx), where there is one.
 * Round 17: otherwise each Scene shows its own wallpaper from the owner's pack, the desk
 * crop (Wallpaper below, DeskWallImg).
 */
export function wallSources(wallpapers: Partial<Record<SceneId, string>>, gallery: Gallery): WallSources {
  void gallery;
  const out: WallSources = {};
  for (const s of ALL_SCENES) if (wallpapers[s.id]) out[s.id] = wallpapers[s.id];
  return out;
}

const decoded = new Set<string>();

/** Decode the given wallpapers in idle time, one at a time, so a Scene switch never waits on one. */
export function preloadWalls(srcs: (string | undefined)[]) {
  const list = srcs.filter((s): s is string => !!s && !decoded.has(s));
  let cancel = () => {};
  let stopped = false;
  const next = (i: number) => {
    if (stopped || i >= list.length) return;
    cancel = whenIdle(() => {
      const src = list[i];
      decoded.add(src);
      const img = new Image();
      img.decoding = "async";
      img.src = src;
      img
        .decode()
        .catch(() => {})
        .finally(() => next(i + 1));
    });
  };
  next(0);
  return () => {
    stopped = true;
    cancel();
  };
}

export function Wallpaper({ scene, srcs, reduced }: { scene: SceneId; srcs: WallSources; reduced: boolean }) {
  const src = srcs[scene];
  // Its own stacking context, so the crossfading layers stay under everything on the desk.
  return (
    // data-xfade-wall: the contrast check reads the incoming layer's opacity here (scripts/contrast, "tour").
    <div className="absolute inset-0 isolate" data-xfade-wall>
      <Fade k={scene} reduced={reduced} duration={0.7} className="absolute inset-0 block" style={{ background: wallpaperCss(SCENE_BY_ID[scene], "blur") }}>
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" decoding="async" draggable={false} className="absolute inset-0 h-full w-full select-none object-cover" />
        ) : (
          SCENE_BY_ID[scene].image && <TourWallImg id={SCENE_BY_ID[scene].image!} />
        )}
      </Fade>
    </div>
  );
}

/**
 * Round 25c (owner): the desk's widget never sits on the wallpaper's sculpture. The desk shows
 * the wallpaper's own framing where that puts the subject on the right (wallCrop.ts TOUR_WALL),
 * re-cropped per viewport so it sits in the calm middle right (wallCrop.css, .tour-wall).
 */
function TourWallImg({ id }: { id: WallId }) {
  const full = TOUR_WALL[id] === "wall";
  // Round 30 (Design): from 640 wide the desk shows its own crop (wallFiles tour), cut so the
  // sculpture sits clear of the desk's UI: a plain centred cover, no re-crop. Phones keep the
  // phone crop as before.
  const wide = useSyncExternalStore(subscribeViewport, () => window.matchMedia("(min-width: 640px)").matches, () => false);
  if (wide && (WALL_FILES[id] as WallFiles).tour) return <DeskWallImg id={id} eager tour className="absolute inset-0 h-full w-full" />;
  return (
    <div className="wcrop tour-wall absolute inset-0">
      <DeskWallImg id={id} eager full={full} crop={full ? "wall" : "desk"} style={subjectVars(id, ["desk", "deskphone", "wall"])} className="wcrop-img" />
    </div>
  );
}

/* ---------- Glass ---------- */

/** A glass surface's fill in the Scene's tint (crossfades on a Scene change) and its lit rim. */
export function GlassFill({ scene, reduced, strong = false }: { scene: SceneId; reduced: boolean; strong?: boolean }) {
  return (
    <>
      {/* Below the surface's content (the glass is its own stacking context), above nothing else. */}
      <span className="pointer-events-none absolute inset-0 -z-10 block rounded-[inherit]" aria-hidden>
        <Fade k={scene} reduced={reduced} className={`dm-fill ${strong ? "is-strong" : ""}`} style={deskVars(scene)} />
      </span>
      <span className="dm-rim" aria-hidden />
    </>
  );
}

/* ---------- Dock with magnification (transform only) ---------- */

type Slot = { get: () => HTMLElement | null; grows: boolean };
type Mag = { items: Map<object, { s: number; dx: number }>; grow: number };
const NO_MAG: Mag = { items: new Map(), grow: 1 };
const STATIC = motionValue<Mag>(NO_MAG);

const MAG_MAX = 0.42;
const MAG_R = 86;

const DockCtx = createContext<{
  mag: MotionValue<Mag>;
  register: (token: object, slot: Slot) => () => void;
} | null>(null);

/** One dock item: its push (x) and, for icons, its growth (scale). */
function useDockItem(grows: boolean) {
  const ctx = useContext(DockCtx);
  const ref = useRef<HTMLDivElement>(null);
  const [token] = useState(() => ({}));
  useEffect(() => ctx?.register(token, { get: () => ref.current, grows }), [ctx, token, grows]);
  const src = ctx?.mag ?? STATIC;
  const x = useTransform(src, (m) => m.items.get(token)?.dx ?? 0);
  const s = useTransform(src, (m) => m.items.get(token)?.s ?? 1);
  return { ref, x, s };
}

/**
 * The dock bar. Icons grow under the pointer and push their neighbours out,
 * like the real dock, with transforms only: item positions are read once
 * when the pointer enters. The scripted cursor drives it through the same
 * pointer events a mouse sends.
 */
export function StageDock({
  scene,
  reduced,
  still = false,
  children,
  className = "",
  style,
  demo = "dock",
  label = "Dock",
}: {
  scene: SceneId;
  reduced: boolean;
  still?: boolean;
  children: ReactNode;
  className?: string;
  style?: CSSProperties;
  demo?: string;
  label?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [slots] = useState(() => new Map<object, Slot>());
  const geo = useRef<{ token: object; c: number; w: number; grows: boolean }[]>([]);
  const frame = useRef({ left: 0, scale: 1 });
  const px = useMotionValue(0);
  const inside = useMotionValue(0);
  const hx = useSpring(px, { stiffness: 520, damping: 42 });
  const amt = useSpring(inside, { stiffness: 300, damping: 28 });
  const off = reduced || still;
  const mag = useTransform<number, Mag>([hx, amt], ([x, a]) => {
    if (a < 0.002 || !geo.current.length) return NO_MAG;
    const items = new Map<object, { s: number; dx: number }>();
    const extra: number[] = [];
    for (const g of geo.current) {
      const d = (g.c - x) / MAG_R;
      const s = g.grows ? 1 + MAG_MAX * a * Math.exp(-d * d) : 1;
      extra.push(g.w * (s - 1));
      items.set(g.token, { s, dx: 0 });
    }
    const total = extra.reduce((p, q) => p + q, 0);
    let acc = 0;
    geo.current.forEach((g, i) => {
      items.get(g.token)!.dx = acc + extra[i] / 2 - total / 2;
      acc += extra[i];
    });
    const w = wrap.current?.offsetWidth || 1;
    return { items, grow: (w + total) / w };
  });
  const grow = useTransform(mag, (m) => m.grow);

  useEffect(() => {
    if (off) inside.set(0);
  }, [off, inside]);

  const [ctx] = useState(() => ({
    mag,
    register: (token: object, slot: Slot) => {
      slots.set(token, slot);
      return () => {
        slots.delete(token);
      };
    },
  }));

  const measure = () => {
    const el = wrap.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    frame.current = { left: r.left, scale: r.width / (el.offsetWidth || 1) };
    const list: { token: object; c: number; w: number; grows: boolean }[] = [];
    slots.forEach((slot, token) => {
      const n = slot.get();
      if (!n) return;
      list.push({
        token,
        c: n.offsetLeft + n.offsetWidth / 2,
        w: n.offsetWidth,
        grows: slot.grows,
      });
    });
    list.sort((p, q) => p.c - q.c);
    geo.current = list;
  };

  return (
    <DockCtx.Provider value={ctx}>
      <div
        ref={wrap}
        role="toolbar"
        aria-label={label}
        data-demo={demo}
        className={`dg-host relative flex items-center ${className}`}
        style={{
          height: BAR,
          gap: DOCK_GAP,
          paddingInline: DOCK_PAD,
          ...deskVars(scene),
          ...style,
        }}
        data-tone={deskTone(scene)}
        onPointerMove={(e) => {
          if (off || e.pointerType === "touch") return;
          if (inside.get() === 0) measure();
          const x = (e.clientX - frame.current.left) / frame.current.scale;
          if (inside.get() === 0) hx.jump(x);
          px.set(x);
          inside.set(1);
        }}
        onPointerLeave={() => inside.set(0)}
      >
        <motion.span className="dm-glass absolute inset-0 block rounded-[16px]" style={{ scaleX: grow }} aria-hidden>
          <GlassFill scene={scene} reduced={reduced} />
        </motion.span>
        {children}
      </div>
    </DockCtx.Provider>
  );
}

/** Swaps what's in a slot with a short scale-and-fade, so a Scene change reads as the dock re-arranging. */
export function Swap({ k, reduced, children, className = "" }: { k: string; reduced: boolean; children: ReactNode; className?: string }) {
  return (
    <span className={`grid ${className}`}>
      <AnimatePresence initial={false}>
        <motion.span
          key={k}
          className="block [grid-area:1/1]"
          initial={{ opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.6 }}
          transition={reduced ? SNAP : { type: "spring", stiffness: 380, damping: 28 }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** An app in the dock: grows under the pointer, bounces when clicked, a dot when it's open. */
export function DockApp({
  app,
  scene,
  reduced,
  open = false,
  wiggle = false,
  index = 0,
  demo,
  onClick,
  badge,
  enter = false,
}: {
  app: AppId;
  scene: SceneId;
  reduced: boolean;
  open?: boolean;
  wiggle?: boolean;
  index?: number;
  demo?: string;
  onClick?: () => void;
  badge?: ReactNode;
  /** Pops in when it mounts (added from the tray). */
  enter?: boolean;
}) {
  const { ref, x, s } = useDockItem(true);
  const bounce = useAnimationControls();
  return (
    <motion.div
      ref={ref}
      className="relative shrink-0"
      style={{ x, width: ICON, height: ICON }}
      initial={enter && !reduced ? { opacity: 0, scale: 0.4 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
    >
      <span className={`absolute inset-0 block ${wiggle && !reduced ? "wiggle" : ""}`} style={wiggle ? { animationDelay: `${(index % 4) * -0.09}s` } : undefined}>
        <motion.button
          type="button"
          aria-label={APP_LABELS[app]}
          data-demo={demo}
          onClick={() => {
            if (!reduced)
              bounce.start({
                y: [0, -12, 0, -3, 0],
                transition: { duration: 0.55, ease: "easeOut" },
              });
            onClick?.();
          }}
          className="dm-app absolute inset-0 block"
          style={{ scale: s, originY: 1 }}
          animate={bounce}
        >
          <Swap k={app} reduced={reduced}>
            <AppIcon app={app} size={ICON} onDark={onDark(scene)} />
          </Swap>
        </motion.button>
      </span>
      {open && <span className="pointer-events-none absolute -bottom-[7px] left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-[var(--ink-2)]" aria-hidden />}
      {badge}
    </motion.div>
  );
}

/** A fixed icon (Start, Search) that grows like the apps but does nothing in the demo. */
export function DockGlyph({ kind }: { kind: "start" | "search" }) {
  const { ref, x, s } = useDockItem(true);
  return (
    <motion.div ref={ref} className="relative shrink-0" style={{ x, width: ICON, height: ICON }} aria-hidden>
      <motion.span className="absolute inset-0 grid place-items-center" style={{ scale: s, originY: 1 }}>
        {kind === "start" ? (
          <StartGlyph size={28} />
        ) : (
          <span className="grid h-[38px] w-[38px] place-items-center rounded-[12px] bg-[var(--chip)]">
            <KitSearch20 style={{ width: 21, height: 21, color: "var(--ink)" }} />
          </span>
        )}
      </motion.span>
    </motion.div>
  );
}

/** Anything else in the dock (widgets, buttons, separators): pushed aside by magnification, never scaled. */
export function DockSlot({ children, className = "", style, enter = false, reduced = false }: { children: ReactNode; className?: string; style?: CSSProperties; enter?: boolean; reduced?: boolean }) {
  const { ref, x } = useDockItem(false);
  return (
    <motion.div
      ref={ref}
      className={`relative shrink-0 ${className}`}
      style={{ x, ...style }}
      initial={enter && !reduced ? { opacity: 0, scale: 0.5 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 28 }}
    >
      {children}
    </motion.div>
  );
}

export function DockSep() {
  return (
    <DockSlot className="mx-0.5 h-7 w-px">
      <span className="block h-full w-full bg-[var(--ink-4)]" aria-hidden />
    </DockSlot>
  );
}

/* ---------- The Island ---------- */

/**
 * The Island pill. Its box takes each moment's width at once; the glass
 * FLIPs from the old width with a transform (so nothing is laid out per
 * frame), and the moment's content crossfades.
 */
export function IslandMorph({
  k,
  scene,
  reduced,
  render,
  className = "",
  demo = "island",
}: {
  /** The moment shown; a change morphs the pill. */
  k: string;
  scene: SceneId;
  reduced: boolean;
  render: (k: string) => ReactNode;
  className?: string;
  demo?: string;
}) {
  const box = useRef<HTMLDivElement>(null);
  const glass = useRef<HTMLSpanElement>(null);
  const lastW = useRef(0);
  const [prev, setPrev] = useState<string | null>(null);
  const [cur, setCur] = useState(k);
  if (k !== cur) {
    setPrev(cur);
    setCur(k);
  }

  useEffect(() => {
    if (!prev) return;
    const t = window.setTimeout(() => setPrev(null), reduced ? 0 : 260);
    return () => window.clearTimeout(t);
  }, [prev, reduced]);

  useLayoutEffect(() => {
    const el = box.current;
    const g = glass.current;
    if (!el || !g) return;
    const w = el.offsetWidth;
    const from = lastW.current;
    lastW.current = w;
    if (!from || from === w || reduced) return;
    const a = g.animate([{ transform: `scaleX(${from / w})` }, { transform: "scaleX(1)" }], { duration: 520, easing: "cubic-bezier(0.22, 1.2, 0.36, 1)" });
    return () => a.cancel();
  }, [cur, reduced]);

  return (
    <div ref={box} data-demo={demo} className={`dg-host relative inline-flex h-10 items-center justify-center text-[13px] ${className}`} style={deskVars(scene)} data-tone={deskTone(scene)}>
      <span ref={glass} className="dm-glass absolute inset-0 block rounded-[16px]" aria-hidden>
        <GlassFill scene={scene} reduced={reduced} />
      </span>
      {prev && (
        <motion.span
          key={`out-${prev}`}
          className="pointer-events-none absolute left-1/2 top-0 flex h-10 -translate-x-1/2 items-center whitespace-nowrap px-4 [&:has([data-lead])]:pl-[9px] [&:has([data-lead])]:pr-[14px]"
          initial={{ opacity: 1, y: 0 }}
          animate={{ opacity: 0, y: -6 }}
          transition={{ duration: reduced ? 0 : 0.16 }}
          aria-hidden
        >
          {render(prev)}
        </motion.span>
      )}
      <motion.span
        key={cur}
        className="relative flex h-10 items-center whitespace-nowrap px-4 [&:has([data-lead])]:pl-[9px] [&:has([data-lead])]:pr-[14px]"
        initial={prev && !reduced ? { opacity: 0, y: 6 } : false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, delay: 0.08 }}
      >
        {render(cur)}
      </motion.span>
    </div>
  );
}

/** "Alt" and a digit, as small keys on the glass. */
export function Keys({ keys }: { keys: string[] }) {
  return (
    <span className="flex items-center gap-1">
      {keys.map((key) => (
        <kbd key={key} className="dm-kbd">
          {key}
        </kbd>
      ))}
    </span>
  );
}

/* ---------- Desktop widgets ---------- */

/** What each Scene puts in the dock and on the desk (never the same widget twice). */
export const SCENE_WIDGETS: Record<SceneId, { dock: WidgetId[]; desk: [WidgetId, WidgetId] }> = {
  desktop: { dock: ["nowplaying", "weather"], desk: ["calendar", "clock"] },
  focus: { dock: ["calendar", "clock"], desk: ["pomodoro", "weather"] },
  game: { dock: ["nowplaying", "clock"], desk: ["system", "calendar"] },
  stream: { dock: ["nowplaying", "clock"], desk: ["system", "calendar"] },
  chill: { dock: ["calendar", "weather"], desk: ["nowplaying", "clock"] },
  night: { dock: ["nowplaying", "weather"], desk: ["clock", "calendar"] },
  code: { dock: ["nowplaying", "clock"], desk: ["system", "calendar"] },
  create: { dock: ["nowplaying", "clock"], desk: ["pomodoro", "weather"] },
};

/**
 * Apps per Scene, in dock order. Round 43: each Scene's own apps are Figma's Scenes desk set
 * (lib/scenes.ts), filled with everyday apps as the hero's default dock fills (dockSetup.ts),
 * so Code has no Terminal and Create no Pinwall.
 */
export const SCENE_APPS: Record<SceneId, AppId[]> = {
  desktop: ["chrome", "vscode", "notion", "spotify", "discord", "steam", "figma"],
  focus: ["chrome", "vscode", "notion", "spotify", "discord", "figma", "obsidian"],
  game: ["steam", "discord", "spotify", "chrome", "vscode", "notion", "figma"],
  stream: ["obs", "discord", "chrome", "vscode", "spotify", "notion", "figma"],
  chill: ["spotify", "chrome", "figma", "vscode", "notion", "discord", "obsidian"],
  night: ["notion", "spotify", "chrome", "vscode", "discord", "figma", "obsidian"],
  code: ["vscode", "chrome", "notion", "spotify", "discord", "figma", "obsidian"],
  create: ["figma", "chrome", "spotify", "notion", "vscode", "discord", "obsidian"],
};

/**
 * Widgets on the desk, top right: a medium one and a small one under it (one
 * small one on small frames). With `one`, just the first. They swap with a
 * fade when the Scene changes.
 */
export function DeskWidgets({
  scene,
  size,
  reduced,
  top = 72,
  one = false,
  side = "right",
}: {
  scene: SceneId;
  size: SizeClass;
  reduced: boolean;
  top?: number;
  one?: boolean;
  side?: "left" | "right";
}) {
  const [a, b] = SCENE_WIDGETS[scene].desk;
  const small = size === "sm";
  const inset = small ? 20 : 32;
  const h = small ? 88 : one ? 176 : 280;
  return (
    <div className="pointer-events-none absolute" style={{ [side]: inset, top, width: small ? 176 : 352, height: h }}>
      <AnimatePresence initial={false}>
        <motion.div
          key={scene}
          className={`absolute inset-0 flex flex-col gap-4 ${side === "right" ? "items-end" : "items-start"}`}
          style={deskVars(scene)}
          data-tone={deskTone(scene)}
          initial={{ opacity: 0, y: 10, scale: 0.98 }}
          animate={{
            opacity: 1,
            y: 0,
            scale: 1,
            transition: {
              duration: reduced ? 0 : 0.45,
              delay: reduced ? 0 : 0.18,
              ease: [0.2, 0.8, 0.2, 1],
            },
          }}
          exit={{
            opacity: 0,
            y: -6,
            transition: { duration: reduced ? 0 : 0.22 },
          }}
        >
          <div inert style={small ? { width: 176, height: 88 } : { width: 352, height: 176 }}>
            <WidgetCard id={a} size={small ? "S" : "M"} />
          </div>
          {!small && !one && (
            <div inert style={{ width: 176, height: 88 }}>
              <WidgetCard id={b} size="S" />
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
