"use client";

import {
  ArrowBidirectionalLeftRight16Regular,
  Battery820Regular,
  ChevronUp16Regular,
  Search24Regular,
  Settings48Color,
  Speaker220Regular,
  WindowMultiple20Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import { useEffect, useRef, useState } from "react";
import { IslandLive } from "@/components/hero/Island";
import { WIDGET_WIDTH, Widget, useWeatherReading } from "@/components/hero/widgets";
import { AppIcon, ExplorerGlyph, StartGlyph } from "@/components/icons";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { wallpaperCss, type AppId } from "@/lib/scenes";
import { useNow, useScene } from "@/lib/state";

/** Both sides are drawn on a 1280 x 216 strip of desktop, at real size. */
const W = 1280;
const H = 216;
const MIN_SCALE = 0.6;

const TASKBAR_APPS: { app: AppId; running?: boolean }[] = [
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

/** A stock Windows 11 taskbar: 48px, centred icons, tray and clock on the right. */
function Windows11Taskbar() {
  const { scene } = useScene();
  const now = useNow();
  const w = useWeatherReading(scene.id);
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-12 items-center border-t border-[rgb(255_253_248/0.06)] bg-[rgb(32_32_34/0.86)] text-[#E9E7E2] backdrop-blur-xl">
      <div className="absolute left-3 flex items-center gap-2 text-[12px] leading-[14px]">
        <WeatherGlyph sky={w.sky} isDay={w.isDay} size={24} />
        <span>
          <span className="block font-semibold">{w.temp}°C</span>
          <span className="block text-[rgb(233_231_226/0.7)]">{w.label}</span>
        </span>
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

/** Kaleo Dock and the Island, at their real sizes, with live widgets. */
function KaleoDockReplica() {
  const { scene } = useScene();
  const widgets = scene.widgets.slice(0, 4);
  return (
    <>
      <div className="absolute inset-x-0 top-3 flex justify-center">
        <span className="demo-glass is-clear flex h-10 items-center px-4 text-[13px]" style={{ borderRadius: 16 }}>
          <IslandLive scene={scene.id} />
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center">
        <div className="demo-glass is-clear flex h-14 items-center gap-1 px-2" style={{ borderRadius: 16 }}>
          <span className="grid h-9 w-9 place-items-center">
            <StartGlyph size={24} />
          </span>
          <span className="grid h-9 w-9 place-items-center rounded-[12px] bg-[var(--chip)]">
            <Search24Regular style={{ width: 20, height: 20, color: "var(--ink)" }} />
          </span>
          <span className="grid h-9 w-9 place-items-center">
            <ExplorerGlyph size={30} />
          </span>
          <span className="grid h-9 w-9 place-items-center">
            <Settings48Color style={{ width: 30, height: 30 }} />
          </span>
          <span className="mx-1 h-6 w-px bg-[var(--ink-4)]" />
          {scene.apps.map((a) => (
            <span key={a} className="grid h-9 w-9 place-items-center">
              <AppIcon app={a} size={34} />
            </span>
          ))}
          <span className="mx-1 h-6 w-px bg-[var(--ink-4)]" />
          <span className="widget-strip flex h-11 items-stretch overflow-hidden rounded-[12px]">
            {widgets.map((id) => (
              <span key={id} className="widget-slot relative shrink-0" style={{ width: WIDGET_WIDTH[id] }}>
                <Widget id={id} scene={scene.id} />
              </span>
            ))}
          </span>
        </div>
      </div>
    </>
  );
}

function Strip({ scale, offset, width, children }: { scale: number; offset: number; width: number; children: React.ReactNode }) {
  const { scene } = useScene();
  return (
    <div
      className="absolute top-0 origin-top-left"
      style={{ width, height: H, left: offset, transform: `scale(${scale})`, background: wallpaperCss(scene) }}
    >
      {children}
    </div>
  );
}

export function BeforeAfter() {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(W);
  const [x, setX] = useState(50);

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
  const { reduced } = useScene();
  const swept = useRef(false);
  const grabbed = useRef(false);
  useEffect(() => {
    const el = box.current;
    if (!el || reduced || !("IntersectionObserver" in window)) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting || swept.current) return;
        swept.current = true;
        io.disconnect();
        const keys = [50, 12, 88, 50];
        const t0 = performance.now();
        const seg = 900;
        const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
        const step = (now: number) => {
          if (grabbed.current) return;
          const t = (now - t0) / seg;
          const i = Math.min(Math.floor(t), keys.length - 2);
          const f = Math.min(t - i, 1);
          setX(Math.round(keys[i] + (keys[i + 1] - keys[i]) * ease(f)));
          if (t < keys.length - 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [reduced]);

  // Real size when there's room; on narrow screens shrink a little and crop to the centre.
  const scale = Math.min(1, Math.max(width / W, MIN_SCALE));
  // The strip is at least 1280px wide and stretches to fill wider stages.
  const stripW = Math.max(W, width / scale);
  const offset = (width - stripW * scale) / 2;

  return (
    <section id="compare" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-16">
        <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]">Before and after.</h2>
        <p className="max-w-[36em] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
          The stock Windows 11 taskbar on the left, Kaleo Dock on the right, both at real size. Drag to compare. Close Kaleo Dock any time and the taskbar is back.
        </p>
      </div>

      <div ref={box} className="relative mt-8 select-none overflow-hidden rounded-[16px]" style={{ height: H * scale }}>
        <Strip scale={scale} offset={offset} width={stripW}>
          <Windows11Taskbar />
        </Strip>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${x}%)` }}>
          <Strip scale={scale} offset={offset} width={stripW}>
            <KaleoDockReplica />
          </Strip>
        </div>

        <span className="absolute left-3 top-3 hidden rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] sm:block">Windows 11</span>
        <span className="absolute right-3 top-3 hidden rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA] sm:block">Kaleo Dock</span>

        <div className="pointer-events-none absolute inset-y-0 w-px bg-[rgb(251_249_244/0.9)]" style={{ left: `${x}%` }}>
          <span className="absolute left-1/2 top-1/2 grid h-9 w-9 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[12px] bg-[#F4F1EA] text-[#1B1F1D] shadow-[0_4px_16px_rgb(0_0_0/0.3)]">
            <ArrowBidirectionalLeftRight16Regular />
          </span>
        </div>
        <input
          type="range"
          min={0}
          max={100}
          value={x}
          onChange={(e) => setX(Number(e.target.value))}
          onPointerDown={() => {
            swept.current = true;
            grabbed.current = true;
          }}
          aria-label="Compare the Windows 11 taskbar with Kaleo Dock"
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
