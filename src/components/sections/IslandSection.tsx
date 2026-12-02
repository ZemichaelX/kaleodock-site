"use client";

import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import { ArrowDownload16Filled, CalendarClock16Filled } from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AlbumArt, ProgressBar, Ring, Waveform, fmt, useMusic, usePomodoro } from "@/components/hero/widgets";
import { fps, series, sparkPath } from "@/lib/live";
import { wallpaperCss } from "@/lib/scenes";
import { useScene, useTick } from "@/lib/state";
import { AppIcon, StartGlyph } from "@/components/icons";

type StateId = "music" | "timer" | "download" | "meeting" | "charging" | "game";

/**
 * Each moment has two real Island shapes: the small pill it sits in most of
 * the time (40px tall) and the expanded card. Sizes are fixed per moment, so a
 * change never needs measuring text; the surface morphs between them with a
 * FLIP (transform only).
 */
const STATES: { id: StateId; label: string; line: string; pill: number; card: [number, number] }[] = [
  { id: "music", label: "Now playing", line: "The song, a waveform and how far in you are. Click it to pause.", pill: 214, card: [320, 76] },
  { id: "timer", label: "Focus timer", line: "Your timer counts down where you can see it, with notifications held.", pill: 140, card: [296, 76] },
  { id: "download", label: "Download", line: "Progress for downloads and game updates, without opening the launcher.", pill: 156, card: [330, 76] },
  { id: "meeting", label: "Next meeting", line: "A heads-up five minutes before, with Join right there.", pill: 210, card: [320, 84] },
  { id: "charging", label: "Charging", line: "Battery level the moment you plug in.", pill: 104, card: [264, 76] },
  { id: "game", label: "Game", line: "Frame rate, 1% lows and GPU temperature while you play.", pill: 170, card: [330, 76] },
];

const CYCLE_MS = 3200;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 32, mass: 0.9 };
const SNAP = { duration: 0 };

const STRONG = "font-semibold text-[var(--ink)] tabular-nums";
const SOFT = "text-[var(--ink-2)] tabular-nums";

function Sep() {
  return <span className="h-3.5 w-px shrink-0 bg-[var(--ink-4)]" aria-hidden />;
}

function Battery({ level, big = false }: { level: number; big?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-[2px]" aria-hidden>
      <span className={`relative rounded-[4px] border-[1.5px] border-[var(--ink-2)] p-[1.5px] ${big ? "h-[16px] w-[30px]" : "h-[13px] w-[24px]"}`}>
        <span className="battery-fill block h-full rounded-[2px] bg-[#3FD574]" style={{ width: `${level}%` }} />
      </span>
      <span className="h-[5px] w-[2px] rounded-[1px] bg-[var(--ink-2)]" />
    </span>
  );
}

/** One shared download: the pill, the card and the big preview all show the same number. */
function useDownload() {
  const tick = useTick();
  const pct = (tick * 3 + 64) % 101;
  return { pct, got: ((pct / 100) * 3.4).toFixed(1) };
}

function JoinChip() {
  return <span className="grid h-[22px] shrink-0 place-items-center rounded-[8px] bg-[var(--accent)] px-2.5 text-[11.5px] font-semibold text-[var(--accent-ink)]">Join</span>;
}

/* ---------- The pill: one row, 40px tall ---------- */

function Pill({ id }: { id: StateId }) {
  const tick = useTick();
  const m = useMusic();
  const p = usePomodoro();
  const d = useDownload();
  switch (id) {
    case "music":
      return (
        <>
          <AlbumArt track={m.index} size={22} radius={8} />
          <span className={`${STRONG} min-w-0 flex-1 truncate`}>{m.track.title}</span>
          <Waveform bars={7} height={13} playing={m.playing} />
        </>
      );
    case "timer":
      return (
        <>
          <Ring progress={p.progress} size={20} stroke={2.6} />
          <span className={STRONG}>{p.label}</span>
          <span className={SOFT}>{p.running ? "Focus" : "Paused"}</span>
        </>
      );
    case "download":
      return (
        <>
          <ArrowDownload16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} className="shrink-0" />
          <ProgressBar value={d.pct / 100} height={3} className="w-[52px] shrink-0" />
          <span className={`${STRONG} ml-auto`}>{d.pct}%</span>
        </>
      );
    case "meeting":
      return (
        <>
          <CalendarClock16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} className="shrink-0" />
          <span className={`${STRONG} min-w-0 flex-1 truncate`}>Design review</span>
          <JoinChip />
        </>
      );
    case "charging":
      return (
        <>
          <Battery level={82} />
          <span className={STRONG}>82%</span>
        </>
      );
    case "game": {
      const f = fps(tick);
      return (
        <>
          <span className={STRONG}>
            {f.fps} <span className="font-medium text-[var(--ink-2)]">FPS</span>
          </span>
          <Sep />
          <span className={SOFT}>GPU {f.gpu}°</span>
        </>
      );
    }
  }
}

/* ---------- The expanded card: what the Island shows when it opens ---------- */

function Card({ id }: { id: StateId }) {
  const tick = useTick();
  const m = useMusic();
  const p = usePomodoro();
  const d = useDownload();
  const row = "flex h-8 w-full items-center gap-2.5";
  switch (id) {
    case "music":
      return (
        <>
          <span className={row}>
            <AlbumArt track={m.index} size={32} radius={8} />
            <span className="min-w-0 flex-1 leading-[15px]">
              <span className={`${STRONG} block truncate text-[13px]`}>{m.track.title}</span>
              <span className={`${SOFT} block truncate text-[11.5px]`}>{m.track.artist}</span>
            </span>
            <Waveform bars={9} height={16} playing={m.playing} />
          </span>
          <span className="mt-2.5 flex w-full items-center gap-2 text-[10.5px]">
            <span className={SOFT}>{fmt(m.pos)}</span>
            <ProgressBar value={m.progress} height={3} className="flex-1" />
            <span className={SOFT}>{fmt(m.track.length)}</span>
          </span>
        </>
      );
    case "timer":
      return (
        <>
          <span className={row}>
            <Ring progress={p.progress} size={30} stroke={3} />
            <span className="leading-[14px]">
              <span className={`${SOFT} block text-[11px]`}>{p.running ? "Focus" : "Paused"}</span>
              <span className={`${STRONG} block font-display text-[17px] leading-[19px]`}>{p.label}</span>
            </span>
            <span className={`${SOFT} ml-auto text-[11.5px]`}>Session {p.session} of 4</span>
          </span>
          <span className={`${SOFT} mt-2.5 block text-[11.5px] leading-[14px]`}>Notifications held until your break</span>
        </>
      );
    case "download":
      return (
        <>
          <span className={row}>
            <ArrowDownload16Filled style={{ width: 18, height: 18, color: "var(--accent)" }} className="shrink-0" />
            <span className={`${STRONG} min-w-0 flex-1 truncate text-[13px]`}>Saltline update</span>
            <span className={`${SOFT} text-[11.5px]`}>{d.got} of 3.4 GB</span>
          </span>
          <span className="mt-2.5 flex w-full items-center gap-2.5">
            <ProgressBar value={d.pct / 100} height={3} className="flex-1" />
            <span className={`${STRONG} w-[30px] text-right text-[11.5px]`}>{d.pct}%</span>
          </span>
        </>
      );
    case "meeting":
      return (
        <>
          <span className={row}>
            <CalendarClock16Filled style={{ width: 18, height: 18, color: "var(--accent)" }} className="shrink-0" />
            <span className={`${STRONG} min-w-0 flex-1 truncate text-[13px]`}>Design review</span>
            <span className={`${SOFT} text-[11.5px]`}>in 5 min</span>
          </span>
          <span className="mt-1.5 flex w-full gap-2">
            <span className="flex-1 rounded-[8px] bg-[var(--accent)] py-1 text-center text-[12px] font-semibold text-[var(--accent-ink)]">Join</span>
            <span className="flex-1 rounded-[8px] bg-[var(--chip)] py-1 text-center text-[12px] font-semibold text-[var(--ink)]">Snooze</span>
          </span>
        </>
      );
    case "charging":
      return (
        <>
          <span className={row}>
            <Battery level={82} big />
            <span className={`${STRONG} text-[13px]`}>Charging</span>
            <span className={`${STRONG} ml-auto font-display text-[17px]`}>82%</span>
          </span>
          <span className={`${SOFT} mt-2.5 block text-[11.5px] leading-[14px]`}>Plugged in, about 40 min to full</span>
        </>
      );
    case "game": {
      const f = fps(tick);
      const path = sparkPath(series(tick, 0.62, 0.22, 9), 300, 14);
      return (
        <>
          <span className={`${row} whitespace-nowrap`}>
            <span className={`${STRONG} font-display text-[17px]`}>
              {f.fps} <span className="font-sans text-[12px] font-medium text-[var(--ink-2)]">FPS</span>
            </span>
            <Sep />
            <span className={`${SOFT} text-[12px]`}>1% low {f.low}</span>
            <Sep />
            <span className={`${SOFT} text-[12px]`}>GPU {f.gpu}°</span>
          </span>
          <svg viewBox="0 -1 300 16" preserveAspectRatio="none" className="mt-2 block h-[14px] w-full overflow-visible" aria-hidden>
            <path d={`${path} L300 14 L0 14 Z`} fill="var(--accent)" fillOpacity="0.16" />
            <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </>
      );
    }
  }
}

/**
 * An Island surface that morphs between sizes. The box takes its new size at
 * once; the surface inside FLIPs from the old size (transform only), anchored
 * at `origin`. Content sits on top and crossfades.
 */
function Morph({
  w,
  h,
  dep,
  className,
  origin,
  reduced,
  children,
}: {
  w: number;
  h: number;
  dep: number;
  className: string;
  origin: [number, number];
  reduced: boolean;
  children: ReactNode;
}) {
  return (
    <span className="relative block" style={{ width: w, height: h }}>
      <motion.span
        layout
        layoutDependency={dep}
        transition={reduced ? SNAP : SPRING}
        className={`absolute inset-0 block ${className}`}
        style={{ borderRadius: 16, originX: origin[0], originY: origin[1] }}
      />
      {children}
    </span>
  );
}

export function IslandSection() {
  const { scene, reduced } = useScene();
  const [i, setI] = useState(0);
  // A pick by hand holds the cycle for 10s; pointer or focus inside holds it too.
  const [held, setHeld] = useState(0);
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  const base = useId();
  const tabId = (n: number) => `${base}-tab-${n}`;
  const panelId = `${base}-panel`;

  const sectionRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { margin: "100px" });
  const cycling = !reduced && inView && !held && !hover && !focus;

  useEffect(() => {
    if (!held) return;
    const t = window.setTimeout(() => setHeld(0), 10000);
    return () => window.clearTimeout(t);
  }, [held]);

  // Moves on only while the section is on screen and the tab is visible.
  useEffect(() => {
    if (!cycling) return;
    const t = window.setInterval(() => {
      if (document.hidden) return;
      setI((n) => (n + 1) % STATES.length);
    }, CYCLE_MS);
    return () => window.clearInterval(t);
  }, [cycling]);

  const s = STATES[i];
  const pick = (n: number) => {
    setI(n);
    setHeld((h) => h + 1);
  };
  const onKey = (e: KeyboardEvent, n: number) => {
    const last = STATES.length - 1;
    const to =
      e.key === "ArrowDown" || e.key === "ArrowRight"
        ? (n + 1) % STATES.length
        : e.key === "ArrowUp" || e.key === "ArrowLeft"
          ? (n + last) % STATES.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? last
              : -1;
    if (to < 0) return;
    e.preventDefault();
    pick(to);
    (tabsRef.current?.children[to] as HTMLElement | undefined)?.focus();
  };

  return (
    <section id="island" ref={sectionRef} className={`${SECTION} !pb-8 md:!pb-10`}>
      <div
        className="moment-grid grid gap-x-14 gap-y-6 [grid-template-areas:'head'_'panel'_'tabs'] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'head_panel'_'tabs_panel']"
        onPointerEnter={(e) => e.pointerType === "mouse" && setHover(true)}
        onPointerLeave={() => setHover(false)}
        onFocus={() => setFocus(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocus(false);
        }}
      >
        <SectionHeader
          className="!mb-0 [grid-area:head]"
          title="One Island, many moments."
          sub={<>The Island floats at the top of your screen and changes shape for what&rsquo;s happening now.</>}
        />

        {/* The moments as small Islands, each in its real shape. The picked one opens up. */}
        <div ref={tabsRef} role="tablist" aria-label="Island moments" aria-orientation="vertical" className="moment-pills flex flex-col items-start gap-2.5 [grid-area:tabs] lg:pt-2">
          {STATES.map((x, n) => {
            const on = n === i;
            const [w, h] = on ? x.card : [x.pill, 40];
            return (
              <motion.button
                key={x.id}
                id={tabId(n)}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={panelId}
                aria-label={x.label}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(n)}
                onKeyDown={(e) => onKey(e, n)}
                layout="position"
                layoutDependency={i}
                transition={reduced ? SNAP : SPRING}
                className="moment-pill relative block max-w-full shrink-0 rounded-[16px] text-left text-[13px]"
              >
                <Morph w={w} h={h} dep={i} className="moment-surface" origin={[0, 0]} reduced={reduced}>
                  <motion.span
                    className="absolute left-0 top-0 flex h-10 items-center gap-2.5 whitespace-nowrap px-3.5"
                    style={{ width: x.pill }}
                    initial={false}
                    animate={{ opacity: on ? 0 : 1 }}
                    transition={reduced ? SNAP : { duration: on ? 0.1 : 0.25, delay: on ? 0 : 0.12 }}
                    aria-hidden
                  >
                    <Pill id={x.id} />
                  </motion.span>
                  <AnimatePresence initial={false}>
                    {on && (
                      <motion.span
                        key="card"
                        className="absolute left-0 top-0 flex flex-col px-3.5 pt-[10px]"
                        style={{ width: x.card[0], height: x.card[1] }}
                        initial={{ opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0, transition: reduced ? SNAP : { duration: 0.26, delay: 0.1 } }}
                        exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.1 } }}
                        aria-hidden
                      >
                        <Card id={x.id} />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </Morph>
              </motion.button>
            );
          })}
        </div>

        {/* The same moment, big, on a slice of desktop. */}
        <div id={panelId} role="tabpanel" aria-labelledby={tabId(i)} className="min-w-0 [grid-area:panel] lg:self-center">
          <div
            data-has-dock
            className="relative aspect-[4/3] max-h-[440px] w-full overflow-hidden rounded-[16px] sm:aspect-[16/10]"
            style={{ background: wallpaperCss(scene) }}
            aria-hidden
          >
            {/* The scene's own dock along the bottom, as on the desktop. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[5%] flex justify-center px-3">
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
            <div className="absolute inset-x-0 top-[11%] flex justify-center">
              <div className="origin-top scale-100 sm:scale-[1.3] lg:scale-[1.42] min-[100rem]:scale-[1.6]">
                <Morph w={s.card[0]} h={s.card[1]} dep={i} className="demo-glass is-clear" origin={[0.5, 0]} reduced={reduced}>
                  {/* Old and new content share the box, so the swap needs no measuring. */}
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={s.id}
                      className="absolute inset-0 flex flex-col px-3.5 pt-[10px] text-[13px]"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0, transition: reduced ? SNAP : { duration: 0.28, delay: 0.08 } }}
                      exit={{ opacity: 0, y: -4, transition: { duration: reduced ? 0 : 0.14 } }}
                    >
                      <Card id={s.id} />
                    </motion.span>
                  </AnimatePresence>
                </Morph>
              </div>
            </div>
          </div>

          {/* What the picked moment is, and time to the next one while it plays on its own. */}
          <div className="relative mt-3 grid min-h-[56px] pb-3">
            <AnimatePresence initial={false}>
              <motion.p
                key={s.id}
                className="max-w-[60ch] text-[15px] leading-[22px] text-[var(--page-ink-2)] [grid-area:1/1]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: reduced ? 0 : 0.25, delay: reduced ? 0 : 0.1 } }}
                exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.12 } }}
              >
                <span className="font-semibold text-[var(--page-ink)]">{s.label}.</span> {s.line}
              </motion.p>
            </AnimatePresence>
            <span className="absolute inset-x-0 bottom-0 block h-[2px] overflow-hidden rounded-[2px] bg-[var(--page-line)]" aria-hidden>
              {cycling && (
                <motion.span
                  key={i}
                  className="block h-full w-full origin-left bg-[var(--accent)]"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: CYCLE_MS / 1000, ease: "linear" }}
                />
              )}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
