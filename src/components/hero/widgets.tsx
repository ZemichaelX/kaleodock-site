"use client";

import { ArrowDownload16Regular, CheckboxChecked16Regular, DeveloperBoard16Regular, Eye16Regular, Gauge16Regular, Pause16Filled, Play16Filled, Temperature16Regular } from "@fluentui/react-icons";
import { RollingNumber } from "@/components/motion";
import { useEffect } from "react";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { fmtHms, fps, series, sparkPath, stream } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { SAMPLE_START, useMinuteLive, useNow, useNowMs, useReducedMotion, useTick } from "@/lib/state";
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
}: {
  progress: number;
  size?: number;
  stroke?: number;
  track?: string;
  /** Ease the sweep between ticks. Off in the dock: a 25 minute ring moves a fraction of a pixel a second, and the transition would repaint it every frame. */
  smooth?: boolean;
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
        strokeLinecap="round"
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
  if (!w.data) return null;
  const d = describe(w.data.code);
  return { live: false, temp: w.data.temp, label: d.label, sky: d.sky, isDay: w.data.isDay, data: w.data };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ---------- Dock widgets (round 15, Figma 392:21335 and 392:21241) ----------
   Each widget in the dock is a chip with its own glass: 40px tall, radius 20,
   6px in on the left and 12px on the right, 8px between its parts. Widths are
   fixed (Figma), so the dock's collapse rules (Dock.tsx) can work from them
   without measuring, and a changing value never shifts its neighbours.
   Calendar and Now playing have a compact form for tight docks: the date tile
   alone, and the art with play or pause. */

/**
 * Chip widths in px, as drawn in Figma (the Widgets page's Size=Dock variants; GitHub,
 * To-dos and Network are the 1920 dock's). Round 25: the Game and Stream chips and the
 * 1920 ones follow their Dock variants, one line each (FPS 111, GPU 123, Live 131,
 * Viewers 95, GitHub 104, To-dos 92, Network 119); they were two-line chips before.
 */
export const WIDGET_WIDTH: Record<WidgetId, number> = {
  pomodoro: 102,
  calendar: 176,
  nowplaying: 164,
  weather: 78,
  system: 127,
  github: 104,
  todos: 92,
  network: 119,
  clock: 96,
  fps: 111,
  gputemp: 123,
  livetimer: 131,
  viewers: 95,
};
/** Compact chips (labels hidden): the date tile; the art and pause. */
export const WIDGET_COMPACT: Partial<Record<WidgetId, number>> = { calendar: 44, nowplaying: 72 };

/* Type: values in Display S (18/22 SemiBold), titles 12/16 Medium, captions 11/14 Medium,
   a unit after a value (Figma "days", "FPS", "GPU", "live") 12/16 Medium. */
const val = "t-d-s t-trim whitespace-nowrap tracking-[-0.01em] text-[var(--ink)] tabular-nums";
const ttl = "block whitespace-nowrap text-[12px] leading-[16px] font-medium text-[var(--ink)]";
const cap = "block whitespace-nowrap t-caption tracking-[0.01em] text-[var(--ink-2)]";
const unit = "whitespace-nowrap t-label text-[var(--ink-2)]";
const row = "flex h-full w-full min-w-0 items-center gap-2 pl-1.5 pr-3 text-left";
/** A one-line reading chip (Figma Size=Dock): 12 in on both sides, 8 between the parts. */
const line = "flex h-full w-full min-w-0 items-center gap-2 px-3";
const g16 = { width: 16, height: 16 };

/** Figma Focus timer chip: a 28px ring and the time left. A press pauses or resumes. */
function DockPomodoro() {
  const p = usePomodoro();
  return (
    <button type="button" onClick={pomodoro.toggle} aria-label={`${p.running ? "Pause" : "Start"} focus timer, ${p.label} left`} className={row}>
      {/* Round 25b: a track that holds 3:1 on its own (at 16% it was all a timer that has just
          started shows: 1.6:1 to 2.6:1). */}
      <Ring progress={p.progress} size={28} stroke={3} smooth={false} track="rgb(var(--ink-rgb) / 0.5)" />
      <span className={val}>
        <RollingNumber value={p.label} dir="down" />
      </span>
    </button>
  );
}

/** Figma Calendar chip: the date tile, then what's on and until when. Compact: the tile alone. */
function DockCalendar({ compact }: { compact: boolean }) {
  // Round 24: the sample moment until the clock runs (server and hydration), like the tray's
  // clock, so the chip paints whole from the first frame; the live value is the same minute.
  const now = useMinuteLive() ?? SAMPLE_START;
  const e = nextEvent(now);
  const tile = (
    <span className="flex h-8 w-[30px] shrink-0 flex-col items-center justify-center rounded-[8px] bg-[var(--chip-strong,rgb(var(--ink-rgb)/0.14))] leading-none">
      <span className="dock-cal-day text-[11px] font-medium uppercase leading-[14px] tracking-[0.01em] text-[var(--ink-2)]">{DAYS[now.getDay()]}</span>
      <span className="-mt-0.5 text-[14px] font-semibold leading-[18px] tabular-nums text-[var(--ink)]">{now.getDate()}</span>
    </span>
  );
  if (compact)
    return (
      <div className="flex h-full w-full items-center justify-center px-1.5" title={`${e.title}, ${e.when}`}>
        {tile}
        <span className="sr-only">{`${e.title}, ${e.when}`}</span>
      </div>
    );
  return (
    <div className={row}>
      {tile}
      <span className="min-w-0">
        <span className={`${ttl} truncate`}>{e.title}</span>
        <span className={`${cap} truncate tabular-nums`}>{e.when}</span>
      </span>
    </div>
  );
}

/** Figma Weather chip: the sky and the temperature. */
function DockWeather() {
  const w = useWeatherReading();
  const u = useTempUnit();
  return (
    <div className="flex h-full w-full min-w-0 items-center gap-2 pl-2 pr-3" title={w ? `${CITY.name}, sample reading` : undefined}>
      {w ? <WeatherGlyph sky={w.sky} isDay={w.isDay} size={20} /> : <span className="skeleton h-5 w-5 shrink-0 rounded-[6px]" aria-hidden />}
      {/* Until the first reading arrives: a shimmering bar the size of the temperature, never a bare degree sign. */}
      <span className={val}>{w ? <RollingNumber value={`${temp(w.temp, u)}°`} /> : <span className="skeleton my-[2px] block h-4 w-9 rounded-[6px]" aria-label="Loading weather" />}</span>
      <span className="sr-only">{CITY.name}</span>
    </div>
  );
}

/** Figma CPU chip: the board glyph, the load and a 32px trace. Game shows the GPU's temperature. */
function DockSystem({ scene }: { scene: SceneId }) {
  const tick = useTick();
  const gpu = scene === "game";
  const s = series(tick, gpu ? 0.62 : 0.34, gpu ? 0.3 : 0.32, gpu ? 3 : 11);
  const value = gpu ? `${fps(tick).gpu}°` : `${Math.round(s[s.length - 1] * 100)}%`;
  const path = sparkPath(s, 32, 14);
  return (
    <div className="flex h-full w-full min-w-0 items-center gap-2 px-3" aria-label={`${gpu ? "GPU" : "CPU"} ${value}`}>
      <DeveloperBoard16Regular className="shrink-0 text-[var(--ink)]" style={{ width: 16, height: 16 }} aria-hidden />
      <span className={val}>
        <RollingNumber value={value} />
      </span>
      <svg width="32" height="16" viewBox="0 -1 32 16" className="shrink-0 overflow-visible" aria-hidden>
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Figma Now playing chip: the art, the title over the artist, play or pause. Compact: art and the button. */
function DockNowPlaying({ compact }: { compact: boolean }) {
  const m = useMusic();
  return (
    <button type="button" onClick={music.toggle} aria-label={m.playing ? `Pause ${m.track.title}` : `Play ${m.track.title}`} className={row}>
      {m.index === 0 ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/painted/hero/low-tide-study-s.webp" alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="shrink-0">
          <AlbumArt track={m.index} size={28} radius={14} />
        </span>
      )}
      {!compact && (
        <span className="min-w-0 flex-1">
          <span className={`${ttl} truncate`}>{m.track.title}</span>
          <span className={`${cap} truncate`}>{m.track.artist}</span>
        </span>
      )}
      <span className="shrink-0 text-[var(--ink)]">{m.playing ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}</span>
    </button>
  );
}

/** The 1920 dock (Figma Dock variants): a GitHub streak, the to-dos left, the network's download rate. */
function DockGithub() {
  return (
    <div className={line} aria-label="GitHub streak, 23 days">
      <span className="kt-logo-mono block h-4 w-4 shrink-0" style={{ ["--logo" as string]: "url(/logos/github.svg)" }} aria-hidden />
      <span className={val}>23</span>
      <span className={unit}>days</span>
    </div>
  );
}
function DockTodos() {
  return (
    <div className={line} aria-label="To-dos, 4 left">
      <CheckboxChecked16Regular className="shrink-0 text-[var(--ink)]" style={g16} aria-hidden />
      <span className={val}>4 left</span>
    </div>
  );
}
function DockNetwork() {
  const tick = useTick();
  const s = series(tick, 0.42, 0.3, 17);
  // Megabits a second, as the Network speed widget says it (84.2 Mb/s down at the sample moment).
  const v = String(Math.round(s[s.length - 1] * 200));
  return (
    <div className={line} aria-label={`Network, ${v} Mb/s down`}>
      <ArrowDownload16Regular className="shrink-0 text-[var(--ink)]" style={g16} aria-hidden />
      <span className={val}>
        <RollingNumber value={v} /> Mb/s
      </span>
    </div>
  );
}

function DockClock() {
  const now = useNow();
  return (
    <div className="flex h-full flex-col items-start justify-center px-3">
      <div className={`${val}`}>
        {now ? (
          <>
            <RollingNumber value={String(now.getHours()).padStart(2, "0")} dir="up" />
            <span className="clock-colon">:</span>
            <RollingNumber value={String(now.getMinutes()).padStart(2, "0")} dir="up" />
          </>
        ) : (
          <span className="skeleton my-[2px] block h-[18px] w-[52px] rounded-[6px]" aria-label="Loading time" />
        )}
      </div>
      {/* A placeholder keeps the line's height before the clock knows the date, so the time doesn't jump. */}
      <span className={cap}>{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "\u00a0"}</span>
    </div>
  );
}

/* ---------- Game and Stream (round 13): what used to be in the Island now sits in the dock ---------- */

/** Game: frames per second (Figma FPS counter, Size=Dock). */
function DockFps() {
  const f = fps(useTick());
  return (
    <div className={line} aria-label={`${f.fps} frames per second, 1% low ${f.low}`}>
      <Gauge16Regular className="shrink-0 text-[var(--ink)]" style={g16} aria-hidden />
      <span className={val}>
        <RollingNumber value={String(f.fps)} />
      </span>
      <span className={unit}>FPS</span>
    </div>
  );
}

/** Game: the GPU's temperature (Figma GPU temperature, Size=Dock). */
function DockGpuTemp() {
  const f = fps(useTick());
  return (
    <div className={line}>
      <Temperature16Regular className="shrink-0 text-[var(--accent)]" style={g16} aria-hidden />
      <span className={val}>
        <RollingNumber value={`${f.gpu}°C`} />
      </span>
      <span className={unit}>GPU</span>
    </div>
  );
}

/** Stream: how long you've been live (Figma Live timer, Size=Dock): the red dot, the time, "live". */
function DockLiveTimer() {
  const s = stream(useTick());
  return (
    <div className={line}>
      <span className="live-dot h-2 w-2 shrink-0 rounded-full bg-[#E5484D]" aria-hidden />
      <span className={val}>{fmtHms(s.live)}</span>
      <span className={unit}>live</span>
    </div>
  );
}

/** Stream: viewers right now (Figma Viewer count, Size=Dock). */
function DockViewers() {
  const s = stream(useTick());
  return (
    <div className={line} aria-label={`${s.viewers.toLocaleString("en-US")} viewers`}>
      <Eye16Regular className="shrink-0 text-[var(--accent)]" style={g16} aria-hidden />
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
      return <DockCalendar compact={compact} />;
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
