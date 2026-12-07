"use client";

import { ClockAlarm16Regular } from "@fluentui/react-icons";
import { useEffect, useRef, type ReactNode } from "react";
import { useGlass } from "@/components/glass";
import { useWeatherReading } from "@/components/hero/widgets";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { clockParts, useMinuteLive, useNowMs } from "@/lib/state";
import { temp, useTempUnit } from "@/lib/weather";
import { POMODORO_LENGTH, armPomodoro, pomodoroLeft, pomodoroStore, useStore } from "@/lib/widgetState";

/**
 * The hero's desk widgets (round 14, Figma page "Widgets"): Clock M, Weather S and
 * Focus timer S on the right at 1440, Clock S on phones. Sizes, padding and type
 * follow docs/claude/widget-layout-rules.md: S 164 x 164 (padding 12, radius 24),
 * M 344 x 164 (padding 16, radius 28). Each one is clear glass on the desktop
 * layer (the WebGL engine refracts the wallpaper under it; CSS glass otherwise).
 *
 * Every reading is the site's sample moment in New York (Sat 5 Dec, 21:27, the
 * Figma frames), from the shared sample clock in state.tsx, ticking from load.
 */

export const KIT_S = 164;
export const KIT_M = 344;
export const KIT_GAP = 16;

/** Sunrise and sunset in New York on the sample day (the Figma frames). */
const SUN = { rise: "07:05", set: "16:29" };

const toMins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));

function Card({ size, className = "", label, children }: { size: "S" | "M"; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref, "desktop", { tint: 0.24, shadow: 0.2 });
  const s = size === "S";
  return (
    <section
      ref={ref}
      aria-label={label}
      className={`glass kit-w flex flex-col justify-between ${s ? "p-3" : "p-4"} ${className}`}
      style={{ width: s ? KIT_S : KIT_M, height: KIT_S, borderRadius: s ? 24 : 28 }}
    >
      {children}
    </section>
  );
}

/** A chip inside a widget: 22 tall, a 12px icon and a caption (widget-layout-rules.md). */
function Chip({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="kit-chip t-caption inline-flex h-[22px] shrink-0 items-center gap-1 rounded-full px-2">
      {icon}
      {children}
    </span>
  );
}

/** Clock: S (date, time, city, alarm) or M (date and alarm, time and city, the day's light). */
export function ClockWidget({ size }: { size: "S" | "M" }) {
  const now = useMinuteLive();
  const t = clockParts(now);
  const { rise, set } = SUN;
  if (size === "S")
    return (
      <Card size="S" label="Clock">
        <span className="t-label kit-accent">{t.short}</span>
        <span className="flex flex-col gap-1.5">
          <span className="t-d-xl t-trim kit-ink">{t.time}</span>
          <span className="t-label kit-ink-2">New York</span>
        </span>
        <span className="t-caption kit-ink-2 flex items-center gap-1.5">
          <ClockAlarm16Regular style={{ width: 14, height: 14 }} aria-hidden />
          Alarm 07:00 tomorrow
        </span>
      </Card>
    );
  const day = 24 * 60;
  const a = toMins(rise) / day;
  const b = toMins(set) / day;
  return (
    <Card size="M" label="Clock">
      <span className="flex items-center justify-between gap-2">
        <span className="t-label kit-ink-2">{t.date}</span>
        <Chip icon={<ClockAlarm16Regular style={{ width: 12, height: 12 }} aria-hidden />}>Alarm 07:00</Chip>
      </span>
      <span className="flex items-end gap-2.5">
        <span className="t-d-hero t-trim kit-ink">{t.time}</span>
        <span className="t-label kit-ink-2 pb-[2px]">New York</span>
      </span>
      <span className="flex flex-col gap-2">
        {/* The whole day: daylight in the accent, now as an ink tick. */}
        <span className="kit-track relative block h-1.5 rounded-full" role="img" aria-label={`Daylight from ${rise} to ${set}`}>
          <span className="absolute inset-y-0 rounded-full bg-[var(--accent)]" style={{ left: `${a * 100}%`, width: `${(b - a) * 100}%` }} />
          <span className="kit-tick absolute -top-1 h-3.5 w-[2px] -translate-x-1/2 rounded-full" style={{ left: `${(t.mins / day) * 100}%` }} />
        </span>
        <span className="t-caption kit-ink-2 flex justify-between tabular-nums">
          <span>Sunrise {rise}</span>
          <span>Sunset {set}</span>
        </span>
      </span>
    </Card>
  );
}

/** Weather S: the city, the temperature, the sky, today's high and low. */
export function WeatherWidget() {
  const w = useWeatherReading();
  const u = useTempUnit();
  const sample = !w;
  return (
    <Card size="S" label="Weather">
      <span className="flex items-center justify-between">
        <span className="t-label kit-ink-2">New York</span>
        {w ? <WeatherGlyph sky={w.sky} isDay={w.isDay} size={18} /> : <span className="h-[18px] w-[18px]" />}
      </span>
      <span className="flex flex-col">
        <span className="t-d-xl t-trim kit-ink mb-2.5">{sample ? "64" : temp(w.temp, u)}°</span>
        <span className="t-label kit-ink">{sample ? "Partly cloudy" : w.label}</span>
        <span className="t-caption kit-ink-2 mt-0.5 tabular-nums">
          H {sample ? 68 : temp(w.data.high, u)}°&nbsp;&nbsp;L {sample ? 55 : temp(w.data.low, u)}°
        </span>
      </span>
    </Card>
  );
}

/** Focus timer S: the round (dots), a ring for the time left, minutes in the middle. Shares the dock's pomodoro. */
export function FocusWidget() {
  const p = useStore(pomodoroStore);
  const now = useNowMs();
  useEffect(() => armPomodoro(), []);
  const left = now ? pomodoroLeft(p, now) : p.left;
  const frac = left / POMODORO_LENGTH;
  const d = 100;
  const stroke = 10;
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  const round = Math.min(4, Math.max(1, p.session));
  return (
    <Card size="S" label="Focus timer">
      <span className="flex items-center justify-between">
        <span className="t-label kit-accent">Focus</span>
        <span className="flex items-center gap-1" aria-label={`Round ${round} of 4`}>
          {[1, 2, 3, 4].map((i) => (
            <span key={i} className={`h-1.5 rounded-full ${i === round ? "w-4 bg-[var(--accent)]" : i < round ? "w-1.5 bg-[var(--accent)]" : "kit-dot w-1.5"}`} />
          ))}
        </span>
      </span>
      <span className="relative mx-auto mb-0.5 grid place-items-center" style={{ width: d, height: d }}>
        <svg width={d} height={d} className="absolute inset-0 -rotate-90" aria-hidden>
          <circle cx={d / 2} cy={d / 2} r={r} fill="none" className="kit-ring-track" strokeWidth={stroke} />
          <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="butt" strokeDasharray={`${c * (1 - frac)} ${c}`} />
        </svg>
        <span className="relative flex flex-col items-center">
          <span className="t-d-l t-trim kit-ink">{Math.ceil(left / 60)}</span>
          <span className="t-caption kit-ink-2 mt-1.5">min left</span>
        </span>
      </span>
    </Card>
  );
}

/** The desk at 1440: Clock M over Weather S and Focus S, right-aligned. */
export function HeroDeskWidgets() {
  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: `${KIT_S}px ${KIT_S}px` }}>
      <div className="col-span-2">
        <ClockWidget size="M" />
      </div>
      <WeatherWidget />
      <FocusWidget />
    </div>
  );
}
