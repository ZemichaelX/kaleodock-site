"use client";

import { ArrowClockwise16Regular, Next16Filled, Pause16Filled, Play16Filled, Previous16Filled } from "@fluentui/react-icons";
import type { CSSProperties, ReactNode } from "react";
import {
  AGENDA,
  AlbumArt,
  ProgressBar,
  Ring,
  Waveform,
  fmt,
  minutesOf,
  nextEvent,
  useMusic,
  usePomodoro,
} from "@/components/hero/widgets";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { fps, series, sparkPath } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { useNow, useTick } from "@/lib/state";
import { CITY, describe, retryWeather, temp, toggleTempUnit, useTempUnit, useWeather } from "@/lib/weather";
import { QUEUE, music, pomodoro } from "@/lib/widgetState";

/**
 * The six widgets, each in three desktop sizes on the 8px grid:
 * S 176 x 88, M 352 x 176, L 352 x 368. Padding 12 (S) or 16 (M, L).
 * Radius 12 for the widget, 8 for anything inside it.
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
};

export const WIDGET_ORDER: WidgetId[] = ["clock", "weather", "nowplaying", "calendar", "system", "pomodoro"];

const NUM = "font-display font-medium tabular-nums tracking-[-0.02em] text-[var(--ink)]";
const LBL = "text-[12px] leading-[16px] text-[var(--ink-2)]";
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-[8px] bg-[var(--chip)] px-1.5 py-0.5 text-[10.5px] font-semibold leading-[14px] text-[var(--ink-2)]">{children}</span>;
}

function Live() {
  return (
    <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[var(--ink-2)]">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
      Live
    </span>
  );
}

function Shell({ label, meta, size, children }: { label: string; meta?: ReactNode; size: WSize; children: ReactNode }) {
  return (
    <div className={`kwidget flex h-full w-full min-w-0 flex-col overflow-hidden rounded-[12px] ${size === "S" ? "p-3" : "p-4"}`}>
      {size !== "S" && (
        <div className="flex h-5 shrink-0 items-center justify-between gap-3">
          <span className="text-[12px] font-semibold leading-[16px] text-[var(--ink-2)]">{label}</span>
          {meta}
        </div>
      )}
      <div className={`flex min-h-0 flex-1 flex-col ${size === "S" ? "" : "mt-3"}`}>{children}</div>
    </div>
  );
}

function IconButton({ label, onClick, primary, children, size = 32 }: { label: string; onClick: () => void; primary?: boolean; children: ReactNode; size?: number }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerDown={(e) => e.stopPropagation()}
      className={`grid shrink-0 place-items-center rounded-[8px] transition-colors ${
        primary ? "bg-[var(--accent)] text-[var(--accent-ink)] hover:brightness-105" : "bg-[var(--chip)] text-[var(--ink)] hover:bg-[rgb(var(--ink-rgb)/0.14)]"
      }`}
      style={{ width: size, height: size }}
    >
      {children}
    </button>
  );
}

function Spark({ values, h, fill = true, w = 120, className = "" }: { values: number[]; h: number; fill?: boolean; w?: number; className?: string }) {
  const d = sparkPath(values, w, h);
  return (
    <svg width="100%" height={h} viewBox={`0 -1 ${w} ${h + 2}`} preserveAspectRatio="none" className={`block overflow-visible ${className}`} aria-hidden>
      {fill && <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="var(--accent)" fillOpacity="0.14" />}
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <span className={`skeleton block rounded-[8px] ${className}`} aria-hidden />;
}

/* ---------- Clock ---------- */

function pad(n: number) {
  return String(n).padStart(2, "0");
}

function ClockWidget({ size }: { size: WSize }) {
  const now = useNow();
  const w = useWeather();
  const hhmm = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : "00:00";
  const date = now ? now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : "";
  if (size === "S") {
    return (
      <Shell label="Clock" size="S">
        <div className="flex h-full flex-col justify-center">
          <span className={`${NUM} text-[32px] leading-[34px] ${now ? "" : "opacity-0"}`}>{hhmm}</span>
          <span className={`${LBL} mt-1 truncate`}>{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : ""}</span>
        </div>
      </Shell>
    );
  }
  if (size === "M") {
    const sunrise = w.data ? minutesOf(w.data.sunrise.slice(11, 16)) : 6 * 60;
    const sunset = w.data ? minutesOf(w.data.sunset.slice(11, 16)) : 18 * 60;
    const mins = now ? now.getHours() * 60 + now.getMinutes() : 12 * 60;
    const pct = (m: number) => `${(m / 1440) * 100}%`;
    return (
      <Shell label="Local time" size="M" meta={now ? <Live /> : null}>
        <div className="flex items-end gap-2">
          <span className={`${NUM} text-[56px] leading-[52px] ${now ? "" : "opacity-0"}`}>{hhmm}</span>
          <span className={`${NUM} mb-1 text-[18px] leading-[20px] text-[var(--ink-3)]`}>{now ? pad(now.getSeconds()) : ""}</span>
        </div>
        <span className={`${LBL} mt-2 truncate`}>{date}</span>
        <div className="mt-auto">
          <div className="relative h-1 rounded-[2px] bg-[var(--ink-4)]" aria-hidden>
            <span className="absolute inset-y-0 rounded-[2px] bg-[color-mix(in_srgb,var(--accent)_45%,transparent)]" style={{ left: pct(sunrise), width: `calc(${pct(sunset)} - ${pct(sunrise)})` }} />
            <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--accent)] bg-[var(--chip-solid)]" style={{ left: pct(mins) }} />
          </div>
          <div className="mt-2 flex justify-between text-[11px] tabular-nums text-[var(--ink-2)]">
            <span>Sunrise {pad(Math.floor(sunrise / 60))}:{pad(sunrise % 60)}</span>
            <span>Sunset {pad(Math.floor(sunset / 60))}:{pad(sunset % 60)}</span>
          </div>
        </div>
      </Shell>
    );
  }
  // L: analog face, digital time, three other cities
  const h = now ? now.getHours() % 12 : 10;
  const m = now ? now.getMinutes() : 10;
  const s = now ? now.getSeconds() : 30;
  const zones = [
    { city: "London", tz: "Europe/London" },
    { city: "New York", tz: "America/New_York" },
    { city: "Tokyo", tz: "Asia/Tokyo" },
  ];
  return (
    <Shell label="Clock" size="L" meta={now ? <Live /> : null}>
      <div className="flex items-center gap-4">
        <svg viewBox="0 0 120 120" className="h-[120px] w-[120px] shrink-0" aria-hidden>
          <circle cx="60" cy="60" r="58" fill="var(--chip)" stroke="var(--ink-4)" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <line key={i} x1={60 + Math.sin(a) * 48} y1={60 - Math.cos(a) * 48} x2={60 + Math.sin(a) * (i % 3 ? 52 : 54)} y2={60 - Math.cos(a) * (i % 3 ? 52 : 54)} stroke="var(--ink-2)" strokeWidth={i % 3 ? 1 : 2} strokeLinecap="round" />;
          })}
          <line x1="60" y1="60" x2="60" y2="30" stroke="var(--ink)" strokeWidth="3.5" strokeLinecap="round" transform={`rotate(${(h + m / 60) * 30} 60 60)`} />
          <line x1="60" y1="60" x2="60" y2="18" stroke="var(--ink)" strokeWidth="2.5" strokeLinecap="round" transform={`rotate(${(m + s / 60) * 6} 60 60)`} />
          <line x1="60" y1="68" x2="60" y2="14" stroke="var(--accent)" strokeWidth="1.2" strokeLinecap="round" transform={`rotate(${s * 6} 60 60)`} />
          <circle cx="60" cy="60" r="3" fill="var(--accent)" />
        </svg>
        <div className="min-w-0">
          <span className={`${NUM} block text-[40px] leading-[42px] ${now ? "" : "opacity-0"}`}>{hhmm}</span>
          <span className={`${LBL} mt-1 block`}>{date}</span>
        </div>
      </div>
      <ul className="mt-auto divide-y divide-[var(--ink-4)]">
        {zones.map((z) => (
          <li key={z.tz} className="flex items-center justify-between py-2.5 last:pb-0">
            <span className="text-[13.5px] text-[var(--ink)]">{z.city}</span>
            <span className={`${NUM} text-[17px]`}>{now ? new Intl.DateTimeFormat("en-GB", { timeZone: z.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now) : ""}</span>
          </li>
        ))}
      </ul>
    </Shell>
  );
}

/* ---------- Weather (live, Open-Meteo) ---------- */

/** °F / °C switch, shared by every temperature on the site. */
function UnitToggle() {
  const u = useTempUnit();
  return (
    <button
      type="button"
      onClick={toggleTempUnit}
      aria-label={`Show temperatures in ${u === "F" ? "Celsius" : "Fahrenheit"}`}
      className="flex h-5 items-center rounded-[8px] bg-[var(--chip)] px-1.5 text-[10.5px] font-semibold tabular-nums text-[var(--ink-2)] hover:text-[var(--ink)]"
    >
      °{u}
    </button>
  );
}

function WeatherWidget({ size }: { size: WSize }) {
  const w = useWeather();
  const u = useTempUnit();
  const d = w.data;
  const desc = d ? describe(d.code) : null;
  const error = w.status === "error";
  if (size === "S") {
    return (
      <Shell label="Weather" size="S">
        {d ? (
          <div className="flex h-full items-center gap-3">
            <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={36} />
            <div className="min-w-0">
              <span className={`${NUM} block text-[28px] leading-[30px]`}>{temp(d.temp, u)}°</span>
              <span className={`${LBL} block truncate`}>{CITY.name}</span>
            </div>
          </div>
        ) : error ? (
          <div className="flex h-full flex-col justify-center gap-1">
            <span className="text-[12.5px] font-semibold text-[var(--ink)]">No weather</span>
            <button type="button" onClick={retryWeather} className="w-fit text-[12px] font-semibold text-[var(--accent)]">
              Try again
            </button>
          </div>
        ) : (
          <div className="flex h-full items-center gap-3" aria-label="Loading weather">
            <Skeleton className="h-9 w-9" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-5 w-12" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
        )}
      </Shell>
    );
  }
  const meta = d ? (
    <span className="flex items-center gap-2">
      <UnitToggle />
      <Live />
    </span>
  ) : null;
  return (
    <Shell label={CITY.name} size={size} meta={meta}>
      {!d ? (
        error ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-2">
            <span className="text-[14px] font-semibold text-[var(--ink)]">The weather didn&rsquo;t load.</span>
            <button type="button" onClick={retryWeather} className="flex h-8 items-center gap-1.5 rounded-[8px] bg-[var(--chip)] px-3 text-[12.5px] font-semibold text-[var(--ink)]">
              <ArrowClockwise16Regular style={{ width: 14, height: 14 }} /> Try again
            </button>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-3" aria-label="Loading weather">
            <div className="flex items-center gap-4">
              <Skeleton className="h-14 w-14" />
              <Skeleton className="h-11 w-24" />
            </div>
            <Skeleton className="mt-auto h-12 w-full" />
          </div>
        )
      ) : (
        <>
          <div className="flex items-center gap-4">
            <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={56} />
            <div className="min-w-0">
              <span className={`${NUM} block text-[48px] leading-[48px]`}>{temp(d.temp, u)}°</span>
              <span className={`${LBL} block truncate`}>
                {desc!.label}, H {temp(d.high, u)}° L {temp(d.low, u)}°
              </span>
            </div>
          </div>
          <ul className={`grid grid-cols-6 gap-1 ${size === "M" ? "mt-auto" : "mt-4"}`}>
            {d.hours.map((h) => (
              <li key={h.time} className="flex flex-col items-center gap-1 text-[11px] tabular-nums">
                <span className="text-[var(--ink-2)]">{h.time.slice(11, 16)}</span>
                <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={20} />
                <span className="font-semibold text-[var(--ink)]">{temp(h.temp, u)}°</span>
              </li>
            ))}
          </ul>
          {size === "L" && <Forecast days={d.days} />}
        </>
      )}
    </Shell>
  );
}

function Forecast({ days }: { days: { date: string; code: number; high: number; low: number }[] }) {
  const u = useTempUnit();
  const lo = Math.min(...days.map((x) => x.low));
  const hi = Math.max(...days.map((x) => x.high));
  const span = Math.max(1, hi - lo);
  return (
    <ul className="mt-auto space-y-1.5 border-t border-[var(--ink-4)] pt-3">
      {days.map((x, i) => (
        <li key={x.date} className="grid grid-cols-[44px_24px_28px_1fr_28px] items-center gap-2 text-[12.5px] tabular-nums">
          <span className="text-[var(--ink)]">{i === 0 ? "Today" : new Date(x.date + "T12:00").toLocaleDateString("en-GB", { weekday: "short" })}</span>
          <WeatherGlyph sky={describe(x.code).sky} size={20} />
          <span className="text-right text-[var(--ink-2)]">{temp(x.low, u)}°</span>
          <span className="relative h-1 rounded-[2px] bg-[var(--ink-4)]">
            <span
              className="absolute inset-y-0 rounded-[2px] bg-[linear-gradient(90deg,#7DB4EE,var(--accent),#F5B53F)]"
              style={{ left: `${((x.low - lo) / span) * 100}%`, right: `${100 - ((x.high - lo) / span) * 100}%` }}
            />
          </span>
          <span className="font-semibold text-[var(--ink)]">{temp(x.high, u)}°</span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Now playing ---------- */

function MusicWidget({ size }: { size: WSize }) {
  const m = useMusic();
  const state = <Tag>{m.playing ? "Playing" : "Paused"}</Tag>;
  const controls = (
    <div className="flex items-center gap-2">
      <IconButton label="Previous track" onClick={() => music.skip(-1)}>
        <Previous16Filled style={{ width: 14, height: 14 }} />
      </IconButton>
      <IconButton label={m.playing ? "Pause" : "Play"} onClick={music.toggle} primary size={36}>
        {m.playing ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}
      </IconButton>
      <IconButton label="Next track" onClick={() => music.skip(1)}>
        <Next16Filled style={{ width: 14, height: 14 }} />
      </IconButton>
    </div>
  );
  const progress = (
    <div>
      <ProgressBar value={m.progress} height={3} />
      <div className="mt-1.5 flex justify-between text-[11px] tabular-nums text-[var(--ink-2)]">
        <span>{fmt(m.pos)}</span>
        <span>{fmt(m.track.length)}</span>
      </div>
    </div>
  );
  if (size === "S") {
    return (
      <Shell label="Now playing" size="S">
        <button type="button" onClick={music.toggle} aria-label={m.playing ? `Pause ${m.track.title}` : `Play ${m.track.title}`} className="flex h-full items-center gap-3 text-left">
          <span className="relative shrink-0">
            <AlbumArt track={m.index} size={56} radius={8} />
            <span className="absolute inset-0 grid place-items-center rounded-[8px] bg-[rgb(14_16_19/0.35)] text-[#F4F1EA] opacity-0 transition-opacity hover:opacity-100" style={m.playing ? undefined : { opacity: 1 }}>
              {m.playing ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}
            </span>
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13px] font-semibold leading-[17px] text-[var(--ink)]">{m.track.title}</span>
            <span className={`${LBL} block truncate`}>{m.track.artist}</span>
            <Waveform bars={10} height={10} playing={m.playing} className="mt-1.5" />
          </span>
        </button>
      </Shell>
    );
  }
  if (size === "M") {
    return (
      <Shell label="Now playing" size="M" meta={state}>
        <div className="flex min-h-0 items-center gap-3.5">
          <AlbumArt track={m.index} size={64} radius={8} />
          <div className="min-w-0 flex-1">
            <span className="block truncate text-[16px] font-semibold leading-[20px] text-[var(--ink)]">{m.track.title}</span>
            <span className={`${LBL} block truncate`}>{m.track.artist}</span>
            <Waveform bars={14} height={12} playing={m.playing} className="mt-1.5" />
          </div>
        </div>
        {/* Progress and controls share the bottom row, so the title keeps its width. */}
        <div className="mt-auto flex items-end gap-4">
          <div className="min-w-0 flex-1">{progress}</div>
          {controls}
        </div>
      </Shell>
    );
  }
  const next = [1, 2].map((d) => QUEUE[(m.index + d) % QUEUE.length]);
  return (
    <Shell label="Now playing" size="L" meta={state}>
      <div className="h-[148px] w-full shrink-0 overflow-hidden rounded-[8px]">
        <AlbumArt track={m.index} size="100%" radius={8} />
      </div>
      <div className="mt-3 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <span className="block truncate text-[17px] font-semibold leading-[22px] text-[var(--ink)]">{m.track.title}</span>
          <span className={`${LBL} block truncate`}>{m.track.artist}</span>
        </div>
        <Waveform bars={14} height={14} playing={m.playing} />
      </div>
      <div className="mt-3">{progress}</div>
      <div className="mt-2 flex items-center justify-between">
        {controls}
        <span className={`${LBL} truncate pl-3 text-right`}>Next: {next[0].title}</span>
      </div>
    </Shell>
  );
}

/* ---------- Today ---------- */

function DateBlock({ now, big = false }: { now: Date | null; big?: boolean }) {
  return (
    <div className={`grid shrink-0 overflow-hidden rounded-[8px] bg-[var(--chip)] text-center ${big ? "h-14 w-12 grid-rows-[16px_1fr]" : "h-12 w-11 grid-rows-[15px_1fr]"}`}>
      <span className="bg-[var(--accent)] text-[9.5px] font-bold uppercase leading-[15px] tracking-[0.06em] text-[var(--accent-ink)]">{now ? DAYS[now.getDay()] : ""}</span>
      <span className={`${NUM} grid place-items-center ${big ? "text-[22px]" : "text-[19px]"}`}>{now ? now.getDate() : ""}</span>
    </div>
  );
}

function TodayWidget({ size }: { size: WSize }) {
  const now = useNow();
  const mins = now ? now.getHours() * 60 + now.getMinutes() : 9 * 60;
  if (size === "S") {
    const e = now ? nextEvent(now) : null;
    return (
      <Shell label="Today" size="S">
        <div className="flex h-full items-center gap-3">
          <DateBlock now={now} />
          <div className="min-w-0">
            <span className="block truncate text-[13px] font-semibold leading-[17px] text-[var(--ink)]">{e?.title ?? ""}</span>
            <span className={`${LBL} block truncate`}>{e?.when ?? ""}</span>
          </div>
        </div>
      </Shell>
    );
  }
  const date = now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "";
  if (size === "M") {
    const upcoming = AGENDA.filter((e) => minutesOf(e.end) > mins).slice(0, 3);
    const list = upcoming.length ? upcoming : AGENDA.slice(0, 3);
    return (
      <Shell label={`Today, ${date}`} size="M" meta={<Tag>Sample events</Tag>}>
        <ul className="space-y-1">
          {list.map((e) => {
            const current = minutesOf(e.time) <= mins && mins < minutesOf(e.end);
            return (
              <li
                key={e.time}
                className={`grid grid-cols-[44px_1fr] items-baseline gap-2 rounded-[8px] px-2 py-1.5 ${current ? "bg-[var(--accent)] text-[var(--accent-ink)]" : ""}`}
              >
                <span className={`text-[12px] tabular-nums ${current ? "" : "text-[var(--ink-2)]"}`}>{e.time}</span>
                <span className="min-w-0 truncate text-[13.5px] font-semibold">
                  <span className={current ? "" : "text-[var(--ink)]"}>{e.title}</span>
                  <span className={`ml-2 text-[12px] font-normal ${current ? "opacity-80" : "text-[var(--ink-2)]"}`}>{e.place}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </Shell>
    );
  }
  return (
    <Shell label={`Today, ${date}`} size="L" meta={<Tag>Sample events</Tag>}>
      <Timeline now={now} />
    </Shell>
  );
}

/**
 * A 6 hour window around now. Gridlines are drawn only where no event covers
 * them, so they never run through a card. The now-line's dot sits in the
 * time gutter; the line crosses the event column only where it's free, and
 * otherwise stops at the card edge.
 */
function Timeline({ now }: { now: Date | null }) {
  const mins = now ? now.getHours() * 60 + now.getMinutes() : 10 * 60;
  const startH = Math.min(Math.max(Math.floor(mins / 60) - 1, 8), 15);
  const start = startH * 60;
  const end = start + 6 * 60;
  const span = end - start;
  const y = (m: number) => ((Math.min(Math.max(m, start), end) - start) / span) * 100;
  const events = AGENDA.filter((e) => minutesOf(e.end) > start && minutesOf(e.time) < end);
  const covered = (m: number) => events.some((e) => minutesOf(e.time) <= m && m <= minutesOf(e.end));
  const hours = Array.from({ length: 7 }, (_, i) => startH + i);
  const nowIn = now && mins >= start && mins <= end;
  return (
    <div className="relative min-h-0 flex-1">
      {/* time gutter */}
      {hours.map((h) => (
        <span
          key={h}
          className="absolute left-0 w-9 -translate-y-1/2 text-right text-[10.5px] leading-[12px] tabular-nums text-[var(--ink-3)]"
          style={{ top: `${y(h * 60)}%` }}
        >
          {pad(h)}:00
        </span>
      ))}
      <div className="absolute inset-y-0 left-12 right-0">
        {/* gridlines, only where free */}
        {hours.map((h) =>
          covered(h * 60) ? null : <span key={h} className="absolute inset-x-0 h-px bg-[var(--ink-4)] opacity-70" style={{ top: `${y(h * 60)}%` }} aria-hidden />,
        )}
        {/* events */}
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
                current ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--event)] text-[var(--ink)]"
              } ${past ? "opacity-55" : ""}`}
              style={{ top: `calc(${y(a)}% + 1px)`, height: `calc(${y(b) - y(a)}% - 2px)` }}
            >
              <span className="truncate text-[12.5px] font-semibold leading-[16px]">{e.title}</span>
              <span className={`truncate text-[11px] leading-[14px] tabular-nums ${current ? "opacity-85" : "text-[var(--ink-2)]"}`}>
                {e.time} to {e.end}
                {rows === 2 && e.place ? `, ${e.place}` : ""}
              </span>
            </div>
          );
        })}
        {/* now-line: behind cards (z-0), so it never crosses text */}
        {nowIn && !covered(mins) && <span className="absolute inset-x-0 z-0 h-[1.5px] -translate-y-1/2 bg-[var(--accent)]" style={{ top: `${y(mins)}%` }} aria-hidden />}
      </div>
      {nowIn && (
        <span className="absolute left-10 z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] ring-2 ring-[var(--chip-solid)]" style={{ top: `${y(mins)}%` }} aria-label="Now" />
      )}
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
  const temp = fps(tick).gpu;
  if (size === "S") {
    return (
      <Shell label="System" size="S">
        <div className="flex h-full items-center gap-3">
          <div className="shrink-0">
            <span className={`${LBL} block`}>CPU</span>
            <span className={`${NUM} block text-[26px] leading-[28px]`}>{cpuNow}%</span>
          </div>
          <div className="min-w-0 flex-1">
            <Spark values={cpu.slice(-16)} h={32} />
          </div>
        </div>
      </Shell>
    );
  }
  const stats = [
    { k: "GPU", v: `${Math.round(gpu[gpu.length - 1] * 100)}%` },
    { k: "GPU temp", v: `${temp}°C` },
    { k: "Down", v: `${Math.round(net[net.length - 1] * 120)} Mb/s` },
  ];
  return (
    <Shell label="System" size={size} meta={<Tag>Sample</Tag>}>
      <div className="flex items-baseline gap-2">
        <span className={`${NUM} text-[40px] leading-[40px]`}>{cpuNow}%</span>
        <span className={LBL}>CPU</span>
      </div>
      <div className={size === "M" ? "mt-2" : "mt-3"}>
        <Spark values={cpu} h={size === "M" ? 28 : 56} />
      </div>
      {size === "L" && (
        <div className="mt-4">
          <span className={`${LBL} block`}>GPU</span>
          <Spark values={gpu} h={44} className="mt-1" />
        </div>
      )}
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t border-[var(--ink-4)] pt-2.5">
        {stats.map((s) => (
          <div key={s.k} className="min-w-0">
            <dt className={`${LBL} truncate`}>{s.k}</dt>
            <dd className={`${NUM} truncate whitespace-nowrap text-[16px] leading-[20px]`}>{s.v}</dd>
          </div>
        ))}
      </dl>
    </Shell>
  );
}

/* ---------- Focus timer ---------- */

function FocusWidget({ size }: { size: WSize }) {
  const p = usePomodoro();
  const toggle = (
    <IconButton label={p.running ? "Pause focus timer" : "Start focus timer"} onClick={pomodoro.toggle} primary size={36}>
      {p.running ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}
    </IconButton>
  );
  if (size === "S") {
    return (
      <Shell label="Focus timer" size="S">
        <button type="button" onClick={pomodoro.toggle} aria-label={p.running ? "Pause focus timer" : "Start focus timer"} className="flex h-full items-center gap-3 text-left">
          <span className="relative grid shrink-0 place-items-center">
            <Ring progress={p.progress} size={56} stroke={5} />
            <span className="absolute text-[var(--ink)]">{p.running ? <Pause16Filled style={{ width: 16, height: 16 }} /> : <Play16Filled style={{ width: 16, height: 16 }} />}</span>
          </span>
          <span className="min-w-0">
            <span className={`${NUM} block text-[22px] leading-[24px]`}>{p.label}</span>
            <span className={`${LBL} block`}>{p.running ? "Focus" : "Paused"}</span>
          </span>
        </button>
      </Shell>
    );
  }
  const ring = size === "M" ? 112 : 176;
  const dots = (
    <span className="flex gap-1" aria-label={`Session ${p.session} of 4`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={`h-1.5 w-4 rounded-[2px] ${i <= p.session ? "bg-[var(--accent)]" : "bg-[var(--ink-4)]"}`} />
      ))}
    </span>
  );
  return (
    <Shell label="Focus timer" size={size} meta={<Tag>{p.running ? "Running" : "Paused"}</Tag>}>
      <div className={`flex flex-1 items-center ${size === "L" ? "flex-col justify-center gap-5" : "gap-5"}`}>
        <div className="relative grid shrink-0 place-items-center">
          <Ring progress={p.progress} size={ring} stroke={size === "M" ? 7 : 9} />
          <span className="absolute text-center">
            <span className={`${NUM} block ${size === "M" ? "text-[26px] leading-[28px]" : "text-[40px] leading-[42px]"}`}>{p.label}</span>
            <span className={`${LBL} block`}>{p.running ? "Focus" : "Paused"}</span>
          </span>
        </div>
        <div className={`flex ${size === "L" ? "w-full items-center justify-between" : "flex-col gap-3"}`}>
          <div className="flex items-center gap-2">
            {toggle}
            <IconButton label="Reset focus timer" onClick={pomodoro.reset}>
              <ArrowClockwise16Regular style={{ width: 15, height: 15 }} />
            </IconButton>
          </div>
          {dots}
        </div>
      </div>
    </Shell>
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
  }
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
  switch (id) {
    case "clock":
      return (
        <span className={base} style={box}>
          <span className={`${NUM} text-[12.5px] leading-none`}>{now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : ""}</span>
        </span>
      );
    case "weather": {
      const d = w.data;
      return (
        <span className={`${base} content-center gap-0`} style={box}>
          {d ? <WeatherGlyph sky={describe(d.code).sky} isDay={d.isDay} size={20} /> : <Skeleton className="h-4 w-4" />}
          <span className={`${NUM} text-[11px] leading-[12px]`}>{d ? `${temp(d.temp, u)}°` : ""}</span>
        </span>
      );
    }
    case "nowplaying":
      return (
        <Press still={still} onClick={music.toggle} label={m.playing ? "Pause music" : "Play music"} className="relative block overflow-hidden rounded-[12px]" style={box}>
          <AlbumArt track={m.index} size={size} radius={12} />
          {!m.playing && !still && (
            <span className="absolute inset-0 grid place-items-center bg-[rgb(14_16_19/0.4)] text-[#F4F1EA]">
              <Play16Filled style={{ width: 14, height: 14 }} />
            </span>
          )}
        </Press>
      );
    case "calendar":
      return (
        <span className={`${base} grid-rows-[12px_1fr] place-items-stretch text-center`} style={box}>
          <span className="bg-[var(--accent)] text-[8px] font-bold uppercase leading-[12px] text-[var(--accent-ink)]">{now ? DAYS[now.getDay()] : ""}</span>
          <span className={`${NUM} grid place-items-center text-[16px]`}>{now ? now.getDate() : ""}</span>
        </span>
      );
    case "system": {
      const s = series(tick, 0.32, 0.34, 11).slice(-10);
      return (
        <span className={`${base} content-center gap-0.5 px-1.5`} style={box}>
          <span className={`${NUM} text-[11px] leading-none`}>{Math.round(s[s.length - 1] * 100)}%</span>
          <Spark values={s} h={10} fill={false} w={40} />
        </span>
      );
    }
    case "pomodoro":
      return (
        <Press still={still} onClick={pomodoro.toggle} label={p.running ? "Pause focus timer" : "Start focus timer"} className={`${base} relative`} style={box}>
          <Ring progress={p.progress} size={size - 6} stroke={3} />
          <span className={`${NUM} absolute text-[10.5px] leading-none`}>{p.label.slice(0, 2)}</span>
        </Press>
      );
  }
}
