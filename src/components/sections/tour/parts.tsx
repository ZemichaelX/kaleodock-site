"use client";

import {
  CalendarLtr16Regular,
  Checkmark16Regular,
  DeveloperBoard16Regular,
  WeatherPartlyCloudyNight20Regular,
  Edit16Regular,
  Pause16Filled,
  Play16Filled,
  Search20Regular,
  Subtract12Filled,
  WeatherMoon16Filled,
  WifiOff20Regular,
  Airplane20Regular,
  BatterySaver20Regular,
} from "@fluentui/react-icons";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import type { CSSProperties, Dispatch, ReactNode } from "react";
import { Ring, fmt, usePomodoro } from "@/components/hero/widgets";
import { AppIcon, StartGlyph } from "@/components/icons";
import { volumeGlyph } from "@/components/sections/control/Panel";
import { TrayBattery, TrayWifi } from "@/components/trayIcons";
import { DndGlyph, MomentApp, MomentMusic, MomentValue, TimerGlyph } from "@/components/sections/teaser/island";
import { APP_LABELS, SCENES, SCENE_BY_ID, type AppId, type SceneId } from "@/lib/scenes";
import { useTick } from "@/lib/state";
import type { TourAction, TourState } from "./model";

/**
 * Round 14: the pieces of the tour's desk, drawn to Figma's Try it desk
 * (145:4869, 145:5724): the 44px Island and its moments, the Scene key row,
 * and the dock's items (44px slots, 40px pill chips, the status group, the
 * wallpaper and Edit buttons). Everything sits on the kit's Clear glass (.kg)
 * in the desk's tone (teaser/tone.ts).
 */

export const FOCUS_LEN = 25 * 60;
export const SPRING = { type: "spring" as const, stiffness: 380, damping: 34, mass: 0.9 };
export const SNAP = { duration: 0 };

export function useFocusLeft(from: number | null) {
  const tick = useTick();
  const elapsed = from === null ? 0 : Math.max(0, tick - from);
  const left = Math.max(0, FOCUS_LEN - elapsed);
  return { left, progress: 1 - left / FOCUS_LEN };
}

/* ---------- The Island ---------- */

function LocalFocus({ from }: { from: number | null }) {
  const f = useFocusLeft(from);
  return <MomentValue lead={<TimerGlyph />} value={fmt(f.left)} label="Focus" />;
}

/** Focus and Create's own moment: the site's focus timer (the one the hero's dock runs). */
function ScenePomodoro() {
  const p = usePomodoro();
  return <MomentValue lead={<TimerGlyph />} value={p.label} label={p.running ? `Focus, round ${Math.min(4, Math.max(1, p.session))} of 4` : "Paused"} />;
}

function TimerDone({ onDismiss }: { onDismiss: () => void }) {
  return (
    <span className="flex items-center gap-2.5 whitespace-nowrap">
      <MomentValue lead={<TimerGlyph />} value="Timer done" label="25 min" />
      <button type="button" data-demo="dismiss" onClick={onDismiss} className="kt-btn t-label -mr-2 h-8 rounded-full px-3 font-semibold">
        Dismiss
      </button>
    </span>
  );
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
  if (k === "note") return <TimerDone onDismiss={() => dispatch({ type: "snooze" })} />;
  if (k.startsWith("app:")) return <MomentApp app={k.slice(4) as AppId} />;
  const scene = k.split(":")[1] as SceneId;
  if (scene === "focus" || scene === "create") return <ScenePomodoro />;
  if (scene === "stream") return <MomentValue lead={<DndGlyph />} value="Do Not Disturb" label="Alerts held" />;
  if (scene === "night") return <MomentValue lead={<DndGlyph moon />} value="Do Not Disturb" label="Until 07:00" />;
  // The desktop, Game, Chill and Code: the tour's song, paused until it's played.
  return <MomentMusic paused={!s.music} />;
}

/**
 * The Island: one glass pill whose width follows its moment (a layout
 * animation, transform only), the moment crossfading inside it.
 */
export function TourIsland({ k, reduced, children }: { k: string; reduced: boolean; children: ReactNode }) {
  return (
    <motion.div
      layout
      data-demo="island"
      role="status"
      aria-live="polite"
      className="kg flex h-11 items-center overflow-hidden whitespace-nowrap"
      style={{ borderRadius: 22 }}
      transition={reduced ? SNAP : SPRING}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={k}
          layout="position"
          className={`flex h-11 items-center pl-1.5 ${k.startsWith("app:") || k === "note" ? "pr-2" : "pr-4"}`}
          initial={reduced ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.26, delay: reduced ? 0 : 0.06 } }}
          exit={{ opacity: 0, y: -6, transition: { duration: reduced ? 0 : 0.14 } }}
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </motion.div>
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
              {on && <motion.span layoutId="tt-key-pill-phone" className="tt-key-pill absolute inset-0 rounded-[9px]" transition={reduced ? SNAP : SPRING} />}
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

/* ---------- Dock items ---------- */

export const SLOT = 44;
export const PHONE_SLOT = 40;

/** An app: bounces when clicked, which also tells the Island it launched. */
export function DockApp({
  app,
  size,
  reduced,
  onDark,
  wiggle,
  index,
  enter,
  onOpen,
  badge,
}: {
  app: AppId;
  size: number;
  reduced: boolean;
  onDark: boolean;
  wiggle: boolean;
  index: number;
  enter: boolean;
  onOpen: () => void;
  badge?: ReactNode;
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
          <AppIcon app={app} size={size === SLOT ? 30 : 27} onDark={onDark} />
        </motion.button>
      </span>
      {badge}
    </motion.div>
  );
}

export function DockGlyph({ kind, size }: { kind: "start" | "search"; size: number }) {
  return (
    <span className="grid shrink-0 place-items-center text-[var(--ink)]" style={{ width: size, height: size }} aria-hidden>
      {kind === "start" ? <StartGlyph size={size === SLOT ? 26 : 24} /> : <Search20Regular style={{ width: 20, height: 20 }} />}
    </span>
  );
}

export function DockSep() {
  return <span className="h-7 w-px shrink-0 bg-[var(--kt-line)]" aria-hidden />;
}

export function RemoveBadge({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" aria-label={`Remove ${label}`} onClick={onClick} className="remove-badge absolute -left-1 -top-1 z-20 grid place-items-center rounded-full">
      <Subtract12Filled style={{ width: 9, height: 9 }} />
    </button>
  );
}

/** Figma dock chip, Now playing: the cover, the title over the artist, play or pause. */
export function MusicChip({ playing, tile }: { playing: boolean; tile: boolean }) {
  const art = (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/painted/hero/low-tide-study.webp" alt="" width={28} height={28} className={tile ? "h-full w-full object-cover" : "h-7 w-7 shrink-0 rounded-full object-cover"} draggable={false} />
  );
  if (tile) {
    return (
      <span className="relative block h-full w-full overflow-hidden rounded-[12px]">
        {art}
        <span className="absolute inset-0 grid place-items-center bg-[rgb(14_16_19/0.35)] text-[#f4f1ea]">{playing ? <Pause16Filled style={{ width: 14, height: 14 }} /> : <Play16Filled style={{ width: 14, height: 14 }} />}</span>
      </span>
    );
  }
  return (
    <span className="flex h-full items-center gap-2 pl-1.5 pr-3 text-left">
      {art}
      <span className="min-w-0">
        <span className="t-label block whitespace-nowrap text-[var(--ink)]">Low Tide Study</span>
        <span className="t-caption block whitespace-nowrap text-[var(--ink-2)]">Mara Ilse</span>
      </span>
      <span className="shrink-0 text-[var(--ink)]">{playing ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}</span>
    </span>
  );
}

/** Figma dock chip, Focus timer: a ring and the time left (Display S). */
export function TimerChip({ from, tile }: { from: number | null; tile: boolean }) {
  const f = useFocusLeft(from);
  if (tile) {
    return (
      <span className="relative grid h-full w-full place-items-center">
        <Ring progress={f.progress} size={30} stroke={3} smooth={false} track="var(--kt-track)" />
        <span className="t-caption absolute tabular-nums text-[var(--ink)]">{fmt(f.left).slice(0, 2)}</span>
      </span>
    );
  }
  return (
    <span className="flex h-full items-center gap-2 pl-1.5 pr-3">
      <Ring progress={f.progress} size={28} stroke={3} smooth={false} track="var(--kt-track)" />
      <span className="t-d-s tabular-nums text-[var(--ink)]">{fmt(f.left)}</span>
    </span>
  );
}

/**
 * The other dock chips, at the sample moment (Sat 5 Dec, 21:27, New York), so
 * they agree with the desk's clock and calendar: the weather, a clock, today's
 * next event and the CPU.
 */
export const CHIP_WIDTH: Record<string, number> = { weather: 86, clock: 84, calendar: 188, system: 112 };

export function SampleChip({ id }: { id: string }) {
  if (id === "weather")
    return (
      <span className="flex h-full items-center gap-2 pl-2 pr-3">
        <WeatherPartlyCloudyNight20Regular style={{ width: 20, height: 20 }} className="shrink-0" aria-hidden />
        <span className="t-d-s tabular-nums">64°</span>
        <span className="sr-only">New York, partly cloudy</span>
      </span>
    );
  if (id === "clock")
    return (
      <span className="flex h-full flex-col justify-center px-3">
        <span className="t-d-s leading-[18px] tabular-nums">21:27</span>
        <span className="t-caption text-[var(--ink-2)]">Sat 5 Dec</span>
      </span>
    );
  if (id === "calendar")
    return (
      <span className="flex h-full items-center gap-2 pl-1.5 pr-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-text)]" aria-hidden>
          <CalendarLtr16Regular style={{ width: 16, height: 16 }} />
        </span>
        <span className="min-w-0">
          <span className="t-label block truncate font-semibold">Call with Alex Morgan</span>
          <span className="t-caption block text-[var(--ink-2)]">Now, until 22:00</span>
        </span>
      </span>
    );
  return (
    <span className="flex h-full items-center gap-2 pl-2 pr-3">
      <DeveloperBoard16Regular style={{ width: 16, height: 16 }} className="shrink-0" aria-hidden />
      <span className="t-d-s tabular-nums">34%</span>
      <span className="t-caption text-[var(--ink-2)]">CPU</span>
    </span>
  );
}

/**
 * The status group (Wi-Fi, sound, battery) and the clock: one button that opens
 * Control Center. Its glyphs follow the panel's state.
 */
export function StatusButton({ s, dispatch, phone }: { s: TourState; dispatch: Dispatch<TourAction>; phone: boolean }) {
  const c = s.ccs;
  const vol = volumeGlyph(c);
  const g = { width: 16, height: 16 };
  return (
    <button
      type="button"
      data-demo="status"
      aria-expanded={s.cc}
      aria-label="Quick settings"
      onClick={() => dispatch({ type: "cc" })}
      className={`tt-status flex h-11 shrink-0 items-center rounded-[12px] px-1.5 text-[var(--ink)] ${phone ? "gap-2" : "gap-2.5"}`}
      data-open={s.cc ? "" : undefined}
    >
      {c.airplane ? <Airplane20Regular style={g} /> : c.wifi ? <TrayWifi style={g} /> : <WifiOff20Regular style={g} />}
      <vol.Icon style={g} />
      {c.saver ? <BatterySaver20Regular style={g} /> : <TrayBattery style={g} />}
      {c.dnd && <WeatherMoon16Filled style={g} />}
      {!phone && (
        <span className="ml-0.5 flex flex-col items-end">
          <span className="t-title tabular-nums">21:27</span>
          <span className="t-caption text-[var(--ink-2)]">Sat 5 Dec</span>
        </span>
      )}
    </button>
  );
}

/** Figma Dock button, Wallpaper: the wallpaper on screen, as a small thumbnail. */
export function WallThumb({ src, bg }: { src?: string; bg: string }) {
  return (
    <span className="grid h-11 w-12 shrink-0 place-items-center" aria-hidden>
      <span className="tt-thumb block h-[22px] w-8 overflow-hidden rounded-[6px]" style={{ background: bg } as CSSProperties}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt="" className="h-full w-full object-cover" draggable={false} />}
      </span>
    </span>
  );
}

/** Figma Dock button, Edit: a well with the glyph and "Edit"; on (accent) while the tray is open. */
export function EditButton({ on, onClick, phone }: { on: boolean; onClick: () => void; phone: boolean }) {
  return (
    <button
      type="button"
      data-demo="edit"
      aria-pressed={on}
      aria-label={on ? "Done editing the dock" : "Edit the dock"}
      onClick={onClick}
      className={`tt-edit t-title flex h-9 shrink-0 items-center gap-1.5 rounded-[12px] ${phone ? "px-2.5" : "pl-3 pr-3.5"} ${on ? "is-on" : ""}`}
    >
      {on && phone ? <Checkmark16Regular style={{ width: 16, height: 16 }} /> : <Edit16Regular style={{ width: 16, height: 16 }} />}
      {!phone && <span>Edit</span>}
    </button>
  );
}
