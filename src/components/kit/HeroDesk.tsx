"use client";

import { ClockAlarm16Regular, TargetArrow16Regular, WeatherPartlyCloudyNight20Regular } from "@fluentui/react-icons";
import { useRef, type ReactNode } from "react";
import { useGlass } from "@/components/glass";
import { usePomodoro, useWeatherReading } from "@/components/hero/widgets";
import { engine } from "@/lib/glass/engine";
import { clockParts, useMinuteLive } from "@/lib/state";
import { temp, useTempUnit } from "@/lib/weather";

/**
 * The hero's desk widgets (round 15, Figma Home 1440 122:38): Clock M over
 * Weather S and Focus timer S on the right at 1440, Clock S on phones. S is
 * 164 x 164 (padding 16, radius 24), M 344 x 164 (padding 16, radius 28).
 * Each one is clear glass on the desktop layer (the WebGL engine refracts the
 * wallpaper under it; CSS glass otherwise).
 *
 * Hover (motion spec 392:21289, Widget hover): 160ms cubic-bezier(0.2, 0.8,
 * 0.2, 1), a 2px lift, a rim-highlight layer fading in and the shadow layer
 * going from 0.6 to 1. Reduced motion: the rim highlight only, 120ms, no lift.
 * Layers, not box-shadow transitions (globals.css, Round 15 block: .kit-hover,
 * .kit-rim, .kit-shadow).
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
const DAY = 24 * 60;

function Card({ size, className = "", label, children }: { size: "S" | "M"; className?: string; label: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useGlass(ref, "desktop", { shadow: 0 });
  const s = size === "S";
  // The lift moves the card 2px: keep the WebGL glass drawing while it eases.
  const kick = () => engine.kick(260);
  return (
    <section
      ref={ref}
      aria-label={label}
      onPointerEnter={kick}
      onPointerLeave={kick}
      className={`glass kit-w kit-hover flex flex-col p-4 ${className}`}
      style={{ width: s ? KIT_S : KIT_M, height: KIT_S, borderRadius: s ? 24 : 28 }}
    >
      <span className="kit-shadow" aria-hidden />
      <span className="kit-rim" aria-hidden />
      {children}
    </section>
  );
}

/** A chip inside a widget (Figma Chip 59:118): 22 tall, a 12px icon and a Text/Label. */
function Chip({ icon, children }: { icon?: ReactNode; children: ReactNode }) {
  return (
    <span className="kit-chip t-label kit-ink-2 relative inline-flex h-[22px] shrink-0 items-center gap-[5px] rounded-full pl-[7px] pr-[9px] tabular-nums">
      {icon}
      {children}
    </span>
  );
}

/**
 * The day's light on Clock M: a bar from sunrise to midnight. Daylight fills it
 * in the accent up to the sunset tick, a muted night segment runs on to the
 * "now" marker. From the shared sample clock.
 */
function DaylightBar({ mins }: { mins: number }) {
  const rise = toMins(SUN.rise);
  const set = toMins(SUN.set);
  const span = DAY - rise;
  // After midnight the sample day is over: hold "now" at the bar's end.
  const now = mins < rise ? DAY : mins;
  const pos = (m: number) => Math.min(1, Math.max(0, (m - rise) / span)) * 100;
  const setAt = pos(set);
  const nowAt = pos(now);
  const since = (mins < rise ? mins + DAY : mins) - set;
  const h = Math.floor(Math.max(0, since) / 60);
  const m = Math.max(0, since) % 60;
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span
        className="kit-track relative block h-1.5 w-full rounded-full"
        role="img"
        aria-label={`Daylight from ${SUN.rise} to ${SUN.set}, ${h} hours ${m} minutes since sunset`}
      >
        <span className="absolute inset-y-0 left-0 rounded-l-full bg-[var(--accent)]" style={{ width: `${setAt}%` }} />
        {since > 0 && <span className="kit-night absolute inset-y-0" style={{ left: `${setAt}%`, width: `${Math.max(0, nowAt - setAt)}%` }} />}
        <span className="kit-sunset absolute -top-[3px] h-3 w-[2px] -translate-x-1/2 rounded-[1px]" style={{ left: `${setAt}%` }} />
        <span className="kit-tick absolute top-1/2 h-3.5 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${nowAt}%` }} />
      </span>
      <span className="t-caption kit-cap kit-ink-2 flex justify-between whitespace-nowrap tabular-nums" aria-hidden>
        <span>
          Sunrise {SUN.rise}, sunset {SUN.set}
        </span>
        <span>
          {h}h {m}m since sunset
        </span>
      </span>
    </span>
  );
}

/** Clock: S (date, time, city, alarm) or M (date and alarm, time and city, the day's light). */
export function ClockWidget({ size }: { size: "S" | "M" }) {
  const now = useMinuteLive();
  const t = clockParts(now);
  if (size === "S")
    return (
      <Card size="S" label="Clock" className="justify-between">
        <span className="t-label kit-accent">{t.short}</span>
        <span className="flex flex-col gap-1.5">
          <span className="t-d-xl t-trim kit-ink tabular-nums">{t.time}</span>
          <span className="t-label kit-ink-2">New York</span>
        </span>
        <span className="t-caption kit-ink-2 flex items-center gap-1.5 tabular-nums">
          <ClockAlarm16Regular style={{ width: 14, height: 14 }} aria-hidden />
          Alarm 07:00 tomorrow
        </span>
      </Card>
    );
  return (
    <Card size="M" label="Clock" className="justify-between">
      <span className="flex items-center justify-between gap-2">
        <span className="t-label kit-ink-2">{t.date}</span>
        <Chip icon={<ClockAlarm16Regular style={{ width: 12, height: 12 }} aria-hidden />}>Alarm 07:00</Chip>
      </span>
      <span className="flex items-end gap-2">
        <span className="kit-d-hero t-trim kit-ink tabular-nums">{t.time}</span>
        <span className="t-label kit-ink-2 pb-2.5">New York</span>
      </span>
      <DaylightBar mins={t.mins} />
    </Card>
  );
}

/** Weather S: the sky glyph and the city, the temperature, the sky, today's high and low. */
export function WeatherWidget() {
  const w = useWeatherReading();
  const u = useTempUnit();
  const sample = !w;
  return (
    <Card size="S" label="Weather" className="justify-between">
      <span className="kit-ink-2 flex min-w-0 items-center gap-1.5">
        <WeatherPartlyCloudyNight20Regular style={{ width: 20, height: 20 }} className="shrink-0" aria-hidden />
        <span className="t-label truncate">New York</span>
      </span>
      <span className="flex flex-col gap-1.5">
        <span className="kit-d-hero t-trim kit-ink tabular-nums">{sample ? "64" : temp(w.temp, u)}°</span>
        <span className="t-label kit-ink">{sample ? "Partly cloudy" : w.label}</span>
        <span className="t-label kit-ink-2 whitespace-pre tabular-nums">
          H {sample ? 68 : temp(w.data.high, u)}°{"  "}L {sample ? 55 : temp(w.data.low, u)}°
        </span>
      </span>
    </Card>
  );
}

/** Focus timer S: a target and "Focus", a ring for the block so far, the time left over "of 25 min". Shares the dock's pomodoro. */
export function FocusWidget() {
  const p = usePomodoro();
  const d = 100;
  const stroke = 8;
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  const done = Math.min(1, Math.max(0, p.progress));
  return (
    <Card size="S" label="Focus timer" className="gap-2.5">
      <span className="kit-ink-2 flex min-w-0 items-center gap-1.5">
        <TargetArrow16Regular style={{ width: 16, height: 16 }} className="shrink-0" aria-hidden />
        <span className="t-label truncate">Focus</span>
      </span>
      <span className="flex min-h-0 flex-1 items-center justify-center">
        <span className="relative grid place-items-center" style={{ width: d, height: d }} role="img" aria-label={`Focus timer, ${p.label} left of 25 minutes`}>
          <svg width={d} height={d} viewBox={`0 0 ${d} ${d}`} className="absolute inset-0 -rotate-90" aria-hidden>
            <circle cx={d / 2} cy={d / 2} r={r} fill="none" className="kit-ring-track" strokeWidth={stroke} />
            <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="var(--accent)" strokeWidth={stroke} strokeLinecap="butt" strokeDasharray={`${c * done} ${c}`} />
          </svg>
          <span className="relative flex flex-col items-center gap-1.5" aria-hidden>
            <span className="kit-d-timer t-trim kit-ink tabular-nums">{p.label}</span>
            <span className="t-caption kit-cap kit-ink-2">of 25 min</span>
          </span>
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
