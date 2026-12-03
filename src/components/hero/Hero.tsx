"use client";

import { Drop16Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { GlassCanvas, useGlass } from "@/components/glass";
import { engine } from "@/lib/glass/engine";
import { frameFor, heroDockLift } from "@/lib/heroFrame";
import { whenIdle } from "@/lib/idle";
import { GLASS_STYLES, landscapeSvgUrl, wallpaperCss, type Scene } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { useScenePick } from "@/lib/customWallpaper";
import { HeroCustomWall } from "@/components/sections/wallpapers/HeroCustomWall";
import { Dock } from "@/components/playground/Dock";
import { DesktopWidgets } from "@/components/playground/Layers";
import { DOCK_SIZES, useSetup } from "@/lib/dockSetup";
import { DOCK_BOTTOM } from "@/lib/trayHeight";
import { useEditing, zones } from "@/lib/editMode";
import { scrollToY } from "@/lib/smoothScroll";
import { AccentWash, SceneCaps, sceneIntro } from "@/components/sections/ScenePicker";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { Island } from "./Island";
import { DesktopIcons } from "./desktopApps";

/**
 * The scroll stage (from md up, without reduced motion): the desktop is pinned
 * for PIN svh of scrolling while it settles into a framed card, its corners
 * easing in; then it scrolls away and the Scenes intro follows. The framed card
 * sits below the top nav with a clear gap: frameFor() picks the scale and a low
 * transform origin from the viewport height. The dock lives inside the desktop,
 * so it scales and scrolls with the frame and never leaves it. The gutters
 * around the frame glow with a pre-blurred copy of the wallpaper (HeroGlow).
 * Only transform and opacity change while scrolling.
 */
const PIN = 50;
/** The share of the pin the shrink takes; the rest holds the framed card. */
const SHRINK_END = 0.6;
const FRAME_RADIUS = 16;

/** The top nav's container (TopNav: max-w-[1240px], px max(16px, 2vw) from md up). */
const NAV_MAX = 1240;
const navLeftAt = (vw: number) => Math.max(16, vw * 0.02, (vw - NAV_MAX) / 2);
/** Desktop icons never sit closer than this to the frame's edge. */
const ICON_INSET = 24;

function useViewport(): [number, number] {
  const size = useSyncExternalStore(
    (cb) => {
      window.addEventListener("resize", cb);
      return () => window.removeEventListener("resize", cb);
    },
    () => `${window.innerWidth}x${window.innerHeight}`,
    () => "1440x900",
  );
  const [w, h] = size.split("x").map(Number);
  return [w, h];
}

function GlassTray({ className = "", vertical = false }: { className?: string; vertical?: boolean }) {
  const { style, setStyle } = useScene();
  const ref = useRef<HTMLDivElement>(null);
  const pillId = useId();
  useGlass(ref, "desktop", { tint: 0.08, shadow: 0.18 });
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-labelledby={`${pillId}-label`}
      className={`glass tray intro-rise absolute items-center gap-0.5 text-[12px] font-semibold ${
        vertical ? "w-[92px] flex-col items-stretch p-1" : "h-9 px-1"
      } ${className}`}
      style={{ borderRadius: 12 }}
    >
      {/* A label, not a control: small caps with an icon, set apart by a divider. */}
      <span
        id={`${pillId}-label`}
        className={`flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[var(--ink-2)] ${
          vertical ? "justify-center pb-0.5 pt-1.5" : "pl-2 pr-1"
        }`}
      >
        <Drop16Regular style={{ width: 14, height: 14 }} aria-hidden />
        <span className={vertical ? "" : "max-[1439px]:sr-only"}>Glass</span>
      </span>
      <span className={vertical ? "mx-2 my-1 h-px bg-[var(--ink-4)]" : "mx-1 h-4 w-px shrink-0 bg-[var(--ink-4)]"} aria-hidden />
      {GLASS_STYLES.map((g) => (
        <button
          key={g.id}
          type="button"
          role="radio"
          aria-checked={style === g.id}
          title={g.label}
          onClick={() => setStyle(g.id)}
          className={`relative h-7 rounded-[8px] px-2.5 transition-colors ${style === g.id ? "text-[var(--accent-ink)]" : "text-[var(--ink)] hover:bg-[var(--chip)]"}`}
        >
          {style === g.id && <motion.span layoutId={`tray-pill-${pillId}`} className="absolute inset-0 rounded-[8px] bg-[var(--accent)]" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
          <span className="relative">{g.id === "solid" ? "Solid" : g.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- The glow in the gutters around the framed desktop ---------- */

/**
 * Pre-blurred, tiny copies of wallpapers (64 x 40, blurred once on a canvas in
 * idle time), stretched over the gutters. A static image: nothing blurs live.
 */
const glowCache = new Map<string, string>();
const glowListeners = new Set<() => void>();
const glowPending = new Set<string>();

function makeGlow(src: string) {
  if (glowCache.has(src) || glowPending.has(src)) return;
  glowPending.add(src);
  const img = new Image();
  img.decoding = "async";
  img.src = src;
  img
    .decode()
    .then(() => {
      whenIdle(() => {
        const c = document.createElement("canvas");
        c.width = 64;
        c.height = 40;
        const ctx = c.getContext("2d");
        if (!ctx) return;
        // Cover, like the desktop, with a little overscan so the blur has no dark rim.
        const k = Math.max(76 / img.naturalWidth, 52 / img.naturalHeight);
        const w = img.naturalWidth * k;
        const h = img.naturalHeight * k;
        if ("filter" in ctx) ctx.filter = "blur(2.5px) saturate(1.15)";
        ctx.drawImage(img, (64 - w) / 2, (40 - h) / 2, w, h);
        glowCache.set(src, c.toDataURL("image/png"));
        glowListeners.forEach((fn) => fn());
      }, -2);
    })
    .catch(() => {})
    .finally(() => glowPending.delete(src));
}

function useGlowImage(src: string | null): string | null {
  const url = useSyncExternalStore(
    (cb) => {
      glowListeners.add(cb);
      return () => glowListeners.delete(cb);
    },
    () => (src ? (glowCache.get(src) ?? null) : null),
    () => null,
  );
  useEffect(() => {
    if (src) makeGlow(src);
  }, [src]);
  return url;
}

function glowSource(scene: Scene, pickThumb: string | null): { key: string; src: string | null; fallback: string } {
  const [top, bottom] = scene.wall;
  const fallback = `linear-gradient(180deg, ${top}, ${bottom})`;
  if (pickThumb) return { key: pickThumb, src: pickThumb, fallback };
  // Gradient wallpapers are soft already: the glow is the wallpaper itself.
  if (scene.kind !== "landscape") return { key: scene.id, src: null, fallback: wallpaperCss(scene) };
  return { key: scene.id, src: landscapeSvgUrl(scene), fallback };
}

function HeroGlow() {
  const { scene, reduced } = useScene();
  const pick = useScenePick(scene.id);
  const { key, src, fallback } = glowSource(scene, pick?.ready ? pick.thumb : null);
  const img = useGlowImage(src);
  const bg = img ? `url("${img}") center / cover no-repeat` : fallback;
  return (
    <div className="hero-glow pointer-events-none absolute inset-x-0 top-0 h-full" aria-hidden>
      <AnimatePresence initial={false}>
        <motion.div
          key={`${key}:${img ? 1 : 0}`}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.6, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <div className="hero-glow-main absolute inset-0" style={{ background: bg }} />
          {/* Below the pinned stage: the wallpaper's bottom edge, mirrored and fading
              into the page, so the frame never ends on a hard line as it scrolls away. */}
          <div className="hero-glow-tail absolute inset-x-0 top-full overflow-hidden">
            <div className="absolute inset-x-0 top-0 h-[100svh] -scale-y-100" style={{ background: bg }} />
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ---------- The hero ---------- */

export function Hero({ onScrolled }: { onScrolled: (v: boolean) => void }) {
  const { scene, reduced } = useScene();
  const editing = useEditing();
  const setup = useSetup();
  const track = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  // The desktop remounts when the layout switches between phone and desktop,
  // so hand the live element to the renderer every time.
  const setDesk = useCallback((el: HTMLDivElement | null) => {
    if (el) engine.setDesktop(el);
  }, []);
  const [vw, vh] = useViewport();
  const narrow = vw < 768;
  const stage = !reduced && !narrow;
  // A dock on the left or right edge pushes the desktop's contents aside.
  const side = !narrow && setup.edge !== "bottom" ? setup.edge : null;
  const sideInset = side ? DOCK_SIZES[setup.size].bar + 24 : 0;
  const setWork = useCallback((el: HTMLDivElement | null) => {
    zones.desktop = el;
  }, []);

  const [collapsed, setCollapsed] = useState(false);
  const [cardH, setCardH] = useState(330);

  const { scrollYProgress } = useScroll({ target: track, offset: ["start start", "end end"] });
  const { scrollY } = useScroll();
  const frame = frameFor(vh);
  const scale = useTransform(scrollYProgress, [0, SHRINK_END], [1, frame.scale], { ease: easeInOut });
  // The corners ease in as the desktop settles, ending at FRAME_RADIUS on screen.
  const radius = useTransform(scrollYProgress, [0.05, SHRINK_END], [0, FRAME_RADIUS / frame.scale], { ease: easeIn });
  const { scrollYProgress: introProgress } = useScroll({ target: intro, offset: ["start end", "start 0.3"] });

  const collapsedNow = useRef(false);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!stage) return;
    const next = v > 0.05;
    if (next === collapsedNow.current) return;
    collapsedNow.current = next;
    setCollapsed(next);
  });

  // How far the dock has moved up the screen (the frame's shrink, then the page
  // scroll), for the wallpaper picker, which follows the dock while it is open.
  const pinPx = (PIN / 100) * vh;
  // Worked out from scrollY itself (the same curve as `scale`), so it never reads a value a frame old.
  const liftDock = useCallback(() => {
    const y = scrollY.get();
    if (!stage) return heroDockLift.set(y);
    const s = 1 - (1 - frame.scale) * easeInOut(Math.min(1, Math.max(0, y / pinPx / SHRINK_END)));
    const over = Math.max(0, y - pinPx);
    heroDockLift.set(Math.round(((1 - s) * (vh - DOCK_BOTTOM - frame.originY) + over) * 10) / 10);
  }, [stage, scrollY, pinPx, vh, frame.scale, frame.originY]);
  useMotionValueEvent(scrollY, "change", liftDock);
  useEffect(() => {
    liftDock();
    return () => heroDockLift.set(0);
  }, [liftDock]);

  // "Scrolled" means the top 9px of the page are out of view. An observer on a
  // tiny marker tells us without a scroll listener or any layout reads.
  const topMark = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = topMark.current;
    if (!el) return;
    // Both layouts render the marker; re-observe when the layout switches, so a
    // removed marker is never read as "scrolled".
    const io = new IntersectionObserver(([e]) => {
      if (e.target.isConnected) onScrolled(!e.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [onScrolled, stage]);

  const cardBottom = 14 + cardH;
  const expanded = !collapsed && !editing;
  // The open Island card, in work-area coordinates, for desktop widgets to keep clear of.
  const cardW = Math.min(vw >= 1800 ? 800 : 728, vw - (narrow ? 24 : 48));
  const workLeft = side === "left" ? sideInset : 0;
  const avoid = expanded ? { x0: (vw - cardW) / 2 - workLeft - 16, x1: (vw + cardW) / 2 - workLeft + 16, bottom: cardBottom + 16 } : null;

  // Desktop icons on the nav's grid: their column starts at the nav's left edge
  // (or ICON_INSET in from the frame, where the nav runs closer to the edge than
  // that), at rest and while the desktop is scaled.
  const navLeft = navLeftAt(vw);
  const iconAt = (s: number) => Math.max(navLeft, ((1 - s) * vw) / 2 + ICON_INSET);
  const iconLeft = Math.max(12, iconAt(1) - workLeft);
  // Inside the scaled desktop, shift the column so it lands on the same screen x.
  const iconX = useTransform(scale, (s) => (stage ? (iconAt(s) - vw / 2) / s + vw / 2 - workLeft - iconLeft : 0));

  const desktop = (
    <motion.div
      ref={setDesk}
      className="desktop absolute inset-0 overflow-hidden"
      style={stage ? { scale, borderRadius: radius, transformOrigin: `50% ${Math.round(frame.originY)}px` } : { borderRadius: 0 }}
    >
      <div className="absolute inset-0 transition-opacity duration-500" style={{ background: wallpaperCss(scene) }} aria-hidden />
      {/* The wallpaper picked for this Scene; subscribes on its own, so Hero never re-renders for a pick. */}
      <HeroCustomWall />
      <GlassCanvas layer="desktop" className="absolute inset-0 h-full w-full" />

      {/* The Island sits below the top nav (from md up), never merged into it. */}
      <div className="pointer-events-none absolute inset-x-0 top-3.5 z-20 flex justify-center md:top-[80px]">
        <div className="pointer-events-auto">
          <Island expanded={expanded} deskWidth={vw} onHeight={setCardH} onPillClick={() => scrollToY(0)} />
        </div>
      </div>

      {/* The work area: everything but the wallpaper and the Island. Moves aside for a side dock. */}
      <div
        ref={setWork}
        className="absolute inset-y-0 transition-[left,right] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)]"
        style={{ left: side === "left" ? sideInset : 0, right: side === "right" ? sideInset : 0 }}
      >
        {!editing && (
          <>
            <GlassTray className="right-6 top-[84px] z-10 hidden xl:flex" />
            <GlassTray vertical className="right-4 top-[84px] z-10 hidden lg:max-xl:flex" />
          </>
        )}
        {scene.desktopIcons && (
          <motion.div className="absolute top-[80px] z-[6] hidden md:block" style={{ left: iconLeft, x: iconX }}>
            <DesktopIcons />
          </motion.div>
        )}
        {/* The hero is wallpaper, the Island, desktop icons and the dock: no app
            windows at any scroll position. Real windows live in the tour and the
            Real desktop showcase. */}
        <DesktopWidgets avoid={avoid} />
      </div>

      {/* The dock and its edit tray: part of the desktop, so they stay in the frame and scroll away with it. */}
      <Dock />
    </motion.div>
  );

  if (!stage) {
    return (
      <section id="top" className="relative h-[100svh] min-h-[640px] overflow-hidden" aria-label="Kaleo Dock desktop">
        <div ref={topMark} className="pointer-events-none absolute left-0 top-0 h-[9px] w-px" aria-hidden />
        {desktop}
      </section>
    );
  }

  return (
    <>
      <section id="top" className="hero-stage relative" aria-label="Kaleo Dock desktop">
        <div ref={topMark} className="pointer-events-none absolute left-0 top-0 h-[9px] w-px" aria-hidden />
        <div ref={track} className="relative" style={{ height: `${100 + PIN}svh` }}>
          <div className="sticky top-0 h-[100svh]">
            <HeroGlow />
            {desktop}
          </div>
        </div>
      </section>
      {/* The Scenes intro follows the framed desktop: switch a Scene here and the frame above changes with it. */}
      <section id="scenes" ref={intro} className={`relative ${SECTION}`} aria-labelledby="scenes-title">
        <AccentWash className="[mask-image:linear-gradient(#000_60%,transparent)]" />
        <div className="relative">
          <SectionHeader id="scenes-title" title={sceneIntro.title} sub={sceneIntro.body} />
          <SceneCaps progress={introProgress} gridClass="grid grid-cols-4 gap-3 lg:grid-cols-7 [&>*]:h-[104px]" />
        </div>
      </section>
    </>
  );
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
function easeIn(t: number) {
  return t * t;
}
