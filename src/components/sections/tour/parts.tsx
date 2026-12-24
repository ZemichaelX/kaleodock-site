"use client";

import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitMinus12 } from "@/components/icons/kitset/KitMinus12";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { Dispatch, ReactNode } from "react";
import { NowPlayingFace, TILE_ROW, TimerFace, fmt, usePomodoro } from "@/components/hero/widgets";
import { IslandShell } from "@/components/kit/IslandShell";
import { MomentApp, MomentDnd, MomentMusic, MomentTimer, MomentTimerDone } from "@/components/sections/teaser/island";
import { APP_LABELS, SCENES, SCENE_BY_ID, type AppId, type SceneId } from "@/lib/scenes";
import { useTick } from "@/lib/state";
import { POMODORO_SAMPLE_LEFT } from "@/lib/widgetState";
import type { TourAction, TourState } from "./model";

/**
 * Round 14: the pieces of the tour's desk, drawn to Figma's Try it desk
 * (145:4869, 145:5724): the 44px Island and its moments, the Scene key row,
 * and the tour's live pieces in the dock. The Island and keys sit on the kit's
 * Clear glass (.kg) in the desk's tone (teaser/tone.ts); round 24b, the dock is
 * the hero's (dock/DockFace).
 */

export const FOCUS_LEN = 25 * 60;
export const SPRING = { type: "spring" as const, stiffness: 380, damping: 34, mass: 0.9 };
export const SNAP = { duration: 0 };

/**
 * The tour's own focus timer. Round 24b (C): it rests where the site's focus timer does
 * (18:24 left of 25 min, the hero dock's sample, POMODORO_SAMPLE_LEFT), so its ring shows
 * the round so far; a click runs it down from there, then on into fresh blocks rather
 * than ever showing 00:00.
 */
export function useFocusLeft(from: number | null) {
  const tick = useTick();
  const elapsed = from === null ? 0 : Math.max(0, tick - from);
  const left = elapsed < POMODORO_SAMPLE_LEFT ? POMODORO_SAMPLE_LEFT - elapsed : FOCUS_LEN - ((elapsed - POMODORO_SAMPLE_LEFT) % FOCUS_LEN);
  return { left, progress: 1 - left / FOCUS_LEN };
}

/* ---------- The Island (round 15: the six states of Figma 392:21586, the 3-slice morph of 392:21289) ---------- */

function LocalFocus({ from }: { from: number | null }) {
  const f = useFocusLeft(from);
  return <MomentTimer value={fmt(f.left)} caption="of 25 min" />;
}

/** Focus and Create's own moment: the site's focus timer (the one the hero's dock runs). */
function ScenePomodoro() {
  const p = usePomodoro();
  return <MomentTimer value={p.label} caption={p.running ? `of 25 min, round ${Math.min(4, Math.max(1, p.session))}` : "of 25 min, paused"} />;
}

/** The key that picks what the Island shows. */
export function islandKey(s: TourState) {
  if (s.moment === "app") return `app:${s.app}`;
  if (s.moment !== "idle") return s.moment;
  return `live:${s.scene}:${s.music ? "on" : "off"}`;
}

/** The moment for a key (section 3 of the handoff: each Scene's own). */
export function IslandMoment({ k, s, dispatch }: { k: string; s: TourState; dispatch: Dispatch<TourAction> }) {
  if (k === "music") return <MomentMusic />;
  if (k === "timer") return <LocalFocus from={s.timerFrom} />;
  if (k === "note") return <MomentTimerDone demo="dismiss" onDismiss={() => dispatch({ type: "snooze" })} />;
  if (k.startsWith("app:")) return <MomentApp app={k.slice(4) as AppId} />;
  const scene = k.split(":")[1] as SceneId;
  if (scene === "focus" || scene === "create") return <ScenePomodoro />;
  if (scene === "stream") return <MomentDnd />;
  if (scene === "night") return <MomentDnd caption="Until you turn it off" />;
  // The desktop, Game, Chill and Code: the tour's song, paused until it's played.
  return <MomentMusic paused={!s.music} />;
}

/**
 * The Island: the kit's 3-slice glass (kit/IslandShell) hugging its moment,
 * the moment crossfading inside it. Timer done sits 6px in all round.
 */
export function TourIsland({ k, reduced, children }: { k: string; reduced: boolean; children: ReactNode }) {
  return (
    <IslandShell momentKey={k} reduced={reduced} skin="kit" tight={k === "note"} live demo="island">
      {children}
    </IslandShell>
  );
}

/* ---------- Scene keys ---------- */

const KEYS = SCENES.map((x) => ({ id: x.id, key: x.key, name: x.name, dot: x.accent }));

/**
 * Figma 145:4987: the current Scene's name in an accent pill (Alt + 0 goes back
 * to the desktop from it), then 1 to 7 with each Scene's dot, the current one
 * on a brighter well, then "Alt + key". On a phone (145:5778) the digits only,
 * the current one a pill with its name.
 */
export function SceneKeys({ s, dispatch, phone, reduced }: { s: TourState; dispatch: Dispatch<TourAction>; phone: boolean; reduced: boolean }) {
  const cur = s.scene === "desktop" ? "Desktop" : SCENE_BY_ID[s.scene].name;
  if (phone) {
    return (
      <div role="group" aria-label="Scenes" className="kg flex items-center gap-1 rounded-[14px] p-[5px]">
        {KEYS.map((k) => {
          const on = s.scene === k.id;
          return (
            <button
              key={k.id}
              type="button"
              data-demo={`skey-${k.key}`}
              aria-pressed={on}
              aria-label={`${k.name}, Alt + ${k.key}`}
              onClick={() => dispatch({ type: "scene", id: on ? "desktop" : k.id })}
              className={`tt-key t-label relative grid h-7 place-items-center rounded-[9px] px-[7px] ${on ? "is-on" : ""}`}
            >
              {/* Round 42: the pill appears on its own key (a small scale-in at full opacity), never
                  slides under the keys between: mid-slide, a key's light label sat on the light
                  accent (390 dark, Game to Night @25%: "4" at 1.47:1). */}
              {on && <motion.span key={k.id} className="tt-key-pill absolute inset-0 rounded-[9px]" initial={reduced ? false : { scale: 0.9 }} animate={{ scale: 1 }} transition={reduced ? SNAP : SPRING} />}
              <span className="relative whitespace-nowrap">{on ? `${k.key} ${k.name}` : k.key}</span>
            </button>
          );
        })}
      </div>
    );
  }
  return (
    <div role="group" aria-label="Scenes" className="kg flex items-center gap-1 rounded-[16px] py-1.5 pl-1.5 pr-3">
      <button
        type="button"
        data-demo="skey-0"
        aria-pressed={s.scene === "desktop"}
        aria-label={s.scene === "desktop" ? "Your desktop, Alt + 0" : `${cur} is on. Back to your desktop, Alt + 0`}
        onClick={() => dispatch({ type: "scene", id: "desktop" })}
        className="tt-key-pill t-title relative h-[30px] rounded-[11px] px-3"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={cur} className="block" initial={reduced ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: reduced ? 0 : 0.18 }}>
            {cur}
          </motion.span>
        </AnimatePresence>
      </button>
      {KEYS.map((k) => {
        const on = s.scene === k.id;
        return (
          <button
            key={k.id}
            type="button"
            data-demo={`skey-${k.key}`}
            aria-pressed={on}
            aria-label={`${k.name}, Alt + ${k.key}`}
            onClick={() => dispatch({ type: "scene", id: k.id })}
            className={`tt-key t-title flex h-8 w-[30px] flex-col items-center justify-center gap-[3px] rounded-[9px] tabular-nums ${on ? "is-cur" : ""}`}
          >
            <span className="leading-[18px]">{k.key}</span>
            <span className="h-[5px] w-[5px] rounded-full" style={{ background: k.dot }} aria-hidden />
          </button>
        );
      })}
      <span className="t-caption ml-1 whitespace-nowrap text-[var(--ink-2)]" aria-hidden>
        Alt + key
      </span>
    </div>
  );
}

/* ---------- Dock items ----------
   Round 24b (C): the dock is the hero's (dock/DockFace): its bar, app slots, chips and
   round tray tiles. These are the tour's own live pieces in it: the apps as buttons that
   tell the Island they launched, the song and the timer the Island follows, the cover
   over the tray that opens the tour's Control Center, and Edit. */

/** An app: the hero's slot (DockFaceApp) as a button. It bounces when clicked, which also tells the Island it launched. */
export function DockApp({
  app,
  size,
  reduced,
  wiggle,
  index,
  enter,
  onOpen,
  badge,
  children,
}: {
  app: AppId;
  size: number;
  reduced: boolean;
  wiggle: boolean;
  index: number;
  enter: boolean;
  onOpen: () => void;
  badge?: ReactNode;
  children: ReactNode;
}) {
  const bounce = useAnimationControls();
  return (
    <motion.div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      initial={enter && !reduced ? { opacity: 0, scale: 0.4 } : false}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: "spring", stiffness: 420, damping: 26 }}
    >
      <span className={`absolute inset-0 block ${wiggle && !reduced ? "wiggle" : ""}`} style={wiggle ? { animationDelay: `${(index % 4) * -0.09}s` } : undefined}>
        <motion.button
          type="button"
          aria-label={`Open ${APP_LABELS[app]}`}
          data-demo={`app-${app}`}
          onClick={() => {
            if (!reduced) bounce.start({ y: [0, -10, 0, -3, 0], transition: { duration: 0.55, ease: "easeOut" } });
            onOpen();
          }}
          className="tt-app grid h-full w-full place-items-center rounded-[12px]"
          animate={bounce}
        >
          {children}
        </motion.button>
      </span>
      {badge}
    </motion.div>
  );
}

export function RemoveBadge({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={`Remove ${label}`} onClick={onClick} className="remove-badge absolute -left-1 -top-1 z-20 grid place-items-center rounded-full">
      <KitMinus12 style={{ width: 9, height: 9 }} />
    </button>
  );
}

/** The hero's Now playing tile (hero/widgets.tsx, NowPlayingFace), playing the tour's own song. Compact: the cover and the button. */
export function MusicChip({ playing, compact = false }: { playing: boolean; compact?: boolean }) {
  return (
    <span className={TILE_ROW}>
      <NowPlayingFace track={0} title="Low Tide Study" artist="Mara Ilse" playing={playing} compact={compact} />
    </span>
  );
}

/** The hero's Focus timer tile (hero/widgets.tsx, TimerFace), on the tour's own timer. */
export function TimerChip({ from }: { from: number | null }) {
  const f = useFocusLeft(from);
  return (
    <span className={TILE_ROW}>
      <TimerFace label={fmt(f.left)} progress={f.progress} />
    </span>
  );
}

/**
 * Over the dock's tray (the hero's round tiles, which show the tour's own quick settings):
 * one button that opens the tour's Control Center, as the hero's Battery tile opens its quick settings.
 */
export function StatusCover({ s, dispatch }: { s: TourState; dispatch: Dispatch<TourAction> }) {
  return (
    <button
      type="button"
      data-demo="status"
      aria-expanded={s.cc}
      aria-label="Quick settings"
      onClick={() => dispatch({ type: "cc" })}
      className="tt-cover absolute -inset-1 z-10 rounded-[24px]"
      data-open={s.cc ? "" : undefined}
    />
  );
}

/** The hero's Edit button (Dock.tsx, EditButton): Edit, then Done with a check while the tray is open. The glyph alone on phones. */
export function EditButton({ on, onClick, phone }: { on: boolean; onClick: () => void; phone: boolean }) {
  return (
    <button
      type="button"
      data-demo="edit"
      aria-pressed={on}
      aria-label={on ? "Done editing the dock" : "Edit the dock"}
      onClick={onClick}
      className={`edit-btn dock-edit flex h-9 shrink-0 items-center justify-center gap-1.5 self-center rounded-[12px] leading-none ${phone ? "w-10" : "t-title pl-3 pr-3.5"} ${on ? "is-on" : ""}`}
      style={phone ? undefined : { width: 73 }}
    >
      {on ? <KitCheck16 style={{ width: 16, height: 16 }} /> : <KitEdit16 style={{ width: 16, height: 16 }} />}
      {!phone && <span>{on ? "Done" : "Edit"}</span>}
    </button>
  );
}
