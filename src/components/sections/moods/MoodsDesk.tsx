"use client";

/**
 * The Scene desk in "Seven moods. One key." (Figma component set "Scenes desk",
 * 142:5808): one desk per Scene, its glass wallpaper, the Island in the Scene's
 * moment, the alert pill where the Scene holds alerts, four widgets (M and two S
 * on the left, L on the right) and the dock. Device=Phone (358 x 520) drops the
 * pill and the L widget and keeps Start, two apps and one chip in the dock.
 *
 * Its own chunk (MoodsSection loads it as the section comes near). The desk is
 * drawn at its design size (1280 wide, 358 on phones) and scaled down only on
 * narrower frames; wider frames lay it out at real size, anchored like a desktop
 * (the widgets on the right, the Island and dock centred). All glass is CSS: the
 * WebGL panes belong to the hero.
 */

import { Search16Regular } from "@fluentui/react-icons";
import { TrayBattery, TrayVolume, TrayWifi } from "@/components/trayIcons";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { IslandBig } from "@/components/hero/Island";
import { AppIcon, StartGlyph } from "@/components/icons";
import { preloadWalls } from "@/components/sections/showcase/deskKit";
import { useMinuteLive } from "@/lib/state";
import { MOOD_DOCK, MOOD_IDS, MOOD_PILL, MOOD_TONE, moodTone, moodVars, moodWall, type Chip, type MoodId } from "./tone";
import * as W from "./widgets";

/** Each Scene's four widgets: M, S, S (left column) and L (right). */
const DESK: Record<MoodId, [() => ReactNode, () => ReactNode, () => ReactNode, () => ReactNode]> = {
  focus: [W.FocusM, W.TodosS, W.NoteS, W.CalendarL],
  game: [W.NowPlayingM, W.BatteryS, W.NoteS, W.CpuL],
  stream: [W.ClockM, W.NetworkS, W.TimerS, W.CpuL],
  chill: [W.WeatherM, W.HeadphonesS, W.ScreenTimeS, W.NowPlayingL],
  night: [W.ClockM, W.KeepAwakeS, W.BatteryS, W.WeatherL],
  code: [W.PullRequestsM, W.DevServersS, W.CiS, W.CpuL],
  create: [W.NowPlayingM, W.ColourS, W.FocusS, W.ClipboardL],
};

const CHIP: Record<Chip, () => ReactNode> = {
  focus: W.DockFocus,
  calendar: W.DockCalendar,
  cpu: W.DockCpu,
  nowplaying: W.DockNowPlaying,
  clock: W.DockClock,
  weather: W.DockWeather,
};

/**
 * Design widths: the phone desk is 358 (Figma). The desktop desk is 1280 x 720 in
 * Figma; it is anchored (widgets right, Island and dock centred), so it holds from
 * 1024 up and lays out at real size there; narrower frames draw it at 1024, scaled.
 */
const DESK_MIN = 1024;
const PHONE_W = 358;

const EASE = [0.2, 0.8, 0.2, 1] as const;

type Box = { w: number; h: number; scale: number };

function useBox(minW: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const fw = el.clientWidth;
      const fh = el.clientHeight;
      if (!fw || !fh) return;
      const w = Math.max(fw, minW);
      const scale = fw / w;
      const h = Math.round(fh / scale);
      setBox((b) => (b && b.w === w && b.h === h && Math.abs(b.scale - scale) < 0.001 ? b : { w, h, scale }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [minW]);
  return [ref, box] as const;
}

/** The wallpaper, crossfading on a Scene change. */
function Wall({ id, reduced }: { id: MoodId; reduced: boolean }) {
  return (
    <div className="absolute inset-0 isolate" aria-hidden>
      <AnimatePresence initial={false}>
        <motion.img
          key={id}
          src={moodWall(id)}
          alt=""
          decoding="async"
          draggable={false}
          className="absolute inset-0 h-full w-full select-none object-cover"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: { duration: reduced ? 0 : 0.6, ease: EASE } }}
          exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2, delay: reduced ? 0 : 0.6 } }}
        />
      </AnimatePresence>
    </div>
  );
}

/**
 * The Island: clear glass, 44 tall, hugging the Scene's moment. The width follows
 * the moment (measured once per change, never per frame); the moment crossfades.
 */
function DeskIsland({ id, reduced }: { id: MoodId; reduced: boolean }) {
  const [widths, setWidths] = useState<Partial<Record<MoodId, number>>>({});
  const w = widths[id];
  return (
    <motion.div
      className={`md-glass island-big md-island ${moodTone(id)} relative flex h-11 items-center justify-center overflow-hidden rounded-[22px] text-[13px]`}
      style={moodVars(id)}
      initial={false}
      animate={w ? { width: w } : undefined}
      transition={reduced ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 32, mass: 0.9 }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={id}
          className="flex shrink-0"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: reduced ? 0 : 0.3 }}
        >
          <Moment id={id} onWidth={(v) => setWidths((m) => (m[id] === v ? m : { ...m, [id]: v }))} />
        </motion.span>
      </AnimatePresence>
    </motion.div>
  );
}

/** One Island moment at its natural width (6px in on the left, 16 on the right), reported for the pill. */
function Moment({ id, onWidth }: { id: MoodId; onWidth: (w: number) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  const report = useRef(onWidth);
  useEffect(() => {
    report.current = onWidth;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => report.current(Math.ceil(el.offsetWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <span ref={ref} className="flex w-max shrink-0 pl-1.5 pr-4">
      <IslandBig scene={id} />
    </span>
  );
}

/** The taskbar clock in the dock's status cluster, as on the hero: the visitor's time, the date under it. */
function StatusClock() {
  const now = useMinuteLive();
  return (
    <span className="flex flex-col items-end">
      <span className="md-title md-ink tabular-nums">{now ? `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}` : "21:27"}</span>
      <span className="md-caption md-ink-2 whitespace-nowrap">{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "Sat 5 Dec"}</span>
    </span>
  );
}

const I16 = { width: 16, height: 16 };

/** The dock: dark clear glass on every Scene (Figma); its widget chips take the desk's tone. */
function DeskDock({ id, phone }: { id: MoodId; phone: boolean }) {
  const d = MOOD_DOCK[id];
  const apps = phone ? d.apps.slice(0, 2) : d.apps;
  const chips = phone ? d.chips.slice(0, 1) : d.chips;
  return (
    <div className="md-glass md-tone-dark flex items-center gap-1.5 rounded-[24px] px-2.5 py-2" style={moodVars(id)}>
      <span className="grid h-11 w-11 place-items-center">
        <StartGlyph size={26} />
      </span>
      {!phone && (
        <span className="md-ink grid h-11 w-11 place-items-center">
          <Search16Regular style={{ width: 20, height: 20 }} />
        </span>
      )}
      {apps.map((a) => (
        <span key={a} className="grid h-11 w-11 place-items-center">
          <AppIcon app={a} size={30} onDark />
        </span>
      ))}
      <span className="md-line-bg mx-0.5 h-7 w-px" />
      <span className={`contents ${moodTone(id)}`}>
        {chips.map((c) => {
          const C = CHIP[c];
          return <C key={c} />;
        })}
      </span>
      {!phone && (
        <>
          <span className="md-line-bg mx-0.5 h-7 w-px" />
          <span className="md-ink flex items-center gap-2.5 px-1.5">
            <TrayWifi style={I16} />
            <TrayVolume style={I16} />
            <TrayBattery style={I16} />
            <StatusClock />
          </span>
        </>
      )}
    </div>
  );
}

/** Everything on one Scene's desk but the wallpaper and the Island. */
function DeskContent({ id, phone }: { id: MoodId; phone: boolean }) {
  const [Mw, S1, S2, L] = DESK[id];
  const pill = MOOD_PILL[id];
  const tone = moodTone(id);
  if (phone)
    return (
      <>
        <div className={`absolute left-1/2 top-[76px] flex -translate-x-1/2 flex-col gap-4 ${tone}`} style={moodVars(id)}>
          <Mw />
          <div className="flex gap-4">
            <S1 />
            <S2 />
          </div>
        </div>
        <div className="absolute bottom-3.5 left-1/2 -translate-x-1/2">
          <DeskDock id={id} phone />
        </div>
      </>
    );
  return (
    <>
      {pill && (
        <div className="absolute left-[39px] top-[95px]" style={moodVars(id)}>
          <W.AlertPill accent="#FF9B82">{pill}</W.AlertPill>
        </div>
      )}
      <div className={`absolute right-[41px] top-[95px] flex gap-4 ${tone}`} style={moodVars(id)}>
        <div className="flex flex-col gap-4">
          <Mw />
          <div className="flex gap-4">
            <S1 />
            <S2 />
          </div>
        </div>
        <L />
      </div>
      <div className="absolute bottom-[23px] left-1/2 -translate-x-1/2">
        <DeskDock id={id} phone={false} />
      </div>
    </>
  );
}

export function MoodsDesk({ id, phone, reduced }: { id: MoodId; phone: boolean; reduced: boolean }) {
  const [ref, box] = useBox(phone ? PHONE_W : DESK_MIN);

  // The other Scenes' wallpapers decode in idle time, so a switch never waits on one.
  useEffect(() => preloadWalls(MOOD_IDS.map(moodWall)), []);

  return (
    <div ref={ref} className="md-desk absolute inset-0 overflow-hidden" data-tone={MOOD_TONE[id].tone}>
      <Wall id={id} reduced={reduced} />
      {box && (
        <div
          className="absolute left-0 top-0 origin-top-left"
          style={{ width: box.w, height: box.h, transform: box.scale < 0.999 ? `scale(${box.scale})` : undefined }}
        >
          <div className="absolute inset-x-0 flex justify-center" style={{ top: phone ? 16 : 23 }}>
            <DeskIsland id={id} reduced={reduced} />
          </div>
          <AnimatePresence initial={false}>
            <motion.div
              key={id}
              className="absolute inset-0"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0, transition: { duration: reduced ? 0 : 0.45, delay: reduced ? 0 : 0.12, ease: EASE } }}
              exit={{ opacity: 0, transition: { duration: reduced ? 0 : 0.2 } }}
            >
              <DeskContent id={id} phone={phone} />
            </motion.div>
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
