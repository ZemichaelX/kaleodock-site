"use client";

import { Drop16Regular } from "@fluentui/react-icons";
import { motion, useMotionValueEvent, useScroll, useTransform } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { GlassCanvas, useGlass } from "@/components/glass";
import { engine } from "@/lib/glass/engine";
import { GLASS_STYLES, wallpaperCss } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { HeroCustomWall } from "@/components/sections/wallpapers/HeroCustomWall";
import { DesktopWidgets } from "@/components/playground/Layers";
import { DOCK_SIZES, useSetup } from "@/lib/dockSetup";
import { useEdit, zones } from "@/lib/editMode";
import { scrollToY } from "@/lib/smoothScroll";
import { AccentWash, SceneCaps, sceneIntro } from "@/components/sections/ScenePicker";
import { Island } from "./Island";
import { DesktopIcons } from "./desktopApps";

const DOCK_RESERVE = 80;
/** The top nav's height plus its margin, from md up. */
const NAV_SPACE = 68;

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

export function Hero({ onScrolled }: { onScrolled: (v: boolean) => void }) {
  const { scene, reduced } = useScene();
  const { editing } = useEdit();
  const setup = useSetup();
  const wrap = useRef<HTMLDivElement>(null);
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

  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  // Room under the shrunk desktop: heading, subtext, Kai standing on the cards, the cards.
  // Room for the fixed top nav above the shrunk desktop (it shows from md up).
  const navSpace = narrow ? 0 : NAV_SPACE;
  const target = Math.min(0.56, Math.max(0.36, (vh - DOCK_RESERVE - 364 - navSpace) / vh));
  const topGap = Math.max(20, vh * 0.035) + navSpace;
  const scale = useTransform(scrollYProgress, [0, 0.7], [1, target]);
  const y = useTransform(scrollYProgress, [0, 0.7], [0, topGap]);
  const radius = useTransform(scrollYProgress, [0, 0.3], [0, 16 / target]);
  const introTop = topGap + target * vh + Math.max(18, vh * 0.03);
  const introOpacity = useTransform(scrollYProgress, [0.4, 0.75], [0, 1]);
  const introY = useTransform(scrollYProgress, [0.4, 0.85], [40, 0]);

  const collapsedNow = useRef(false);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!stage) return;
    const next = v > 0.05;
    if (next === collapsedNow.current) return;
    collapsedNow.current = next;
    setCollapsed(next);
  });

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

  const desktop = (
    <motion.div
      ref={setDesk}
      className="desktop absolute inset-0 overflow-hidden"
      style={stage ? { scale, y, borderRadius: radius, transformOrigin: "50% 0%" } : { borderRadius: 0 }}
    >
      <div className="absolute inset-0 transition-opacity duration-500" style={{ background: wallpaperCss(scene) }} aria-hidden />
      {/* A wallpaper picked in the Wallpapers section; subscribes on its own, so Hero never re-renders for it. */}
      <HeroCustomWall />
      <GlassCanvas layer="desktop" className="absolute inset-0 h-full w-full" />


      {/* The Island sits below the top nav (from md up), never merged into it. */}
      <div className="pointer-events-none absolute inset-x-0 top-3.5 z-20 flex justify-center md:top-[80px]">
        <div className="pointer-events-auto">
          <Island
            expanded={expanded}
            deskWidth={vw}
            onHeight={setCardH}
            onPillClick={() => scrollToY(0)}
          />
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
        {scene.desktopIcons && <DesktopIcons className="absolute left-3 top-[80px] z-[6] hidden md:flex" />}
        {/* The hero is wallpaper, the Island, desktop icons and the dock: no app
            windows at any scroll position. Real windows live in the tour and the
            Real desktop showcase. */}
        <DesktopWidgets avoid={avoid} />
      </div>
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
    <section id="top" ref={wrap} className="relative" style={{ height: "200svh" }} aria-label="Kaleo Dock desktop">
      <div ref={topMark} className="pointer-events-none absolute left-0 top-0 h-[9px] w-px" aria-hidden />
      <div id="scenes" className="absolute left-0" style={{ top: "100svh" }} aria-hidden />
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {desktop}
        <motion.div
          className="absolute inset-x-0 px-[max(24px,4vw)]"
          style={{ top: introTop, bottom: DOCK_RESERVE + 8, opacity: introOpacity, y: introY }}
        >
          <AccentWash className="-inset-x-[max(24px,4vw)] -bottom-24 -top-8" />
          <div className="relative flex h-full flex-col">
            {/* Same header rhythm as every section: heading, 12px, subtext under it. */}
            <div>
              <h2 className="font-display text-[clamp(30px,2.8vw,48px)] font-medium leading-[1.04] tracking-[-0.02em] text-[var(--page-ink)]">{sceneIntro.title}</h2>
              <p className="mt-3 max-w-[56ch] text-[15px] leading-[23px] text-[var(--page-ink-2)]">{sceneIntro.body}</p>
            </div>
            <SceneCaps className="mt-[clamp(0px,1vh,12px)] flex min-h-0 flex-1 flex-col" gridClass="grid min-h-0 flex-1 grid-cols-7 gap-3 pb-1" progress={scrollYProgress} />
          </div>
        </motion.div>
      </div>
    </section>
  );
}
