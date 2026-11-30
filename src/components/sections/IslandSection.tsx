"use client";

import { ArrowDownload16Filled, CalendarClock16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { AlbumArt, ProgressBar, Ring, Waveform, useMusic, usePomodoro } from "@/components/hero/widgets";
import { fps } from "@/lib/live";
import { wallpaperCss } from "@/lib/scenes";
import { useScene, useTick } from "@/lib/state";

type StateId = "music" | "timer" | "download" | "meeting" | "charging" | "game";

const STATES: { id: StateId; label: string; w: number; h: number }[] = [
  { id: "music", label: "Now playing", w: 312, h: 44 },
  { id: "timer", label: "Timer", w: 236, h: 44 },
  { id: "download", label: "Download", w: 330, h: 44 },
  { id: "meeting", label: "Next meeting", w: 320, h: 84 },
  { id: "charging", label: "Charging", w: 214, h: 44 },
  { id: "game", label: "Game", w: 316, h: 44 },
];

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
  const pausedUntil = useRef(0);

  useEffect(() => {
    if (reduced) return;
    const t = window.setInterval(() => {
      if (Date.now() < pausedUntil.current) return;
      setI((n) => (n + 1) % STATES.length);
    }, 2800);
    return () => window.clearInterval(t);
  }, [reduced]);

  const s = STATES[i];
  return (
    <section id="island" className="scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12">
      <div className="grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-center lg:gap-16">
        <div>
          <h2 className="font-display text-[34px] font-medium leading-[1.05] tracking-[-0.025em] text-[var(--page-ink)] md:text-[48px]">One Island, many moments.</h2>
          <p className="mt-4 max-w-[30em] text-[16px] leading-[25px] text-[var(--page-ink-2)]">
            The Island floats at the top of your screen and changes shape for what&rsquo;s happening now: a song, a timer, a download, your next meeting, charging, your frame rate.
          </p>
          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Island moments">
            {STATES.map((x, n) => (
              <button
                key={x.id}
                type="button"
                role="tab"
                aria-selected={n === i}
                onClick={() => {
                  setI(n);
                  pausedUntil.current = Date.now() + 10000;
                }}
                className={`h-8 rounded-[8px] px-3 text-[13px] font-semibold transition-colors ${
                  n === i ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "btn-page-ghost"
                }`}
              >
                {x.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cropped tight around the Island, shown larger than life on desktop. */}
        <div className="relative h-[180px] overflow-hidden rounded-[16px] md:h-[200px]" style={{ background: wallpaperCss(scene) }}>
          <div className="absolute inset-0 flex origin-center items-center justify-center px-3 md:scale-[1.35]">
            <motion.div
              className="demo-glass is-clear flex items-center overflow-hidden px-3.5 text-[13px]"
              initial={false}
              animate={{ width: s.w, height: s.h }}
              transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 26 }}
              style={{ borderRadius: 16, maxWidth: "100%" }}
            >
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={s.id}
                  className="flex w-full"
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
    </section>
  );
}
