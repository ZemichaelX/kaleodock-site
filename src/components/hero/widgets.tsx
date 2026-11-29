"use client";

import {
  WeatherCloudy24Filled,
  WeatherMoon24Filled,
  WeatherRain24Filled,
  WeatherSunny24Filled,
  WeatherSunnyLow24Color,
} from "@fluentui/react-icons";
import { useState } from "react";
import { EVENTS, TRACKS, WEATHER, fps, pomodoro, series, sparkPath } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { useNow, useTick } from "@/lib/state";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const WIDGET_WIDTH: Record<WidgetId, number> = {
  pomodoro: 150,
  calendar: 176,
  weather: 120,
  system: 158,
  nowplaying: 212,
  clock: 116,
};

export function Ring({ progress, size = 44, stroke = 4.5 }: { progress: number; size?: number; stroke?: number }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90 shrink-0" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--ink-4)" strokeWidth={stroke} />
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
          className="wave-bar block w-[2px] rounded-full"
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

export function AlbumArt({ scene, size = 44, radius = 10 }: { scene: SceneId; size?: number; radius?: number }) {
  const [a, b, c] = TRACKS[scene].art;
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

export function WeatherIcon({ scene, size = 30 }: { scene: SceneId; size?: number }) {
  const w = WEATHER[scene];
  const s = { width: size, height: size };
  if (w.icon === "sun") return <WeatherSunny24Filled primaryFill="#F4B23E" style={s} />;
  if (w.icon === "rain") return <WeatherRain24Filled primaryFill="#8FB7E6" style={s} />;
  if (w.icon === "cloud") return <WeatherCloudy24Filled primaryFill="#C9D3DA" style={s} />;
  if (w.icon === "sunset") return <WeatherSunnyLow24Color style={s} />;
  return <WeatherMoon24Filled primaryFill="#F2C877" style={s} />;
}

const label = "text-[11px] leading-[14px] font-medium tracking-[0.01em] text-[var(--ink-2)]";
const value = "font-display text-[var(--ink)] tabular-nums";

function Pomodoro() {
  const tick = useTick();
  const p = pomodoro(tick);
  return (
    <div className="flex h-full items-center gap-3 px-3">
      <div className="relative grid place-items-center">
        <Ring progress={p.progress} size={46} />
        <span className="absolute text-[10px] font-semibold text-[var(--ink-2)]">2/4</span>
      </div>
      <div className="min-w-0">
        <div className={`${value} text-[20px] leading-[22px] font-medium`}>{p.label}</div>
        <div className={label}>Focus block</div>
      </div>
    </div>
  );
}

function Calendar({ scene }: { scene: SceneId }) {
  const now = useNow();
  const ev = EVENTS[scene];
  return (
    <div className="flex h-full items-center gap-3 px-3">
      <div className="grid h-[46px] w-[42px] shrink-0 grid-rows-[15px_1fr] overflow-hidden rounded-[9px] bg-[var(--chip)] text-center">
        <span className="bg-[var(--accent)] text-[9.5px] font-semibold leading-[15px] uppercase tracking-[0.06em] text-[var(--accent-ink)]">
          {now ? DAYS[now.getDay()] : ""}
        </span>
        <span className={`${value} text-[19px] leading-[30px] font-semibold`}>{now ? now.getDate() : ""}</span>
      </div>
      <div className="min-w-0">
        <div className="truncate text-[13px] leading-[17px] font-semibold text-[var(--ink)]">{ev.title}</div>
        <div className={label}>{ev.time}</div>
      </div>
    </div>
  );
}

function Weather({ scene }: { scene: SceneId }) {
  const w = WEATHER[scene];
  return (
    <div className="flex h-full items-center gap-2.5 px-3">
      <WeatherIcon scene={scene} size={30} />
      <div>
        <div className={`${value} text-[24px] leading-[26px] font-medium`}>{w.temp}°</div>
        <div className={`${label} whitespace-nowrap`}>{w.label}</div>
      </div>
    </div>
  );
}

function System({ scene }: { scene: SceneId }) {
  const tick = useTick();
  const gpu = scene === "game";
  const s = series(tick, gpu ? 0.62 : 0.38, gpu ? 0.3 : 0.34, gpu ? 3 : 11);
  const now = gpu ? `${fps(tick).gpu}°` : `${Math.round(s[s.length - 1] * 100)}%`;
  const path = sparkPath(s, 64, 26);
  return (
    <div className="flex h-full items-center gap-3 px-3">
      <div>
        <div className={label}>{gpu ? "GPU" : "CPU"}</div>
        <div className={`${value} text-[20px] leading-[22px] font-medium`}>{now}</div>
      </div>
      <svg width="64" height="28" viewBox="0 -1 64 28" className="overflow-visible" aria-hidden>
        <path d={`${path} L64 26 L0 26 Z`} fill="var(--accent)" fillOpacity="0.16" />
        <path d={path} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </div>
  );
}

function NowPlaying({ scene }: { scene: SceneId }) {
  const t = TRACKS[scene];
  const [playing, setPlaying] = useState(true);
  return (
    <button
      type="button"
      onClick={() => setPlaying((p) => !p)}
      aria-label={playing ? `Pause ${t.title}` : `Play ${t.title}`}
      className="flex h-full w-full items-center gap-3 px-2.5 text-left"
    >
      <AlbumArt scene={scene} size={46} radius={10} />
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] leading-[17px] font-semibold text-[var(--ink)]">{t.title}</div>
        <div className={`${label} truncate`}>{t.artist}</div>
        <Waveform bars={14} height={12} playing={playing} className="mt-1" />
      </div>
    </button>
  );
}

function Clock() {
  const now = useNow();
  const hh = now ? String(now.getHours()).padStart(2, "0") : "";
  const mm = now ? String(now.getMinutes()).padStart(2, "0") : "";
  return (
    <div className="flex h-full flex-col justify-center px-3.5">
      <div className={`${value} text-[28px] leading-[30px] font-medium tracking-[-0.02em]`}>
        {now ? (
          <>
            {hh}
            <span className="clock-colon">:</span>
            {mm}
          </>
        ) : (
          <span className="opacity-0">00:00</span>
        )}
      </div>
      <div className={label}>{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : ""}</div>
    </div>
  );
}

export function Widget({ id, scene }: { id: WidgetId; scene: SceneId }) {
  switch (id) {
    case "pomodoro":
      return <Pomodoro />;
    case "calendar":
      return <Calendar scene={scene} />;
    case "weather":
      return <Weather scene={scene} />;
    case "system":
      return <System scene={scene} />;
    case "nowplaying":
      return <NowPlaying scene={scene} />;
    case "clock":
      return <Clock />;
  }
}
