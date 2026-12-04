"use client";

import { AnimatePresence, motion } from "framer-motion";
import { Branch16Regular, Games16Filled, WeatherMoon24Filled } from "@fluentui/react-icons";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useGlass } from "@/components/glass";
import { engine } from "@/lib/glass/engine";
import { fmtHms, fps, stream } from "@/lib/live";
import { type SceneId } from "@/lib/scenes";
import { useScene, useTick } from "@/lib/state";
import { useCpu, useExport } from "./apps2";
import { AlbumArt, Ring, Waveform, useMusic, usePomodoro } from "./widgets";

const spring = { type: "spring" as const, stiffness: 320, damping: 32, mass: 0.9 };

function Sep() {
  return <span className="h-3.5 w-px shrink-0 bg-[var(--ink-4)]" aria-hidden />;
}

const STRONG = "shrink-0 font-semibold text-[var(--ink)] tabular-nums";
const SOFT = "shrink-0 text-[var(--ink-2)] tabular-nums";
/** Text that gives way first when the pill is short of room: an ellipsis, never a clip. */
const FIT = "min-w-0 truncate";
const SOFT_FIT = "min-w-0 truncate text-[var(--ink-2)] tabular-nums";

/**
 * Every Island moment is one row that may shrink to its container: icons and
 * art keep their own fixed slots, and names truncate with an ellipsis. The row
 * is never wider than the pill it sits in, so nothing slides under the edge.
 */
const ROW = "flex min-w-0 max-w-full items-center gap-2.5 whitespace-nowrap";

/**
 * The Island is 40px tall. Every moment leads with a 22px slot (album art, or a
 * glyph centred in it), so with PILL_PAD_L on the left the lead sits as far
 * from the left edge as from the top and bottom: 9px all round.
 */
export const PILL_H = 40;
export const LEAD = 22;
export const PILL_PAD_L = (PILL_H - LEAD) / 2;
/** The trailing side ends on text or a waveform, which reads balanced a little further in. */
export const PILL_PAD_R = 14;

/** The lead slot: a glyph centred in 22px. */
export function Lead({ children }: { children: ReactNode }) {
  return (
    <span className="grid h-[22px] w-[22px] shrink-0 place-items-center" data-lead aria-hidden>
      {children}
    </span>
  );
}

function IslandFocus({ compact }: { compact: boolean }) {
  const p = usePomodoro();
  return (
    <span className={ROW}>
      <Lead>
        <Ring progress={p.progress} size={20} stroke={2.6} />
      </Lead>
      <span className={STRONG}>
        {p.running ? "Focus" : "Paused"} {p.label}
      </span>
      {!compact && (
        <>
          <Sep />
          <span className={SOFT_FIT}>Notifications held</span>
        </>
      )}
    </span>
  );
}

/** The album art's own slot: the 22px lead slot, never shrinks, 8px from the title. */
export function IslandArt({ track }: { track: number }) {
  return (
    <span className="mr-2 grid h-[22px] w-[22px] shrink-0 place-items-center" data-lead aria-hidden>
      <AlbumArt track={track} size={22} radius={8} />
    </span>
  );
}

function IslandMusic({ compact }: { compact: boolean }) {
  const m = useMusic();
  return (
    <span className="flex min-w-0 max-w-full items-center whitespace-nowrap">
      <IslandArt track={m.index} />
      <span className="flex min-w-0 items-center gap-2.5">
        <span className={`font-semibold text-[var(--ink)] ${FIT}`}>{m.track.title}</span>
        {!compact && <span className={`text-[var(--ink-2)] ${FIT} shrink-[3]`}>{m.track.artist}</span>}
        <Waveform bars={9} height={14} playing={m.playing} className="shrink-0" />
      </span>
    </span>
  );
}

/** Code: the branch you're on, and CPU. */
function IslandCode({ compact }: { compact: boolean }) {
  const cpu = useCpu();
  return (
    <span className={ROW}>
      <Lead>
        <Branch16Regular className="shrink-0" style={{ width: 16, height: 16, color: "var(--accent)" }} />
      </Lead>
      <span className={`font-semibold text-[var(--ink)] ${FIT}`}>feat/island-moments</span>
      {!compact && <span className={SOFT}>↑2</span>}
      <Sep />
      {/* Two digits' room, so the row keeps its width as the number moves. */}
      <span className={SOFT}>
        CPU <span className="inline-block min-w-[2ch] text-right">{cpu}</span>%
      </span>
    </span>
  );
}

/** Create: an export in progress. */
function IslandCreate({ compact }: { compact: boolean }) {
  const p = useExport();
  return (
    <span className={ROW}>
      <Lead>
        <Ring progress={p} size={20} stroke={2.6} />
      </Lead>
      <span className={`font-semibold text-[var(--ink)] tabular-nums ${FIT}`}>{p >= 1 ? "Exported 24 assets" : `Exporting 24 assets`}</span>
      {!compact && p < 1 && <span className={`${SOFT} inline-block min-w-[3.5ch] text-right`}>{Math.round(p * 100)}%</span>}
    </span>
  );
}

/** The scene's live moment, as the Island shows it. */
export function IslandLive({ scene, compact = false }: { scene: SceneId; compact?: boolean }) {
  const tick = useTick();
  switch (scene) {
    case "desktop":
      // The default desk is alive: a song playing, with its waveform and progress.
      return <IslandMusic compact={compact} />;
    case "focus":
      return <IslandFocus compact={compact} />;
    case "chill":
      return <IslandMusic compact={compact} />;
    case "game": {
      const f = fps(tick);
      return (
        <span className={ROW}>
          <Lead>
            <Games16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          </Lead>
          <span className={STRONG}>
            {f.fps} <span className="text-[var(--ink-2)] font-medium">FPS</span>
          </span>
          <Sep />
          <span className={SOFT_FIT}>1% low {f.low}</span>
          {!compact && (
            <>
              <Sep />
              <span className={SOFT_FIT}>GPU {f.gpu}°</span>
            </>
          )}
        </span>
      );
    }
    case "stream": {
      const s = stream(tick);
      return (
        <span className={ROW}>
          {/* As tall as the lead slot, so it too sits 9px in on every side. */}
          <span className="flex h-[22px] shrink-0 items-center gap-1.5 rounded-[8px] bg-[#CC3138] px-2 text-[11px] font-bold tracking-[0.06em] text-[#FFF5F3]" data-lead>
            <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#FFF5F3]" />
            LIVE
          </span>
          <span className={STRONG}>{fmtHms(s.live)}</span>
          {!compact && (
            <>
              <Sep />
              <span className={SOFT_FIT}>{s.viewers.toLocaleString("en-US")} watching</span>
            </>
          )}
        </span>
      );
    }
    case "code":
      return <IslandCode compact={compact} />;
    case "create":
      return <IslandCreate compact={compact} />;
    case "night":
      return (
        <span className={`${ROW} !gap-2`}>
          <Lead>
            <WeatherMoon24Filled className="shrink-0" primaryFill="var(--accent)" style={{ width: 18, height: 18 }} />
          </Lead>
          <span className={`font-semibold text-[var(--ink)] tabular-nums ${FIT}`}>Quiet until 07:00</span>
        </span>
      );
  }
}

/**
 * The real Island at the top of the hero desktop: one 40px row that hugs its
 * moment. The moment's natural width is measured (a ResizeObserver, never per
 * frame) and the pill eases to it plus the side padding, so the lead sits 9px
 * in on every side whatever the Scene. Numbers keep fixed room (tabular, with
 * minimum widths), so a ticking value never resizes the pill.
 */
export function Island({ deskWidth, onPillClick }: { deskWidth: number; onPillClick?: () => void }) {
  const { scene, reduced } = useScene();
  const ref = useRef<HTMLButtonElement>(null);
  // Size corrections right after hydration snap instead of animating.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setSettled(true));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const maxW = Math.max(160, deskWidth - 24);
  const maxContent = maxW - PILL_PAD_L - PILL_PAD_R;
  // Each moment's width, by Scene: the leaving moment may still report while it
  // fades out, and must not resize the pill for the new one. Until a moment is
  // measured, the Scene's own width stands in.
  const [measured, setMeasured] = useState<Partial<Record<SceneId, number>>>({});
  const onWidth = useCallback((id: SceneId, w: number) => {
    setMeasured((m) => (m[id] !== undefined && Math.abs(m[id] - w) < 0.5 ? m : { ...m, [id]: w }));
  }, []);
  const contentW = measured[scene.id];
  const pillW = Math.min(maxW, contentW === undefined ? scene.pillWidth : contentW + PILL_PAD_L + PILL_PAD_R);

  // Enough tint that busy detail behind it (thin bright lines, stars) never runs through the text.
  useGlass(ref, "desktop", { tint: 0.18, shadow: 0.18 });

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onPillClick}
      aria-label="Kaleo Dock Island, back to top"
      className={`glass island relative flex h-10 items-center overflow-hidden text-[13px] ${reduced ? "" : "island-intro"}`}
      initial={false}
      animate={{ width: pillW }}
      style={{ borderRadius: 16, paddingLeft: PILL_PAD_L, paddingRight: PILL_PAD_R }}
      transition={reduced || !settled ? { duration: 0 } : spring}
      onUpdate={() => engine.kick(120)}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={scene.id}
          className="flex shrink-0"
          initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
          transition={{ duration: reduced ? 0 : 0.32 }}
        >
          <Fit id={scene.id} max={maxContent} onWidth={onWidth}>
            <IslandLive scene={scene.id} />
          </Fit>
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/** The moment at its natural width (up to `max`, then it truncates), reported for the pill. */
function Fit({ id, max, onWidth, children }: { id: SceneId; max: number; onWidth: (id: SceneId, w: number) => void; children: ReactNode }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => onWidth(id, e.borderBoxSize?.[0]?.inlineSize ?? e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, [id, onWidth]);
  return (
    <span ref={ref} className="flex w-max shrink-0" style={{ maxWidth: max }}>
      {children}
    </span>
  );
}
