"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertOff16Filled, AlertOff16Regular, Timer16Regular, WeatherMoon16Regular, WeatherMoon24Filled } from "@fluentui/react-icons";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useGlass } from "@/components/glass";
import { engine } from "@/lib/glass/engine";
import { type SceneId } from "@/lib/scenes";
import { useScene } from "@/lib/state";
import { AlbumArt, Ring, Waveform, useMusic, usePomodoro } from "./widgets";

const spring = { type: "spring" as const, stiffness: 320, damping: 32, mass: 0.9 };

function Sep() {
  return <span className="h-3.5 w-px shrink-0 bg-[var(--ink-4)]" aria-hidden />;
}

const STRONG = "shrink-0 font-semibold text-[var(--ink)] tabular-nums";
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
/** Round 14 (Figma Island 121:124): the hero's Island is 44 tall, 6px in on the left, 16 on the right. */
export const ISLAND_H = 44;
const BIG_PAD_L = 6;
const BIG_PAD_R = 16;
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

function IslandFocus({ compact, held = true }: { compact: boolean; held?: boolean }) {
  const p = usePomodoro();
  return (
    <span className={ROW}>
      <Lead>
        <Ring progress={p.progress} size={20} stroke={2.6} />
      </Lead>
      <span className={STRONG}>
        {p.running ? "Focus" : "Paused"} {p.label}
      </span>
      {held && !compact && (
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

/** The 32px lead of a big moment: a round, accent-tinted slot with a glyph. */
function BigLead({ children }: { children: ReactNode }) {
  return (
    <span className="island-lead grid h-8 w-8 shrink-0 place-items-center rounded-full" data-lead aria-hidden>
      {children}
    </span>
  );
}

/** The art for a track: the painted cover for the first song, the drawn one for the rest. */
function BigArt({ track }: { track: number }) {
  if (track === 0)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/painted/hero/low-tide-study.webp" alt="" width={32} height={32} className="h-8 w-8 shrink-0 rounded-[10px] object-cover" data-lead />;
  return (
    <span className="shrink-0" data-lead aria-hidden>
      <AlbumArt track={track} size={32} radius={10} />
    </span>
  );
}

/** Figma Island, State=Music: art, the title over the artist, a 7-bar waveform (or a pause glyph). */
function BigMusic() {
  const m = useMusic();
  return (
    <span className="flex min-w-0 max-w-full items-center gap-2.5 whitespace-nowrap">
      <BigArt track={m.index} />
      <span className="flex min-w-0 flex-col text-left">
        <span className={`t-title text-[var(--ink)] ${FIT}`}>{m.track.title}</span>
        <span className={`t-caption text-[var(--ink-2)] ${FIT}`}>{m.track.artist}</span>
      </span>
      <Waveform bars={7} height={18} playing={m.playing} className="island-wave ml-1.5 shrink-0" />
    </span>
  );
}

/** Figma Island, State=Timer: "18:24" and "Focus, round 2 of 4". */
function BigTimer() {
  const p = usePomodoro();
  return (
    <span className="flex min-w-0 max-w-full items-center gap-2.5 whitespace-nowrap">
      <BigLead>
        <Timer16Regular />
      </BigLead>
      <span className="t-d-s min-w-[3.1em] text-[var(--ink)] tabular-nums">{p.label}</span>
      <span className={`t-label text-[var(--ink-2)] ${FIT}`}>{p.running ? `Focus, round ${Math.min(4, Math.max(1, p.session))} of 4` : "Paused"}</span>
    </span>
  );
}

/** Figma Island, State=Do Not Disturb. */
function BigDnd({ note, moon = false }: { note: string; moon?: boolean }) {
  return (
    <span className="flex min-w-0 max-w-full items-center gap-2.5 whitespace-nowrap">
      <BigLead>{moon ? <WeatherMoon16Regular /> : <AlertOff16Regular />}</BigLead>
      <span className="t-d-s text-[var(--ink)]">Do Not Disturb</span>
      <span className={`t-label text-[var(--ink-2)] ${FIT}`}>{note}</span>
    </span>
  );
}

/** The hero Island's moment per Scene (docs/claude/site-rebuild-handoff.md, section 3). */
export function IslandBig({ scene }: { scene: SceneId }) {
  switch (scene) {
    case "focus":
    case "create":
      return <BigTimer />;
    case "stream":
      return <BigDnd note="Alerts held" />;
    case "night":
      return <BigDnd note="Until 07:00" moon />;
    default:
      return <BigMusic />;
  }
}

/** The scene's live moment, as the Island shows it. */
export function IslandLive({ scene, compact = false }: { scene: SceneId; compact?: boolean }) {
  switch (scene) {
    case "desktop":
      // The default desk is alive: a song playing, with its waveform and progress.
      return <IslandMusic compact={compact} />;
    case "focus":
      return <IslandFocus compact={compact} />;
    case "chill":
      return <IslandMusic compact={compact} />;
    // Round 13 (v1 truth): the Island at launch shows now playing, the timer, charging,
    // the "app launched" toast and Do Not Disturb. Game's FPS and GPU temperature, and Stream's live timer and
    // viewers, are dock widgets (scenes.ts); here Game plays music and Stream holds alerts.
    case "game":
      return <IslandMusic compact={compact} />;
    case "stream":
      return (
        <span className={ROW}>
          <Lead>
            <AlertOff16Filled style={{ width: 16, height: 16, color: "var(--accent)" }} />
          </Lead>
          <span className={STRONG}>Do Not Disturb on</span>
          {!compact && (
            <>
              <Sep />
              <span className={SOFT_FIT}>alerts held</span>
            </>
          )}
        </span>
      );
    // v1: Code plays music, Create runs the focus timer (round 13, owner).
    case "code":
      return <IslandMusic compact={compact} />;
    case "create":
      return <IslandFocus compact={compact} held={false} />;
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
  const maxContent = maxW - BIG_PAD_L - BIG_PAD_R;
  // Each moment's width, by Scene: the leaving moment may still report while it
  // fades out, and must not resize the pill for the new one. Until a moment is
  // measured, the Scene's own width stands in.
  const [measured, setMeasured] = useState<Partial<Record<SceneId, number>>>({});
  const onWidth = useCallback((id: SceneId, w: number) => {
    setMeasured((m) => (m[id] !== undefined && Math.abs(m[id] - w) < 0.5 ? m : { ...m, [id]: w }));
  }, []);
  const contentW = measured[scene.id];
  const pillW = Math.min(maxW, contentW === undefined ? scene.pillWidth - 40 : contentW + BIG_PAD_L + BIG_PAD_R);

  // Enough tint that busy detail behind it (thin bright lines, stars) never runs through the text.
  useGlass(ref, "desktop", { tint: 0.18, shadow: 0.18 });

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onPillClick}
      aria-label="Kaleo Dock Island, back to top"
      className={`glass island island-big relative flex items-center overflow-hidden text-[13px] ${reduced ? "" : "island-intro"}`}
      initial={false}
      animate={{ width: pillW }}
      style={{ height: ISLAND_H, borderRadius: ISLAND_H / 2, paddingLeft: BIG_PAD_L, paddingRight: BIG_PAD_R }}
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
            <IslandBig scene={scene.id} />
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
