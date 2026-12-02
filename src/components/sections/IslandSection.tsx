"use client";

import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { ArrowDownload16Filled, ArrowDownload16Regular, BatteryCharge20Regular, CalendarClock16Filled, CalendarClock16Regular, Games16Regular, MusicNote216Regular, Timer16Regular } from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AlbumArt, ProgressBar, Ring, Waveform, useMusic, usePomodoro } from "@/components/hero/widgets";
import { fps } from "@/lib/live";
import { wallpaperCss } from "@/lib/scenes";
import { useScene, useTick } from "@/lib/state";
import { AppIcon, StartGlyph } from "@/components/icons";

type StateId = "music" | "timer" | "download" | "meeting" | "charging" | "game";

const STATES: { id: StateId; label: string; line: string; w: number; h: number }[] = [
  { id: "music", label: "Now playing", line: "Song, artist and a waveform. Click to pause.", w: 312, h: 44 },
  { id: "timer", label: "Timer", line: "Your focus timer counts down where you can see it.", w: 236, h: 44 },
  { id: "download", label: "Download", line: "Progress for downloads and game updates.", w: 330, h: 44 },
  { id: "meeting", label: "Next meeting", line: "A heads-up five minutes before, with Join.", w: 320, h: 84 },
  { id: "charging", label: "Charging", line: "Battery level the moment you plug in.", w: 214, h: 44 },
  { id: "game", label: "Game", line: "Frame rate, 1% lows and GPU temperature.", w: 316, h: 44 },
];

const ICONS: Record<StateId, ReactNode> = {
  music: <MusicNote216Regular />,
  timer: <Timer16Regular />,
  download: <ArrowDownload16Regular />,
  meeting: <CalendarClock16Regular />,
  charging: <BatteryCharge20Regular />,
  game: <Games16Regular />,
};

const CYCLE_MS = 2800;

const STRONG = "font-semibold text-[var(--ink)] tabular-nums";
const SOFT = "text-[var(--ink-2)] tabular-nums";

function Battery({ level }: { level: number }) {
  return (
    <span className="flex items-center gap-[2px]" aria-hidden>
      <span className="relative h-[13px] w-[24px] rounded-[4px] border-[1.5px] border-[var(--ink-2)] p-[1.5px]">
        <span className="battery-fill block h-full rounded-[2px] bg-[#3FD574]" style={{ width: `${level}%` }} />
      </span>
      <span className="h-[5px] w-[2px] rounded-[1px] bg-[var(--ink-2)]" />
    </span>
  );
}

function Content({ id }: { id: StateId }) {
  const tick = useTick();
  const m = useMusic();
  const p = usePomodoro();
  switch (id) {
    case "music":
      return (
        <span className="flex w-full items-center gap-2.5">
          <AlbumArt track={m.index} size={26} radius={8} />
          <span className="min-w-0 flex-1">
            <span className={`${STRONG} block truncate text-[13px] leading-[15px]`}>{m.track.title}</span>
            <ProgressBar value={m.progress} height={2} className="mt-1" />
          </span>
          <Waveform bars={8} height={14} playing={m.playing} />
        </span>
      );
    case "timer":
      return (
        <span className="flex items-center gap-2.5">
          <Ring progress={p.progress} size={22} stroke={2.6} />
          <span className={STRONG}>
            {p.running ? "Focus" : "Paused"} {p.label}
          </span>
        </span>
      );
    case "download": {
      const pct = (tick * 7) % 101;
      return (
        <span className="flex w-full items-center gap-2.5">
          <ArrowDownload16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          <span className="min-w-0 flex-1">
            <span className="flex justify-between text-[12.5px] leading-[15px]">
              <span className={STRONG}>Saltline update</span>
              <span className={SOFT}>{pct}%</span>
            </span>
            <ProgressBar value={pct / 100} height={2} className="mt-1" />
          </span>
        </span>
      );
    }
    case "meeting":
      return (
        <span className="flex w-full flex-col gap-2.5">
          <span className="flex items-center gap-2.5">
            <CalendarClock16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
            <span className={STRONG}>Design review</span>
            <span className={`${SOFT} ml-auto`}>in 5 min</span>
          </span>
          <span className="flex gap-2">
            <span className="flex-1 rounded-[8px] bg-[var(--accent)] py-1 text-center text-[12px] font-semibold text-[var(--accent-ink)]">Join</span>
            <span className="flex-1 rounded-[8px] bg-[var(--chip)] py-1 text-center text-[12px] font-semibold text-[var(--ink)]">Snooze</span>
          </span>
        </span>
      );
    case "charging":
      return (
        <span className="flex items-center gap-2.5">
          <Battery level={82} />
          <span className={STRONG}>Charging</span>
          <span className={SOFT}>82%</span>
        </span>
      );
    case "game": {
      const f = fps(tick);
      return (
        <span className="flex items-center gap-2.5 whitespace-nowrap">
          <span className={STRONG}>
            {f.fps} <span className="font-medium text-[var(--ink-2)]">FPS</span>
          </span>
          <span className="h-3.5 w-px bg-[var(--ink-4)]" />
          <span className={SOFT}>1% low {f.low}</span>
          <span className="h-3.5 w-px bg-[var(--ink-4)]" />
          <span className={SOFT}>GPU {f.gpu}°</span>
        </span>
      );
    }
  }
}

export function IslandSection() {
  const { scene, reduced } = useScene();
  const [i, setI] = useState(0);
  // A pick by hand holds the cycle for 10s.
  const [held, setHeld] = useState(0);

  // Cycle the moments only while the section is on screen and the tab is visible.
  const sectionRef = useRef<HTMLElement>(null);
  const inView = useInView(sectionRef, { margin: "100px" });
  useEffect(() => {
    if (reduced || !inView) return;
    if (held) {
      const t = window.setTimeout(() => setHeld(0), 10000);
      return () => window.clearTimeout(t);
    }
    const t = window.setInterval(() => {
      if (document.hidden) return;
      setI((n) => (n + 1) % STATES.length);
    }, CYCLE_MS);
    return () => window.clearInterval(t);
  }, [reduced, inView, held]);

  const s = STATES[i];
  const pick = (n: number) => {
    setI(n);
    setHeld((h) => h + 1);
  };
  return (
    <section id="island" ref={sectionRef} className={SECTION}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-14">
        <div className="min-w-0">
          <SectionHeader
            className="!mb-6"
            title="One Island, many moments."
            sub={<>The Island floats at the top of your screen and changes shape for what&rsquo;s happening now.</>}
          />
          {/* The moments as selectable rows. */}
          <div role="tablist" aria-label="Island moments" aria-orientation="vertical" className="island-rows divide-y divide-[var(--page-line)] border-y border-[var(--page-line)]">
            {STATES.map((x, n) => {
              const on = n === i;
              return (
                <button
                  key={x.id}
                  type="button"
                  role="tab"
                  aria-selected={on}
                  onClick={() => pick(n)}
                  onKeyDown={(e) => {
                    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                      e.preventDefault();
                      const to = (n + (e.key === "ArrowDown" ? 1 : STATES.length - 1)) % STATES.length;
                      pick(to);
                      (e.currentTarget.parentElement?.children[to] as HTMLElement | undefined)?.focus();
                    }
                  }}
                  tabIndex={on ? 0 : -1}
                  className={`island-row relative flex w-full items-center gap-3.5 overflow-hidden px-3 py-3 text-left transition-colors ${on ? "is-on" : ""}`}
                >
                  <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-[8px] [&>svg]:h-4 [&>svg]:w-4 ${on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[color-mix(in_srgb,var(--page-ink)_7%,transparent)] text-[var(--page-ink-2)]"}`}>
                    {ICONS[x.id]}
                  </span>
                  <span className="min-w-0">
                    <span className="block text-[15px] font-semibold text-[var(--page-ink)]">{x.label}</span>
                    <span className="block truncate text-[13px] text-[var(--page-ink-2)]">{x.line}</span>
                  </span>
                  {/* Time to the next moment, while it plays on its own. */}
                  {on && !reduced && !held && inView && (
                    <motion.span
                      key={i}
                      className="absolute bottom-0 left-0 h-[2px] w-full origin-left bg-[var(--accent)]"
                      initial={{ scaleX: 0 }}
                      animate={{ scaleX: 1 }}
                      transition={{ duration: CYCLE_MS / 1000, ease: "linear" }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* The live Island, big, on a slice of desktop. */}
        <div data-has-dock className="relative order-first aspect-[4/3] max-h-[460px] w-full overflow-hidden rounded-[16px] lg:order-none" style={{ background: wallpaperCss(scene) }}>
          {/* The scene's own dock along the bottom, as on the desktop. */}
          <div className="pointer-events-none absolute inset-x-0 bottom-[5%] flex justify-center px-3" aria-hidden>
            <span data-own-dock className="demo-glass is-clear flex h-12 items-center gap-1 px-2 sm:h-14 sm:gap-1.5" style={{ borderRadius: 16 }}>
              <span className="grid h-8 w-8 place-items-center sm:h-10 sm:w-10">
                <StartGlyph size={22} />
              </span>
              <span className="mx-0.5 h-6 w-px bg-[var(--ink-4)]" />
              {scene.apps.map((a) => (
                <span key={a} className="grid h-8 w-8 place-items-center sm:h-10 sm:w-10">
                  <AppIcon app={a} size={30} />
                </span>
              ))}
            </span>
          </div>
          <div className="absolute inset-x-0 top-[12%] flex justify-center px-3">
            <div className="origin-top scale-[1.15] sm:scale-[1.45] lg:scale-[1.6]">
              <motion.div
                className="demo-glass is-clear grid items-center overflow-hidden px-3.5 text-[13px]"
                initial={false}
                animate={{ width: s.w, height: s.h }}
                transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
                style={{ borderRadius: 16, maxWidth: "calc(100vw - 48px)" }}
              >
                {/* Old and new content share one grid cell, so the swap needs no measuring. */}
                <AnimatePresence initial={false}>
                  <motion.span
                    key={s.id}
                    className="flex w-full [grid-area:1/1]"
                    initial={{ opacity: 0, y: 6, filter: "blur(3px)" }}
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={{ opacity: 0, y: -6, filter: "blur(3px)" }}
                    transition={{ duration: reduced ? 0 : 0.28 }}
                  >
                    <Content id={s.id} />
                  </motion.span>
                </AnimatePresence>
              </motion.div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
