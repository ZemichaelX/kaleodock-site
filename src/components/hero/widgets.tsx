"use client";

import { Eye16Regular, Pause16Filled, Play16Filled, TemperatureDegreeCelsius16Regular } from "@fluentui/react-icons";
import { RollingNumber } from "@/components/motion";
import { useEffect } from "react";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { fmtHms, fps, series, sparkPath, stream } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { useMinuteLive, useNow, useNowMs, useReducedMotion, useTick } from "@/lib/state";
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
        stroke="var(--accent)"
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
  { time: "21:00", end: "22:00", title: "Call with Alex", place: "Video call" },
];

export function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function nextEvent(now: Date) {
  const mins = now.getHours() * 60 + now.getMinutes();
  // An event under way counts as "Now", so the dock agrees with the calendars that show the call as on.
  const on = AGENDA.find((x) => minutesOf(x.time) <= mins && mins < minutesOf(x.end));
  if (on) return { ...on, when: `Now, to ${on.end}`, tomorrow: false, on: true };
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

/* ---------- Dock widgets (44px tall) ---------- */

export const WIDGET_WIDTH: Record<WidgetId, number> = {
  pomodoro: 100,
  calendar: 156,
  weather: 84,
  system: 128,
  nowplaying: 168,
  clock: 96,
  fps: 104,
  gputemp: 108,
  livetimer: 112,
  viewers: 104,
};

/* One type scale for the 44px dock row: a value in Funnel Display at 17px, a title at 13px, a label at 11px; 12px side padding. */
const lbl = "block whitespace-nowrap text-[11px] leading-[14px] font-medium text-[var(--ink-2)]";
const val = "font-display font-medium text-[var(--ink)] tabular-nums tracking-[-0.01em]";
const ttl = "block whitespace-nowrap text-[13px] leading-[16px] font-semibold text-[var(--ink)]";
const row = "flex h-full w-full min-w-0 items-center gap-2 px-3 text-left";

/** Figma dock chip: a ring and the time left (Display S). A press pauses or resumes. */
function DockPomodoro() {
  const p = usePomodoro();
  return (
    <button type="button" onClick={pomodoro.toggle} aria-label={`${p.running ? "Pause" : "Start"} focus timer, ${p.label} left`} className={`${row} gap-2 pl-2`}>
      <Ring progress={p.progress} size={26} stroke={3} smooth={false} />
      <span className="t-d-s text-[var(--ink)] tabular-nums">
        <RollingNumber value={p.label} dir="down" />
      </span>
    </button>
  );
}

function DockCalendar() {
  const now = useMinuteLive();
  const e = now ? nextEvent(now) : null;
  return (
    <div className={row}>
      <div className="grid h-[34px] w-8 shrink-0 grid-rows-[12px_1fr] overflow-hidden rounded-[8px] bg-[var(--chip)] text-center">
        <span className="bg-[var(--ink)] text-[8px] font-bold uppercase leading-[12px] tracking-[0.05em] text-[var(--chip-solid)]">{now ? DAYS[now.getDay()] : "\u00a0"}</span>
        <span className={`${val} text-[15px] leading-[22px]`}>{now ? now.getDate() : "\u00a0"}</span>
      </div>
      <div className="min-w-0">
        <span className={ttl}>{e?.title ?? "\u00a0"}</span>
        <span className={`${lbl} tabular-nums`}>{e?.when ?? "\u00a0"}</span>
      </div>
    </div>
  );
}

/** Figma dock chip: the sky and the temperature. */
function DockWeather() {
  const w = useWeatherReading();
  const u = useTempUnit();
  return (
    <div className={`${row} gap-1.5`} title={w ? `${CITY.name}, sample reading` : undefined}>
      {w ? <WeatherGlyph sky={w.sky} isDay={w.isDay} size={20} /> : <span className="skeleton h-5 w-5 shrink-0 rounded-[6px]" aria-hidden />}
      {/* Until the first reading arrives: a shimmering bar the size of the temperature, never a bare degree sign. */}
      <span className="t-d-s text-[var(--ink)] tabular-nums">
        {w ? <RollingNumber value={`${temp(w.temp, u)}°`} /> : <span className="skeleton my-[2px] block h-4 w-9 rounded-[6px]" aria-label="Loading weather" />}
      </span>
      <span className="sr-only">{CITY.name}</span>
    </div>
  );
}

function DockSystem({ scene }: { scene: SceneId }) {
  const tick = useTick();
  const gpu = scene === "game";
  const s = series(tick, gpu ? 0.62 : 0.34, gpu ? 0.3 : 0.32, gpu ? 3 : 11);
  const value = gpu ? `${fps(tick).gpu}°` : `${Math.round(s[s.length - 1] * 100)}%`;
  const path = sparkPath(s, 52, 20);
  return (
    <div className={`${row} gap-2.5`}>
      <div className="w-9 shrink-0">
        <span className={lbl}>{gpu ? "GPU" : "CPU"}</span>
        <span className={`${val} block text-[17px] leading-[20px]`}>
          <RollingNumber value={value} />
        </span>
      </div>
      <svg width="52" height="22" viewBox="0 -1 52 22" className="min-w-0 shrink overflow-visible" aria-hidden>
        <path d={`${path} L52 20 L0 20 Z`} fill="var(--accent)" fillOpacity="0.16" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** Figma dock chip: the art, the title over the artist, play or pause. */
function DockNowPlaying() {
  const m = useMusic();
  return (
    <button type="button" onClick={music.toggle} aria-label={m.playing ? `Pause ${m.track.title}` : `Play ${m.track.title}`} className={`${row} gap-2 pl-1.5 pr-3`}>
      {m.index === 0 ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src="/painted/hero/low-tide-study.webp" alt="" width={28} height={28} className="h-7 w-7 shrink-0 rounded-full object-cover" />
      ) : (
        <span className="shrink-0">
          <AlbumArt track={m.index} size={28} radius={14} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="t-label block truncate font-semibold text-[var(--ink)]">{m.track.title}</span>
        <span className="t-caption block truncate text-[var(--ink-2)]">{m.track.artist}</span>
      </span>
      <span className="shrink-0 text-[var(--ink)]">{m.playing ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}</span>
    </button>
  );
}

function DockClock() {
  const now = useNow();
  return (
    <div className="flex h-full flex-col justify-center px-3">
      <div className={`${val} text-[20px] leading-[22px] tracking-[-0.02em]`}>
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
      <span className={lbl}>{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "\u00a0"}</span>
    </div>
  );
}

/* ---------- Game and Stream (round 13): what used to be in the Island now sits in the dock ---------- */

/** Game: frames per second, the 1% low under it. */
function DockFps() {
  const f = fps(useTick());
  return (
    <div className={row}>
      <span className="min-w-0">
        <span className={`${val} flex items-baseline gap-1 text-[17px] leading-[20px]`}>
          <RollingNumber value={String(f.fps)} />
          <span className="text-[11px] font-semibold text-[var(--ink-2)]">FPS</span>
        </span>
        <span className={`${lbl} tabular-nums`}>1% low {f.low}</span>
      </span>
    </div>
  );
}

/** Game: the GPU's temperature. */
function DockGpuTemp() {
  const f = fps(useTick());
  return (
    <div className={row}>
      <TemperatureDegreeCelsius16Regular className="shrink-0 text-[var(--accent)]" style={{ width: 20, height: 20 }} aria-hidden />
      <span className="min-w-0">
        <span className={`${val} block text-[17px] leading-[20px]`}>
          <RollingNumber value={`${f.gpu}°C`} />
        </span>
        <span className={lbl}>GPU temp</span>
      </span>
    </div>
  );
}

/** Stream: how long you've been live. */
function DockLiveTimer() {
  const s = stream(useTick());
  return (
    <div className={row}>
      <span className="min-w-0">
        <span className={`${val} block text-[17px] leading-[20px]`}>{fmtHms(s.live)}</span>
        <span className={`${lbl} flex items-center gap-1.5`}>
          <span className="live-dot h-1.5 w-1.5 shrink-0 rounded-full bg-[#E5484D]" aria-hidden />
          Live
        </span>
      </span>
    </div>
  );
}

/** Stream: viewers right now. */
function DockViewers() {
  const s = stream(useTick());
  return (
    <div className={row}>
      <Eye16Regular className="shrink-0 text-[var(--accent)]" style={{ width: 20, height: 20 }} aria-hidden />
      <span className="min-w-0">
        <span className={`${val} block text-[17px] leading-[20px]`}>
          <RollingNumber value={s.viewers.toLocaleString("en-US")} />
        </span>
        <span className={lbl}>Viewers</span>
      </span>
    </div>
  );
}

export function Widget({ id, scene }: { id: WidgetId; scene: SceneId }) {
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
      return <DockNowPlaying />;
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
  }
}
