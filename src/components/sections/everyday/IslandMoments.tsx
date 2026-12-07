"use client";

import {
  AlertOff16Filled,
  AlertOff20Regular,
  CheckmarkCircle20Regular,
  MusicNote220Regular,
  Open20Regular,
  PlugConnected16Filled,
  PlugConnected20Regular,
  Timer20Regular,
} from "@fluentui/react-icons";
import { AnimatePresence, motion, useInView } from "framer-motion";
import { useId, useRef, useState, type ComponentType, type KeyboardEvent, type ReactNode } from "react";
import { IslandArt, Lead, PILL_PAD_L, PILL_PAD_R } from "@/components/hero/Island";
import { AppIcon } from "@/components/icons";
import { Ring, Waveform, useMusic, usePomodoro } from "@/components/hero/widgets";
import { useUserControl } from "@/lib/autoTour";
import { wallpaperCss } from "@/lib/scenes";
import { sectionInk, sectionScene } from "@/lib/sectionWalls";
import { useScene } from "@/lib/state";
import { wallLift } from "@/lib/wallLuma";

type StateId = "music" | "timer" | "charging" | "done" | "dnd" | "launched";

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
  // Round 13 (owner, v1): the Island at launch shows now playing, the timer, charging, the app
  // launched toast and Do Not Disturb. Download became Charging, Next meeting became Timer done,
  // and the old battery Charging became Do Not Disturb, so no moment shows twice.
  { id: "charging", label: "Charging", line: "Battery level the moment you plug in.", pill: 146, pad: [PILL_PAD_L, PILL_PAD_R], icon: PlugConnected20Regular },
  { id: "done", label: "Timer done", line: "A quiet nudge when your focus timer ends.", pill: 174, pad: [PILL_PAD_L, PILL_PAD_R], icon: CheckmarkCircle20Regular },
  { id: "dnd", label: "Do Not Disturb", line: "Alerts wait while you work. They're there when you're done.", pill: 234, pad: [PILL_PAD_L, PILL_PAD_R], icon: AlertOff20Regular },
  // Round 13 (v1 truth): the app launched toast, in place of Game's frame rate (now a dock widget).
  { id: "launched", label: "App launched", line: "A quick note when an app opens, then it gets out of the way.", pill: 172, pad: [PILL_PAD_L, PILL_PAD_R], icon: Open20Regular },
];

/** Seconds each moment stays before the next, while the section plays on its own. */
const CYCLE_S = 4;
const SPRING = { type: "spring" as const, stiffness: 320, damping: 32, mass: 0.9 };
const SNAP = { duration: 0 };

const STRONG = "font-semibold text-[var(--ink)] tabular-nums";
// Secondary text in full ink, a lighter weight than the primary: the pill sits on the section's
// own (sometimes dark, busy) wallpaper and holds AA there (90% ink measured 4.0 on Game and Stream).
const SOFT = "font-medium text-[var(--ink)] tabular-nums";

/* ---------- The pill: one row, 40px tall ---------- */

function Pill({ id }: { id: StateId }) {
  const m = useMusic();
  const p = usePomodoro();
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
    case "charging":
      return (
        <>
          <Lead>
            <PlugConnected16Filled style={{ width: 16, height: 16, color: "#3FD574" }} />
          </Lead>
          <span className={STRONG}>Charging</span>
          <span className={`${SOFT} ml-auto`}>82%</span>
        </>
      );
    case "done":
      return (
        <>
          <Lead>
            <Ring progress={1} size={20} stroke={2.6} />
          </Lead>
          <span className={STRONG}>Timer done</span>
          <span className={`${SOFT} ml-auto`}>25 min</span>
        </>
      );
    case "dnd":
      return (
        <>
          <Lead>
            <AlertOff16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          </Lead>
          <span className={STRONG}>Do Not Disturb on</span>
          <span className={`${SOFT} ml-auto`}>alerts held</span>
        </>
      );
    case "launched":
      return (
        <>
          <Lead>
            <AppIcon app="discord" size={22} />
          </Lead>
          <span className={`${STRONG} min-w-0 truncate`}>Discord</span>
          <span className={`${SOFT} ml-auto`}>Launched</span>
        </>
      );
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
        style={{ background: wallpaperCss(wall), ...wallLift(wall.id) }}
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
      {/* The moments: one segmented control, six equal cells (3 x 2, phones 2 x 3), the same active state as the page's other segmented controls. */}
      <div ref={tabsRef} role="tablist" aria-label="Island moments" className="page-seg grid grid-cols-2 gap-1 rounded-[14px] p-1 sm:grid-cols-3">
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
              className={`page-seg-btn relative flex h-10 min-w-0 items-center gap-2 overflow-hidden rounded-[10px] px-3 text-left ${on ? "is-on" : ""}`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="min-w-0 truncate text-[13.5px] font-semibold">{x.label}</span>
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
