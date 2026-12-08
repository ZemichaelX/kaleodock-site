"use client";

import { ArrowClockwise16Regular, ArrowSortDownLines16Regular, TaskListSquareLtr16Regular, CalendarToday16Regular, Clock16Regular, DeveloperBoard16Regular, Eye16Regular, Fps12020Regular, Live16Regular, Next16Filled, Play16Filled, Previous16Filled, TargetArrow16Regular, TemperatureDegreeCelsius16Regular, WeatherPartlyCloudyDay16Regular } from "@fluentui/react-icons";
import { PlayPause, RollingNumber } from "@/components/motion";
import type { CSSProperties, ReactNode } from "react";
import {
  AGENDA,
  AlbumArt,
  Ring,
  Waveform,
  fmt,
  minutesOf,
  nextEvent,
  useMusic,
  usePomodoro,
} from "@/components/hero/widgets";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { GLYPH, IconButton, LiveTag, Meter, SegmentedControl, StatCell, T, Tag, WidgetFrame } from "@/components/widgets/ui";
import { fmtHms, fps, series, sparkPath, stream } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { sampleInstant, useMinuteLive, useNow, useTick } from "@/lib/state";
import { CITY, describe, temp, toggleTempUnit, useTempUnit, useWeather, type TempUnit } from "@/lib/weather";
import { QUEUE, music, pomodoro } from "@/lib/widgetState";

/**
 * The six widgets, each designed separately at three desktop sizes on the
 * 8px grid: S 176 x 88 shows one thing, M 352 x 176 adds context, L 352 x 368
 * adds detail. Frame, type and controls come from ./ui (16px radius, 12px
 * padding on S and 16px on M and L, 8px gaps).
 */

export type WSize = "S" | "M" | "L";
export const SIZE_PX: Record<WSize, { w: number; h: number }> = {
  S: { w: 176, h: 88 },
  M: { w: 352, h: 176 },
  L: { w: 352, h: 368 },
};

export const WIDGET_NAMES: Record<WidgetId, string> = {
  clock: "Clock",
  weather: "Weather",
  nowplaying: "Now playing",
  calendar: "Today",
  system: "System",
  pomodoro: "Focus timer",
  fps: "FPS counter",
  gputemp: "GPU temperature",
  livetimer: "Live timer",
  viewers: "Viewer count",
  github: "GitHub streak",
  todos: "To-dos",
  network: "Network",
};

/**
 * Header icons: the catalogue's icon for the same widget (mini/spec.tsx: Clock,
 * Weather, Now playing, Today, CPU, Focus timer), so a card and its live widget
 * match. Imported directly (round 11): reading them from the catalogue's table
 * pulled every catalogue preview into the page's first scripts.
 */
const TITLE_ICON: Record<WidgetId, ReactNode> = {
  clock: <Clock16Regular aria-hidden />,
  weather: <WeatherPartlyCloudyDay16Regular aria-hidden />,
  nowplaying: <BrandLogo brand="Spotify" />,
  calendar: <CalendarToday16Regular aria-hidden />,
  system: <DeveloperBoard16Regular aria-hidden />,
  pomodoro: <TargetArrow16Regular aria-hidden />,
  fps: <Fps12020Regular aria-hidden />,
  gputemp: <TemperatureDegreeCelsius16Regular aria-hidden />,
  livetimer: <Live16Regular aria-hidden />,
  viewers: <Eye16Regular aria-hidden />,
  github: <BrandLogo brand="GitHub" />,
  todos: <TaskListSquareLtr16Regular aria-hidden />,
  network: <ArrowSortDownLines16Regular aria-hidden />,
};

export const WIDGET_ORDER: WidgetId[] = ["clock", "weather", "nowplaying", "calendar", "system", "pomodoro"];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** A sparkline that fills its width. */
function Spark({ values, h, fill = true, w = 120, className = "" }: { values: number[]; h: number; fill?: boolean; w?: number; className?: string }) {
  const d = sparkPath(values, w, h);
  return (
    <svg width="100%" height={h} viewBox={`0 -1 ${w} ${h + 2}`} preserveAspectRatio="none" className={`block overflow-visible ${className}`} aria-hidden>
      {fill && <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="var(--accent)" fillOpacity="0.16" />}
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton block rounded-[8px] ${className}`} aria-hidden />;
}

/** Hours and minutes with a blinking colon; a shimmer of the same size until the clock is read. */
function HHMM({ now, className }: { now: Date | null; className: string }) {
  return (
    <span className={`${className} ${T.ink} block whitespace-nowrap`}>
      {now ? (
        <>
          <RollingNumber value={pad(now.getHours())} dir="up" />
          <span className="clock-colon">:</span>
          <RollingNumber value={pad(now.getMinutes())} dir="up" />
        </>
      ) : (
        <span className="opacity-0">00:00</span>
      )}
    </span>
  );
}

/* ---------- Clock ---------- */

const ZONES = [
  { city: "London", tz: "Europe/London" },
  { city: "Tokyo", tz: "Asia/Tokyo" },
  { city: "Los Angeles", tz: "America/Los_Angeles" },
];
const zoneFmt = new Map<string, Intl.DateTimeFormat>();
function zoneTime(now: Date, tz: string) {
  let f = zoneFmt.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23", day: "numeric" });
    zoneFmt.set(tz, f);
  }
  // The sample clock reads New York; Intl needs the real instant for the other city.
  const p = f.formatToParts(sampleInstant(now));
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value ?? 0);
  const h = get("hour");
  const m = get("minute");
  let diff = h * 60 + m - (now.getHours() * 60 + now.getMinutes());
  const dd = get("day") - now.getDate();
  const ahead = dd > 0 || dd < -20;
  const behind = dd < 0 || dd > 20;
  if (ahead) diff += 1440;
  else if (behind) diff -= 1440;
  const hrs = Math.round(diff / 30) / 2;
  const day = ahead ? ", tomorrow" : behind ? ", yesterday" : "";
  const off = hrs === 0 ? "Same time" : `${hrs > 0 ? "+" : "−"}${Math.abs(hrs)} h${day}`;
  return { time: `${pad(h)}:${pad(m)}`, off };
}

/** The analog face. It reads the time itself, so only the face redraws each second. */
function Face({ d }: { d: number }) {
  const now = useNow();
  const h = now ? now.getHours() % 12 : 10;
  const m = now ? now.getMinutes() : 10;
  const s = now ? now.getSeconds() : 30;
  return (
    <svg viewBox="0 0 120 120" width={d} height={d} className="shrink-0" aria-hidden>
      <circle cx="60" cy="60" r="58" fill="var(--chip)" stroke="var(--ink-4)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r2 = i % 3 ? 51 : 54;
        // Rounded so the server and the browser print the same numbers (no hydration mismatch).
        const q = (n: number) => Math.round(n * 100) / 100;
        return <line key={i} x1={q(60 + Math.sin(a) * 47)} y1={q(60 - Math.cos(a) * 47)} x2={q(60 + Math.sin(a) * r2)} y2={q(60 - Math.cos(a) * r2)} stroke="var(--ink-2)" strokeWidth={i % 3 ? 1.2 : 2.4} strokeLinecap="round" />;
      })}
      <line x1="60" y1="60" x2="60" y2="31" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" transform={`rotate(${(h + m / 60) * 30} 60 60)`} />
      <line x1="60" y1="60" x2="60" y2="17" stroke="var(--ink)" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${(m + s / 60) * 6} 60 60)`} />
      <line x1="60" y1="70" x2="60" y2="14" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${s * 6} 60 60)`} />
      <circle cx="60" cy="60" r="3.2" fill="var(--accent)" />
    </svg>
  );
}

/** Seconds as two digits, on their own so the rest of the clock redraws once a minute. */
function Seconds({ className }: { className: string }) {
  const now = useNow();
  return <span className={className}>{now ? <RollingNumber value={pad(now.getSeconds())} dir="up" /> : ""}</span>;
}

function ClockWidget({ size }: { size: WSize }) {
  // Minutes drive the text and the zone list; the second hand and the seconds digits tick on their own.
  const now = useMinuteLive();
  const w = useWeather();
  const shortDate = now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : " ";
  const longDate = now ? now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : " ";
  if (size === "S") {
    return (
      <WidgetFrame size="S" bodyClassName="justify-center">
        <HHMM now={now} className={T.d32} />
        <span className={`${T.label} ${T.ink2} mt-1 truncate`}>{shortDate}</span>
      </WidgetFrame>
    );
  }
  if (size === "M") {
    const sunrise = w.data ? minutesOf(w.data.sunrise.slice(11, 16)) : 6 * 60;
    const sunset = w.data ? minutesOf(w.data.sunset.slice(11, 16)) : 18 * 60;
    const mins = now ? now.getHours() * 60 + now.getMinutes() : 12 * 60;
    const pct = (m: number) => `${(m / 1440) * 100}%`;
    const hm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    return (
      <WidgetFrame size="M" icon={TITLE_ICON.clock} label="New York" meta={<Tag>Sample</Tag>}>
        <div className="flex items-baseline gap-1.5">
          <HHMM now={now} className={T.d48} />
          <Seconds className={`${T.d18} ${T.ink2} ${T.num}`} />
        </div>
        <span className={`${T.label} ${T.ink2} mt-1 truncate`}>{longDate}</span>
        <div className="mt-auto">
          <div className="relative h-1 rounded-full bg-[rgb(var(--ink-rgb)/0.14)]" aria-hidden>
            <span className="absolute inset-y-0 rounded-full bg-[color-mix(in_srgb,var(--accent)_55%,transparent)]" style={{ left: pct(sunrise), width: `calc(${pct(sunset)} - ${pct(sunrise)})` }} />
            <span className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--accent)] bg-[var(--chip-solid)]" style={{ left: pct(mins) }} />
          </div>
          <div className={`${T.cap} ${T.ink2} ${T.num} mt-2 flex justify-between`}>
            <span>Sunrise {hm(sunrise)}</span>
            <span>Sunset {hm(sunset)}</span>
          </div>
        </div>
      </WidgetFrame>
    );
  }
  return (
    <WidgetFrame size="L" icon={TITLE_ICON.clock} label="New York" meta={<Tag>Sample</Tag>}>
      <div className="flex items-center gap-4">
        <Face d={128} />
        <div className="min-w-0">
          <HHMM now={now} className={T.d32} />
          <span className={`${T.label} ${T.ink2} mt-1 block`}>{longDate}</span>
        </div>
      </div>
      <ul className="mt-auto divide-y divide-[var(--ink-4)]">
        {ZONES.map((z) => {
          const r = now ? zoneTime(now, z.tz) : { time: " ", off: " " };
          return (
            <li key={z.tz} className="flex h-11 items-center justify-between gap-3 last:h-9 last:items-end">
              <span className="min-w-0">
                <span className={`${T.row} ${T.ink} block truncate font-semibold`}>{z.city}</span>
                <span className={`${T.cap} ${T.ink2} block truncate`}>{r.off}</span>
              </span>
              <span className={`${T.d18} ${T.ink}`}>{r.time}</span>
            </li>
          );
        })}
      </ul>
    </WidgetFrame>
  );
}

/* ---------- Weather (the New York sample) ---------- */

const UNITS = [
  { value: "F" as TempUnit, label: "°F", aria: "Fahrenheit" },
  { value: "C" as TempUnit, label: "°C", aria: "Celsius" },
];

/** °F / °C, shared by every temperature on the site. */
export function UnitSwitch() {
  const u = useTempUnit();
  return <SegmentedControl label="Temperature unit" options={UNITS} value={u} onChange={(v) => v !== u && toggleTempUnit()} className="w-[76px]" />;
}

function Hourly({ hours, u }: { hours: { time: string; code: number; isDay: boolean; temp: number }[]; u: TempUnit }) {
  return (
    <ul className="grid grid-cols-6">
      {hours.slice(0, 6).map((h) => (
        <li key={h.time} className="flex flex-col items-center gap-0.5">
          <span className={`${T.cap} ${T.ink2} ${T.num}`}>{h.time.slice(11, 16)}</span>
          <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={20} />
          <span className={`${T.label} ${T.ink} ${T.num} font-semibold`}>{temp(h.temp, u)}°</span>
        </li>
      ))}
    </ul>
  );
}

function WeatherWidget({ size }: { size: WSize }) {
  const w = useWeather();
  const u = useTempUnit();
  const d = w.data;
  const desc = d ? describe(d.code) : null;
  if (size === "S") {
    return (
      <WidgetFrame size="S" bodyClassName="justify-center">
        {d ? (
          <div className="flex items-center gap-3">
            <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={40} />
            <div className="min-w-0">
              <span className={`${T.d32} ${T.ink} block`}>
                <RollingNumber value={`${temp(d.temp, u)}°`} />
              </span>
              <span className={`${T.label} ${T.ink2} block truncate`}>{CITY.name}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3" aria-label="Loading weather">
            <Skeleton className="h-10 w-10" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-7 w-14" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        )}
      </WidgetFrame>
    );
  }
  const meta = (
    <>
      {d && <Tag>Sample</Tag>}
      <UnitSwitch />
    </>
  );
  if (!d) {
    return (
      <WidgetFrame size={size} icon={TITLE_ICON.weather} label={CITY.name} meta={meta}>
        <div className="flex flex-1 flex-col gap-3" aria-label="Loading weather">
          <div className="flex items-center gap-3">
            <Skeleton className="h-12 w-12" />
            <Skeleton className="h-9 w-20" />
          </div>
          <Skeleton className="mt-auto h-12 w-full" />
        </div>
      </WidgetFrame>
    );
  }
  const now = (
    <div className="flex items-center gap-3">
      <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={size === "L" ? 56 : 44} />
      <span className={`${size === "L" ? T.d48 : T.d32} ${T.ink}`}>
        <RollingNumber value={`${temp(d.temp, u)}°`} />
      </span>
      <span className="ml-1 min-w-0">
        <span className={`${T.row} ${T.ink} block truncate font-semibold`}>{desc!.label}</span>
        <span className={`${T.label} ${T.ink2} ${T.num} block truncate`}>
          H {temp(d.high, u)}° · L {temp(d.low, u)}°
        </span>
      </span>
    </div>
  );
  if (size === "M") {
    return (
      <WidgetFrame size="M" icon={TITLE_ICON.weather} label={CITY.name} meta={meta}>
        {now}
        <div className="mt-auto">
          <Hourly hours={d.hours} u={u} />
        </div>
      </WidgetFrame>
    );
  }
  return (
    <WidgetFrame size="L" icon={TITLE_ICON.weather} label={CITY.name} meta={meta}>
      {now}
      <div className="mt-4">
        <Hourly hours={d.hours} u={u} />
      </div>
      <Forecast days={d.days} u={u} />
    </WidgetFrame>
  );
}

function Forecast({ days, u }: { days: { date: string; code: number; high: number; low: number }[]; u: TempUnit }) {
  const lo = Math.min(...days.map((x) => x.low));
  const hi = Math.max(...days.map((x) => x.high));
  const span = Math.max(1, hi - lo);
  return (
    <ul className="mt-auto flex flex-col gap-1 border-t border-[var(--ink-4)] pt-3">
      {days.slice(0, 5).map((x, i) => (
        <li key={x.date} className={`grid h-6 grid-cols-[48px_20px_32px_1fr_32px] items-center gap-2 ${T.row} ${T.num}`}>
          <span className={`${T.ink} font-semibold`}>{i === 0 ? "Today" : DAYS[new Date(x.date + "T12:00").getDay()]}</span>
          <WeatherGlyph sky={describe(x.code).sky} size={20} />
          <span className={`${T.ink2} text-right`}>{temp(x.low, u)}°</span>
          <span className="relative h-1 rounded-full bg-[rgb(var(--ink-rgb)/0.14)]">
            <span
              className="absolute inset-y-0 rounded-full bg-[linear-gradient(90deg,#7DB4EE,var(--accent),#F5B53F)]"
              style={{ left: `${((x.low - lo) / span) * 100}%`, right: `${100 - ((x.high - lo) / span) * 100}%` }}
            />
          </span>
          <span className={`${T.ink} font-semibold`}>{temp(x.high, u)}°</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Now playing ---------- */

function Transport({ playing, title }: { playing: boolean; title: string }) {
  return (
    <div className="flex shrink-0 items-center gap-1">
      <IconButton label="Previous track" onClick={() => music.skip(-1)}>
        <Previous16Filled style={GLYPH} />
      </IconButton>
      <IconButton label={playing ? `Pause ${title}` : `Play ${title}`} onClick={music.toggle} variant="accent">
        <PlayPause playing={playing} />
      </IconButton>
      <IconButton label="Next track" onClick={() => music.skip(1)}>
        <Next16Filled style={GLYPH} />
      </IconButton>
    </div>
  );
}

function Progress({ progress, pos, length }: { progress: number; pos: number; length: number }) {
  return (
    <div className="min-w-0 flex-1">
      <Meter p={progress} />
      <div className={`${T.cap} ${T.ink2} ${T.num} mt-1.5 flex justify-between`}>
        <span>{fmt(pos)}</span>
        <span>{fmt(length)}</span>
      </div>
    </div>
  );
}

/** Art with a play glyph over it while paused, and on hover. */
function ArtButton({ index, size, playing, title }: { index: number; size: number | string; playing: boolean; title: string }) {
  return (
    <button type="button" onClick={music.toggle} aria-label={playing ? `Pause ${title}` : `Play ${title}`} className="wq-art relative block shrink-0 rounded-[8px]" style={{ width: size, height: size }}>
      <AlbumArt track={index} size="100%" radius={8} />
      <span className={`wq-art-glyph absolute inset-0 grid place-items-center ${playing ? "" : "is-shown"}`} aria-hidden>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[rgb(14_16_19/0.55)] text-[#F4F1EA]">
          <PlayPause playing={playing} />
        </span>
      </span>
    </button>
  );
}

function MusicWidget({ size }: { size: WSize }) {
  const m = useMusic();
  if (size === "S") {
    // The art is inset 8 (radius 8 inside the 16 frame), the text keeps the 12px padding.
    return (
      <WidgetFrame size="S" bodyClassName="flex-row items-center gap-2.5">
        <span className="-m-1 shrink-0">
          <ArtButton index={m.index} size={56} playing={m.playing} title={m.track.title} />
        </span>
        <span className="min-w-0">
          <span className={`${T.row} ${T.ink} block whitespace-nowrap font-semibold`}>{m.track.title}</span>
          <span className={`${T.label} ${T.ink2} block whitespace-nowrap`}>{m.track.artist}</span>
          <Waveform bars={10} height={12} playing={m.playing} className="mt-2" />
        </span>
      </WidgetFrame>
    );
  }
  if (size === "M") {
    return (
      <WidgetFrame size="M" icon={TITLE_ICON.nowplaying} label="Now playing" meta={<Tag>{m.playing ? "Playing" : "Paused"}</Tag>}>
        <div className="flex min-h-0 items-center gap-3">
          <ArtButton index={m.index} size={64} playing={m.playing} title={m.track.title} />
          <div className="min-w-0 flex-1">
            <span className={`${T.title} ${T.ink} block truncate`}>{m.track.title}</span>
            <span className={`${T.label} ${T.ink2} block truncate`}>{m.track.artist}</span>
            <Waveform bars={14} height={12} playing={m.playing} className="mt-2" />
          </div>
        </div>
        <div className="mt-auto flex items-center gap-4">
          <Progress progress={m.progress} pos={m.pos} length={m.track.length} />
          <Transport playing={m.playing} title={m.track.title} />
        </div>
      </WidgetFrame>
    );
  }
  const next = QUEUE[(m.index + 1) % QUEUE.length];
  return (
    <WidgetFrame size="L" flush>
      {/* Concentric with the frame: inset 8, radius 8. */}
      <div className="m-2 mb-0 h-[176px] shrink-0 overflow-hidden rounded-[8px]">
        <AlbumArt track={m.index} size="100%" radius={8} />
      </div>
      <div className="flex min-h-0 flex-1 flex-col px-4 pb-4 pt-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <span className={`${T.title} ${T.ink} block truncate`}>{m.track.title}</span>
            <span className={`${T.label} ${T.ink2} block truncate`}>{m.track.artist}</span>
          </div>
          <Waveform bars={12} height={16} playing={m.playing} className="mt-1" />
        </div>
        <div className="mt-3">
          <Progress progress={m.progress} pos={m.pos} length={m.track.length} />
        </div>
        <div className="mt-1 flex justify-center">
          <Transport playing={m.playing} title={m.track.title} />
        </div>
        <div className={`${T.label} mt-auto flex min-w-0 items-center gap-2 border-t border-[var(--ink-4)] pt-2.5`}>
          <span className={`${T.ink2} shrink-0`}>Up next</span>
          <span className={`${T.ink} min-w-0 truncate font-semibold`}>{next.title}</span>
          <span className={`${T.ink2} min-w-0 truncate`}>{next.artist}</span>
        </div>
      </div>
    </WidgetFrame>
  );
}

/* ---------- Today ---------- */

function DateBlock({ now }: { now: Date | null }) {
  return (
    <div className="grid h-[56px] w-12 shrink-0 grid-rows-[16px_1fr] overflow-hidden rounded-[8px] bg-[var(--chip)] text-center">
      <span className="bg-[var(--accent)] text-[10px] font-bold uppercase leading-[16px] tracking-[0.06em] text-[var(--accent-ink)]">{now ? DAYS[now.getDay()] : ""}</span>
      <span className={`${T.d24} ${T.ink} grid place-items-center`}>{now ? now.getDate() : ""}</span>
    </div>
  );
}

function TodayWidget({ size }: { size: WSize }) {
  const now = useMinuteLive();
  const mins = now ? now.getHours() * 60 + now.getMinutes() : 9 * 60;
  if (size === "S") {
    const e = now ? nextEvent(now) : null;
    return (
      <WidgetFrame size="S" bodyClassName="flex-row items-center gap-3">
        <DateBlock now={now} />
        <div className="min-w-0">
          <span className={`${T.label} ${T.ink2} block truncate`}>{e ? (e.tomorrow ? "Tomorrow" : "Next") : " "}</span>
          <span className={`${T.title} ${T.ink} block truncate`}>{e?.title ?? " "}</span>
          <span className={`${T.label} ${T.ink2} ${T.num} block truncate`}>{e ? (e.tomorrow ? e.time : e.when) : " "}</span>
        </div>
      </WidgetFrame>
    );
  }
  const date = now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "";
  if (size === "M") {
    const upcoming = AGENDA.filter((e) => minutesOf(e.end) > mins).slice(0, 3);
    const list = upcoming.length ? upcoming : AGENDA.slice(0, 3);
    return (
      <WidgetFrame size="M" icon={TITLE_ICON.calendar} label={`Today, ${date}`} meta={<Tag>Sample events</Tag>}>
        <ul className="flex flex-col gap-1">
          {list.map((e) => {
            const current = minutesOf(e.time) <= mins && mins < minutesOf(e.end);
            return (
              <li key={e.time} className={`grid h-8 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2 rounded-[8px] px-2 ${current ? "bg-[var(--accent)] text-[var(--accent-ink)]" : ""}`}>
                <span className={`${T.label} ${T.num} ${current ? "" : T.ink2}`}>{e.time}</span>
                <span className={`${T.row} truncate font-semibold ${current ? "" : T.ink}`}>{e.title}</span>
                <span className={`${T.label} max-w-[110px] truncate ${current ? "" : T.ink2}`}>{e.place}</span>
              </li>
            );
          })}
        </ul>
      </WidgetFrame>
    );
  }
  return (
    <WidgetFrame size="L" icon={TITLE_ICON.calendar} label={`Today, ${date}`} meta={<Tag>Sample events</Tag>}>
      <Timeline now={now} />
    </WidgetFrame>
  );
}

/**
 * A 6 hour window around now. Gridlines are drawn only where no event covers
 * them, so they never run through a card. The now-line's dot sits in the
 * time gutter; the line crosses the event column only where it's free.
 */
function Timeline({ now }: { now: Date | null }) {
  const mins = now ? now.getHours() * 60 + now.getMinutes() : 10 * 60;
  const startH = Math.min(Math.max(Math.floor(mins / 60) - 1, 8), 17);
  const start = startH * 60;
  const end = start + 6 * 60;
  const span = end - start;
  const y = (m: number) => ((Math.min(Math.max(m, start), end) - start) / span) * 100;
  const events = AGENDA.filter((e) => minutesOf(e.end) > start && minutesOf(e.time) < end);
  const covered = (m: number) => events.some((e) => minutesOf(e.time) <= m && m <= minutesOf(e.end));
  const hours = Array.from({ length: 7 }, (_, i) => startH + i);
  const nowIn = now && mins >= start && mins <= end;
  return (
    <div className="relative my-2 min-h-0 flex-1">
      {hours.map((h) => (
        <span key={h} className={`${T.cap} ${T.ink2} ${T.num} absolute left-0 w-10 -translate-y-1/2 text-right`} style={{ top: `${y(h * 60)}%` }}>
          {pad(h)}:00
        </span>
      ))}
      <div className="absolute inset-y-0 left-12 right-0">
        {hours.map((h) =>
          covered(h * 60) ? null : <span key={h} className="absolute inset-x-0 h-px bg-[var(--ink-4)]" style={{ top: `${y(h * 60)}%` }} aria-hidden />,
        )}
        {events.map((e) => {
          const a = minutesOf(e.time);
          const b = minutesOf(e.end);
          const past = now && b <= mins;
          const current = now && a <= mins && mins < b;
          const rows = b - a > 45 ? 2 : 1;
          return (
            <div
              key={e.time}
              className={`absolute inset-x-0 z-10 flex overflow-hidden rounded-[8px] px-2.5 ${rows === 2 ? "flex-col justify-center" : "items-center gap-2"} ${
                current ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--event)] ${T.ink}`
              } ${past ? "opacity-60" : ""}`}
              style={{ top: `calc(${y(a)}% + 1px)`, height: `calc(${y(b) - y(a)}% - 2px)` }}
            >
              <span className={`${T.row} truncate font-semibold`}>{e.title}</span>
              <span className={`${T.cap} ${T.num} truncate ${current ? "" : T.ink2}`}>
                {e.time} to {e.end}
                {rows === 2 && e.place ? `, ${e.place}` : ""}
              </span>
            </div>
          );
        })}
        {nowIn && !covered(mins) && <span className="absolute inset-x-0 z-0 h-[1.5px] -translate-y-1/2 bg-[var(--accent)]" style={{ top: `${y(mins)}%` }} aria-hidden />}
      </div>
      {nowIn && <span className="absolute left-11 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--chip-solid)]" style={{ top: `${y(mins)}%` }} aria-label="Now" />}
    </div>
  );
}

/* ---------- System (sample) ---------- */

function SystemWidget({ size }: { size: WSize }) {
  const tick = useTick();
  const cpu = series(tick, 0.32, 0.34, 11).concat(series(tick, 0.32, 0.34, 37)).slice(-36);
  const gpu = series(tick, 0.46, 0.3, 9);
  const net = series(tick, 0.5, 0.6, 21);
  const cpuNow = Math.round(cpu[cpu.length - 1] * 100);
  const gpuNow = Math.round(gpu[gpu.length - 1] * 100);
  const t = fps(tick).gpu;
  if (size === "S") {
    return (
      <WidgetFrame size="S" bodyClassName="flex-row items-end gap-3">
        <div className="shrink-0">
          <span className={`${T.label} ${T.ink2} block`}>CPU</span>
          <span className={`${T.d32} ${T.ink} block`}>
            <RollingNumber value={`${cpuNow}%`} />
          </span>
        </div>
        <div className="mb-1.5 min-w-0 flex-1">
          <Spark values={cpu.slice(-16)} h={32} />
        </div>
      </WidgetFrame>
    );
  }
  const stats = [
    { k: "GPU", v: `${gpuNow}%` },
    { k: "GPU temp", v: `${t}°C` },
    { k: "Down", v: `${Math.round(net[net.length - 1] * 120)} Mb/s` },
  ];
  return (
    <WidgetFrame size={size} icon={TITLE_ICON.system} label="System" meta={<Tag>Sample</Tag>}>
      <div className="flex items-end gap-4">
        <div className="shrink-0">
          <span className={`${T.label} ${T.ink2} block`}>CPU</span>
          <span className={`${size === "L" ? T.d48 : T.d32} ${T.ink} block`}>
            <RollingNumber value={`${cpuNow}%`} />
          </span>
        </div>
        {size === "M" && (
          <div className="mb-1 min-w-0 flex-1">
            <Spark values={cpu} h={36} />
          </div>
        )}
      </div>
      {size === "L" && (
        <>
          <Spark values={cpu} h={64} className="mt-2" />
          <div className="mt-4 flex items-baseline justify-between">
            <span className={`${T.label} ${T.ink2}`}>GPU</span>
            <span className={`${T.d18} ${T.ink}`}>
              <RollingNumber value={`${gpuNow}%`} />
            </span>
          </div>
          <Spark values={gpu} h={40} className="mt-1" />
        </>
      )}
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-[var(--ink-4)] pt-3">
        {stats.map((s) => (
          <StatCell key={s.k} k={<dt className="truncate">{s.k}</dt>} v={<dd className="truncate">{s.v}</dd>} />
        ))}
      </dl>
    </WidgetFrame>
  );
}

/* ---------- Focus timer ---------- */

function Sessions({ session }: { session: number }) {
  return (
    <span className="flex items-center gap-1" role="img" aria-label={`Session ${session} of 4`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={`h-1.5 w-5 rounded-full ${i <= session ? "bg-[var(--accent)]" : "bg-[rgb(var(--ink-rgb)/0.18)]"}`} />
      ))}
    </span>
  );
}

function FocusWidget({ size }: { size: WSize }) {
  const p = usePomodoro();
  const label = p.running ? "Pause focus timer" : "Start focus timer";
  const buttons = (
    <div className="flex items-center gap-2">
      <IconButton label={label} onClick={pomodoro.toggle} variant="accent">
        <PlayPause playing={p.running} />
      </IconButton>
      <IconButton label="Reset focus timer" onClick={pomodoro.reset} variant="tint">
        <ArrowClockwise16Regular style={GLYPH} />
      </IconButton>
    </div>
  );
  if (size === "S") {
    return (
      <WidgetFrame size="S" bodyClassName="justify-center">
        <button type="button" onClick={pomodoro.toggle} aria-label={label} className="wq-press flex items-center gap-3 rounded-[8px] text-left">
          <span className="relative grid shrink-0 place-items-center">
            <Ring progress={p.progress} size={56} stroke={5} />
            <span className={`absolute ${T.ink} grid place-items-center`}>
              <PlayPause playing={p.running} />
            </span>
          </span>
          <span className="min-w-0">
            <span className={`${T.d24} ${T.ink} block`}>
              <RollingNumber value={p.label} dir="down" />
            </span>
            <span className={`${T.label} ${T.ink2} block`}>{p.running ? "Focus" : "Paused"}</span>
          </span>
        </button>
      </WidgetFrame>
    );
  }
  if (size === "M") {
    return (
      <WidgetFrame size="M" icon={TITLE_ICON.pomodoro} label="Focus timer" meta={<Tag>{p.running ? "Running" : "Paused"}</Tag>}>
        <div className="flex flex-1 items-center gap-5">
          <div className="relative grid shrink-0 place-items-center">
            <Ring progress={p.progress} size={112} stroke={7} />
            <span className={`absolute ${T.d24} ${T.ink}`}>
              <RollingNumber value={p.label} dir="down" />
            </span>
          </div>
          <div className="flex min-w-0 flex-col gap-3">
            <div>
              <span className={`${T.title} ${T.ink} block`}>{p.running ? "Focusing" : "Paused"}</span>
              <span className={`${T.label} ${T.ink2} block`}>Session {p.session} of 4</span>
            </div>
            <Sessions session={p.session} />
            {buttons}
          </div>
        </div>
      </WidgetFrame>
    );
  }
  return (
    <WidgetFrame size="L" icon={TITLE_ICON.pomodoro} label="Focus timer" meta={<Tag>{p.running ? "Running" : "Paused"}</Tag>}>
      <div className="flex flex-1 items-center justify-center">
        <div className="relative grid place-items-center">
          <Ring progress={p.progress} size={200} stroke={10} />
          <span className="absolute text-center">
            <span className={`${T.d48} ${T.ink} block`}>
              <RollingNumber value={p.label} dir="down" />
            </span>
            <span className={`${T.label} ${T.ink2} block`}>{p.running ? "Focus" : "Paused"}</span>
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between gap-3">
        {buttons}
        <span className="flex flex-col items-end gap-1.5">
          <span className={`${T.label} ${T.ink2}`}>Session {p.session} of 4</span>
          <Sessions session={p.session} />
        </span>
      </div>
    </WidgetFrame>
  );
}

/* ---------- Game and Stream readings (round 13): FPS, GPU temperature, live timer, viewers ---------- */

/**
 * One reading at the three desktop sizes, like the catalogue's (mini/spec.tsx):
 * S shows the number, M adds a trace, L a taller trace; M and L end on three
 * small stats. Sample numbers, tagged so.
 */
function ReadingWidget({
  id,
  size,
  value,
  unit,
  trace,
  stats,
  live = false,
}: {
  id: WidgetId;
  size: WSize;
  value: string;
  unit?: string;
  trace?: number[];
  stats: { k: string; v: string }[];
  live?: boolean;
}) {
  const big = (
    <span className={`${size === "L" ? T.d48 : T.d32} ${T.ink} flex items-baseline gap-1.5`}>
      <RollingNumber value={value} />
      {unit && <span className={`${T.label} ${T.ink2} font-semibold`}>{unit}</span>}
    </span>
  );
  if (size === "S") {
    return (
      <WidgetFrame size="S" bodyClassName="flex-row items-end gap-3">
        <div className="shrink-0">
          <span className={`${T.label} ${T.ink2} flex items-center gap-1.5`}>
            {live && <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#E5484D]" aria-hidden />}
            {WIDGET_NAMES[id]}
          </span>
          {big}
        </div>
        {trace && (
          <div className="mb-1.5 min-w-0 flex-1">
            <Spark values={trace.slice(-16)} h={28} />
          </div>
        )}
      </WidgetFrame>
    );
  }
  return (
    <WidgetFrame size={size} icon={TITLE_ICON[id]} label={WIDGET_NAMES[id]} meta={live ? <LiveTag /> : <Tag>Sample</Tag>}>
      {big}
      {trace && <Spark values={trace} h={size === "L" ? 120 : 36} className="mt-2" />}
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-[var(--ink-4)] pt-3">
        {stats.map((s) => (
          <StatCell key={s.k} k={<dt className="truncate">{s.k}</dt>} v={<dd className="truncate">{s.v}</dd>} />
        ))}
      </dl>
    </WidgetFrame>
  );
}

function FpsWidget({ size }: { size: WSize }) {
  const tick = useTick();
  const f = fps(tick);
  return (
    <ReadingWidget
      id="fps"
      size={size}
      value={String(f.fps)}
      unit="FPS"
      trace={series(tick, 0.7, 0.18, 5)}
      stats={[
        { k: "Average", v: "139" },
        { k: "1% low", v: String(f.low) },
        { k: "GPU", v: "88%" },
      ]}
    />
  );
}

function GpuTempWidget({ size }: { size: WSize }) {
  const tick = useTick();
  const f = fps(tick);
  return (
    <ReadingWidget
      id="gputemp"
      size={size}
      value={`${f.gpu}°C`}
      trace={series(tick, 0.62, 0.12, 3)}
      stats={[
        { k: "Hot spot", v: `${f.gpu + 12}°C` },
        { k: "Fan", v: "1,620 rpm" },
        { k: "Power", v: "182 W" },
      ]}
    />
  );
}

function LiveTimerWidget({ size }: { size: WSize }) {
  const s = stream(useTick());
  return (
    <ReadingWidget
      id="livetimer"
      size={size}
      value={fmtHms(s.live)}
      live
      stats={[
        { k: "Viewers", v: s.viewers.toLocaleString("en-US") },
        { k: "Bitrate", v: "6,000 kb/s" },
        { k: "Dropped", v: "0" },
      ]}
    />
  );
}

function ViewersWidget({ size }: { size: WSize }) {
  const tick = useTick();
  const s = stream(tick);
  return (
    <ReadingWidget
      id="viewers"
      size={size}
      value={s.viewers.toLocaleString("en-US")}
      trace={series(tick, 0.55, 0.2, 13)}
      stats={[
        { k: "Peak", v: "1,410" },
        { k: "Followers today", v: "+38" },
        { k: "Chatters", v: "212" },
      ]}
    />
  );
}

/** A widget at one of the three desktop sizes. */
export function WidgetCard({ id, size }: { id: WidgetId; size: WSize; scene?: SceneId }) {
  switch (id) {
    case "clock":
      return <ClockWidget size={size} />;
    case "weather":
      return <WeatherWidget size={size} />;
    case "nowplaying":
      return <MusicWidget size={size} />;
    case "calendar":
      return <TodayWidget size={size} />;
    case "system":
      return <SystemWidget size={size} />;
    case "pomodoro":
      return <FocusWidget size={size} />;
    case "fps":
      return <FpsWidget size={size} />;
    case "gputemp":
      return <GpuTempWidget size={size} />;
    case "livetimer":
      return <LiveTimerWidget size={size} />;
    case "viewers":
      return <ViewersWidget size={size} />;
    case "github":
      return <ReadingWidget id="github" size={size} value="14 days" trace={series(0, 0.6, 0.3, 5)} stats={[{ k: "This week", v: "23 commits" }, { k: "Longest", v: "31 days" }]} />;
    case "todos":
      return <ReadingWidget id="todos" size={size} value="3 left" trace={series(0, 0.4, 0.2, 7)} stats={[{ k: "Done today", v: "4" }, { k: "Next", v: "Send the draft" }]} />;
    case "network":
      return <NetworkWidget size={size} />;
  }
}

function NetworkWidget({ size }: { size: WSize }) {
  const tick = useTick();
  const s = series(tick, 0.42, 0.3, 17);
  return <ReadingWidget id="network" size={size} value={`${(s[s.length - 1] * 10).toFixed(1)}`} unit="MB/s" trace={s} stats={[{ k: "Up", v: "0.8 MB/s" }, { k: "Today", v: "2.4 GB" }]} />;
}

/* ---------- Square tiles: the side dock and phones ---------- */

function Press({ still, onClick, label, className, style, children }: { still: boolean; onClick: () => void; label: string; className: string; style: CSSProperties; children: ReactNode }) {
  if (still)
    return (
      <span className={className} style={style}>
        {children}
      </span>
    );
  return (
    <button type="button" onClick={onClick} aria-label={label} className={className} style={style}>
      {children}
    </button>
  );
}

/** `still` renders a preview with no buttons inside (for use inside another control). */
export function WidgetTile({ id, size = 40, still = false }: { id: WidgetId; size?: number; still?: boolean }) {
  const u = useTempUnit();
  const now = useNow();
  const w = useWeather();
  const m = useMusic();
  const p = usePomodoro();
  const tick = useTick();
  const box: CSSProperties = { width: size, height: size };
  const base = "grid place-items-center overflow-hidden rounded-[12px] bg-[var(--chip)] text-[var(--ink)]";
  const NUM = "font-display font-medium tabular-nums tracking-[-0.01em] text-[var(--ink)]";
  switch (id) {
    case "clock":
      return (
        <span className={base} style={box}>
          <span className={`${NUM} text-[12px] leading-none`}>{now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : ""}</span>
        </span>
      );
    case "weather": {
      const d = w.data;
      return (
        <span className={`${base} content-center gap-0.5`} style={box}>
          {d ? <WeatherGlyph sky={describe(d.code).sky} isDay={d.isDay} size={Math.round(size * 0.42)} /> : <Skeleton className="h-4 w-4" />}
          <span className={`${NUM} text-[11px] leading-[12px]`}>{d ? `${temp(d.temp, u)}°` : ""}</span>
        </span>
      );
    }
    case "nowplaying":
      return (
        <Press still={still} onClick={music.toggle} label={m.playing ? "Pause music" : "Play music"} className="relative block overflow-hidden rounded-[12px]" style={box}>
          <AlbumArt track={m.index} size={size} radius={12} />
          {!m.playing && !still && (
            <span className="absolute inset-0 grid place-items-center bg-[rgb(14_16_19/0.45)] text-[#F4F1EA]">
              <Play16Filled style={{ width: 14, height: 14 }} />
            </span>
          )}
        </Press>
      );
    case "calendar":
      return (
        <span className={`${base} grid-rows-[12px_1fr] place-items-stretch text-center`} style={box}>
          <span className="bg-[var(--accent)] text-[8px] font-bold uppercase leading-[12px] tracking-[0.04em] text-[var(--accent-ink)]">{now ? DAYS[now.getDay()] : ""}</span>
          <span className={`${NUM} grid place-items-center text-[16px]`}>{now ? now.getDate() : ""}</span>
        </span>
      );
    case "system": {
      const s = series(tick, 0.32, 0.34, 11).slice(-10);
      return (
        <span className={`${base} content-center gap-1 px-1.5`} style={box}>
          <span className={`${NUM} text-[11px] leading-none`}>{Math.round(s[s.length - 1] * 100)}%</span>
          <Spark values={s} h={9} fill={false} w={40} />
        </span>
      );
    }
    case "pomodoro":
      return (
        <Press still={still} onClick={pomodoro.toggle} label={p.running ? "Pause focus timer" : "Start focus timer"} className={`${base} relative`} style={box}>
          <Ring progress={p.progress} size={size - 6} stroke={3} />
          <span className={`${NUM} absolute text-[11px] leading-none`}>{p.label.slice(0, 2)}</span>
        </Press>
      );
    case "fps":
      return (
        <span className={`${base} content-center gap-0.5`} style={box}>
          <span className={`${NUM} text-[12px] leading-none`}>{fps(tick).fps}</span>
          <span className="text-[8px] font-bold uppercase leading-none tracking-[0.06em] text-[var(--ink-2)]">FPS</span>
        </span>
      );
    case "gputemp":
      return (
        <span className={`${base} content-center gap-0.5`} style={box}>
          <TemperatureDegreeCelsius16Regular style={{ width: Math.round(size * 0.34), height: Math.round(size * 0.34) }} aria-hidden />
          <span className={`${NUM} text-[11px] leading-none`}>{fps(tick).gpu}°</span>
        </span>
      );
    case "livetimer": {
      const m = Math.floor(stream(tick).live / 60);
      return (
        <span className={`${base} content-center gap-1`} style={box}>
          <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#E5484D]" aria-hidden />
          <span className={`${NUM} text-[11px] leading-none`}>{`${Math.floor(m / 60)}:${pad(m % 60)}`}</span>
        </span>
      );
    }
    case "viewers":
      return (
        <span className={`${base} content-center gap-0.5`} style={box}>
          <Eye16Regular style={{ width: Math.round(size * 0.34), height: Math.round(size * 0.34) }} aria-hidden />
          <span className={`${NUM} text-[11px] leading-none`}>{(stream(tick).viewers / 1000).toFixed(1)}k</span>
        </span>
      );
    case "github":
    case "todos":
    case "network":
      return (
        <span className={`${base} content-center gap-0.5`} style={box}>
          <span className="grid h-4 w-4 place-items-center" aria-hidden>
            {TITLE_ICON[id]}
          </span>
          <span className={`${NUM} text-[11px] leading-none`}>{id === "github" ? "14d" : id === "todos" ? "3" : `${(series(tick, 0.42, 0.3, 17).at(-1)! * 10).toFixed(1)}`}</span>
        </span>
      );
  }
}
