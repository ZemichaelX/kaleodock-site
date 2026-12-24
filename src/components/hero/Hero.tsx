"use client";

import { LiveScope } from "@/components/sections/catalog/LiveScope";
import { SceneHint } from "@/components/hero/SceneHint";
import { KitDrop16 } from "@/components/icons/kitset/KitDrop16";
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { GlassCanvas, useGlass } from "@/components/glass";
import { engine } from "@/lib/glass/engine";
import { frameFor, heroDockLift } from "@/lib/heroFrame";
import { whenIdle } from "@/lib/idle";
import { DESKTOP, GLASS_STYLES, landscapeSvgUrl, wallpaperCss, type Scene } from "@/lib/scenes";
import { useScene, useSceneFlags } from "@/lib/state";
import { useHeroPick } from "@/lib/customWallpaper";
import { HeroCustomWall } from "@/components/sections/wallpapers/HeroCustomWall";
import { HeroSceneWall } from "@/components/sections/wallpapers/HeroSceneWall";
import { wallBlur } from "@/lib/wallImages";
import { Dock } from "@/components/playground/Dock";
import { DesktopWidgets } from "@/components/playground/Layers";
import { DOCK_SIZES, setupLoaded, useSetup } from "@/lib/dockSetup";
import { CARD_CLEAR, ISLAND_TOP, ISLAND_TOP_NARROW, KEYS_GAP, KEYS_GAP_NARROW, KEYS_H } from "@/lib/heroMetrics";
import { DOCK_BOTTOM, DOCK_TOP } from "@/lib/trayHeight";
import { zones, useEditingLate } from "@/lib/editMode";
import { useCapture } from "@/lib/capture";
import { scrollToY } from "@/lib/smoothScroll";
import { MoodsSection } from "@/components/sections/moods/MoodsSection";
import { siteLeft, sitePad } from "@/lib/siteContainer";
import { Island, ISLAND_H as PILL_H } from "./Island";
import { HeroCard } from "./card/HeroCard";
import { SceneKeys } from "./SceneKeys";
import { HeroDeskWidgets, ClockWidget, KIT_M } from "@/components/kit/HeroDesk";
import { toneForInk } from "@/lib/tone";
import { SEL_INK, SelectedPill } from "@/components/ui/Selected";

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

/** The Island's top edge, below the top nav (Figma 122:38: 96 at 1440; 127:1080: 80 on phones). */
/** The Scene keys sit this far above the dock, clear of its magnified icons. */
/** The least room between the left column and the Island, the Scene keys or the dock. */
/** The left column's top at 1440 x 900 (Figma: 184), its least on taller screens. */
const COLUMN_TOP = 184;

const NOOP_SUBSCRIBE = () => () => {};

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

function GlassTray({ className = "", vertical = false, place }: { className?: string; vertical?: boolean; place?: CSSProperties }) {
  const { style, setStyle } = useSceneFlags();
  const ref = useRef<HTMLDivElement>(null);
  const pillId = useId();
  useGlass(ref, "desktop", { shadow: 0 });
  return (
    <div
      ref={ref}
      role="radiogroup"
      aria-labelledby={`${pillId}-label`}
      className={`glass tray intro-rise items-center gap-0.5 ${place ? "absolute" : "relative"} ${
        // KD-158 / KD-155 (round 1W): on phones the chips keep to the screen. Their padding is in px
        // (Tailwind's grows with the browser's text size), the word Glass gives way under 360 (the
        // icon stays), and with larger text the row takes a second line rather than cutting Solid.
        vertical ? "w-[92px] flex-col items-stretch p-1" : "h-10 px-1 max-md:h-auto max-md:min-h-10 max-md:flex-wrap max-md:gap-y-[2px] max-md:py-[4px]"
      } ${className}`}
      style={{ borderRadius: 14, ...place }}
    >
      {/* A label, not a control: small caps with an icon, set apart by a divider. Round 25b: the
          primary ink (the secondary fell to 3.8:1 on clear glass as a light wallpaper came in). */}
      <span
        id={`${pillId}-label`}
        className={`t-label flex items-center gap-1.5 text-[var(--ink)] ${
          vertical ? "justify-center pb-0.5 pt-1.5" : "pl-2.5 pr-1.5"
        }`}
      >
        <KitDrop16 style={{ width: 14, height: 14 }} aria-hidden />
        <span className={vertical ? "" : "min-[768px]:max-[1279px]:sr-only max-[359px]:sr-only"}>Glass</span>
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
          className={`t-title relative h-8 rounded-[10px] px-3 max-md:flex-1 max-md:px-[10px] max-[359px]:px-[6px] ${style === g.id ? SEL_INK : "text-[var(--ink)] hover:bg-[var(--chip)]"}`}
        >
          {/* Round 25b: the pill sits under the style at once (sliding, it left the new style's light ink on bare glass).
              Round 25c: the site's one selected style (ui/Selected.tsx). */}
          {style === g.id && <SelectedPill radius={10} />}
          <span className="relative">{g.label}</span>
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
  // Round 17: a Scene's own wallpaper has its glow made at build time: the tiny blurred copy
  // (wallpapers-build.mjs). Nothing is drawn or read back on the page (a canvas readback
  // stalls behind the WebGL frames, and a Scene switch would wait on it).
  if (scene.image) return { key: scene.id, src: null, fallback: `url("${wallBlur(scene.image)}") center / cover no-repeat` };
  // Gradient wallpapers are soft already: the glow is the wallpaper itself.
  if (scene.kind !== "landscape") return { key: scene.id, src: null, fallback: wallpaperCss(scene) };
  return { key: scene.id, src: landscapeSvgUrl(scene), fallback };
}

function HeroGlow() {
  const { scene, reduced } = useScene();
  const pick = useHeroPick(scene.id);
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
  // Edit mode hides the card and the keys in a transition, after the tray shows.
  const editing = useEditingLate();
  const setup = useSetup();
  const track = useRef<HTMLDivElement>(null);
  const intro = useRef<HTMLDivElement>(null);
  // The desktop remounts when the layout switches between phone and desktop,
  // so hand the live element to the renderer every time.
  // The desktop's own height (100svh, at least 640px on phones), for placing the
  // card: a ResizeObserver, never per frame, and the scale never changes it.
  const [deskH, setDeskH] = useState<number | null>(null);
  const deskOff = useRef<(() => void) | null>(null);
  // The dock's Control Center panel rises 12px above the dock, centred on its
  // button. Where the dock is short (below 1280) it can reach the card or the
  // Scene keys: whichever it would cover steps aside while it is open. Watched
  // with a MutationObserver on the panel's data-open (no per-frame work); one
  // layout read per open or close.
  const [qsOver, setQsOver] = useState({ card: false, keys: false });
  // Round 15 (Figma 392:21289, Scene switch): the desk widgets come in with the new
  // Scene, opacity 0 to 1 and 8px up, 320ms, 30ms apart. Attribute and style writes
  // only (no layout reads); the two names restart the animation on every switch.
  // Reduced motion: they switch at once.
  const sceneTurn = useRef<"a" | "b" | null>(null);
  useEffect(() => {
    if (sceneTurn.current === null) {
      sceneTurn.current = "b";
      return;
    }
    if (reduced) return;
    const el = document.querySelector<HTMLElement>("#top .desktop");
    if (!el) return;
    el.querySelectorAll<HTMLElement>(".kit-w, [data-desk-w]").forEach((w, i) => w.style.setProperty("--sd", `${i * 30}ms`));
    sceneTurn.current = sceneTurn.current === "a" ? "b" : "a";
    el.dataset.sceneIn = sceneTurn.current;
  }, [scene.id, reduced]);
  const setDesk = useCallback((el: HTMLDivElement | null) => {
    deskOff.current?.();
    deskOff.current = null;
    if (!el) return;
    engine.setDesktop(el);
    const ro = new ResizeObserver(() => setDeskH(el.offsetHeight));
    ro.observe(el);
    const check = () => {
      const panel = el.querySelector<HTMLElement>(".qs-panel[data-open]");
      if (!panel) return setQsOver((o) => (o.card || o.keys ? { card: false, keys: false } : o));
      // The panel is still rising (translate and scale): grow its box a little.
      const p = panel.getBoundingClientRect();
      const hits = (sel: string) => {
        const r = el.querySelector(sel)?.getBoundingClientRect();
        return !!r && r.width > 0 && p.left - 16 < r.right && r.left < p.right + 16 && p.top - 24 < r.bottom && r.top < p.bottom + 16;
      };
      const next = { card: hits(".hero-card"), keys: hits(".hk-keys") };
      setQsOver((o) => (o.card === next.card && o.keys === next.keys ? o : next));
    };
    const mo = new MutationObserver(check);
    mo.observe(el, { subtree: true, attributes: true, attributeFilter: ["data-open"] });
    deskOff.current = () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, []);
  const [vw, vh] = useViewport();
  // False while hydrating (the server's 1440x900 guess), true from the first client render after.
  const hydrated = useSyncExternalStore(NOOP_SUBSCRIBE, () => true, () => false);
  const narrow = vw < 768;
  // Capture mode (?capture=1): no headline card, and the desk fills the viewport (no framing stage).
  const capture = useCapture();
  const stage = !reduced && !narrow && !capture;
  // A dock on the left or right edge pushes the desktop's contents aside.
  // First paint (24 Dec): a saved dock setup that isn't the default was held back by the head
  // script (heroBoot.ts, html[data-dock-pending]); shown once this layout is the saved one, two
  // frames on, so nothing transitions from the server's default places.
  const setupIn = hydrated && setupLoaded();
  useLayoutEffect(() => {
    const html = document.documentElement;
    if (!setupIn || !("dockPending" in html.dataset || "bootPlace" in html.dataset)) return;
    let raf = requestAnimationFrame(
      () =>
        (raf = requestAnimationFrame(() => {
          delete html.dataset.dockPending;
          delete html.dataset.bootPlace;
        })),
    );
    return () => cancelAnimationFrame(raf);
  }, [setupIn, setup]);
  const side = !narrow && (setup.edge === "left" || setup.edge === "right") ? setup.edge : null;
  // Round 16 (Figma 475:28950): a dock on the top edge, below the nav; the Island moves under it.
  const topDock = !narrow && setup.edge === "top";
  const sideInset = side ? DOCK_SIZES[setup.size].bar + 24 : 0;
  const setWork = useCallback((el: HTMLDivElement | null) => {
    zones.desktop = el;
  }, []);

  const [collapsed, setCollapsed] = useState(false);
  const [card, setCard] = useState({ w: 640, h: 530, measured: false });
  const onCardSize = useCallback((w: number, h: number) => setCard((c) => (c.measured && c.w === w && c.h === h ? c : { w, h, measured: true })), []);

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

  const shown = !capture && !collapsed && !editing && !qsOver.card;
  const workLeft = side === "left" ? sideInset : 0;
  const workW = vw - sideInset;
  const left = siteLeft(vw);

  /* The desktop (round 14, Figma 122:38): the Island under the nav; the left
     column (headline, lead, the launch card, pills) on the site container's left
     edge; the desk widgets on its right edge, level with the headline; the Scene
     keys just above the dock on the left; the dock. In work-area coordinates (a
     side dock moves the work area aside). Phones lay the column out in flow. */
  const islandTop = narrow ? ISLAND_TOP_NARROW : topDock ? DOCK_TOP + DOCK_SIZES[setup.size].bar + 12 : ISLAND_TOP;
  const islandBottom = islandTop + PILL_H;
  const dockRoom = side || topDock ? 0 : DOCK_BOTTOM + DOCK_SIZES[setup.size].bar;
  const keysBottom = side || topDock ? 24 : dockRoom + (narrow ? KEYS_GAP_NARROW : KEYS_GAP);
  const keysLeft = narrow ? sitePad(vw) : Math.max(12, left - workLeft);
  const cardLeft = narrow ? sitePad(vw) : Math.max(12, left - workLeft);
  const h = deskH ?? vh;
  const keysTop = h - keysBottom - KEYS_H;
  const boxTop = islandBottom + CARD_CLEAR;
  const boxBottom = keysTop - CARD_CLEAR;
  // Centred in the room between the Island and the Scene keys, never above the Island's clearance.
  // As CSS places it (globals.css, .hero-col-lead): its resting line, never above the Island's
  // clearance, raised only if it would not fit above the keys. Used here for the entrance origin
  // and the room the user's widgets keep clear of; nothing paints from it.
  const cardTop = Math.max(boxTop, Math.min(COLUMN_TOP + (h - 900) / 2, boxBottom - card.h));
  // The left column, for the user's desktop widgets to keep clear of.
  const avoid = shown ? { x0: cardLeft - 16, x1: cardLeft + card.w + 16, bottom: cardTop + card.h + 16 } : null;
  // The column leaves toward the Island's centre.
  const cardOrigin = { x: vw / 2 - workLeft - cardLeft, y: islandTop + PILL_H / 2 - cardTop };
  // The desk widgets: right edge on the container, top level with the column, while there is room beside it.
  const deskRight = Math.max(12, left - (side === "right" ? sideInset : 0));
  const deskRoom = workW - cardLeft - deskRight - card.w;
  const deskShown = !editing && !narrow && deskRoom >= KIT_M + 32;

  const desktop = (
    <motion.div
      ref={setDesk}
      className="desktop absolute inset-0 overflow-hidden max-md:relative max-md:inset-auto max-md:min-h-[100svh]"
      // Round 18: the light Desktop's top veil is in the server HTML; heroBoot.ts sets the night
      // pair's before first paint, so React leaves those attributes be.
      // Round 25 (docs/tone.md): the tone behind the Island, the "desk" group (the Island, the
      // hero card and the widgets inherit it; lib/tone.ts writes it, heroBoot.ts at first paint).
      data-wall-top-veil={DESKTOP.topVeil ?? "near"}
      data-tone={toneForInk(DESKTOP.ink)}
      data-tone-group="desk"
      suppressHydrationWarning
      style={{ ...(stage ? { scale, borderRadius: radius, transformOrigin: `50% ${Math.round(frame.originY)}px` } : { borderRadius: 0 }) }}
    >
      {/* The CSS wallpaper crossfades with the Scene (300ms; 200ms reduced): the last one stays under the new one as it fades in. */}
      {/* Round 17: an image (HeroSceneWall), the last Scene's under the new one as it fades in. */}
      <HeroSceneWall />
      {/* The wallpaper picked for this Scene; subscribes on its own, so Hero never re-renders for a pick. */}
      <HeroCustomWall />
      <GlassCanvas layer="desktop" className="absolute inset-0 h-full w-full" />
      {/* A crossfade between a light and a dark wallpaper: a soft scrim over the wallpaper, under
          the text, while it lasts (glass engine, updateScrim). Its opacity is set per frame. */}
      <div className="hero-xfade pointer-events-none absolute inset-0" aria-hidden />

      {/* The Island sits below the top nav (from md up), never merged into it. */}
      <div data-boot-hold className={`pointer-events-none absolute inset-x-0 z-20 flex justify-center ${hydrated ? "" : "hero-island-pos"}`} style={hydrated ? { top: islandTop } : undefined}>
        <div className="pointer-events-auto">
          <Island deskWidth={vw} onPillClick={() => scrollToY(0)} />
        </div>
        {/* #40 (kd010 at 1366, CPU 4x): the parser can yield in the middle of the Island's HTML,
            and a frame drew it with half its moment (22px wide, then 200). Until hydration the
            wrapper stays hidden until this marker, after the whole Island, has arrived (globals.css). */}
        <span className="isl-end" hidden />
      </div>

      {/* The work area: everything but the wallpaper and the Island. Moves aside for a side dock.
          On phones it is in flow: the column, the glass switcher and a clock stack above the dock. */}
      <div
        ref={setWork}
        data-boot-work
        className="absolute inset-y-0 transition-[left,right] duration-500 ease-[cubic-bezier(0.2,0.8,0.2,1)] max-md:relative max-md:inset-auto"
        style={
          {
            left: side === "left" ? sideInset : 0,
            right: side === "right" ? sideInset : 0,
            // KD-010: what the CSS placements (hero-col-box, tray-right) need: the side dock's room.
            "--work-l": `${workLeft}px`,
            "--work-r": `${side === "right" ? sideInset : 0}px`,
          } as CSSProperties
        }
      >
        {!editing && (
          <>
            {/* On the container's right edge, level with the Island. */}
            <GlassTray className="tray-right z-10 hidden xl:flex" place={{ top: islandTop + 2 }} />
            <GlassTray vertical className="right-4 z-10 hidden lg:max-xl:flex" place={{ top: islandTop + 2 }} />
          </>
        )}
        {/* The hero is wallpaper, the Island, the column, a few widgets and the dock:
            no desktop icons and no app windows (Figma 122:38). */}
        <DesktopWidgets avoid={avoid} />
        {/* KD-010: the left column and the desk widgets are placed by CSS alone, from the first
            paint (the server's HTML) on, at every size: a box from the Island's clearance down to
            the Scene keys' (constants, not the window), the column on its resting line and raised
            only if it would not fit (the top spacer shrinks), the desk widgets level with the
            column's top on the container's right edge. Script used to place both once hydrated
            and measured, from the window it then knew: the desk widgets jumped 80px across and
            85px down at 1920 (the server lays out for 1440x900), the column 7px. The same
            formula as cardTop: max(box top, min(resting line, room left above the keys)). On
            phones the box and row are display: contents and the column is in flow. */}
        <div
          className="hero-col-box pointer-events-none max-md:contents md:absolute md:inset-x-0 md:flex md:flex-col"
          style={
            {
              "--box-top": `${boxTop}px`,
              "--box-b": `${h - boxBottom}px`,
              "--col-top": `${COLUMN_TOP}px`,
              "--card-pt": `${ISLAND_TOP_NARROW + PILL_H + 28}px`,
            } as CSSProperties
          }
        >
          <div className="hero-col-lead max-md:hidden" aria-hidden />
          <div className="hero-row max-md:contents md:relative md:flex-none">
            {deskShown && (
              <div className="kit-desk pointer-events-auto absolute z-[6] max-lg:hidden">
                <HeroDeskWidgets />
              </div>
            )}
            {/* The left column: the server's HTML already shows the headline in place (LCP). */}
            <div className="hero-col pointer-events-auto relative z-[12] max-md:px-4 md:w-fit">
              <HeroCard shown={shown} narrow={narrow} origin={cardOrigin} onSize={onCardSize} />
            </div>
          </div>
          <div className="max-md:hidden md:flex-1" aria-hidden />
        </div>
        {/* Phones (Figma 127:1080): the glass switcher, then a clock, above the dock. */}
        {/* Round 17c: phones show the M dock whatever size is saved (Dock.tsx: touch). */}
        <div className="relative z-[11] flex flex-col gap-4 px-4 pt-4 md:hidden" style={{ paddingBottom: DOCK_BOTTOM + DOCK_SIZES.M.bar + 16 }}>
          {/* #40 (KD-013 on phones): out of sight while editing, its space kept, like the clock. It
              used to leave, on the late edit flag, a second after the panel had its place: the hero
              lost 56px, the dock and the panel rose with it, and "Build your dock" went under the
              site menu. */}
          <div className={editing ? "invisible" : undefined}>
            <GlassTray className="flex w-full" />
          </div>
          {/* Round 24b: out of sight while editing (it drew over the Edit panel), its space kept. */}
          <div className={editing ? "invisible" : undefined}>
            <ClockWidget size="S" />
          </div>
        </div>

        {/* The Scene keys: part of the desktop, just above the dock on the left, on the
            container's edge. Out of the way while the edit tray is open above the dock,
            or while the Control Center panel would cover them. */}
        {/* Round 25: the dock zone's tone (the wallpaper's bottom strip): the Scene keys, the
            hint and the dock sit in it (display: contents, so nothing moves). */}
        <div className="contents" data-tone={DESKTOP.wallTone} data-tone-group="dock" suppressHydrationWarning>
        <AnimatePresence initial={false}>
          {!editing && !qsOver.keys && (
            <motion.div
              key="keys"
              className={`absolute z-[14] max-md:hidden ${hydrated ? "" : "hero-keys-pos"}`}
              style={
                hydrated
                  ? { left: keysLeft, bottom: keysBottom }
                  : ({
                      "--keys-b": `${DOCK_BOTTOM + DOCK_SIZES[setup.size].bar + KEYS_GAP}px`,
                      "--keys-bn": `${DOCK_BOTTOM + DOCK_SIZES[setup.size].bar + KEYS_GAP_NARROW}px`,
                    } as CSSProperties)
              }
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: reduced ? 0 : 0.24 }}
            >
              <SceneKeys className="intro-rise" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* The Scenes hint: a small toast above the right end of the dock, once per visit. */}
        <SceneHint
          narrow={narrow}
          place={
            !shown || qsOver.keys
              ? null
              : narrow
                ? { bottom: DOCK_BOTTOM + DOCK_SIZES[setup.size].bar + 16 }
                : side || topDock
                  ? { bottom: 24, right: deskRight }
                  : { bottom: keysBottom }
          }
        />
        </div>
      </div>

      {/* The dock and its edit tray: part of the desktop, so they stay in the frame and scroll away with it. */}
      <div className="contents" data-tone={DESKTOP.wallTone} data-tone-group="dock" suppressHydrationWarning>
        <Dock />
      </div>
    </motion.div>
  );

  // One element tree for both layouts (the framed stage, and the flat desktop on
  // phones and with reduced motion): the server renders the stage (it can't know the
  // width), and a phone switching to the flat layout after hydration only changes
  // attributes. Nothing remounts, so the headline painted from the HTML is the one
  // that stays (LCP), with no second paint after the scripts.
  return (
    <>
      <section id="top" data-band="measured" data-dock={setup.size} className={stage ? "hero-stage relative" : "relative h-[100svh] min-h-[640px] overflow-hidden max-md:h-auto max-md:min-h-[100svh]"} aria-label="Kaleo Dock desktop">
        <div ref={topMark} className="pointer-events-none absolute left-0 top-0 h-[9px] w-px" aria-hidden />
        <div ref={track} className="hero-track relative" style={{ height: stage ? `${100 + PIN}svh` : narrow ? "auto" : "100%" }}>
          <div className={stage ? "hero-sticky sticky top-0 h-[100svh]" : "relative h-full max-md:h-auto"}>
            {stage && <HeroGlow />}
            {desktop}
          </div>
        </div>
      </section>
      {/* The Scenes intro follows the framed desktop: switch a Scene here and the frame above changes with it. */}
      {/* Held while off screen (LiveScope): a Scene switch at the top of the page skips its React work. */}
      {stage && (
        <LiveScope margin="15%">
          <MoodsSection progress={introProgress} sectionRef={intro} />
        </LiveScope>
      )}
    </>
  );
}

function easeInOut(t: number) {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}
function easeIn(t: number) {
  return t * t;
}
