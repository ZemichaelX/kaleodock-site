"use client";

import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import {
  ArrowBidirectionalLeftRight16Regular,
  Battery820Regular,
  ChevronUp16Regular,
  Search24Regular,
  Speaker220Regular,
  WindowMultiple20Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import { animate, motion, useMotionValue, useMotionValueEvent, useTransform } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { IslandLive } from "@/components/hero/Island";
import { BrowserApp, BrowserTabIcon, DesktopIcons, ExplorerApp, GradientIcon, TabBar } from "@/components/hero/desktopApps";
import { Folder24Filled } from "@fluentui/react-icons";
import { WIDGET_WIDTH, Widget, useWeatherReading } from "@/components/hero/widgets";
import { temp, useTempUnit } from "@/lib/weather";
import { AppIcon, ExplorerGlyph, StartGlyph } from "@/components/icons";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { SCENE_BY_ID, wallpaperCss, type AppId, type Scene, type WidgetId } from "@/lib/scenes";
import { useNow, useScene } from "@/lib/state";

/** Both sides are a whole 1440 x 900 desktop, scaled to the section. */
const VW = 1440;
const VH = 900;

const TASKBAR_APPS: { app: AppId; running?: boolean }[] = [
  { app: "chrome", running: true },
  { app: "firefox" },
  { app: "spotify", running: true },
  { app: "discord" },
  { app: "steam" },
  { app: "vscode", running: true },
  { app: "notion" },
  { app: "obsidian" },
  { app: "figma" },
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

/** A stock Windows 11 taskbar: 48px, centred icons, tray and clock on the right. */
function Windows11Taskbar() {
  const now = useNow();
  const w = useWeatherReading();
  const u = useTempUnit();
  return (
    <div data-own-dock className="absolute inset-x-0 bottom-0 flex h-12 items-center border-t border-[rgb(255_253_248/0.06)] bg-[rgb(32_32_34/0.94)] text-[#E9E7E2]">
      <div className="absolute left-3 flex items-center gap-2 text-[12px] leading-[14px]">
        {w && (
          <>
            <WeatherGlyph sky={w.sky} isDay={w.isDay} size={24} />
            <span>
              <span className="block font-semibold">{temp(w.temp, u)}°{u}</span>
              <span className="block text-[rgb(233_231_226/0.7)]">{w.label}</span>
            </span>
          </>
        )}
      </div>
      <div className="mx-auto flex items-center gap-1">
        <Slot>
          <StartGlyph size={22} />
        </Slot>
        <Slot>
          <Search24Regular style={{ width: 22, height: 22 }} />
        </Slot>
        <Slot>
          <WindowMultiple20Regular style={{ width: 22, height: 22 }} />
        </Slot>
        <Slot running>
          <ExplorerGlyph size={24} />
        </Slot>
        {TASKBAR_APPS.map((a) => (
          <Slot key={a.app} running={a.running}>
            <AppIcon app={a.app} size={24} onDark />
          </Slot>
        ))}
      </div>
      <div className="absolute right-2 flex items-center gap-1 text-[12px] leading-[15px]">
        <span className="grid h-10 w-7 place-items-center">
          <ChevronUp16Regular style={ico} />
        </span>
        <span className="flex h-10 items-center gap-2.5 rounded-[8px] px-2">
          <Wifi120Regular style={ico} />
          <Speaker220Regular style={ico} />
          <Battery820Regular style={ico} />
        </span>
        <span className="rounded-[8px] px-2 text-right tabular-nums">
          {now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "00:00"}
          <br />
          {now ? now.toLocaleDateString("en-GB") : "30/11/2026"}
        </span>
      </div>
    </div>
  );
}

/** Where the slider rests: most of the frame shows the Kaleo Dock side. */
const START = 35;

/** Kaleo Dock and the Island, at their real sizes, with live widgets. */
/** A full Kaleo Dock: Start and Search, nine apps, three live widgets, the Island above. */
const EXTRA_APPS: AppId[] = ["chrome", "spotify", "vscode", "discord", "steam", "notion", "figma", "obsidian", "firefox", "obs", "twitch"];
const EXTRA_WIDGETS: WidgetId[] = ["clock", "weather", "system", "pomodoro", "nowplaying", "calendar"];

function KaleoDockReplica({ scene }: { scene: Scene }) {
  const apps = [...scene.apps, ...EXTRA_APPS.filter((a) => !scene.apps.includes(a))].slice(0, 9);
  const widgets = [...scene.widgets, ...EXTRA_WIDGETS.filter((w) => !scene.widgets.includes(w))].slice(0, 3);
  return (
    <>
      <div className="absolute inset-x-0 top-3.5 flex justify-center">
        <span className="demo-glass is-clear flex h-10 items-center px-4 text-[13px]" style={{ borderRadius: 16 }}>
          <IslandLive scene={scene.id} />
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center">
        <div data-own-dock className="demo-glass is-clear flex h-14 items-center gap-1 px-2" style={{ borderRadius: 16 }}>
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
          {widgets.map((id) => (
            <span key={id} className="widget-chip relative h-11 shrink-0 overflow-hidden rounded-[12px]" style={{ width: WIDGET_WIDTH[id] }}>
              <Widget id={id} scene={scene.id} />
            </span>
          ))}
        </div>
      </div>
    </>
  );
}

/** The same desktop on both sides: icons, File Explorer and a browser. */
function DesktopContent() {
  return (
    <>
      <DesktopIcons className="absolute left-3 top-3 flex" />
      <section className="app-window theme-light absolute flex flex-col overflow-hidden" style={{ left: 110, top: 250, width: 660, height: 560 }} aria-hidden>
        <TabBar title="Documents" icon={<GradientIcon icon={Folder24Filled} from="#FFD97A" to="#F0A92A" size={16} />} />
        <div className="relative min-h-0 flex-1">
          <ExplorerApp />
        </div>
      </section>
      <section className="app-window theme-light absolute flex flex-col overflow-hidden" style={{ right: 90, top: 290, width: 440, height: 400 }} aria-hidden>
        <TabBar title="The quiet desk" icon={<BrowserTabIcon />} />
        <div className="relative min-h-0 flex-1">
          <BrowserApp />
        </div>
      </section>
    </>
  );
}

export function BeforeAfter() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1280);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Both bars sit where they really would, centred, so the first time the
  // comparison comes into view the handle sweeps once to show each in full,
  // then settles in the middle. Without it, it simply stays at 50%.
  const { reduced, scene } = useScene();
  // The split lives in a motion value: the glide and dragging move the clip and
  // the handle without re-rendering the two desktops.
  const xv = useMotionValue(START);
  const clip = useTransform(xv, (v) => `inset(0 0 0 ${v}%)`);
  const left = useTransform(xv, (v) => `${v}%`);
  const range = useRef<HTMLInputElement>(null);
  useMotionValueEvent(xv, "change", (v) => {
    if (range.current) range.current.value = String(Math.round(v));
  });
  const [touched, setTouched] = useState(false);
  const glide = useRef<ReturnType<typeof animate> | null>(null);
  const grab = () => {
    glide.current?.stop();
    setTouched(true);
  };

  // The first time it comes into view, the handle glides once (to about 80%,
  // back to about 20%, then settles at 35%) so it reads as draggable.
  const swept = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || reduced || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || swept.current) return;
        swept.current = true;
        io.disconnect();
        glide.current = animate(xv, [START, 80, 20, START], { duration: 2.5, ease: "easeInOut", times: [0, 0.36, 0.74, 1] });
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      glide.current?.stop();
    };
  }, [reduced, xv]);

  // A whole 1440 x 900 desktop, scaled to fit.
  const scale = width / VW;
  const after = scene.id === "desktop" ? SCENE_BY_ID.focus : scene;

  return (
    <section id="compare" className={SECTION}>
      <SectionHeader
        title="Before and after."
        sub="The same Windows 11 desktop twice: the stock taskbar on the left, Kaleo Dock with its Island and a Scene on the right. Drag to compare. Close Kaleo Dock any time and the taskbar is back."
      />

      <div ref={box} data-has-dock className="relative mx-auto max-w-[1280px] select-none overflow-hidden rounded-[16px] shadow-[0_24px_60px_-30px_rgb(0_0_0/0.5)]" style={{ height: VH * scale }}>
        <div className="absolute left-0 top-0 origin-top-left" style={{ width: VW, height: VH, transform: `scale(${scale})`, background: wallpaperCss(SCENE_BY_ID.desktop) }}>
          <DesktopContent />
          <Windows11Taskbar />
        </div>
        <motion.div className="absolute inset-0" style={{ clipPath: clip }}>
          <div className="absolute left-0 top-0 origin-top-left" style={{ width: VW, height: VH, transform: `scale(${scale})`, background: wallpaperCss(after) }}>
            <DesktopContent />
            <KaleoDockReplica scene={after} />
          </div>
        </motion.div>

        <span className="absolute left-3 hidden rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] sm:block" style={{ top: 12 }}>
          Windows 11
        </span>
        <span className="absolute right-3 hidden rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] sm:block" style={{ top: 12 }}>
          Kaleo Dock · {after.name}
        </span>

        <motion.div className="pointer-events-none absolute inset-y-0 w-px bg-[rgb(251_249_244/0.9)]" style={{ left }}>
          <span className="absolute left-1/2 top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[12px] bg-[#F4F1EA] text-[#1B1F1D] shadow-[0_4px_16px_rgb(0_0_0/0.3)]">
            <ArrowBidirectionalLeftRight16Regular />
          </span>
          {/* Until the first drag, a small hint under the handle. */}
          <span
            className={`absolute left-1/2 top-[calc(50%+30px)] -translate-x-1/2 rounded-[8px] bg-[rgb(14_16_19/0.72)] px-2 py-1 text-[12px] font-semibold text-[#F4F1EA] transition-opacity duration-300 ${touched ? "opacity-0" : "opacity-100"}`}
            aria-hidden
          >
            Drag
          </span>
        </motion.div>
        <input
          ref={range}
          type="range"
          min={0}
          max={100}
          defaultValue={START}
          onChange={(e) => xv.set(Number(e.target.value))}
          onPointerDown={grab}
          onKeyDown={grab}
          aria-label="Compare the Windows 11 desktop with Kaleo Dock"
          className="compare-range absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <div className="mt-2 flex justify-between text-[12.5px] font-semibold text-[var(--page-ink-2)] sm:hidden" aria-hidden>
        <span>Windows 11</span>
        <span>Drag to compare</span>
        <span>Kaleo Dock</span>
      </div>
    </section>
  );
}
