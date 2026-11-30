"use client";

import {
  ArrowBidirectionalLeftRight16Regular,
  Battery820Regular,
  ChevronUp16Regular,
  Search16Regular,
  Speaker216Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import { useState } from "react";
import { Widget } from "@/components/hero/widgets";
import { AppIcon, ExplorerGlyph, StartGlyph } from "@/components/icons";
import { wallpaperCss, type AppId } from "@/lib/scenes";
import { useNow, useScene } from "@/lib/state";

const APPS: AppId[] = ["chrome", "spotify", "discord", "steam", "vscode"];

/** A plain, stock-looking Windows taskbar, drawn for comparison. */
function Taskbar() {
  const now = useNow();
  return (
    <div className="absolute inset-x-0 bottom-0 flex h-[44px] items-center bg-[rgb(28_29_32/0.92)] px-2 text-[#E9E7E2] backdrop-blur-md md:h-[48px]">
      <div className="flex items-center gap-1">
        <span className="grid h-9 w-9 place-items-center rounded-[8px] hover:bg-[rgb(255_253_248/0.08)]">
          <StartGlyph size={20} />
        </span>
        <span className="grid h-9 w-9 place-items-center">
          <Search16Regular style={{ width: 18, height: 18 }} />
        </span>
        <span className="grid h-9 w-9 place-items-center">
          <ExplorerGlyph size={22} />
        </span>
        {APPS.map((a) => (
          <span key={a} className="grid h-9 w-9 place-items-center max-sm:[&:nth-child(n+6)]:hidden">
            <AppIcon app={a} size={22} onDark />
          </span>
        ))}
      </div>
      <div className="absolute right-2 hidden items-center gap-2.5 text-[11px] leading-[13px] sm:flex">
        <ChevronUp16Regular />
        <Wifi120Regular style={{ width: 16, height: 16 }} />
        <Speaker216Regular />
        <Battery820Regular style={{ width: 16, height: 16 }} />
        <span className="text-right tabular-nums">
          {now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "00:00"}
          <br />
          {now ? now.toLocaleDateString("en-GB") : ""}
        </span>
      </div>
    </div>
  );
}

/** Kaleo Dock and the Island, drawn small. */
function KaleoSide() {
  const { scene } = useScene();
  return (
    <>
      <div className="absolute inset-x-0 top-3 flex justify-center">
        <span className="demo-glass is-clear flex h-8 items-center gap-2 px-3 text-[12px] font-semibold text-[var(--ink)]" style={{ borderRadius: 12 }}>
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
          {scene.name} scene
        </span>
      </div>
      <div className="absolute inset-x-0 bottom-3 flex justify-center px-3">
        <div className="demo-glass is-clear flex h-[48px] items-center gap-1.5 px-2" style={{ borderRadius: 16 }}>
          <span className="grid h-8 w-8 place-items-center">
            <StartGlyph size={20} />
          </span>
          {scene.apps.slice(0, 4).map((a) => (
            <span key={a} className="grid h-8 w-8 place-items-center">
              <AppIcon app={a} size={26} />
            </span>
          ))}
          <span className="mx-1 hidden h-5 w-px bg-[var(--ink-4)] sm:block" />
          <span className="hidden h-[36px] items-stretch overflow-hidden rounded-[12px] bg-[var(--chip)] sm:flex">
            <span className="w-[124px]">
              <Widget id="weather" scene={scene.id} />
            </span>
            <span className="w-[92px] border-l border-[var(--ink-4)]">
              <Widget id="clock" scene={scene.id} />
            </span>
          </span>
        </div>
      </div>
    </>
  );
}

export function BeforeAfter() {
  const { scene } = useScene();
  // Starts a third of the way in: the taskbar is left-aligned, the dock is centred.
  const [x, setX] = useState(34);
  return (
    <section id="compare" className="scroll-mt-6 px-4 py-20 md:px-[max(24px,4vw)] md:py-28">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-end lg:gap-16">
        <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]">Before and after.</h2>
        <p className="max-w-[36em] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
          Drag to compare the stock taskbar with Kaleo Dock on the same desktop. Close Kaleo Dock any time and the taskbar on the left is back.
        </p>
      </div>

      <div className="relative mt-10 aspect-[4/3] select-none overflow-hidden rounded-[16px] sm:aspect-[16/9]" style={{ background: wallpaperCss(scene) }}>
        <Taskbar />
        <div className="absolute inset-0" style={{ clipPath: `inset(0 0 0 ${x}%)`, background: wallpaperCss(scene) }}>
          <KaleoSide />
        </div>

        <span className="absolute left-3 top-3 rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA]">Windows taskbar</span>
        <span className="absolute right-3 top-3 rounded-[8px] bg-[rgb(14_16_19/0.6)] px-2 py-1 text-[11.5px] font-semibold text-[#F4F1EA]">Kaleo Dock</span>

        <div className="pointer-events-none absolute inset-y-0 w-px bg-[rgb(251_249_244/0.85)]" style={{ left: `${x}%` }}>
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
          aria-label="Compare the Windows taskbar with Kaleo Dock"
          className="compare-range absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
    </section>
  );
}
