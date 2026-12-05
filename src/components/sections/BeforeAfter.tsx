"use client";

import { DESK_FRAME, SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import {
  ArrowBidirectionalLeftRight16Regular,
  Battery820Regular,
  Edit16Regular,
  ChevronUp16Regular,
  Search24Regular,
  Speaker220Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform, type MotionValue } from "framer-motion";
import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { IslandLive } from "@/components/hero/Island";
import { DesktopIcons } from "@/components/hero/desktopApps";
import { WIDGET_WIDTH, Widget } from "@/components/hero/widgets";
import { SIZE_PX, WIDGET_ORDER, WidgetCard } from "@/components/widgets/Widgets";
import { AppIcon, ExplorerGlyph, StartGlyph } from "@/components/icons";
import { sectionScene } from "@/lib/sectionWalls";
import { wallpaperCss,type AppId, type Scene, type WidgetId } from "@/lib/scenes";
import { useNow, useScene } from "@/lib/state";
import { wallLift } from "@/lib/wallLuma";

/**
 * Both sides are one whole desktop, scaled to the section: 1440 x 900 from
 * 640px up, a smaller 800 x 600 desk on phones so the bars stay legible.
 * The frame fills the site container's width. Where 16:10 would be taller
 * than the screen allows (DESK_FRAME), the frame keeps the width and the
 * desk's design height follows the frame at the same scale (a wider screen),
 * so nothing is squashed.
 */
const WIDE = { w: 1440, h: 900 };
const SMALL = { w: 800, h: 600 };

/** Pinned apps on the stock taskbar, as Windows 11 ships them plus a few installs. */
const PINNED: { app: AppId; running?: boolean }[] = [
  { app: "chrome", running: true },
  { app: "spotify", running: true },
  { app: "discord" },
  { app: "steam" },
  { app: "vscode", running: true },
];

const ico = { width: 16, height: 16 };

function Slot({ children, running = false }: { children: React.ReactNode; running?: boolean }) {
  return (
    <span className="relative grid h-10 w-10 place-items-center rounded-[8px]">
      {children}
      {running && <span className="absolute bottom-[3px] h-[3px] w-[6px] rounded-[2px] bg-[rgb(233_231_226/0.65)]" />}
    </span>
  );
}

/** The stock Windows 11 taskbar and nothing else: 48px, centred Start, Search and pins, tray and clock on the right. */
function Windows11Taskbar({ small }: { small: boolean }) {
  const now = useNow();
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-12 items-center border-t border-[rgb(255_253_248/0.06)] bg-[rgb(32_32_34/0.92)] text-[#E9E7E2]">
      <div className="mx-auto flex items-center gap-1">
        <Slot>
          <StartGlyph size={22} />
        </Slot>
        <Slot>
          <Search24Regular style={{ width: 22, height: 22 }} />
        </Slot>
        <Slot running>
          <ExplorerGlyph size={24} />
        </Slot>
        {(small ? PINNED.slice(0, 3) : PINNED).map((a) => (
          <Slot key={a.app} running={a.running}>
            <AppIcon app={a.app} size={24} onDark />
          </Slot>
        ))}
      </div>
      <div className="absolute right-2 flex items-center gap-1 text-[12px] leading-[15px]">
        {!small && (
          <span className="grid h-10 w-7 place-items-center">
            <ChevronUp16Regular style={ico} />
          </span>
        )}
        <span className="flex h-10 items-center gap-2.5 rounded-[8px] px-2">
          <Wifi120Regular style={ico} />
          <Speaker220Regular style={ico} />
          <Battery820Regular style={ico} />
        </span>
        <span className="rounded-[8px] px-2 text-right tabular-nums">
          {now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "09:41"}
          <br />
          {now ? now.toLocaleDateString("en-GB") : "03/12/2026"}
        </span>
      </div>
    </div>
  );
}

/** The same desktop icons on both sides, top left as on Windows. */
function DeskIcons({ small }: { small: boolean }) {
  return (
    // Below the corner labels ("Windows 11", "Kaleo Dock").
    <div className="absolute" style={{ left: small ? 12 : 20, top: small ? 44 : 60 }}>
      <DesktopIcons plain />
    </div>
  );
}

/** Where the divider rests: half and half, so each bar shows from its centre out. */
const START = 50;

const EXTRA_APPS: AppId[] = ["chrome", "spotify", "vscode", "discord", "steam", "notion", "figma", "obsidian", "firefox", "obs", "twitch"];
const EXTRA_WIDGETS: WidgetId[] = ["clock", "weather", "system", "pomodoro", "nowplaying", "calendar"];

/**
 * Kaleo Dock as it sits on the desktop: the Island pill at the top, the dock at
 * the bottom (a still copy of the hero dock: Start, Search, apps, live widget
 * chips) and two widgets on the desktop. Nothing here takes input.
 */
function KaleoDesk({ scene, small, split, deskW }: { scene: Scene; small: boolean; split: MotionValue<number>; deskW: number }) {
  const apps = [...scene.apps, ...EXTRA_APPS.filter((a) => !scene.apps.includes(a))].slice(0, small ? 5 : 9);
  const chips = [...scene.widgets, ...EXTRA_WIDGETS.filter((w) => !scene.widgets.includes(w))].slice(0, small ? 1 : 3);
  // Two desktop widgets that aren't already in the dock.
  const desk = WIDGET_ORDER.filter((w) => !chips.includes(w)).slice(0, small ? 1 : 2);
  const size = SIZE_PX.M;
  // The Island is Kaleo Dock's, so it lives in the Kaleo half: centred in the part
  // right of the divider, and faded out when that part is too narrow for it, so it is
  // never cut by the divider (round 10, owner).
  const pill = useRef<HTMLSpanElement>(null);
  const [pillW, setPillW] = useState(220);
  useEffect(() => {
    const el = pill.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPillW(el.offsetWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const islandLeft = useTransform(split, (v) => `${(v + 100) / 2}%`);
  const islandOpacity = useTransform(split, (v) => {
    const room = ((100 - v) / 100) * deskW - pillW;
    return Math.max(0, Math.min(1, (room - 24) / 48));
  });
  return (
    <div className="pointer-events-none absolute inset-0">
      <motion.div className="absolute top-[56px] -translate-x-1/2" style={{ left: islandLeft, opacity: islandOpacity }}>
        <span ref={pill} data-compare-island className="demo-glass is-clear flex h-10 items-center whitespace-nowrap pl-[9px] pr-[14px] text-[13px]" style={{ borderRadius: 16 }}>
          <IslandLive scene={scene.id} />
        </span>
      </motion.div>
      <div className="absolute flex flex-col gap-4" style={{ right: small ? 32 : 56, top: small ? 80 : 104 }}>
        {desk.map((id) => (
          <div key={id} style={{ width: size.w, height: size.h }}>
            <WidgetCard id={id} size="M" />
          </div>
        ))}
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center">
        <div className="demo-glass is-clear flex h-14 items-center gap-1 px-2" style={{ borderRadius: 16 }}>
          <span className="grid h-9 w-9 place-items-center">
            <StartGlyph size={24} />
          </span>
          <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[var(--chip)]">
            <Search24Regular style={{ width: 20, height: 20, color: "var(--ink)" }} />
          </span>
          <span className="mx-1 h-6 w-px bg-[var(--ink-4)]" />
          {apps.map((a, i) => (
            <span key={a} className="relative grid h-9 w-9 place-items-center">
              <AppIcon app={a} size={34} />
              {i < 3 && <span className="absolute -bottom-[5px] h-1 w-1 rounded-full bg-[var(--ink-2)]" />}
            </span>
          ))}
          <span className="mx-1 h-6 w-px bg-[var(--ink-4)]" />
          {chips.map((id) => (
            <span key={id} className="widget-chip relative h-11 shrink-0 overflow-hidden rounded-[12px]" style={{ width: WIDGET_WIDTH[id] }}>
              <Widget id={id} scene={scene.id} />
            </span>
          ))}
          {/* The dock's own end, as in the hero: quick settings and Edit. */}
          <span className="mx-1 h-6 w-px bg-[var(--ink-4)]" />
          <span className="flex h-10 items-center gap-2 rounded-[12px] px-2.5 text-[var(--ink)]">
            <Wifi120Regular style={ico} />
            <Speaker220Regular style={ico} />
            <Battery820Regular style={ico} />
          </span>
          {!small && (
            <span className="flex h-10 items-center gap-1.5 rounded-[12px] bg-[var(--chip)] px-3 text-[13px] font-semibold text-[var(--ink)]">
              <Edit16Regular />
              Edit
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function BeforeAfter() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setWidth(el.clientWidth);
      setHeight(el.clientHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const { reduced, scene } = useScene();
  // The split lives in a motion value: the sweep and dragging move the clips and
  // the handle without re-rendering either side.
  const xv = useMotionValue(START);
  const clipBefore = useTransform(xv, (v) => `inset(0 ${100 - v}% 0 0)`);
  const clipAfter = useTransform(xv, (v) => `inset(0 0 0 ${v}%)`);
  const left = useTransform(xv, (v) => `${v}%`);
  const range = useRef<HTMLInputElement>(null);
  useMotionValueEvent(xv, "change", (v) => {
    if (range.current) range.current.value = String(Math.round(v));
  });
  const [touched, setTouched] = useState(false);
  const glide = useRef<ReturnType<typeof animate> | null>(null);

  /** Any input stops the intro sweep where it is and hands the divider over. */
  const takeOver = () => {
    glide.current?.stop();
    glide.current = null;
    setTouched(true);
  };

  // The first time it comes into view (40% of the frame), the handle glides once,
  // to about 30%, then 70%, and rests at 50%, so it reads as draggable; then the
  // divider is the visitor's. Any drag, key or focus stops it where it is.
  // Leaving the screen mid-sweep ends it at rest; reduced motion skips it.
  const swept = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || reduced || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (!entry.isIntersecting) {
          if (glide.current) {
            glide.current.stop();
            glide.current = null;
            xv.set(START);
          }
          return;
        }
        if (swept.current || entry.intersectionRatio < 0.4) return;
        swept.current = true;
        // A short hold at each turn, so 30% and 70% show even on a frame that runs long.
        glide.current = animate(xv, [START, 30, 30, 70, 70, START], { duration: 2.8, ease: "easeInOut", times: [0, 0.27, 0.31, 0.7, 0.74, 1] });
        glide.current.then(() => (glide.current = null));
      },
      { threshold: [0, 0.2, 0.4, 0.6] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      glide.current?.stop();
    };
  }, [reduced, xv]);

  // Dragging: the whole frame is the handle, for mouse, pen and touch. Vertical
  // swipes still scroll the page (touch-action: pan-y).
  const setFrom = (clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r || !r.width) return;
    xv.set(Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100)));
  };
  const onDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    takeOver();
    e.currentTarget.setPointerCapture(e.pointerId);
    setFrom(e.clientX);
  };
  const onMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.currentTarget.hasPointerCapture(e.pointerId)) setFrom(e.clientX);
    else if (glide.current && e.pointerType === "mouse" && (e.movementX || e.movementY)) takeOver();
  };

  const small = width < 640;
  const desk = small ? SMALL : WIDE;
  const scale = width / desk.w;
  // With no Scene on, the desk is Chill, on Chill's wallpaper (the hero keeps the landscape);
  // a Scene brings its own. Both sides share the wallpaper.
  const after = sectionScene(scene, "compare");
  const wall = wallpaperCss(after);
  // The frame's own height (capped to the screen from 640px up) sets the desk's design height.
  const deskH = height > 0 ? Math.min(desk.h, Math.round(height / scale)) : desk.h;
  const layer = { width: desk.w, height: deskH, transform: `scale(${scale})` };

  return (
    <section id="compare" className={SECTION}>
      {/* Header and desk sit on the site container: one left edge, the full width (see SectionHeader.tsx). */}
      <div>
        <SectionHeader
          title="Before and after."
          sub="The same desktop twice: the stock Windows 11 taskbar on the left, Kaleo Dock with its Island and widgets on the right. Drag to compare. Close Kaleo Dock any time and the taskbar is back."
        />

        <div
          ref={box}
          data-has-dock
          data-btt-avoid
          className={`relative cursor-ew-resize touch-pan-y select-none overflow-hidden rounded-[16px] shadow-[0_24px_60px_-30px_rgb(0_0_0/0.5)] ${DESK_FRAME}`}
          style={{ height: desk.h * scale, ...wallLift(after.id) }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onTouchStart={takeOver}
        >
          {/* One painted wallpaper under both sides. */}
          <div className="absolute left-0 top-0 origin-top-left" style={{ ...layer, background: wall }} aria-hidden />
          <motion.div className="absolute inset-0" style={{ clipPath: clipBefore }} aria-hidden>
            <div className="absolute left-0 top-0 origin-top-left" style={layer}>
              <DeskIcons small={small} />
              <Windows11Taskbar small={small} />
            </div>
          </motion.div>
          <motion.div className="absolute inset-0" style={{ clipPath: clipAfter }} aria-hidden>
            <div className="absolute left-0 top-0 origin-top-left" style={layer}>
              <DeskIcons small={small} />
              <KaleoDesk scene={after} small={small} split={xv} deskW={desk.w} />
            </div>
          </motion.div>

          {/* A stable strip over both bars, so the site dock steps aside for them. */}
          <div data-own-dock className="pointer-events-none absolute inset-x-0 bottom-0 h-14" aria-hidden />

          <span className="pointer-events-none absolute left-3 top-3 hidden rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] sm:block">Windows 11</span>
          <span className="pointer-events-none absolute right-3 top-3 hidden rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] sm:block">
            {scene.id === "desktop" ? "Kaleo Dock" : `Kaleo Dock · ${after.name}`}
          </span>

          {/* Keyboard: a real range input, focusable but invisible; its focus ring shows on the handle. */}
          <input
            ref={range}
            type="range"
            min={0}
            max={100}
            defaultValue={START}
            onChange={(e) => xv.set(Number(e.target.value))}
            onKeyDown={takeOver}
            onFocus={() => glide.current && takeOver()}
            aria-label="Divider between the Windows 11 taskbar and Kaleo Dock"
            aria-valuetext="Percent of the frame showing Windows 11"
            className="compare-input peer pointer-events-none absolute inset-0 h-full w-full opacity-0"
          />
          <motion.div className="compare-divider pointer-events-none absolute inset-y-0 w-px bg-[rgb(251_249_244/0.9)]" style={{ left }} aria-hidden>
            <span className="compare-handle absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[12px] bg-[#F4F1EA] text-[#1B1F1D] shadow-[0_4px_16px_rgb(0_0_0/0.3)]">
              <ArrowBidirectionalLeftRight16Regular />
            </span>
            {/* Until the first drag, a small hint under the handle. */}
            <span
              className={`absolute left-1/2 top-[calc(50%+30px)] -translate-x-1/2 rounded-[8px] bg-[rgb(14_16_19/0.72)] px-2 py-1 text-[12px] font-semibold text-[#F4F1EA] transition-opacity duration-300 ${touched ? "opacity-0" : "opacity-100"}`}
            >
              Drag
            </span>
          </motion.div>
        </div>
        <div className="mt-2 flex justify-between text-[12.5px] font-semibold text-[var(--page-ink-2)] sm:hidden" aria-hidden>
          <span>Windows 11</span>
          <span>Drag to compare</span>
          <span>Kaleo Dock</span>
        </div>
      </div>
    </section>
  );
}
