"use client";

import { ArrowClockwise16Regular, Checkmark12Filled, Next16Filled, Pause16Filled, Play16Filled, Previous16Filled } from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { AGENDA, AlbumArt, ProgressBar, Ring, Waveform, fmt, minutesOf, useMusic, usePomodoro } from "@/components/hero/widgets";
import { series, sparkPath } from "@/lib/live";
import { useNow, useTick } from "@/lib/state";
import { CITY, describe, useWeather } from "@/lib/weather";
import { music, pomodoro, toggleTodo, todoStore, useStore } from "@/lib/widgetState";
import { WeatherGlyph } from "./WeatherGlyph";

/* ---------- Shell ---------- */

const LABEL = "text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink-2)]";
const VALUE = "font-display text-[var(--ink)] tabular-nums";

function Card({ title, meta, className = "", children }: { title: string; meta?: ReactNode; className?: string; children: ReactNode }) {
  return (
    <div className={`wcard flex w-full min-w-0 flex-col rounded-[12px] p-4 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <span className={LABEL}>{title}</span>
        {meta}
      </div>
      <div className="mt-3 flex min-h-0 flex-1 flex-col">{children}</div>
    </div>
  );
}

function Tag({ children }: { children: ReactNode }) {
  return <span className="rounded-[8px] bg-[var(--chip)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[var(--ink-2)]">{children}</span>;
}

function LiveTag() {
  return (
    <span className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[var(--ink-2)]">
      <span className="live-dot h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
      Live
    </span>
  );
}

function SmallButton({ onClick, label, children, primary = false }: { onClick: () => void; label: string; children: ReactNode; primary?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className={`inline-flex h-8 items-center justify-center gap-1.5 rounded-[8px] px-3 text-[12.5px] font-semibold transition-colors ${
        primary ? "bg-[var(--accent)] text-[var(--accent-ink)] hover:brightness-105" : "bg-[var(--chip)] text-[var(--ink)] hover:bg-[rgb(var(--ink-rgb)/0.14)]"
      }`}
    >
      {children}
    </button>
  );
}

function Spark({ values, w = 120, h = 36, fill = true }: { values: number[]; w?: number; h?: number; fill?: boolean }) {
  const d = sparkPath(values, w, h);
  return (
    <svg width="100%" height={h} viewBox={`0 -1 ${w} ${h + 2}`} preserveAspectRatio="none" className="block overflow-visible" aria-hidden>
      {fill && <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="var(--accent)" fillOpacity="0.16" />}
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* ---------- Time ---------- */

export function ClockCard() {
  const now = useNow();
  return (
    <Card title="Local time" meta={<LiveTag />}>
      <div className={`${VALUE} text-[56px] font-medium leading-none tracking-[-0.03em]`}>
        {now ? (
          <>
            {String(now.getHours()).padStart(2, "0")}
            <span className="clock-colon">:</span>
            {String(now.getMinutes()).padStart(2, "0")}
          </>
        ) : (
          <span className="opacity-0">00:00</span>
        )}
      </div>
      <div className="mt-2 text-[14px] text-[var(--ink-2)]">{now ? now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : " "}</div>
      <div className="mt-auto pt-4">
        <ProgressBar value={now ? now.getSeconds() / 59 : 0} height={3} />
        <div className="mt-1.5 flex justify-between text-[10.5px] tabular-nums text-[var(--ink-3)]">
          <span>:00</span>
          <span>{now ? `:${String(now.getSeconds()).padStart(2, "0")}` : ""}</span>
        </div>
      </div>
    </Card>
  );
}

const ZONES = [
  { city: "Addis Ababa", tz: "Africa/Addis_Ababa" },
  { city: "London", tz: "Europe/London" },
  { city: "New York", tz: "America/New_York" },
  { city: "Tokyo", tz: "Asia/Tokyo" },
];

export function WorldClockCard() {
  const now = useNow();
  return (
    <Card title="World clock" meta={<LiveTag />}>
      <ul className="divide-y divide-[var(--ink-4)]">
        {ZONES.map((z) => {
          const t = now ? new Intl.DateTimeFormat("en-GB", { timeZone: z.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now) : "";
          const h = t ? Number(t.slice(0, 2)) : 12;
          const day = h >= 6 && h < 18;
          return (
            <li key={z.tz} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
              <WeatherGlyph sky="clear" isDay={day} size={20} />
              <span className="flex-1 text-[13.5px] font-medium text-[var(--ink)]">{z.city}</span>
              <span className={`${VALUE} text-[17px] font-medium`}>{t}</span>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/* ---------- Calendar ---------- */

const WEEK = ["M", "T", "W", "T", "F", "S", "S"];

export function MonthCard() {
  const now = useNow();
  const ref = now ?? new Date(2026, 10, 30);
  const y = ref.getFullYear();
  const m = ref.getMonth();
  const first = (new Date(y, m, 1).getDay() + 6) % 7; // Monday first
  const days = new Date(y, m + 1, 0).getDate();
  const cells = Array.from({ length: 42 }, (_, i) => i - first + 1).slice(0, Math.ceil((first + days) / 7) * 7);
  const busy = new Set([3, 8, 12, 17, 21, 26]);
  return (
    <Card title={ref.toLocaleDateString("en-GB", { month: "long", year: "numeric" })} meta={now ? <LiveTag /> : null}>
      <div className="grid grid-cols-7 gap-y-0.5 text-center text-[12px] tabular-nums">
        {WEEK.map((d, i) => (
          <span key={i} className="pb-1 text-[10.5px] font-semibold text-[var(--ink-3)]">
            {d}
          </span>
        ))}
        {cells.map((d, i) => {
          const inMonth = d >= 1 && d <= days;
          const today = now && inMonth && d === now.getDate();
          return (
            <span key={i} className="relative grid h-7 place-items-center">
              {inMonth && (
                <span
                  className={`grid h-7 w-7 place-items-center rounded-[8px] ${today ? "bg-[var(--accent)] font-semibold text-[var(--accent-ink)]" : "text-[var(--ink)]"}`}
                >
                  {d}
                </span>
              )}
              {inMonth && busy.has(d) && !today && <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-[var(--accent)]" />}
            </span>
          );
        })}
      </div>
    </Card>
  );
}

export function AgendaCard() {
  const now = useNow();
  const start = 9 * 60;
  const end = 21 * 60;
  const mins = now ? now.getHours() * 60 + now.getMinutes() : start;
  const pct = (v: number) => ((Math.min(Math.max(v, start), end) - start) / (end - start)) * 100;
  const hours = Array.from({ length: 12 }, (_, i) => 9 + i);
  return (
    <Card title="Today" meta={<Tag>Sample events</Tag>}>
      <div className="relative flex-1" style={{ minHeight: 420 }}>
        {hours.map((h) => (
          <div key={h} className="absolute inset-x-0 flex items-center gap-2" style={{ top: `${pct(h * 60)}%` }}>
            <span className="w-9 -translate-y-1/2 text-right text-[10.5px] tabular-nums text-[var(--ink-3)]">{String(h).padStart(2, "0")}:00</span>
            <span className="h-px flex-1 -translate-y-1/2 bg-[var(--ink-4)] opacity-60" />
          </div>
        ))}
        <div className="absolute inset-y-0 left-11 right-0">
          {AGENDA.map((e) => {
            const a = minutesOf(e.time);
            const b = minutesOf(e.end);
            const past = now && b <= mins;
            const current = now && a <= mins && mins < b;
            const short = b - a <= 60;
            return (
              <div
                key={e.time}
                className={`absolute inset-x-0 overflow-hidden rounded-[8px] px-2.5 ${short ? "flex items-center gap-2" : "py-1.5"} ${
                  current ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--chip)] text-[var(--ink)]"
                } ${past ? "opacity-50" : ""}`}
                style={{ top: `calc(${pct(a)}% + 1px)`, height: `calc(${pct(b) - pct(a)}% - 2px)` }}
              >
                <span className="truncate text-[12.5px] font-semibold leading-[16px]">{e.title}</span>
                <span className={`truncate text-[11px] leading-[14px] tabular-nums ${short ? "" : "block"} ${current ? "opacity-80" : "text-[var(--ink-2)]"}`}>
                  {e.time} to {e.end}
                  {!short && e.place ? `, ${e.place}` : ""}
                </span>
              </div>
            );
          })}
          {now && mins >= start && mins <= end && (
            <div className="pointer-events-none absolute -left-1 right-0 flex items-center" style={{ top: `${pct(mins)}%` }} aria-label="Now">
              <span className="h-[7px] w-[7px] -translate-y-1/2 rounded-full bg-[var(--accent)]" />
              <span className="h-[1.5px] flex-1 -translate-y-1/2 bg-[var(--accent)]" />
            </div>
          )}
        </div>
      </div>
    </Card>
  );
}

/* ---------- Focus ---------- */

export function PomodoroCard() {
  const p = usePomodoro();
  return (
    <Card title="Pomodoro" meta={<Tag>{p.running ? "Running" : "Paused"}</Tag>}>
      <div className="flex flex-1 items-center gap-5">
        <div className="relative grid place-items-center">
          <Ring progress={p.progress} size={104} stroke={7} />
          <span className="absolute text-center">
            <span className={`${VALUE} block text-[26px] font-medium leading-none`}>{p.label}</span>
            <span className="mt-1 block text-[11px] text-[var(--ink-2)]">Focus block</span>
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <SmallButton onClick={pomodoro.toggle} label={p.running ? "Pause" : "Start"} primary>
            {p.running ? <Pause16Filled style={{ width: 14, height: 14 }} /> : <Play16Filled style={{ width: 14, height: 14 }} />}
            {p.running ? "Pause" : "Start"}
          </SmallButton>
          <SmallButton onClick={pomodoro.reset} label="Reset">
            <ArrowClockwise16Regular style={{ width: 14, height: 14 }} />
            Reset
          </SmallButton>
          <span className="mt-1 flex gap-1" aria-label={`Session ${p.session} of 4`}>
            {[1, 2, 3, 4].map((i) => (
              <span key={i} className={`h-1.5 w-4 rounded-[2px] ${i <= p.session ? "bg-[var(--accent)]" : "bg-[var(--ink-4)]"}`} />
            ))}
          </span>
        </div>
      </div>
    </Card>
  );
}

export function TodosCard() {
  const todos = useStore(todoStore);
  const done = todos.filter((t) => t.done).length;
  return (
    <Card title="To do" meta={<Tag>{`${done} of ${todos.length}`}</Tag>}>
      <ProgressBar value={done / todos.length} height={3} />
      <ul className="mt-3 space-y-0.5">
        {todos.map((t) => (
          <li key={t.id}>
            <button
              type="button"
              onClick={() => toggleTodo(t.id)}
              aria-pressed={t.done}
              className="flex w-full items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 text-left text-[13.5px] hover:bg-[var(--chip)]"
            >
              <span
                className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded-[8px] border transition-colors ${
                  t.done ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]" : "border-[var(--ink-3)]"
                }`}
              >
                {t.done && <Checkmark12Filled style={{ width: 11, height: 11 }} />}
              </span>
              <span className={t.done ? "text-[var(--ink-3)] line-through" : "text-[var(--ink)]"}>{t.text}</span>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- Music ---------- */

export function NowPlayingCard() {
  const m = useMusic();
  return (
    <Card title="Now playing" meta={<Tag>{m.playing ? "Playing" : "Paused"}</Tag>}>
      <div className="flex items-center gap-3.5">
        <AlbumArt track={m.index} size={68} radius={12} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[16px] font-semibold text-[var(--ink)]">{m.track.title}</div>
          <div className="truncate text-[13px] text-[var(--ink-2)]">{m.track.artist}</div>
          <Waveform bars={20} height={16} playing={m.playing} className="mt-2" />
        </div>
      </div>
      <div className="mt-auto pt-4">
        <ProgressBar value={m.progress} height={3} />
        <div className="mt-1.5 flex justify-between text-[10.5px] tabular-nums text-[var(--ink-3)]">
          <span>{fmt(m.pos)}</span>
          <span>{fmt(m.track.length)}</span>
        </div>
        <div className="mt-2 flex items-center justify-center gap-2">
          <SmallButton onClick={() => music.skip(-1)} label="Previous track">
            <Previous16Filled style={{ width: 14, height: 14 }} />
          </SmallButton>
          <SmallButton onClick={music.toggle} label={m.playing ? "Pause" : "Play"} primary>
            {m.playing ? <Pause16Filled style={{ width: 14, height: 14 }} /> : <Play16Filled style={{ width: 14, height: 14 }} />}
          </SmallButton>
          <SmallButton onClick={() => music.skip(1)} label="Next track">
            <Next16Filled style={{ width: 14, height: 14 }} />
          </SmallButton>
        </div>
      </div>
    </Card>
  );
}

/* ---------- Weather (live, Open-Meteo) ---------- */

function WeatherSkeleton({ text }: { text: string }) {
  return <div className="grid flex-1 place-items-center py-8 text-[13px] text-[var(--ink-2)]">{text}</div>;
}

function hourLabel(iso: string) {
  return iso.slice(11, 16);
}

export function WeatherNowCard() {
  const w = useWeather();
  const d = w.data;
  const desc = d ? describe(d.code) : null;
  return (
    <Card title={CITY.name} meta={d ? <LiveTag /> : <Tag>Weather</Tag>}>
      {!d ? (
        <WeatherSkeleton text={w.status === "error" ? "Weather didn't load. Try again later." : "Loading the weather..."} />
      ) : (
        <>
          <div className="flex items-center gap-4">
            <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={64} />
            <div>
              <div className={`${VALUE} text-[48px] font-medium leading-none`}>{Math.round(d.temp)}°</div>
              <div className="mt-1 text-[14px] text-[var(--ink)]">{desc!.label}</div>
            </div>
            <dl className="ml-auto grid grid-cols-[auto_auto] gap-x-3 gap-y-0.5 text-[12px]">
              <dt className="text-[var(--ink-2)]">Feels</dt>
              <dd className="text-right tabular-nums text-[var(--ink)]">{Math.round(d.feels)}°</dd>
              <dt className="text-[var(--ink-2)]">Humidity</dt>
              <dd className="text-right tabular-nums text-[var(--ink)]">{d.humidity}%</dd>
              <dt className="text-[var(--ink-2)]">Wind</dt>
              <dd className="text-right tabular-nums text-[var(--ink)]">{Math.round(d.wind)} km/h</dd>
              <dt className="text-[var(--ink-2)]">High, low</dt>
              <dd className="text-right tabular-nums text-[var(--ink)]">
                {Math.round(d.high)}° {Math.round(d.low)}°
              </dd>
            </dl>
          </div>
          <ul className="mt-auto grid grid-cols-6 gap-1 pt-4">
            {d.hours.map((h) => (
              <li key={h.time} className="flex flex-col items-center gap-1 rounded-[8px] py-1.5 text-[11px] tabular-nums">
                <span className="text-[var(--ink-2)]">{hourLabel(h.time)}</span>
                <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={22} />
                <span className="font-semibold text-[var(--ink)]">{Math.round(h.temp)}°</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

export function ForecastCard() {
  const w = useWeather();
  const d = w.data;
  if (!d) {
    return (
      <Card title="Next 5 days" meta={<Tag>Weather</Tag>}>
        <WeatherSkeleton text={w.status === "error" ? "Forecast unavailable." : "Loading the forecast..."} />
      </Card>
    );
  }
  const lo = Math.min(...d.days.map((x) => x.low));
  const hi = Math.max(...d.days.map((x) => x.high));
  const span = Math.max(1, hi - lo);
  return (
    <Card title="Next 5 days" meta={<LiveTag />}>
      <ul className="space-y-1.5">
        {d.days.map((x, i) => (
          <li key={x.date} className="grid grid-cols-[44px_26px_30px_1fr_30px] items-center gap-2 text-[13px] tabular-nums">
            <span className="font-medium text-[var(--ink)]">{i === 0 ? "Today" : new Date(x.date + "T12:00").toLocaleDateString("en-GB", { weekday: "short" })}</span>
            <WeatherGlyph sky={describe(x.code).sky} size={22} />
            <span className="text-right text-[var(--ink-2)]">{Math.round(x.low)}°</span>
            <span className="relative h-1 rounded-[2px] bg-[var(--ink-4)]">
              <span
                className="absolute inset-y-0 rounded-[2px] bg-[linear-gradient(90deg,#7DB4EE,var(--accent),#F5B53F)]"
                style={{ left: `${((x.low - lo) / span) * 100}%`, right: `${100 - ((x.high - lo) / span) * 100}%` }}
              />
            </span>
            <span className="font-semibold text-[var(--ink)]">{Math.round(x.high)}°</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ---------- System (sample data: a website can't read your PC) ---------- */

export function CpuCard() {
  const tick = useTick();
  const s = series(tick, 0.32, 0.36, 11).concat(series(tick, 0.32, 0.36, 37)).slice(-36);
  const now = Math.round(s[s.length - 1] * 100);
  return (
    <Card title="CPU" meta={<Tag>Sample</Tag>}>
      <div className="flex items-baseline gap-2">
        <span className={`${VALUE} text-[36px] font-medium leading-none`}>{now}%</span>
        <span className="text-[12px] text-[var(--ink-2)]">last 36 s</span>
      </div>
      <div className="mt-auto pt-3">
        <Spark values={s} h={44} />
      </div>
    </Card>
  );
}

export function MetersCard() {
  const tick = useTick();
  const rows = [
    { label: "Memory", v: series(tick, 0.58, 0.08, 4).pop()!, unit: (v: number) => `${(v * 32).toFixed(1)} of 32 GB` },
    { label: "GPU", v: series(tick, 0.44, 0.3, 9).pop()!, unit: (v: number) => `${Math.round(v * 100)}%` },
    { label: "VRAM", v: series(tick, 0.36, 0.06, 15).pop()!, unit: (v: number) => `${(v * 12).toFixed(1)} of 12 GB` },
    { label: "Disk C:", v: 0.71, unit: () => "355 of 500 GB" },
  ];
  return (
    <Card title="Resources" meta={<Tag>Sample</Tag>}>
      <ul className="space-y-3">
        {rows.map((r) => (
          <li key={r.label}>
            <div className="flex justify-between text-[12.5px]">
              <span className="font-medium text-[var(--ink)]">{r.label}</span>
              <span className="tabular-nums text-[var(--ink-2)]">{r.unit(r.v)}</span>
            </div>
            <ProgressBar value={r.v} height={4} className="mt-1.5" />
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function NetworkCard() {
  const tick = useTick();
  const down = series(tick, 0.5, 0.6, 21);
  const up = series(tick, 0.18, 0.2, 29);
  return (
    <Card title="Network" meta={<Tag>Sample</Tag>}>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <div className="text-[11px] text-[var(--ink-2)]">Down</div>
          <div className={`${VALUE} whitespace-nowrap text-[20px] font-medium`}>{(down[down.length - 1] * 120).toFixed(0)} Mb/s</div>
        </div>
        <div>
          <div className="text-[11px] text-[var(--ink-2)]">Up</div>
          <div className={`${VALUE} whitespace-nowrap text-[20px] font-medium`}>{(up[up.length - 1] * 40).toFixed(0)} Mb/s</div>
        </div>
      </div>
      <div className="relative mt-auto pt-3">
        <Spark values={down} h={36} />
        <div className="absolute inset-x-0 bottom-0 opacity-60">
          <Spark values={up} h={36} fill={false} />
        </div>
      </div>
    </Card>
  );
}

export function BatteryCard() {
  const tick = useTick();
  const level = Math.min(100, 78 + Math.floor(tick / 20));
  const s = series(tick, 0.3, 0.2, 41);
  return (
    <Card title="Battery" meta={<Tag>Sample</Tag>}>
      <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-4">
        <div className="flex min-w-[180px] flex-1 items-center gap-1">
          <span className="relative h-12 flex-1 overflow-hidden rounded-[8px] border-[1.5px] border-[var(--ink-3)] p-[3px]">
            <span className="battery-fill block h-full rounded-[4px] bg-[var(--accent)]" style={{ width: `${level}%` }} />
          </span>
          <span className="h-4 w-1 rounded-[2px] bg-[var(--ink-3)]" />
        </div>
        <div className="flex gap-6">
          <div>
            <div className={`${VALUE} text-[28px] font-medium leading-none`}>{level}%</div>
            <div className="mt-1 text-[12px] text-[var(--ink-2)]">Charging</div>
          </div>
          <div>
            <div className={`${VALUE} text-[28px] font-medium leading-none`}>{Math.round(18 + s[s.length - 1] * 10)} W</div>
            <div className="mt-1 text-[12px] text-[var(--ink-2)]">Power draw</div>
          </div>
        </div>
      </div>
    </Card>
  );
}
