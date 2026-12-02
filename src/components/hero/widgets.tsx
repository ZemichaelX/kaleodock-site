"use client";

import { Pause16Filled, Play16Filled } from "@fluentui/react-icons";
import { useEffect } from "react";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { fps, series, sparkPath } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { useNow, useNowMs, useTick } from "@/lib/state";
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

export function Ring({ progress, size = 44, stroke = 4, track = "var(--ink-4)" }: { progress: number; size?: number; stroke?: number; track?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0" aria-hidden>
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
        style={{ transition: "stroke-dashoffset 1s linear" }}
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
    <span className={`block overflow-hidden rounded-[2px] bg-[var(--ink-4)] ${className}`} style={{ height }} aria-hidden>
      <span className="block h-full origin-left rounded-[2px] bg-[var(--accent)] transition-transform duration-1000 ease-linear" style={{ transform: `scaleX(${Math.max(0, Math.min(1, value))})` }} />
    </span>
  );
}

export function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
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

/** A made-up day, so "next event" is always believable. Shown as "Sample events". */
export const AGENDA = [
  { time: "09:00", end: "09:30", title: "Standup", place: "Video call" },
  { time: "09:30", end: "11:00", title: "Deep work", place: "Focus scene" },
  { time: "11:00", end: "12:00", title: "Design review", place: "Room 2.14" },
  { time: "12:30", end: "13:30", title: "Lunch with Sami", place: "Tomoca" },
  { time: "14:00", end: "14:30", title: "Reply to emails", place: "Inbox" },
  { time: "15:00", end: "16:30", title: "Seminar", place: "Room 1.02" },
  { time: "17:00", end: "18:00", title: "Gym", place: "Bole" },
  { time: "19:30", end: "20:30", title: "Dinner with Ana", place: "Home" },
];

export function minutesOf(time: string) {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

export function nextEvent(now: Date) {
  const mins = now.getHours() * 60 + now.getMinutes();
  const e = AGENDA.find((x) => minutesOf(x.time) > mins);
  if (e) {
    const d = minutesOf(e.time) - mins;
    return { ...e, when: d < 60 ? `in ${d} min` : e.time, tomorrow: false };
  }
  return { ...AGENDA[0], when: `Tomorrow ${AGENDA[0].time}`, tomorrow: true };
}

/** Live weather when it has loaded, otherwise the scene's sample reading. */
/**
 * The one weather reading every dock, Island and taskbar shows: live New York
 * from Open-Meteo, or the shared New York sample when offline. Null while the
 * first request is still in flight.
 */
export function useWeatherReading() {
  const w = useWeather();
  if (!w.data) return null;
  const d = describe(w.data.code);
  return { live: w.status === "ready", temp: w.data.temp, label: d.label, sky: d.sky, isDay: w.data.isDay, data: w.data };
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/* ---------- Dock widgets (44px tall) ---------- */

export const WIDGET_WIDTH: Record<WidgetId, number> = {
  pomodoro: 122,
  calendar: 156,
  weather: 116,
  system: 128,
  nowplaying: 180,
  clock: 96,
};

const lbl = "text-[10.5px] leading-[13px] font-medium text-[var(--ink-2)]";
const val = "font-display text-[var(--ink)] tabular-nums";

function DockPomodoro() {
  const p = usePomodoro();
  return (
    <button type="button" onClick={pomodoro.toggle} aria-label={p.running ? "Pause focus timer" : "Start focus timer"} className="flex h-full w-full items-center gap-2 px-2.5 text-left">
      <span className="relative grid place-items-center">
        <Ring progress={p.progress} size={30} stroke={3} />
        <span className="absolute text-[var(--ink)]">{p.running ? <Pause16Filled style={{ width: 11, height: 11 }} /> : <Play16Filled style={{ width: 11, height: 11 }} />}</span>
      </span>
      <span className="min-w-0">
        <span className={`${val} block text-[16px] leading-[18px] font-medium`}>{p.label}</span>
        <span className={`${lbl} block`}>{p.running ? "Focus" : "Paused"}</span>
      </span>
    </button>
  );
}

function DockCalendar() {
  const now = useNow();
  const e = now ? nextEvent(now) : null;
  return (
    <div className="flex h-full items-center gap-2.5 px-2.5">
      <div className="grid h-[34px] w-[32px] shrink-0 grid-rows-[11px_1fr] overflow-hidden rounded-[8px] bg-[var(--chip)] text-center">
        <span className="bg-[var(--accent)] text-[8px] font-bold leading-[11px] uppercase tracking-[0.06em] text-[var(--accent-ink)]">{now ? DAYS[now.getDay()] : "\u00a0"}</span>
        <span className={`${val} text-[15px] leading-[22px] font-semibold`}>{now ? now.getDate() : "\u00a0"}</span>
      </div>
      <div className="min-w-0">
        <div className="truncate text-[12.5px] leading-[16px] font-semibold text-[var(--ink)]">{e?.title ?? ""}</div>
        <div className={`${lbl} truncate`}>{e?.when ?? ""}</div>
      </div>
    </div>
  );
}

function DockWeather() {
  const w = useWeatherReading();
  const u = useTempUnit();
  return (
    <div className="flex h-full items-center gap-2 px-2.5" title={w ? `${CITY.name}, ${w.live ? "live from Open-Meteo" : "sample reading (offline)"}` : undefined}>
      {w ? <WeatherGlyph sky={w.sky} isDay={w.isDay} size={26} /> : <span className="skeleton h-[26px] w-[26px] shrink-0 rounded-[8px]" aria-hidden />}
      <div className="min-w-0">
        {/* Until the first reading arrives: a shimmering bar the size of the temperature, never a bare degree sign. */}
        <div className={`${val} text-[17px] leading-[19px] font-medium`}>
          {w ? `${temp(w.temp, u)}°` : <span className="skeleton my-[2px] block h-[15px] w-9 rounded-[5px]" aria-label="Loading weather" />}
        </div>
        <div className={`${lbl} truncate`}>{CITY.name}</div>
      </div>
    </div>
  );
}

function DockSystem({ scene }: { scene: SceneId }) {
  const tick = useTick();
  const gpu = scene === "game";
  const s = series(tick, gpu ? 0.62 : 0.34, gpu ? 0.3 : 0.32, gpu ? 3 : 11);
  const value = gpu ? `${fps(tick).gpu}°` : `${Math.round(s[s.length - 1] * 100)}%`;
  const path = sparkPath(s, 54, 20);
  return (
    <div className="flex h-full items-center gap-2 px-2.5">
      <div className="w-[38px] shrink-0">
        <div className={lbl}>{gpu ? "GPU" : "CPU"}</div>
        <div className={`${val} text-[15px] leading-[17px] font-medium`}>{value}</div>
      </div>
      <svg width="54" height="22" viewBox="0 -1 54 22" className="overflow-visible" aria-hidden>
        <path d={`${path} L54 20 L0 20 Z`} fill="var(--accent)" fillOpacity="0.16" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function DockNowPlaying() {
  const m = useMusic();
  return (
    <button type="button" onClick={music.toggle} aria-label={m.playing ? `Pause ${m.track.title}` : `Play ${m.track.title}`} className="flex h-full w-full items-center gap-2.5 px-2 text-left">
      <span className="relative">
        <AlbumArt track={m.index} size={32} radius={8} />
        {!m.playing && (
          <span className="absolute inset-0 grid place-items-center rounded-[8px] bg-[rgb(14_16_19/0.45)] text-[#F4F1EA]">
            <Play16Filled style={{ width: 12, height: 12 }} />
          </span>
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[12.5px] leading-[15px] font-semibold text-[var(--ink)]">{m.track.title}</span>
        <span className={`${lbl} block truncate`}>{m.track.artist}</span>
        <ProgressBar value={m.progress} className="mt-1" height={2} />
      </span>
    </button>
  );
}

function DockClock() {
  const now = useNow();
  return (
    <div className="flex h-full flex-col justify-center px-3">
      <div className={`${val} text-[20px] leading-[22px] font-medium tracking-[-0.02em]`}>
        {now ? (
          <>
            {String(now.getHours()).padStart(2, "0")}
            <span className="clock-colon">:</span>
            {String(now.getMinutes()).padStart(2, "0")}
          </>
        ) : (
          <span className="skeleton my-[2px] block h-[18px] w-[52px] rounded-[5px]" aria-label="Loading time" />
        )}
      </div>
      {/* A placeholder keeps the line's height before the clock knows the date, so the time doesn't jump. */}
      <div className={lbl}>{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "\u00a0"}</div>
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
  }
}
