"use client";

import { Drop16Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion, motionValue, useMotionValueEvent, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { GlassCanvas, useGlass } from "@/components/glass";
import { engine } from "@/lib/glass/engine";
import { GLASS_STYLES, SCENES, wallpaperCss, type Scene } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { DesktopWidgets } from "@/components/playground/Layers";
import { DOCK_SIZES, useSetup } from "@/lib/dockSetup";
import { useEdit, zones } from "@/lib/editMode";
import { scrollToY } from "@/lib/smoothScroll";
import { ScenesWithKai } from "@/components/brand/SceneKai";
import { Island } from "./Island";
import { DesktopIcons } from "./desktopApps";
import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { AppWindow, WindowContent } from "./windows";

const DOCK_RESERVE = 80;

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

function StickyNote({ className = "" }: { className?: string }) {
  return (
    <div className={`sticky-note intro-rise pointer-events-none absolute w-[212px] -rotate-2 select-none p-4 pb-5 ${className}`}>
      <p className="text-[14px] font-medium leading-[20px] text-[#3A3112]">
        One payment, Windows 10 and 11, 14-day refund, close it and your taskbar is back.
      </p>
    </div>
  );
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

function SceneCard({ s, i, progress }: { s: Scene; i: number; progress?: MotionValue<number> }) {
  const { scene, setScene } = useScene();
  const fallback = useMotionValueFallback();
  const p = progress ?? fallback;
  const y = useTransform(p, [0.42 + i * 0.05, 0.82 + i * 0.03], [56, 0]);
  const opacity = useTransform(p, [0.42 + i * 0.05, 0.72 + i * 0.03], [0, 1]);
  const active = scene.id === s.id;
  const dark = s.ink === "light";
  return (
    <motion.button
      type="button"
      onClick={() => setScene(s.id)}
      aria-pressed={active}
      style={progress ? { y, opacity } : undefined}
      className={`scene-card group relative flex h-full min-h-[132px] flex-col justify-between overflow-hidden rounded-[16px] p-4 text-left ${active ? "is-active" : ""}`}
    >
      <span className="absolute inset-0 transition-transform duration-500 group-hover:scale-[1.04]" style={{ background: wallpaperCss(s) }} aria-hidden />
      <span className="relative flex items-center gap-1.5">
        <kbd className={`scene-kbd ${dark ? "is-dark" : ""}`}>Alt</kbd>
        <kbd className={`scene-kbd ${dark ? "is-dark" : ""}`}>{s.key}</kbd>
        {active && (
          <span className={`ml-auto rounded-[8px] px-2 py-0.5 text-[11px] font-semibold ${dark ? "bg-[#F4F1EA]/15 text-[#F4F1EA]" : "bg-[#1B1F1D]/10 text-[#1B1F1D]"}`}>On now</span>
        )}
      </span>
      <span className="relative">
        <span className={`block font-display text-[22px] font-medium tracking-[-0.015em] ${dark ? "text-[#F6F1EA]" : "text-[#1B1F1D]"}`}>{s.name}</span>
        <span className={`mt-0.5 block text-[12.5px] leading-[17px] ${dark ? "text-[#F6F1EA]/75" : "text-[#1B1F1D]/70"}`}>{s.line}</span>
      </span>
    </motion.button>
  );
}

/** A constant motion value for cards outside the scroll stage. */
const DONE = motionValue(1);
function useMotionValueFallback() {
  return DONE;
}

const sceneIntro = {
  title: "Five moods. One key.",
  body: "A Scene changes the wallpaper, dock layout, widgets, accent colour and Do Not Disturb in one press. Set each one to switch on by app or time of day.",
};

/** The scenes section used on phones and with reduced motion, without the scroll stage. */
export function ScenesStatic() {
  return (
    <section id="scenes" className={SECTION}>
      <SectionHeader title={sceneIntro.title} sub={sceneIntro.body} />
      <ScenesWithKai gridClass="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {SCENES.map((s, i) => (
          <SceneCard key={s.id} s={s} i={i} />
        ))}
      </ScenesWithKai>
    </section>
  );
}

export function Hero({ onScrolled }: { onScrolled: (v: boolean) => void }) {
  const { scene, reduced, demo } = useScene();
  const { editing } = useEdit();
  const setup = useSetup();
  const wrap = useRef<HTMLDivElement>(null);
  const constraintsRef = useRef<HTMLDivElement>(null);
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
  const [z, setZ] = useState<Record<string, number>>({});
  const zTop = useRef(10);

  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  // Room under the shrunk desktop: heading, subtext, Kai standing on the cards, the cards.
  const target = Math.min(0.56, Math.max(0.38, (vh - DOCK_RESERVE - 364) / vh));
  const topGap = Math.max(20, vh * 0.035);
  const scale = useTransform(scrollYProgress, [0, 0.7], [1, target]);
  const y = useTransform(scrollYProgress, [0, 0.7], [0, topGap]);
  const radius = useTransform(scrollYProgress, [0, 0.3], [0, 16 / target]);
  const introTop = topGap + target * vh + Math.max(18, vh * 0.03);
  const introOpacity = useTransform(scrollYProgress, [0.4, 0.75], [0, 1]);
  const introY = useTransform(scrollYProgress, [0.4, 0.85], [40, 0]);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    if (!stage) return;
    setCollapsed(v > 0.05);
  });

  useEffect(() => {
    const onScroll = () => onScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [onScrolled]);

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
      <GlassCanvas layer="desktop" className="absolute inset-0 h-full w-full" />


      <div className="pointer-events-none absolute inset-x-0 top-3.5 z-20 flex justify-center">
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
        <div ref={constraintsRef} className="pointer-events-none absolute inset-x-3 top-3 md:inset-x-6" style={{ bottom: DOCK_RESERVE + 8 }} />
        {!editing && (
          <>
            <GlassTray className="right-6 top-5 z-10 hidden xl:flex" />
            <GlassTray vertical className="right-4 top-5 z-10 hidden lg:max-xl:flex" />
          </>
        )}
        {scene.desktopIcons && <DesktopIcons className="absolute left-3 top-3 z-[6] hidden md:flex" />}
        {/* With a side dock the note would reach the Island card on most screens. */}
        <StickyNote className={`${scene.desktopIcons ? "left-[108px]" : "left-8"} top-10 z-10 hidden ${side ? "min-[1720px]:block" : "xl:block"}`} />
        <StickyNote className="bottom-[92px] right-3 z-30 w-[150px] p-2.5 md:bottom-[92px] md:right-5 md:w-[176px] md:p-3 xl:hidden [&_p]:text-[11.5px] [&_p]:leading-[15px] md:[&_p]:text-[12.5px] md:[&_p]:leading-[17px]" />

        <Windows
          scene={scene}
          hidden={editing}
          narrow={narrow}
          draggable={!demo && !editing}
          cardBottom={cardBottom}
          z={z}
          onFocus={(id) => setZ((m) => ({ ...m, [id]: ++zTop.current }))}
          constraints={constraintsRef}
        />
        <DesktopWidgets avoid={avoid} />
      </div>
    </motion.div>
  );

  if (!stage) {
    return (
      <section id="top" className="relative h-[100svh] min-h-[640px] overflow-hidden" aria-label="Kaleo Dock desktop">
        {desktop}
      </section>
    );
  }

  return (
    <section id="top" ref={wrap} className="relative" style={{ height: "200svh" }} aria-label="Kaleo Dock desktop">
      <div id="scenes" className="absolute left-0" style={{ top: "100svh" }} aria-hidden />
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        {desktop}
        <motion.div
          className="absolute inset-x-0 px-[max(24px,4vw)]"
          style={{ top: introTop, bottom: DOCK_RESERVE + 8, opacity: introOpacity, y: introY }}
        >
          <div className="flex h-full flex-col">
            {/* Same header rhythm as every section: heading, 12px, subtext under it. */}
            <div>
              <h2 className="font-display text-[clamp(30px,2.8vw,48px)] font-medium leading-[1.04] tracking-[-0.02em] text-[var(--page-ink)]">{sceneIntro.title}</h2>
              <p className="mt-3 max-w-[56ch] text-[15px] leading-[23px] text-[var(--page-ink-2)]">{sceneIntro.body}</p>
            </div>
            <ScenesWithKai className="mt-[clamp(0px,1vh,16px)] flex min-h-0 flex-1 flex-col" gridClass="grid min-h-0 flex-1 grid-cols-5 gap-3 pb-1" progress={scrollYProgress}>
              {SCENES.map((s, i) => (
                <SceneCard key={s.id} s={s} i={i} progress={scrollYProgress} />
              ))}
            </ScenesWithKai>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Windows({
  scene,
  hidden,
  narrow,
  draggable,
  cardBottom,
  z,
  onFocus,
  constraints,
}: {
  scene: Scene;
  /** Edit mode clears the desktop so widgets have room. */
  hidden: boolean;
  narrow: boolean;
  draggable: boolean;
  cardBottom: number;
  z: Record<string, number>;
  onFocus: (id: string) => void;
  constraints: React.RefObject<HTMLDivElement | null>;
}) {
  const list = hidden ? [] : narrow ? scene.windows.slice(0, 1) : scene.windows;
  return (
    <AnimatePresence>
      {list.map((w) => {
        const top = narrow ? `${cardBottom + 16}px` : `max(${w.y}, ${cardBottom + 22}px)`;
        const spec = narrow
          ? { ...w, side: "left" as const, x: "12px", y: top, w: "calc(100% - 24px)", h: `max(220px, calc(100svh - ${cardBottom + 16}px - ${DOCK_RESERVE + 14}px))` }
          : w.behindDock
            ? // Runs on below the dock, so the dock's glass bends the window too.
              { ...w, y: top, h: `calc(100svh - ${top} + 24px)` }
            : { ...w, y: top, h: `min(${w.h}, calc(100svh - ${top} - ${DOCK_RESERVE + 18}px))` };
        return (
          <AppWindow key={`${scene.id}-${w.id}`} spec={spec} z={z[w.id] ?? 5} onFocus={() => onFocus(w.id)} constraints={constraints} draggable={draggable && !narrow}>
            <WindowContent id={w.id} />
          </AppWindow>
        );
      })}
    </AnimatePresence>
  );
}
