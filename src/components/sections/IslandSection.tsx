"use client";

import { SECTION, SectionHeader } from "@/components/sections/SectionHeader";
import {
  ArrowDownload16Filled,
  ArrowDownload20Regular,
  BatteryCharge20Regular,
  CalendarClock16Filled,
  CalendarClock20Regular,
  Games16Filled,
  Games20Regular,
  MusicNote220Regular,
  Timer20Regular,
} from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useId, useRef, useState, type ComponentType, type KeyboardEvent, type ReactNode } from "react";
import { IslandArt, Lead, PILL_PAD_L, PILL_PAD_R } from "@/components/hero/Island";
import { ProgressBar, Ring, Waveform, useMusic, usePomodoro } from "@/components/hero/widgets";
import { useUserControl } from "@/lib/autoTour";
import { fps } from "@/lib/live";
import { wallpaperCss } from "@/lib/scenes";
import { sectionInk, sectionScene } from "@/lib/sectionWalls";
import { useScene, useTick } from "@/lib/state";
import { AppIcon, StartGlyph } from "@/components/icons";

type StateId = "music" | "timer" | "download" | "meeting" | "charging" | "game";

/**
 * The moments the Island shows. `pill` is the width of its real 40px pill, so a
 * change never needs measuring text; the pill morphs between widths with a FLIP
 * (transform only). `pad` is its left and right padding: the lead (art or a
 * glyph in the 22px lead slot) sits as far in from the left as from the top and
 * bottom (9px), and the last item ends as far in as its own height leaves above
 * and below it (a 22px chip 9px, a waveform 13px, text 14px). Each width is the
 * row's natural width plus `pad`, measured in Funnel Sans; the last item is
 * pushed to the right edge, so the right inset holds even if a glyph renders a
 * hair narrower.
 */
const STATES: { id: StateId; label: string; line: string; pill: number; pad: [number, number]; icon: ComponentType<{ className?: string }> }[] = [
  { id: "music", label: "Now playing", line: "The song and a waveform. Click it to pause.", pill: 188, pad: [PILL_PAD_L, 13], icon: MusicNote220Regular },
  { id: "timer", label: "Focus timer", line: "A countdown you can see, with notifications held.", pill: 132, pad: [PILL_PAD_L, PILL_PAD_R], icon: Timer20Regular },
  { id: "download", label: "Download", line: "Downloads and game updates, launcher closed.", pill: 146, pad: [PILL_PAD_L, PILL_PAD_R], icon: ArrowDownload20Regular },
  { id: "meeting", label: "Next meeting", line: "A heads-up five minutes before, with Join.", pill: 184, pad: [PILL_PAD_L, PILL_PAD_L], icon: CalendarClock20Regular },
  // The battery is 14px tall: 13px in on every side.
  { id: "charging", label: "Charging", line: "Battery level the moment you plug in.", pill: 92, pad: [13, PILL_PAD_R], icon: BatteryCharge20Regular },
  { id: "game", label: "Game", line: "Frame rate and GPU temperature while you play.", pill: 172, pad: [PILL_PAD_L, PILL_PAD_R], icon: Games20Regular },
];

/** Seconds each moment stays before the next, while the section plays on its own. */
const CYCLE_S = 4;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 32, mass: 0.9 };
const SNAP = { duration: 0 };

const STRONG = "font-semibold text-[var(--ink)] tabular-nums";
const SOFT = "text-[var(--ink-2)] tabular-nums";

function Sep() {
  return <span className="h-3.5 w-px shrink-0 bg-[var(--ink-4)]" aria-hidden />;
}

function Battery({ level, big = false }: { level: number; big?: boolean }) {
  return (
    <span className="flex shrink-0 items-center gap-[2px]" data-lead aria-hidden>
      <span className={`relative rounded-[4px] border-[1.5px] border-[var(--ink-2)] p-[1.5px] ${big ? "h-[16px] w-[30px]" : "h-[14px] w-[26px]"}`}>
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
          <span className="flex min-w-0 flex-1 items-center">
            <IslandArt track={m.index} />
            <span className={`${STRONG} min-w-0 truncate`}>{m.track.title}</span>
          </span>
          <Waveform bars={7} height={13} playing={m.playing} className="shrink-0" />
        </>
      );
    case "timer":
      return (
        <>
          <Lead>
            <Ring progress={p.progress} size={20} stroke={2.6} />
          </Lead>
          <span className={STRONG}>{p.label}</span>
          <span className={`${SOFT} ml-auto`}>{p.running ? "Focus" : "Paused"}</span>
        </>
      );
    case "download":
      return (
        <>
          <Lead>
            <ArrowDownload16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          </Lead>
          <ProgressBar value={d.pct / 100} height={3} className="w-[52px] shrink-0" />
          {/* Three digits' room, so the bar never moves. */}
          <span className={`${STRONG} ml-auto min-w-[4ch] text-right`}>{d.pct}%</span>
        </>
      );
    case "meeting":
      return (
        <>
          <Lead>
            <CalendarClock16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          </Lead>
          <span className={`${STRONG} min-w-0 flex-1 truncate`}>Design review</span>
          <JoinChip />
        </>
      );
    case "charging":
      return (
        <>
          <Battery level={82} />
          <span className={`${STRONG} ml-auto`}>82%</span>
        </>
      );
    case "game": {
      const f = fps(tick);
      return (
        <>
          <Lead>
            <Games16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          </Lead>
          <span className={STRONG}>
            {f.fps} <span className="font-medium text-[var(--ink-2)]">FPS</span>
          </span>
          <Sep />
          <span className={`${SOFT} ml-auto`}>GPU {f.gpu}°</span>
        </>
      );
    }
  }
}

/**
 * An Island surface that morphs between widths. The box takes its new size at
 * once; the surface inside FLIPs from the old size (transform only), anchored
 * at its top centre. Content sits on top and crossfades.
 */
function Morph({ w, dep, reduced, children }: { w: number; dep: number; reduced: boolean; children: ReactNode }) {
  return (
    <span className="relative block h-10" style={{ width: w }}>
      <motion.span
        layout
        layoutDependency={dep}
        transition={reduced ? SNAP : SPRING}
        className="demo-glass is-clear absolute inset-0 block"
        style={{ borderRadius: 16, originX: 0.5, originY: 0 }}
      />
      {children}
    </span>
  );
}

/**
 * The active row's progress line. While the section plays on its own it fills
 * over CYCLE_S as a CSS animation, and its end moves to the next moment, so
 * there is no timer at all: off screen the animation pauses with the section
 * (section[data-off]) and in a hidden tab it does not run. Held, it sits full.
 */
function RowLine({ playing, onDone }: { playing: boolean; onDone: () => void }) {
  return (
    <span className="moment-line" aria-hidden>
      <span
        className={playing ? "is-playing" : ""}
        style={playing ? { animationDuration: `${CYCLE_S}s` } : undefined}
        onAnimationEnd={playing ? onDone : undefined}
      />
    </span>
  );
}

export function IslandSection() {
  const { scene, ink, reduced } = useScene();
  // Its own Scene wallpaper (Night) while no Scene is on, so the hero's landscape doesn't repeat.
  const wall = sectionScene(scene, "island");
  const wallInk = sectionInk(scene, "island", ink);
  const [i, setI] = useState(0);
  const base = useId();
  const tabId = (n: number) => `${base}-tab-${n}`;
  const panelId = `${base}-panel`;

  const sectionRef = useRef<HTMLElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const inView = useInView(sectionRef, { margin: "100px" });
  // Any pointer, touch or key input in the section hands control over; 6s idle hands it back.
  const held = useUserControl(sectionRef, { enabled: !reduced });
  // When it plays again the line remounts (its key), so it starts from a clean, empty line.
  const playing = !reduced && inView && !held;

  const s = STATES[i];
  const pick = (n: number) => setI(n);
  const next = () => setI((n) => (n + 1) % STATES.length);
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
    <section id="island" ref={sectionRef} className={SECTION}>
      <SectionHeader title="One Island, many moments." sub={<>The Island floats at the top of your screen and changes shape for what&rsquo;s happening now. Pick a moment to see it.</>} />

      {/* One row: the list of moments and the desktop share their top and bottom edges. */}
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-12 lg:gap-6">
        {/* The desktop: the Island as its real pill at the top, the dock at the bottom. */}
        <div id={panelId} role="tabpanel" aria-labelledby={tabId(i)} className="min-w-0 lg:col-span-7 lg:col-start-6 lg:row-start-1 lg:self-stretch">
          <div
            data-has-dock
            data-wall-ink={wallInk}
            className="sec-wall relative aspect-[16/10] w-full overflow-hidden rounded-[16px] lg:h-full"
            style={{ background: wallpaperCss(wall) }}
            aria-hidden
          >
            <div className="absolute inset-x-0 top-[7%] flex justify-center">
              <div className="origin-top scale-[1.15] sm:scale-[1.35] lg:scale-[1.4] min-[100rem]:scale-[1.6]">
                <Morph w={s.pill} dep={i} reduced={reduced}>
                  {/* Old and new content share the box, so the swap needs no measuring. */}
                  <AnimatePresence initial={false}>
                    <motion.span
                      key={s.id}
                      className="absolute inset-0 flex items-center gap-2.5 whitespace-nowrap text-[13px]"
                      style={{ paddingLeft: s.pad[0], paddingRight: s.pad[1] }}
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0, transition: reduced ? SNAP : { duration: 0.28, delay: 0.08 } }}
                      exit={{ opacity: 0, y: -4, transition: { duration: reduced ? 0 : 0.14 } }}
                    >
                      <Pill id={s.id} />
                    </motion.span>
                  </AnimatePresence>
                </Morph>
              </div>
            </div>
            {/* The scene's own dock along the bottom, as on the desktop. */}
            <div className="pointer-events-none absolute inset-x-0 bottom-[5%] flex justify-center px-3">
              <span data-own-dock className="demo-glass is-clear flex h-12 items-center gap-1 px-2 sm:h-14 sm:gap-1.5" style={{ borderRadius: 16 }}>
                <span className="grid h-8 w-8 place-items-center sm:h-10 sm:w-10">
                  <StartGlyph size={22} />
                </span>
                <span className="mx-0.5 h-6 w-px bg-[var(--ink-4)]" />
                {scene.apps.map((a) => (
                  <span key={a} className="grid h-8 w-8 place-items-center sm:h-10 sm:w-10">
                    <AppIcon app={a} size={30} onDark={wallInk ? wallInk === "light" : undefined} />
                  </span>
                ))}
              </span>
            </div>
          </div>
        </div>

        {/* The moments: equal rows, the picked one highlighted with its progress line. */}
        <div
          ref={tabsRef}
          role="tablist"
          aria-label="Island moments"
          aria-orientation="vertical"
          className="flex flex-col gap-1 lg:col-span-5 lg:col-start-1 lg:row-start-1"
        >
          {STATES.map((x, n) => {
            const on = n === i;
            const Icon = x.icon;
            return (
              <button
                key={x.id}
                id={tabId(n)}
                type="button"
                role="tab"
                aria-selected={on}
                aria-controls={panelId}
                tabIndex={on ? 0 : -1}
                onClick={() => pick(n)}
                onKeyDown={(e) => onKey(e, n)}
                className="moment-row relative flex min-h-[56px] flex-1 items-center gap-3 overflow-hidden rounded-[12px] px-4 py-2 text-left"
              >
                <span className="moment-icon grid h-9 w-9 shrink-0 place-items-center rounded-[8px]" aria-hidden>
                  <Icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold leading-[20px] text-[var(--page-ink)]">{x.label}</span>
                  <span className="block text-[13.5px] sm:truncate leading-[19px] text-[var(--page-ink-2)]">{x.line}</span>
                </span>
                {on && <RowLine key={`${i}-${playing}`} playing={playing} onDone={next} />}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/**
 * "Useful every day" (round 10): the Island as a compact bento tile. A strip of
 * the section's wallpaper with the real 40px pill morphing between moments, and
 * the moments as a 2 x 3 grid of buttons under it. It plays through the moments
 * on its own while in view; any input hands it over, 6s idle hands it back.
 */
export function IslandMomentsTile({ className = "" }: { className?: string }) {
  const { scene, ink, reduced } = useScene();
  const wall = sectionScene(scene, "island");
  const wallInk = sectionInk(scene, "island", ink);
  const [i, setI] = useState(0);
  const base = useId();
  const tileRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const inView = useInView(tileRef, { margin: "100px" });
  const held = useUserControl(tileRef, { enabled: !reduced });
  const playing = !reduced && inView && !held;
  const s = STATES[i];
  const next = () => setI((n) => (n + 1) % STATES.length);
  const onKey = (e: KeyboardEvent, n: number) => {
    const last = STATES.length - 1;
    const to = e.key === "ArrowRight" || e.key === "ArrowDown" ? (n + 1) % STATES.length : e.key === "ArrowLeft" || e.key === "ArrowUp" ? (n + last) % STATES.length : e.key === "Home" ? 0 : e.key === "End" ? last : -1;
    if (to < 0) return;
    e.preventDefault();
    setI(to);
    (tabsRef.current?.children[to] as HTMLElement | undefined)?.focus();
  };
  return (
    <div ref={tileRef} className="flex min-w-0 flex-1 flex-col gap-3">
      <div
        id={`${base}-panel`}
        role="tabpanel"
        aria-labelledby={`${base}-tab-${i}`}
        data-wall-ink={wallInk}
        className={`sec-wall relative grid h-[148px] place-items-center overflow-hidden rounded-[12px] ${className}`}
        style={{ background: wallpaperCss(wall) }}
      >
        <div className="origin-center scale-[1.15] sm:scale-[1.25]">
          <Morph w={s.pill} dep={i} reduced={reduced}>
            <AnimatePresence initial={false}>
              <motion.span
                key={s.id}
                className="absolute inset-0 flex items-center gap-2.5 whitespace-nowrap text-[13px]"
                style={{ paddingLeft: s.pad[0], paddingRight: s.pad[1] }}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0, transition: reduced ? SNAP : { duration: 0.28, delay: 0.08 } }}
                exit={{ opacity: 0, y: -4, transition: { duration: reduced ? 0 : 0.14 } }}
              >
                <Pill id={s.id} />
              </motion.span>
            </AnimatePresence>
          </Morph>
        </div>
      </div>
      <div ref={tabsRef} role="tablist" aria-label="Island moments" className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
        {STATES.map((x, n) => {
          const on = n === i;
          const Icon = x.icon;
          return (
            <button
              key={x.id}
              id={`${base}-tab-${n}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`${base}-panel`}
              tabIndex={on ? 0 : -1}
              title={x.line}
              onClick={() => setI(n)}
              onKeyDown={(e) => onKey(e, n)}
              className="moment-row relative flex h-11 items-center gap-2 overflow-hidden rounded-[10px] px-2.5 text-left"
            >
              <span className="moment-icon grid h-7 w-7 shrink-0 place-items-center rounded-[7px]" aria-hidden>
                <Icon className="h-4 w-4" />
              </span>
              <span className="min-w-0 truncate text-[13.5px] font-semibold text-[var(--page-ink)]">{x.label}</span>
              {on && <RowLine key={`${i}-${playing}`} playing={playing} onDone={next} />}
            </button>
          );
        })}
      </div>
      <p className="min-h-[21px] text-[14px] leading-[21px] text-[var(--page-ink-2)]" aria-live="polite">
        {s.line}
      </p>
    </div>
  );
}
