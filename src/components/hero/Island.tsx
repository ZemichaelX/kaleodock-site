"use client";

import { PriceChip } from "@/components/PriceChip";
import { AnimatePresence, motion } from "framer-motion";
import { WeatherMoon24Filled, Branch16Regular } from "@fluentui/react-icons";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useGlass } from "@/components/glass";
import { BuyButton, TrialButton } from "@/components/BuyButton";
import { FanMark } from "@/components/brand/Fan";
import { engine } from "@/lib/glass/engine";
import { fmtHms, fps, stream } from "@/lib/live";
import { type SceneId } from "@/lib/scenes";
import { useScene, useTick } from "@/lib/state";
import { SCENE_COUNT_WORD } from "@/lib/scenes";
import { useCpu, useExport } from "./apps2";
import { AlbumArt, Ring, Waveform, useMusic, usePomodoro } from "./widgets";
import { Headline } from "./card/Headline";
import { SceneSegments } from "./card/SceneSegments";
import { TrustRow } from "./card/TrustRow";
import { useCardTilt } from "./card/useCardTilt";

const spring = { type: "spring" as const, stiffness: 230, damping: 28, mass: 0.9 };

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

function IslandFocus({ compact }: { compact: boolean }) {
  const p = usePomodoro();
  return (
    <span className={ROW}>
      <Ring progress={p.progress} size={20} stroke={2.6} />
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

/** The album art's own slot: 22px, never shrinks, 8px from the title. */
export function IslandArt({ track }: { track: number }) {
  return (
    <span className="mr-2 grid h-[22px] w-[22px] shrink-0 place-items-center" aria-hidden>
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
      <Branch16Regular className="shrink-0" style={{ width: 16, height: 16, color: "var(--accent)" }} />
      <span className={`font-semibold text-[var(--ink)] ${FIT}`}>feat/island-moments</span>
      {!compact && <span className={SOFT}>↑2</span>}
      <Sep />
      <span className={SOFT}>CPU {cpu}%</span>
    </span>
  );
}

/** Create: an export in progress. */
function IslandCreate({ compact }: { compact: boolean }) {
  const p = useExport();
  return (
    <span className={ROW}>
      <Ring progress={p} size={20} stroke={2.6} />
      <span className={`font-semibold text-[var(--ink)] tabular-nums ${FIT}`}>{p >= 1 ? "Exported 24 assets" : `Exporting 24 assets`}</span>
      {!compact && p < 1 && <span className={SOFT}>{Math.round(p * 100)}%</span>}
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
          <span className="flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[#CC3138] px-2 py-[2px] text-[11px] font-bold tracking-[0.06em] text-[#FFF5F3]">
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
          <WeatherMoon24Filled className="shrink-0" primaryFill="var(--accent)" style={{ width: 18, height: 18 }} />
          <span className={`font-semibold text-[var(--ink)] tabular-nums ${FIT}`}>Quiet until 07:00</span>
        </span>
      );
  }
}

export function Island({
  expanded,
  deskWidth,
  onPillClick,
  onHeight,
}: {
  expanded: boolean;
  deskWidth: number;
  onPillClick?: () => void;
  onHeight?: (h: number) => void;
}) {
  const { scene, reduced, demo, ink } = useScene();
  const ref = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  // Size corrections right after hydration snap instead of animating.
  const [settled, setSettled] = useState(false);

  useEffect(() => {
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => setSettled(true));
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const narrow = deskWidth < 768;
  const cardW = Math.min(deskWidth >= 1800 ? 800 : 728, deskWidth - (narrow ? 24 : 48));
  const pillW = Math.min(scene.pillWidth, deskWidth - 24);

  // Clear glass with enough tint to hold small text over a bright wallpaper (AA on every Scene).
  useGlass(ref, "desktop", { tint: expanded ? (scene.ink === "dark" ? 0.12 : 0.3) : 0.06, shadow: 0.18 });

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const report = () => onHeight?.(el.offsetHeight);
    const ro = new ResizeObserver(report);
    ro.observe(el);
    report();
    return () => ro.disconnect();
  }, [onHeight]);

  // Radius scale: the Island is a 16px surface in both states, never a full pill.
  const r = 16;

  // The card leans a little toward the cursor: mouse and pen only, from md up, never with reduced motion.
  const { tilt, sheen, glint } = useCardTilt(expanded && !narrow && !reduced && !demo);

  return (
    <div ref={tilt} className="hc-tilt">
      <motion.div
        ref={ref}
        className={`glass island relative overflow-hidden ${reduced ? "" : "island-intro"} ${expanded ? "is-card" : ""}`}
        initial={false}
        // The card is in the server HTML at full size, so the headline shows
        // before any script runs. Only the pill morph is animated.
        animate={{ width: expanded ? cardW : pillW, height: expanded ? "auto" : 40, borderRadius: r }}
        style={{ borderRadius: r, maxWidth: "calc(100vw - 24px)" }}
        transition={reduced || !settled ? { duration: 0 } : spring}
        onUpdate={() => engine.kick(120)}
      >
        {/* The slab's body: a bevel lit from the Scene's light, and a soft sheen that follows the cursor. */}
        <span className="hc-body" aria-hidden>
          <span ref={sheen} className="hc-sheen" />
        </span>

        {/* Pill */}
        <motion.button
          type="button"
          onClick={onPillClick}
          aria-label="Kaleo Dock Island, back to top"
          tabIndex={expanded ? -1 : 0}
          className="absolute inset-x-0 top-0 z-10 flex h-10 items-center justify-center px-4 text-[13px]"
          initial={false}
          animate={{ opacity: expanded ? 0 : 1, filter: expanded ? "blur(4px)" : "blur(0px)" }}
          transition={{ duration: expanded ? 0.12 : 0.28, delay: expanded ? 0 : 0.12 }}
          style={{ pointerEvents: expanded ? "none" : "auto" }}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.span
              key={scene.id}
              className="flex min-w-0 max-w-full justify-center"
              initial={{ opacity: 0, y: 8, filter: "blur(3px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -8, filter: "blur(3px)" }}
              transition={{ duration: reduced ? 0 : 0.32 }}
            >
              <IslandLive scene={scene.id} />
            </motion.span>
          </AnimatePresence>
        </motion.button>

        {/* Card: in normal flow, so the Island's auto height follows it. */}
        <motion.div
          ref={cardRef}
          className="relative"
          style={{ width: cardW, maxWidth: "calc(100vw - 24px)", pointerEvents: expanded ? "auto" : "none" }}
          inert={!expanded}
          initial={false}
          animate={{ opacity: expanded ? 1 : 0, y: expanded ? 0 : -6 }}
          transition={{ duration: expanded ? 0.36 : 0.14, delay: expanded && !reduced ? 0.12 : 0 }}
        >
          <div className="island-text px-5 pt-4 md:px-7 md:pt-3.5 min-[100rem]:px-8 min-[100rem]:pt-5">
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="flex items-center gap-2 whitespace-nowrap">
                <FanMark size={18} tone={ink === "dark" ? "light" : "dark"} />
                <span className="font-semibold text-[var(--ink)]">Kaleo Dock</span>
                <span className="hc-now">now</span>
              </span>
              <span className="island-live-chip flex h-7 min-w-0 items-center overflow-hidden rounded-[8px] px-3 text-[12.5px]">
                <AnimatePresence mode="popLayout" initial={false}>
                  <motion.span
                    key={scene.id}
                    className="flex min-w-0 max-w-full"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: reduced ? 0 : 0.3 }}
                  >
                    <IslandLive scene={scene.id} compact />
                  </motion.span>
                </AnimatePresence>
              </span>
            </div>

            <Headline className="mt-5 font-display text-[38px] font-medium leading-[40px] tracking-[-0.025em] text-[var(--ink)] md:mt-3 md:text-[clamp(44px,3.6vw,52px)] md:leading-[1.02] min-[100rem]:mt-5 min-[100rem]:text-[clamp(52px,4.4vw,66px)]" />
            {/* One line: what it is, and the useful side. */}
            <p className="hc-sub mt-3 text-[15px] leading-[22px] text-[var(--ink-2)] md:mt-2.5 md:text-[16px] md:leading-[24px] min-[100rem]:mt-3 min-[100rem]:text-[17px] min-[100rem]:leading-[26px]">
              A dock, a live Island and {SCENE_COUNT_WORD} Scenes, with quick settings one click away.
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2 md:mt-5 min-[100rem]:mt-7">
              <BuyButton
                theme={scene.ink === "dark" ? "light" : "dark"}
                className="btn-primary inline-flex h-11 items-center justify-between gap-2.5 rounded-[12px] pl-5 pr-2 text-[14.5px] font-semibold max-md:w-full md:h-10 min-[100rem]:h-11"
              >
                Buy Kaleo Dock
                {/* The chip deepens the accent under light text and lifts it under dark text, so the small price holds AA. */}
                <PriceChip className={`[&>span:first-child]:opacity-100 ${scene.ink === "dark" ? "bg-[rgb(0_0_0/0.22)]" : "bg-[rgb(255_253_248/0.3)]"}`} />
              </BuyButton>
              <TrialButton className="btn-ghost inline-flex h-11 items-center justify-center rounded-[12px] px-4 text-[14.5px] font-semibold max-md:w-full md:h-10 min-[100rem]:h-11">
                Download free trial
              </TrialButton>
            </div>
            <TrustRow className="mt-4 md:mt-3.5 min-[100rem]:mt-4" />
          </div>

          {/* The Island's control strip: the Scene keys, and the way to the Scenes section. */}
          <div className="hc-foot mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 pb-4 pt-3 md:mt-3.5 md:px-7 md:pb-3 min-[100rem]:mt-5 min-[100rem]:px-8 min-[100rem]:pb-4 min-[100rem]:pt-3.5">
            <SceneSegments />
            <a
              href="#scenes"
              className="hidden h-8 items-center text-[13px] font-semibold md:inline-flex text-[var(--ink)] underline decoration-[var(--ink-4)] underline-offset-4 hover:decoration-[var(--ink)] min-[100rem]:text-[13.5px]"
            >
              See the {SCENE_COUNT_WORD} Scenes
            </a>
          </div>
        </motion.div>

        {/* The refraction edge: the rim catches the Scene's light, and a glint where the cursor is. */}
        <span className="hc-rim" aria-hidden>
          <span className="hc-rim-light" />
          <span ref={glint} className="hc-rim-glint" />
        </span>
      </motion.div>
    </div>
  );
}
