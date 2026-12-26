"use client";

import { Named } from "@/components/ui/Named";
import { KitCloudLightning20 } from "@/components/icons/kitset/KitCloudLightning20";
import { KitCloudSnow20 } from "@/components/icons/kitset/KitCloudSnow20";
import { KitCalendar20 } from "@/components/icons/kitset/KitCalendar20";
import { KitCheckbox20 } from "@/components/icons/kitset/KitCheckbox20";
import { KitCloud20 } from "@/components/icons/kitset/KitCloud20";
import { KitCloudDrizzle20 } from "@/components/icons/kitset/KitCloudDrizzle20";
import { KitCloudFog20 } from "@/components/icons/kitset/KitCloudFog20";
import { KitCloudMoon20 } from "@/components/icons/kitset/KitCloudMoon20";
import { KitCloudRain20 } from "@/components/icons/kitset/KitCloudRain20";
import { KitCloudSun20 } from "@/components/icons/kitset/KitCloudSun20";
import { KitCpu20 } from "@/components/icons/kitset/KitCpu20";
import { KitDownload20 } from "@/components/icons/kitset/KitDownload20";
import { KitEye20 } from "@/components/icons/kitset/KitEye20";
import { KitFps20 } from "@/components/icons/kitset/KitFps20";
import { KitMoon20 } from "@/components/icons/kitset/KitMoon20";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitSun20 } from "@/components/icons/kitset/KitSun20";
import { KitTemperatureCelsius20 } from "@/components/icons/kitset/KitTemperatureCelsius20";
import { RollingNumber } from "@/components/motion";
import { useEffect } from "react";
import { fmtHms, fps, series, sparkPath, stream } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { SAMPLE_START, clockParts, formatHM, useClockMode, useHour12, useMinuteLive, useNowMs, useReducedMotion, useTick } from "@/lib/state";
import { CITY, describe, temp, useTempUnit, useWeather } from "@/lib/weather";
import {
  POMODORO_LENGTH,
  QUEUE,
  advanceIfEnded,
  armMusic,
  armPomodoro,
  music,
  musicPosition,
  musicStore,
  pomodoro,
  pomodoroLeft,
  pomodoroStore,
  useStore,
} from "@/lib/widgetState";

/* ---------- Shared pieces ---------- */

export function Ring({
  progress,
  size = 44,
  stroke = 4,
  track = "var(--ink-4)",
  smooth = true,
  cap = "round",
}: {
  progress: number;
  size?: number;
  stroke?: number;
  track?: string;
  /** Ease the sweep between ticks. Off in the dock: a 25 minute ring moves a fraction of a pixel a second, and the transition would repaint it every frame. */
  smooth?: boolean;
  /** The sweep's ends (the dock's 20px ring: butt, as Figma draws it). */
  cap?: "round" | "butt";
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  // The sweep eases between ticks; under reduced motion it steps.
  const reduced = useReducedMotion() || !smooth;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke="var(--td-accent, var(--accent))"
        strokeWidth={stroke}
        strokeLinecap={cap}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - progress)}
        style={{ transition: reduced ? "none" : "stroke-dashoffset 1s linear" }}
      />
    </svg>
  );
}

export function Waveform({ bars = 12, height = 16, playing = true, className = "" }: { bars?: number; height?: number; playing?: boolean; className?: string }) {
  return (
    <span className={`wave flex items-center gap-[2px] ${playing ? "" : "is-paused"} ${className}`} style={{ height }} aria-hidden>
      {Array.from({ length: bars }, (_, i) => (
        <span
          key={i}
          className="wave-bar block w-[2px] rounded-[1px]"
          style={{
            height: "100%",
            background: "var(--accent)",
            animationDelay: `${-((i * 137) % 900)}ms`,
            animationDuration: `${700 + ((i * 53) % 500)}ms`,
          }}
        />
      ))}
    </span>
  );
}

/** Which track each scene shows. */
export const SCENE_TRACK: Record<SceneId, number> = { desktop: 0, focus: 0, game: 1, stream: 2, chill: 3, night: 4, code: 2, create: 3 };

export function AlbumArt({ track, size = 44, radius = 8 }: { track: number; size?: number | string; radius?: number }) {
  const [a, b, c] = QUEUE[track].art;
  return (
    <span
      className="block shrink-0"
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        background: `radial-gradient(70% 70% at 30% 25%, ${c} 0%, transparent 60%), radial-gradient(80% 80% at 80% 90%, ${a} 0%, transparent 70%), linear-gradient(140deg, ${a}, ${b})`,
        boxShadow: "inset 0 0 0 1px rgba(255,253,248,0.12)",
      }}
    />
  );
}

export function ProgressBar({ value, className = "", height = 3 }: { value: number; className?: string; height?: number }) {
  return (
    <span className={`block overflow-hidden rounded-full bg-[rgb(var(--ink-rgb)/0.16)] ${className}`} style={{ height }} aria-hidden>
      <span className="block h-full origin-left rounded-full bg-[var(--accent)] transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${Math.max(0, Math.min(1, value))})` }} />
    </span>
  );
}

export function fmt(sec: number) {
  // The shared tick can trail a fresh play click by a beat, so clamp below zero.
  const t = Number.isFinite(sec) && sec > 0 ? sec : 0;
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

/* ---------- Live hooks ---------- */

export function usePomodoro() {
  const p = useStore(pomodoroStore);
  const now = useNowMs();
  useEffect(() => armPomodoro(), []);
  const left = pomodoroLeft(p, now || p.endsAt - p.left * 1000);
  return { ...p, left, label: fmt(left), progress: 1 - left / POMODORO_LENGTH };
}

export function useMusic() {
  const m = useStore(musicStore);
  const now = useNowMs();
  useEffect(() => armMusic(), []);
  useEffect(() => {
    if (now) advanceIfEnded(now);
  }, [now]);
  const t = QUEUE[m.index];
  const pos = musicPosition(m, now);
  return { ...m, track: t, pos, progress: pos / t.length };
}

/**
 * A made-up day, so "next event" is always believable. Shown as "Sample events".
 * Titles stay within 84px at 13px semibold, so they fit the 156px dock pill
 * and the S widget without truncating.
 */
export const AGENDA = [
  { time: "09:00", end: "09:30", title: "Standup", place: "Video call" },
  { time: "09:30", end: "11:00", title: "Deep work", place: "Focus scene" },
  { time: "11:00", end: "12:00", title: "Design review", place: "Room 2.14" },
  { time: "12:30", end: "13:30", title: "Lunch with Jo", place: "Cafe Lumen" },
  { time: "14:00", end: "14:30", title: "Emails", place: "Inbox" },
  { time: "15:00", end: "16:30", title: "Seminar", place: "Room 1.02" },
  { time: "17:00", end: "18:00", title: "Gym", place: "Downtown" },
  { time: "19:30", end: "20:30", title: "Dinner out", place: "Home" },
  // The call every other calendar on the site shows as "Now" at the sample moment (21:27).
  { time: "21:00", end: "22:00", title: "Call with Alex Morgan", place: "Video call" },
];

export function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function nextEvent(now: Date) {
  const mins = now.getHours() * 60 + now.getMinutes();
  // An event under way counts as "Now", so the dock agrees with the calendars that show the call as on.
  const on = AGENDA.find((x) => minutesOf(x.time) <= mins && mins < minutesOf(x.end));
  if (on) return { ...on, when: `Now, until ${on.end}`, tomorrow: false, on: true };
  const e = AGENDA.find((x) => minutesOf(x.time) > mins);
  if (e) {
    const d = minutesOf(e.time) - mins;
    return { ...e, when: d < 60 ? `in ${d} min` : e.time, tomorrow: false, on: false };
  }
  return { ...AGENDA[0], when: `Tomorrow ${AGENDA[0].time}`, tomorrow: true, on: false };
}

/** The one weather reading every dock, Island and taskbar shows: the New York sample at 21:27 on Sat 5 Dec. */
export function useWeatherReading() {
  const w = useWeather();
  // KD-467: the reading stays the New York sample; in the hero its day or night follows the visitor's
  // own hour (06:00 to 18:00 is day), so the icon is right by day and by night.
  const real = useClockMode() === "real";
  const now = useMinuteLive();
  if (!w.data) return null;
  const d = describe(w.data.code);
  const isDay = real && now ? now.getHours() >= 6 && now.getHours() < 18 : w.data.isDay;
  return { live: false, temp: w.data.temp, label: d.label, sky: d.sky, isDay, data: w.data };
}


/* ---------- Dock tiles: one anatomy (round 25d, Figma 818:77074) ----------
   Every tile in every dock (the hero's, and the docks drawn in the sections, which compose
   these same parts) is a 40px pill: a 20px leading slot (a Kitset glyph, a 20px ring or a
   20px cover), the value in Display/Dock (Funnel Display Regular 17/22, tabular figures) with
   its unit in ink 2, and secondary text in Text/Label (12/16 Medium) ink 2; 12px side padding,
   8px between the parts. No badges and no progress bars (not in v1).
   Widths are fixed at what the content hugs for the sample values (Figma), so the dock's
   collapse rules (Dock.tsx, DockFace.tsx) work from them without measuring, and a value that
   ticks never shifts its neighbours (tabular figures keep its width).
   Now playing has a compact form for tight docks: the cover with play or pause. The Calendar
   has none: on a tight dock it is the first tile to go (round 32). */

/**
 * Chip widths in px at 1x: the content's own width for the sample values, plus the 12px
 * padding on each side (measured in Funnel Display and Funnel Sans, round 25d,
 * docs/review/round-25/r25d/dock/scripts/measure.js). Now playing fits its longest title;
 * Network fits three digits.
 */
export const WIDGET_WIDTH: Record<WidgetId, number> = {
  pomodoro: 95,
  calendar: 170,
  nowplaying: 160,
  weather: 78,
  system: 126,
  github: 104,
  todos: 88,
  network: 117,
  clock: 119,
  fps: 110,
  gputemp: 122,
  livetimer: 136,
  viewers: 95,
};
/** Compact chips: Now playing's cover and pause. */
export const WIDGET_COMPACT: Partial<Record<WidgetId, number>> = { nowplaying: 68 };

/** The tile's row: 12px in on both sides, 8px between the parts. */
export const TILE_ROW = "flex h-full w-full min-w-0 items-center gap-2 px-3 text-left";
/** Display/Dock: the value (Funnel Display Regular 17/22, tabular figures). */
const val = "t-dock";
/** A unit that belongs to the value (°, %): the value's type in ink 2. */
const unitSym = "t-dock text-[var(--ink-2)]";
/** A word after the value (days, FPS, live): Text/Label in ink 2. */
const unitWord = "t-label whitespace-nowrap text-[var(--ink-2)]";
const ttl = "block truncate whitespace-nowrap t-label text-[var(--ink)]";
const sub = "block truncate whitespace-nowrap t-label text-[var(--ink-2)]";
const g20 = { width: 20, height: 20 };

/** Figma Focus timer: a 20px ring and the time left. The face, for the hero's timer and the tour's. */
export function TimerFace({ label, progress }: { label: string; progress: number }) {
  return (
    <>
      {/* Round 25b: a track that holds 3:1 on its own (at 18% it was all a timer that has just
          started shows: 1.6:1 to 2.6:1). Figma's 1.5px stroke, butt ends. Round 34b: 60%, as
          the 1.75px stroke never covers a pixel whole: at 50% it read 2.98:1 on Desktop's light
          dock and 2.95:1 on Chill's in CI (a session a few seconds in). */}
      <Ring progress={progress} size={20} stroke={1.75} smooth={false} track="rgb(var(--ink-rgb) / 0.6)" cap="butt" />
      <span className={val}>
        <RollingNumber value={label} dir="down" />
      </span>
    </>
  );
}

/** Figma Now playing: the 20px cover, the title over the artist, play or pause. Compact: the cover and the button. */
export function NowPlayingFace({ track, title, artist, playing, compact }: { track: number; title: string; artist: string; playing: boolean; compact: boolean }) {
  return (
    <>
      {track === 0 ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/painted/hero/low-tide-study-s.webp" alt="" width={20} height={20} className="h-5 w-5 shrink-0 rounded-[6px] object-cover" draggable={false} />
      ) : (
        <AlbumArt track={track} size={20} radius={6} />
      )}
      {!compact && (
        <span className="min-w-0 flex-1">
          <span className={ttl}>{title}</span>
          <span className={sub}>{artist}</span>
        </span>
      )}
      <span className="grid h-5 w-4 shrink-0 place-items-center text-[var(--ink)]">{playing ? <KitPauseSolid16 style={{ width: 16, height: 16 }} /> : <KitPlaySolid16 style={{ width: 16, height: 16 }} />}</span>
    </>
  );
}

/**
 * Figma Dock tile/Clock "A3b" (425:22900): the time in Display/S 18, cut to its cap height; a
 * hairline; the date in Text/Caps on two lines, the day in ink 2 over the day and month in ink.
 * The date block is 20 tall, centred on the time's cap height as in Figma (.td-clock-date).
 * Compact: the time alone. The same face for the tray's Clock and the Clock widget, in every
 * dock. The minute digits come in from 4px below.
 */
export function ClockFace({ now, compact = false, reduced = false }: { now: Date | null; compact?: boolean; reduced?: boolean }) {
  // KD-467: inside the hero the visitor's own time, in 12 hours with a small "AM"/"PM" when their
  // system uses them; hidden (its space kept) until the first client tick.
  const h12 = useHour12();
  const pending = useClockMode() === "real" && !now;
  const hide = pending ? ({ visibility: "hidden" } as const) : undefined;
  const p = clockParts(now, h12);
  const [hh, mm] = p.hm.split(":");
  return (
    <>
      <span className="td-clock-time" style={hide}>
        {hh}:
        <span className="td-mm" key={mm} data-reduced={reduced ? "" : undefined}>
          {mm}
        </span>
        {p.ampm && <span className="td-clock-ampm">{p.ampm}</span>}
      </span>
      {!compact && (
        <>
          <span className="td-clock-rule" aria-hidden />
          <span className="td-clock-date" style={hide}>
            <span className="t-caps text-[var(--ink-2)]">{p.day}</span>
            <span className="t-caps text-[var(--ink)]">{p.dayMonth}</span>
          </span>
        </>
      )}
    </>
  );
}

/** Weather glyphs at 20, by sky and day or night (Kitset; snow and thunderstorm wait for Design). */
function SkyGlyph({ sky, isDay }: { sky: string; isDay: boolean }) {
  const G =
    sky === "clear"
      ? isDay
        ? KitSun20
        : KitMoon20
      : sky === "partly"
        ? isDay
          ? KitCloudSun20
          : KitCloudMoon20
        : sky === "cloudy"
          ? KitCloud20
          : sky === "fog"
            ? KitCloudFog20
            : sky === "drizzle"
              ? KitCloudDrizzle20
              : sky === "rain"
                ? KitCloudRain20
                : sky === "snow"
                  ? KitCloudSnow20
                  : KitCloudLightning20;
  return <G className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />;
}

function DockPomodoro() {
  const p = usePomodoro();
  return (
    <button type="button" onClick={pomodoro.toggle} className={TILE_ROW}>
      <Named name={`${p.running ? "Pause" : "Start"} focus timer, ${p.label} left`}>
        <TimerFace label={p.label} progress={p.progress} />
      </Named>
    </button>
  );
}

/**
 * Figma Calendar: the calendar glyph, then what's on and until when. Always the next event:
 * the clock tile already shows the date, so on a dock too tight for it the Calendar goes
 * first instead of shrinking (round 32, owner; Dock.tsx fitBottom, DockFace.tsx fitFull).
 */
function DockCalendar() {
  // Round 24: the sample moment until the clock runs (server and hydration), like the tray's
  // clock, so the chip paints whole from the first frame; the live value is the same minute.
  // KD-467: in the hero the next event is counted from the visitor's own time; until it is read the
  // chip keeps its space and shows nothing (no made-up "in 33 min").
  const live = useMinuteLive();
  const real = useClockMode() === "real";
  const h12 = useHour12();
  const now = live ?? SAMPLE_START;
  const e = nextEvent(now);
  const when = h12 ? e.when.replace(/\b\d{2}:\d{2}\b/g, (t) => formatHM(t, true)) : e.when;
  const hide = real && !live ? ({ visibility: "hidden" } as const) : undefined;
  const glyph = <KitCalendar20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />;
  return (
    <div className={TILE_ROW}>
      {glyph}
      <span className="min-w-0" style={hide}>
        <span className={ttl}>{e.title}</span>
        <span className={`${sub} tabular-nums`}>{when}</span>
      </span>
    </div>
  );
}

function DockWeather() {
  const w = useWeatherReading();
  const u = useTempUnit();
  return (
    <div className={TILE_ROW} title={w ? `${CITY.name}, sample reading` : undefined}>
      {w ? <SkyGlyph sky={w.sky} isDay={w.isDay} /> : <span className="skeleton h-5 w-5 shrink-0 rounded-[6px]" aria-hidden />}
      {/* Until the first reading arrives: a shimmering bar the size of the temperature, never a bare degree sign. */}
      {w ? (
        <span className="flex items-baseline">
          <span className={val}>
            <RollingNumber value={String(temp(w.temp, u))} />
          </span>
          <span className={unitSym}>°</span>
        </span>
      ) : (
        <span className="skeleton my-[3px] block h-4 w-8 rounded-[6px]" aria-label="Loading weather" />
      )}
      <span className="sr-only">{CITY.name}</span>
    </div>
  );
}

/** Figma CPU: the board glyph, the load and a 32px trace. Game shows the GPU's temperature. */
function DockSystem({ scene }: { scene: SceneId }) {
  const tick = useTick();
  const gpu = scene === "game";
  const s = series(tick, gpu ? 0.62 : 0.34, gpu ? 0.3 : 0.32, gpu ? 3 : 11);
  const n = gpu ? fps(tick).gpu : Math.round(s[s.length - 1] * 100);
  const path = sparkPath(s, 32, 14);
  return (
    <div className={TILE_ROW} aria-label={`${gpu ? "GPU" : "CPU"} ${n}${gpu ? "°" : "%"}`}>
      <KitCpu20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />
      <span className="flex items-baseline">
        <span className={val}>
          <RollingNumber value={String(n)} />
        </span>
        <span className={unitSym}>{gpu ? "°" : "%"}</span>
      </span>
      <svg width="32" height="16" viewBox="0 -1 32 16" className="shrink-0 overflow-visible" aria-hidden>
        <path d={path} fill="none" stroke="var(--td-accent, var(--accent))" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function DockNowPlaying({ compact }: { compact: boolean }) {
  const m = useMusic();
  return (
    <button type="button" onClick={music.toggle} aria-label={m.playing ? `Pause ${m.track.title}` : `Play ${m.track.title}`} className={TILE_ROW}>
      <NowPlayingFace track={m.index} title={m.track.title} artist={m.track.artist} playing={m.playing} compact={compact} />
    </button>
  );
}

/** The 1920 dock (Figma Dock variants): a GitHub streak, the to-dos left, the network's download rate. */
function DockGithub() {
  return (
    <div className={TILE_ROW} aria-label="GitHub streak, 23 days">
      <span className="kt-logo-mono block h-5 w-5 shrink-0" style={{ ["--logo" as string]: "url(/logos/github.svg)" }} aria-hidden />
      <span className={val}>23</span>
      <span className={unitWord}>days</span>
    </div>
  );
}
function DockTodos() {
  return (
    <div className={TILE_ROW} aria-label="To-dos, 4 left">
      <KitCheckbox20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />
      <span className={val}>4</span>
      <span className={unitWord}>left</span>
    </div>
  );
}
function DockNetwork() {
  const tick = useTick();
  const s = series(tick, 0.42, 0.3, 17);
  // Megabits a second, as the Network speed widget says it (84.2 Mb/s down at the sample moment).
  const v = String(Math.round(s[s.length - 1] * 200));
  return (
    <div className={TILE_ROW} aria-label={`Network, ${v} Mb/s down`}>
      <KitDownload20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />
      <span className={val}>
        <RollingNumber value={v} />
      </span>
      <span className={unitWord}>Mb/s</span>
    </div>
  );
}

/** The Clock widget: the tray Clock's face (ClockFace), in a chip. */
function DockClock() {
  const now = useMinuteLive();
  const reduced = useReducedMotion();
  return (
    <div className="flex h-full w-full min-w-0 items-center justify-center gap-2">
      <ClockFace now={now} reduced={reduced} />
    </div>
  );
}

/* ---------- Game and Stream (round 13): what used to be in the Island now sits in the dock ---------- */

/** Game: frames per second (Figma FPS counter, Size=Dock). */
function DockFps() {
  const f = fps(useTick());
  return (
    <div className={TILE_ROW} aria-label={`${f.fps} frames per second, 1% low ${f.low}`}>
      <KitFps20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />
      <span className={val}>
        <RollingNumber value={String(f.fps)} />
      </span>
      <span className={unitWord}>FPS</span>
    </div>
  );
}

/** Game: the GPU's temperature (Figma GPU temperature, Size=Dock). */
function DockGpuTemp() {
  const f = fps(useTick());
  return (
    <div className={TILE_ROW} aria-label={`GPU ${f.gpu}°C`}>
      <KitTemperatureCelsius20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />
      <span className="flex items-baseline">
        <span className={val}>
          <RollingNumber value={String(f.gpu)} />
        </span>
        <span className={unitSym}>°C</span>
      </span>
      <span className={unitWord}>GPU</span>
    </div>
  );
}

/** Stream: how long you've been live (Figma Live timer, Size=Dock): the red dot, the time, "live". */
function DockLiveTimer() {
  const s = stream(useTick());
  return (
    <div className={TILE_ROW}>
      <span className="grid h-5 w-5 shrink-0 place-items-center" aria-hidden>
        <span className="live-dot h-2 w-2 rounded-full bg-[#E5484D]" />
      </span>
      <span className={val}>{fmtHms(s.live)}</span>
      <span className={unitWord}>live</span>
    </div>
  );
}

/** Stream: viewers right now (Figma Viewer count, Size=Dock). */
function DockViewers() {
  const s = stream(useTick());
  return (
    <div className={TILE_ROW} aria-label={`${s.viewers.toLocaleString("en-US")} viewers`}>
      <KitEye20 className="shrink-0 text-[var(--ink)]" style={g20} aria-hidden />
      <span className={val}>
        <RollingNumber value={s.viewers.toLocaleString("en-US")} />
      </span>
    </div>
  );
}

export function Widget({ id, scene, compact = false }: { id: WidgetId; scene: SceneId; compact?: boolean }) {
  switch (id) {
    case "pomodoro":
      return <DockPomodoro />;
    case "calendar":
      return <DockCalendar />;
    case "weather":
      return <DockWeather />;
    case "system":
      return <DockSystem scene={scene} />;
    case "nowplaying":
      return <DockNowPlaying compact={compact} />;
    case "clock":
      return <DockClock />;
    case "fps":
      return <DockFps />;
    case "gputemp":
      return <DockGpuTemp />;
    case "livetimer":
      return <DockLiveTimer />;
    case "viewers":
      return <DockViewers />;
    case "github":
      return <DockGithub />;
    case "todos":
      return <DockTodos />;
    case "network":
      return <DockNetwork />;
  }
}
