"use client";

import { KitCalendarToday16 } from "@/components/icons/kitset/KitCalendarToday16";
import { KitListCheck16 } from "@/components/icons/kitset/KitListCheck16";
import { KitSortDescending16 } from "@/components/icons/kitset/KitSortDescending16";
import { KitFps16 } from "@/components/icons/kitset/KitFps16";
import { KitTemperatureCelsius20 } from "@/components/icons/kitset/KitTemperatureCelsius20";
import { KitTemperatureCelsius24 } from "@/components/icons/kitset/KitTemperatureCelsius24";
import { KitTemperatureCelsius16 } from "@/components/icons/kitset/KitTemperatureCelsius16";
import { KitBroadcast16 } from "@/components/icons/kitset/KitBroadcast16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCloudSun16 } from "@/components/icons/kitset/KitCloudSun16";
import { KitCpu16 } from "@/components/icons/kitset/KitCpu16";
import { KitEye16 } from "@/components/icons/kitset/KitEye16";
import { KitNextSolid16 } from "@/components/icons/kitset/KitNextSolid16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitPreviousSolid16 } from "@/components/icons/kitset/KitPreviousSolid16";
import { KitRefresh16 } from "@/components/icons/kitset/KitRefresh16";
import { KitTarget16 } from "@/components/icons/kitset/KitTarget16";
import { PlayPause, RollingNumber } from "@/components/motion";
import type { CSSProperties, ReactNode } from "react";
import { AGENDA, AlbumArt, Ring as SweepRing, Waveform, fmt, minutesOf, nextEvent, useMusic, usePomodoro } from "@/components/hero/widgets";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { Area, Chip, Meter } from "@/components/widgets/frame/parts";
import { ClockHero, Grow, Hero, HostProvider, Row, RingValue, Small, Stack, Text, WidgetFrame, type Exception, type Gap } from "@/components/widgets/frame/WidgetFrame";
import { GLYPH, IconButton, SegmentedControl } from "@/components/widgets/ui";
import { fmtHms, fps, series, sparkPath, stream } from "@/lib/live";
import type { SceneId, WidgetId } from "@/lib/scenes";
import { SAMPLE_START, sampleInstant, useClockMode, useHour12, useMinuteLive, useNow, useTick } from "@/lib/state";
import { CITY, describe, temp, toggleTempUnit, useTempUnit, useWeather, type TempUnit } from "@/lib/weather";
import { QUEUE, music, pomodoro } from "@/lib/widgetState";

/**
 * The live widgets people put on the desktop (the playground, the hero's "add a
 * widget" cards, the widget detail stage), at the three desktop sizes: S 176 x
 * 88, M 352 x 176, L 352 x 368. Since round 16 every one is drawn on the shared
 * WidgetFrame (src/components/widgets/frame) with surface="glass": the frame owns
 * the inset, the header, the gaps and the type; these faces only fill its slots.
 * The desktop S is one row tall (88), so on S the frame's header sits over one
 * reading and nothing else. Clock, weather, music, the focus timer and the
 * readings stay live.
 */

export type WSize = "S" | "M" | "L";

/** GPU temperature glyph: Kitset's temperature-celsius, its own 16 px drawing at 16 and the standard drawing from 20 up (round 44). */
function GpuTempGlyph({ px }: { px: number }) {
  const G = px <= 17 ? KitTemperatureCelsius16 : px <= 21 ? KitTemperatureCelsius20 : KitTemperatureCelsius24;
  return <G style={{ width: px, height: px }} aria-hidden />;
}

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
  clock: <KitClock16 aria-hidden />,
  weather: <KitCloudSun16 aria-hidden />,
  nowplaying: <BrandLogo brand="Spotify" />,
  calendar: <KitCalendarToday16 aria-hidden />,
  system: <KitCpu16 aria-hidden />,
  pomodoro: <KitTarget16 aria-hidden />,
  fps: <KitFps16 aria-hidden />,
  gputemp: <KitTemperatureCelsius16 aria-hidden />,
  livetimer: <KitBroadcast16 aria-hidden />,
  viewers: <KitEye16 aria-hidden />,
  github: <BrandLogo brand="GitHub" />,
  todos: <KitListCheck16 aria-hidden />,
  network: <KitSortDescending16 aria-hidden />,
};

export const WIDGET_ORDER: WidgetId[] = ["clock", "weather", "nowplaying", "calendar", "system", "pomodoro"];

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** A sparkline that fills its width (the dock tiles below). */
function Spark({ values, h, fill = true, w = 120, className = "" }: { values: number[]; h: number; fill?: boolean; w?: number; className?: string }) {
  const d = sparkPath(values, w, h);
  return (
    <svg width="100%" height={h} viewBox={`0 -1 ${w} ${h + 2}`} preserveAspectRatio="none" className={`block overflow-visible ${className}`} aria-hidden>
      {fill && <path d={`${d} L${w} ${h} L0 ${h} Z`} fill="var(--accent)" fillOpacity="0.16" />}
      <path d={d} fill="none" stroke="var(--spark-ink, var(--accent))" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Skeleton({ className = "", style }: { className?: string; style?: CSSProperties }) {
  return <span className={`skeleton block rounded-[8px] ${className}`} style={style} aria-hidden />;
}

/**
 * A live widget on the frame: the glass drawn by the frame (surface="glass"),
 * the widget's name for the frame's checks, its header icon.
 */
function Live({
  id,
  size,
  title,
  chip,
  footer,
  gap,
  exception,
  aside,
  children,
}: {
  id: WidgetId;
  size: WSize;
  title: ReactNode;
  chip?: ReactNode;
  footer?: ReactNode;
  gap?: Gap;
  exception?: Exception;
  aside?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <HostProvider value={{ name: WIDGET_NAMES[id], soon: false, live: true }}>
      <WidgetFrame size={size} surface="glass" icon={TITLE_ICON[id]} title={title} chip={chip} footer={footer} gap={gap} exception={exception} aside={aside}>
        {children}
      </WidgetFrame>
    </HostProvider>
  );
}

/** The "Sample" chip: these readings are made up, and say so. */
const SAMPLE = <Chip>Sample</Chip>;

/** Hours and minutes with a blinking colon; blank until the clock is read. */
function HM({ now }: { now: Date | null }) {
  // KD-467: in the hero, 12 hours when the visitor's system uses them (the "AM"/"PM" small, after it).
  const h12 = useHour12();
  if (!now) return <span className="opacity-0">00:00</span>;
  return (
    <>
      <RollingNumber value={h12 ? String(now.getHours() % 12 || 12) : pad(now.getHours())} dir="up" />
      <span className="clock-colon">:</span>
      <RollingNumber value={pad(now.getMinutes())} dir="up" />
      {h12 && <span className="ml-1 text-[0.32em] font-semibold tracking-[0.04em]">{now.getHours() < 12 ? "AM" : "PM"}</span>}
    </>
  );
}

/** Label over value, a row of them (the readings' footers). */
function Stats({ stats }: { stats: { k: string; v: ReactNode }[] }) {
  return (
    <Row gap={8} grow>
      {stats.map((s) => (
        <Stack key={s.k} gap={0} grow>
          <Text truncate>{s.k}</Text>
          <Text kind="title" tone="primary" truncate>
            {s.v}
          </Text>
        </Stack>
      ))}
    </Row>
  );
}

/* ---------- Clock ---------- */

const ZONES = [
  { city: "London", tz: "Europe/London" },
  { city: "Tokyo", tz: "Asia/Tokyo" },
  { city: "Los Angeles", tz: "America/Los_Angeles" },
];
const zoneFmt = new Map<string, Intl.DateTimeFormat>();
function zoneTime(now: Date, tz: string, real = false, h12 = false) {
  let f = zoneFmt.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23", day: "numeric" });
    zoneFmt.set(tz, f);
  }
  // The sample clock reads New York; Intl needs the real instant for the other city. KD-467: the
  // hero's real clock already is the real instant.
  const p = f.formatToParts(real ? now : sampleInstant(now));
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
  return { time: h12 ? `${h % 12 || 12}:${pad(m)} ${h < 12 ? "AM" : "PM"}` : `${pad(h)}:${pad(m)}`, off };
}

/** The analog face. It reads the time itself, so only the face redraws each second. */
function Face({ d }: { d: number }) {
  const now = useNow();
  const h = now ? now.getHours() % 12 : 10;
  const m = now ? now.getMinutes() : 10;
  const s = now ? now.getSeconds() : 30;
  return (
    <svg viewBox="0 0 120 120" width={d} height={d} className="shrink-0" aria-hidden>
      <circle cx="60" cy="60" r="58" fill="var(--wf-well)" stroke="var(--wf-line)" />
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const r2 = i % 3 ? 51 : 54;
        // Rounded so the server and the browser print the same numbers (no hydration mismatch).
        const q = (n: number) => Math.round(n * 100) / 100;
        return <line key={i} x1={q(60 + Math.sin(a) * 47)} y1={q(60 - Math.cos(a) * 47)} x2={q(60 + Math.sin(a) * r2)} y2={q(60 - Math.cos(a) * r2)} stroke="var(--wf-ink-2)" strokeWidth={i % 3 ? 1.2 : 2.4} strokeLinecap="round" />;
      })}
      <line x1="60" y1="60" x2="60" y2="31" stroke="var(--wf-ink)" strokeWidth="4" strokeLinecap="round" transform={`rotate(${(h + m / 60) * 30} 60 60)`} />
      <line x1="60" y1="60" x2="60" y2="17" stroke="var(--wf-ink)" strokeWidth="2.6" strokeLinecap="round" transform={`rotate(${(m + s / 60) * 6} 60 60)`} />
      <line x1="60" y1="70" x2="60" y2="14" stroke="var(--wf-mark)" strokeWidth="1.4" strokeLinecap="round" transform={`rotate(${s * 6} 60 60)`} />
      <circle cx="60" cy="60" r="3.2" fill="var(--wf-mark)" />
    </svg>
  );
}

/** Seconds as two digits, on their own so the rest of the clock redraws once a minute. */
function Seconds() {
  const now = useNow();
  return (
    <Text kind="title" tone="secondary">
      {now ? <RollingNumber value={pad(now.getSeconds())} dir="up" /> : ""}
    </Text>
  );
}

/** Daylight on a 24 hour track: the light hours in the accent, a dot at now. */
function DayTrack({ sunrise, sunset, mins }: { sunrise: number; sunset: number; mins: number }) {
  const pct = (m: number) => `${(m / 1440) * 100}%`;
  return (
    <span className="wf-meter" style={{ height: 4, overflow: "visible" }} aria-hidden>
      <span style={{ left: pct(sunrise), width: `calc(${pct(sunset)} - ${pct(sunrise)})`, background: "color-mix(in srgb, var(--wf-mark) 55%, transparent)" }} />
      <span style={{ left: pct(mins), top: "50%", width: 12, height: 12, transform: "translate(-50%, -50%)", border: "2px solid var(--wf-mark)", background: "var(--wf-chip-base)" }} />
    </span>
  );
}

function ClockWidget({ size }: { size: WSize }) {
  // Minutes drive the text and the zone list; the second hand and the seconds digits tick on their own.
  const now = useMinuteLive();
  const w = useWeather();
  // KD-467: in the hero the clock is the visitor's own: no city, no sample chip, no New York sun times.
  const real = useClockMode() === "real";
  const h12 = useHour12();
  const shortDate = now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : " ";
  const longDate = now ? now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : " ";
  if (size === "S")
    return (
      <Live id="clock" size="S" title={shortDate}>
        <Hero>
          <HM now={now} />
        </Hero>
      </Live>
    );
  if (size === "M") {
    const sunrise = w.data ? minutesOf(w.data.sunrise.slice(11, 16)) : 6 * 60;
    const sunset = w.data ? minutesOf(w.data.sunset.slice(11, 16)) : 18 * 60;
    const mins = now ? now.getHours() * 60 + now.getMinutes() : 12 * 60;
    const hm = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
    const left = 1440 - mins;
    return (
      <Live
        id="clock"
        size="M"
        title={real ? "Local time" : "New York"}
        chip={real ? undefined : SAMPLE}
        exception="clock"
        footer={
          real ? (
            <Stack gap={4} grow>
              <DayTrack sunrise={0} sunset={now ? mins : 0} mins={mins} />
              <Row between>
                <Text kind="caption">Day so far</Text>
                <Text kind="caption">{now ? `${Math.floor(left / 60)}h ${left % 60}m to midnight` : "\u00a0"}</Text>
              </Row>
            </Stack>
          ) : (
            <Stack gap={4} grow>
              <DayTrack sunrise={sunrise} sunset={sunset} mins={mins} />
              <Row between>
                <Text kind="caption">Sunrise {hm(sunrise)}</Text>
                <Text kind="caption">Sunset {hm(sunset)}</Text>
              </Row>
            </Stack>
          )
        }
      >
        <Stack gap={4}>
          <Row gap={8} align="baseline">
            <ClockHero>
              <HM now={now} />
            </ClockHero>
            <Seconds />
          </Row>
          <Text truncate>{longDate}</Text>
        </Stack>
      </Live>
    );
  }
  return (
    <Live
      id="clock"
      size="L"
      title={real ? "Local time" : "New York"}
      chip={real ? undefined : SAMPLE}
      exception="clock"
      footer={
        <Stack gap={8} grow>
          {ZONES.map((z) => {
            const r = now ? zoneTime(now, z.tz, real, h12) : { time: " ", off: " " };
            return (
              <Row key={z.tz} gap={12}>
                <Stack gap={0} grow>
                  <Text kind="title" tone="primary" truncate>
                    {z.city}
                  </Text>
                  <Text kind="caption" truncate>
                    {r.off}
                  </Text>
                </Stack>
                <Small>{r.time}</Small>
              </Row>
            );
          })}
        </Stack>
      }
    >
      <Row gap={16}>
        <Face d={120} />
        <Stack gap={4} grow>
          <ClockHero>
            <HM now={now} />
          </ClockHero>
          <Text wrap>{longDate}</Text>
        </Stack>
      </Row>
    </Live>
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
    <Row gap={0} align="start" grow>
      {hours.slice(0, 6).map((h) => (
        <Stack key={h.time} gap={4} align="center" grow>
          <Text kind="caption">{h.time.slice(11, 16)}</Text>
          <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={20} />
          <Text kind="label" tone="primary">
            {temp(h.temp, u)}°
          </Text>
        </Stack>
      ))}
    </Row>
  );
}

function Forecast({ days, u }: { days: { date: string; code: number; high: number; low: number }[]; u: TempUnit }) {
  const lo = Math.min(...days.map((x) => x.low));
  const hi = Math.max(...days.map((x) => x.high));
  const span = Math.max(1, hi - lo);
  return (
    <Stack gap={4} grow>
      {days.slice(0, 5).map((x, i) => (
        <Row key={x.date} gap={8}>
          <span style={{ width: 48 }}>
            <Text kind="title" tone="primary">
              {i === 0 ? "Today" : DAYS[new Date(x.date + "T12:00").getDay()]}
            </Text>
          </span>
          <WeatherGlyph sky={describe(x.code).sky} size={20} />
          <span style={{ width: 32, textAlign: "right" }}>
            <Text tone="secondary">{temp(x.low, u)}°</Text>
          </span>
          <Grow>
            <span className="wf-meter" style={{ height: 4 }} aria-hidden>
              <span style={{ left: `${((x.low - lo) / span) * 100}%`, right: `${100 - ((x.high - lo) / span) * 100}%`, background: "linear-gradient(90deg, #7DB4EE, var(--wf-mark), #F5B53F)" }} />
            </span>
          </Grow>
          <span style={{ width: 32 }}>
            <Text kind="title" tone="primary">
              {temp(x.high, u)}°
            </Text>
          </span>
        </Row>
      ))}
    </Stack>
  );
}

function WeatherWidget({ size }: { size: WSize }) {
  const w = useWeather();
  const u = useTempUnit();
  // KD-467: the New York sample, its day or night by the visitor's own hour in the hero.
  const clockNow = useMinuteLive();
  const realClock = useClockMode() === "real";
  const d0 = w.data;
  const d = d0 && realClock && clockNow ? { ...d0, isDay: clockNow.getHours() >= 6 && clockNow.getHours() < 18 } : d0;
  const desc = d ? describe(d.code) : null;
  if (size === "S")
    return (
      <Live id="weather" size="S" title={CITY.name}>
        {d ? (
          <Row gap={8}>
            <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={24} />
            <Hero>
              <RollingNumber value={`${temp(d.temp, u)}°`} />
            </Hero>
          </Row>
        ) : (
          <span aria-label="Loading weather">
            <Skeleton style={{ width: 88, height: 26 }} />
          </span>
        )}
      </Live>
    );
  if (!d)
    return (
      <Live id="weather" size={size} title={CITY.name} chip={<UnitSwitch />}>
        <span aria-label="Loading weather">
          <Stack gap={12}>
            <Skeleton style={{ width: 160, height: 36 }} />
            <Skeleton style={{ width: "100%", height: 48 }} />
          </Stack>
        </span>
      </Live>
    );
  const glyph = size === "L" ? 48 : 32;
  const now = (
    <Row gap={12}>
      <WeatherGlyph sky={desc!.sky} isDay={d.isDay} size={glyph} />
      <Hero>
        <RollingNumber value={`${temp(d.temp, u)}°`} />
      </Hero>
      <Stack gap={0} grow>
        <Text kind="title" tone="primary" truncate>
          {desc!.label}
        </Text>
        <Text truncate>
          H {temp(d.high, u)}°, L {temp(d.low, u)}°
        </Text>
      </Stack>
    </Row>
  );
  if (size === "M")
    return (
      <Live id="weather" size="M" title={CITY.name} chip={<UnitSwitch />} footer={<Hourly hours={d.hours} u={u} />}>
        {now}
      </Live>
    );
  return (
    <Live id="weather" size="L" title={CITY.name} chip={<UnitSwitch />} footer={<Forecast days={d.days} u={u} />}>
      {now}
      <Hourly hours={d.hours} u={u} />
    </Live>
  );
}

/* ---------- Now playing ---------- */

function Transport({ playing, title }: { playing: boolean; title: string }) {
  return (
    <Row gap={4}>
      <IconButton label="Previous track" onClick={() => music.skip(-1)}>
        <KitPreviousSolid16 style={GLYPH} />
      </IconButton>
      <IconButton label={playing ? `Pause ${title}` : `Play ${title}`} onClick={music.toggle} variant="accent">
        <PlayPause playing={playing} />
      </IconButton>
      <IconButton label="Next track" onClick={() => music.skip(1)}>
        <KitNextSolid16 style={GLYPH} />
      </IconButton>
    </Row>
  );
}

function Progress({ progress, pos, length }: { progress: number; pos: number; length: number }) {
  return (
    <Stack gap={4}>
      <Meter p={progress} h={4} />
      <Row between>
        <Text kind="caption">{fmt(pos)}</Text>
        <Text kind="caption">{fmt(length)}</Text>
      </Row>
    </Stack>
  );
}

/** Art with a play glyph over it while paused, and on hover. */
function ArtButton({ index, size, playing, title }: { index: number; size: number | string; playing: boolean; title: string }) {
  return (
    <button type="button" onClick={music.toggle} aria-label={playing ? `Pause ${title}` : `Play ${title}`} className="wq-art relative block shrink-0 rounded-[12px]" style={{ width: size, height: size }}>
      <AlbumArt track={index} size="100%" radius={12} />
      <span className={`wq-art-glyph absolute inset-0 grid place-items-center ${playing ? "" : "is-shown"}`} aria-hidden>
        <span className="grid h-8 w-8 place-items-center rounded-full bg-[rgb(14_16_19/0.55)] text-[var(--ink)]" data-tone="dark">
          <PlayPause playing={playing} />
        </span>
      </span>
    </button>
  );
}

function MusicWidget({ size }: { size: WSize }) {
  const m = useMusic();
  const state = <Chip>{m.playing ? "Playing" : "Paused"}</Chip>;
  if (size === "S")
    return (
      <Live id="nowplaying" size="S" title={m.track.artist}>
        <button type="button" onClick={music.toggle} aria-label={m.playing ? `Pause ${m.track.title}` : `Play ${m.track.title}`} className="wq-press w-full text-left">
          <Row gap={8}>
            <PlayPause playing={m.playing} />
            <Grow>
              <Text kind="title" tone="primary" truncate>
                {m.track.title}
              </Text>
            </Grow>
            <Waveform bars={6} height={12} playing={m.playing} />
          </Row>
        </button>
      </Live>
    );
  if (size === "M")
    return (
      <Live
        id="nowplaying"
        size="M"
        title="Now playing"
        chip={state}
        footer={
          <Row gap={16} grow>
            <Grow>
              <Progress progress={m.progress} pos={m.pos} length={m.track.length} />
            </Grow>
            <Transport playing={m.playing} title={m.track.title} />
          </Row>
        }
      >
        <Row gap={12}>
          <ArtButton index={m.index} size={64} playing={m.playing} title={m.track.title} />
          <Stack gap={8} grow>
            <Stack gap={0}>
              <Text kind="title" tone="primary" truncate>
                {m.track.title}
              </Text>
              <Text truncate>{m.track.artist}</Text>
            </Stack>
            <Waveform bars={14} height={12} playing={m.playing} />
          </Stack>
        </Row>
      </Live>
    );
  const next = QUEUE[(m.index + 1) % QUEUE.length];
  return (
    <Live
      id="nowplaying"
      size="L"
      title="Now playing"
      chip={state}
      footer={
        <Row gap={8} grow>
          <Text>Up next</Text>
          <Text kind="title" tone="primary" truncate>
            {next.title}
          </Text>
          <Text truncate>{next.artist}</Text>
        </Row>
      }
    >
      <span className="wf-grow wf-box overflow-hidden rounded-[12px]">
        <AlbumArt track={m.index} size="100%" radius={12} />
      </span>
      <Row gap={12}>
        <Stack gap={0} grow>
          <Text kind="title" tone="primary" truncate>
            {m.track.title}
          </Text>
          <Text truncate>{m.track.artist}</Text>
        </Stack>
        <Waveform bars={12} height={16} playing={m.playing} />
      </Row>
      <Progress progress={m.progress} pos={m.pos} length={m.track.length} />
      <Row gap={0} style={{ justifyContent: "center" }}>
        <Transport playing={m.playing} title={m.track.title} />
      </Row>
    </Live>
  );
}

/* ---------- Today ---------- */

function TodayWidget({ size }: { size: WSize }) {
  // Round 24: the sample moment until the clock runs, so the widget paints whole from the first frame.
  // KD-467: not in the hero, where it would count from a made-up time: blank until the real one is read.
  const live = useMinuteLive();
  const realClock = useClockMode() === "real";
  const now = live ?? (realClock ? null : SAMPLE_START);
  const mins = now ? now.getHours() * 60 + now.getMinutes() : 9 * 60;
  if (size === "S") {
    const e = now ? nextEvent(now) : null;
    return (
      <Live id="calendar" size="S" title={e ? (e.tomorrow ? `Tomorrow, ${e.time}` : e.when) : "Today"}>
        <Text kind="title" tone="primary" truncate>
          {e?.title ?? " "}
        </Text>
      </Live>
    );
  }
  const date = now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "";
  if (size === "M") {
    const upcoming = AGENDA.filter((e) => minutesOf(e.end) > mins).slice(0, 3);
    const list = upcoming.length ? upcoming : AGENDA.slice(0, 3);
    return (
      <Live id="calendar" size="M" title={`Today, ${date}`} chip={<Chip>Sample events</Chip>} gap={4}>
        {list.map((e) => {
          const current = minutesOf(e.time) <= mins && mins < minutesOf(e.end);
          const on = current ? "wf-on-chip" : "";
          return (
            <Row key={e.time} gap={8} padX={8} padY={4} style={current ? { background: "var(--wf-chip)", borderRadius: 8 } : undefined}>
              <span style={{ width: 40 }}>
                <Text className={on}>{e.time}</Text>
              </span>
              <Grow>
                <Text kind="body" tone="primary" className={`${on} font-semibold`} truncate>
                  {e.title}
                </Text>
              </Grow>
              <span style={{ maxWidth: 110 }}>
                <Text className={on} truncate>
                  {e.place}
                </Text>
              </span>
            </Row>
          );
        })}
      </Live>
    );
  }
  return (
    <Live id="calendar" size="L" title={`Today, ${date}`} chip={<Chip>Sample events</Chip>}>
      <Timeline now={now} />
    </Live>
  );
}

/**
 * A 6 hour window around now, as a chart that fills the body. Gridlines are
 * drawn only where no event covers them, so they never run through a card. The
 * now-line's dot sits in the time gutter; the line crosses the event column only
 * where it's free.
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
    <span className="wf-grow wf-box relative">
      {hours.map((h) => (
        <span key={h} className="absolute left-0 -translate-y-1/2" style={{ top: `${y(h * 60)}%`, width: 40, textAlign: "right" }}>
          <Text kind="caption">{pad(h)}:00</Text>
        </span>
      ))}
      <span className="absolute inset-y-0 right-0" style={{ left: 48 }}>
        {hours.map((h) => (covered(h * 60) ? null : <span key={h} className="absolute inset-x-0 h-px" style={{ top: `${y(h * 60)}%`, background: "var(--wf-line)" }} aria-hidden />))}
        {events.map((e) => {
          const a = minutesOf(e.time);
          const b = minutesOf(e.end);
          const past = now && b <= mins;
          const current = now && a <= mins && mins < b;
          const two = b - a > 45;
          const on = current ? "wf-on-chip" : "";
          return (
            <span
              key={e.time}
              className="absolute inset-x-0 z-10 flex overflow-hidden"
              style={{
                top: `calc(${y(a)}% + 1px)`,
                height: `calc(${y(b) - y(a)}% - 2px)`,
                borderRadius: 8,
                background: current ? "var(--wf-chip)" : "var(--wf-well-strong)",
                opacity: past ? 0.6 : 1,
              }}
            >
              {two ? (
                <Row gap={0} padX={8} grow>
                  <Stack gap={0} grow>
                    <Text kind="body" tone="primary" className={`${on} font-semibold`} truncate>
                      {e.title}
                    </Text>
                    <Text kind="caption" className={on} truncate>
                      {e.time} to {e.end}
                      {e.place ? `, ${e.place}` : ""}
                    </Text>
                  </Stack>
                </Row>
              ) : (
                <Row gap={8} padX={8} grow>
                  <Text kind="body" tone="primary" className={`${on} font-semibold`} truncate>
                    {e.title}
                  </Text>
                  <Text kind="caption" className={on} truncate>
                    {e.time} to {e.end}
                  </Text>
                </Row>
              )}
            </span>
          );
        })}
        {nowIn && !covered(mins) && <span className="absolute inset-x-0 z-0 -translate-y-1/2" style={{ top: `${y(mins)}%`, height: 1.5, background: "var(--wf-mark)" }} aria-hidden />}
      </span>
      {nowIn && <span className="absolute z-20 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: 44, top: `${y(mins)}%`, background: "var(--wf-mark)" }} aria-label="Now" />}
    </span>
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
  const cpuValue = (
    <Hero>
      <RollingNumber value={`${cpuNow}%`} />
    </Hero>
  );
  if (size === "S")
    return (
      <Live id="system" size="S" title="CPU">
        <Row gap={12} align="end">
          {cpuValue}
          <Grow>
            <Area pts={cpu.slice(-16)} h={26} />
          </Grow>
        </Row>
      </Live>
    );
  const stats = (
    <Stats
      stats={[
        { k: "GPU", v: `${gpuNow}%` },
        { k: "GPU temp", v: `${t}°C` },
        { k: "Down", v: `${Math.round(net[net.length - 1] * 120)} Mb/s` },
      ]}
    />
  );
  if (size === "M")
    return (
      <Live id="system" size="M" title="System" chip={SAMPLE} footer={stats}>
        <Row gap={16} align="end">
          <Stack gap={4}>
            <Text>CPU</Text>
            {cpuValue}
          </Stack>
          <Grow>
            <Area pts={cpu} h={36} />
          </Grow>
        </Row>
      </Live>
    );
  return (
    <Live id="system" size="L" title="System" chip={SAMPLE} footer={stats}>
      <Stack gap={4}>
        <Text>CPU</Text>
        {cpuValue}
      </Stack>
      <Area pts={cpu} h={64} />
      <Stack gap={4}>
        <Row between align="baseline">
          <Text>GPU</Text>
          <Small>
            <RollingNumber value={`${gpuNow}%`} />
          </Small>
        </Row>
        <Area pts={gpu} h={40} />
      </Stack>
    </Live>
  );
}

/* ---------- Focus timer ---------- */

function Sessions({ session }: { session: number }) {
  return (
    <span role="img" aria-label={`Session ${session} of 4`}>
      <Row gap={4}>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} className="wf-dot" style={{ width: 20, height: 6, background: i <= session ? "var(--wf-mark)" : "var(--wf-track)" }} />
        ))}
      </Row>
    </span>
  );
}

/** The focus ring: the sweep eases between ticks (steps under reduced motion), the time in it. 88 at M, 120 at L (round 25, the rules' ring sizes). */
function FocusRing({ progress, d, stroke, children }: { progress: number; d: number; stroke: number; children: ReactNode }) {
  return (
    <span className="wf-ring" style={{ width: d, height: d }}>
      <SweepRing progress={progress} size={d} stroke={stroke} track="var(--wf-track)" />
      <span className="wf-ring-in">{children}</span>
    </span>
  );
}

function FocusWidget({ size }: { size: WSize }) {
  const p = usePomodoro();
  const label = p.running ? "Pause focus timer" : "Start focus timer";
  const state = <Chip>{p.running ? "Running" : "Paused"}</Chip>;
  const buttons = (
    <Row gap={8}>
      <IconButton label={label} onClick={pomodoro.toggle} variant="accent">
        <PlayPause playing={p.running} />
      </IconButton>
      <IconButton label="Reset focus timer" onClick={pomodoro.reset} variant="tint">
        <KitRefresh16 style={GLYPH} />
      </IconButton>
    </Row>
  );
  const left = <RollingNumber value={p.label} dir="down" />;
  if (size === "S")
    return (
      <Live id="pomodoro" size="S" title={p.running ? "Focus" : "Paused"}>
        <button type="button" onClick={pomodoro.toggle} aria-label={label} className="wq-press w-full text-left">
          <Row gap={8}>
            <PlayPause playing={p.running} />
            <Hero>{left}</Hero>
          </Row>
        </button>
      </Live>
    );
  if (size === "M")
    return (
      <Live id="pomodoro" size="M" title="Focus timer" chip={state}>
        <Row gap={16}>
          <FocusRing progress={p.progress} d={88} stroke={8}>
            <RingValue time>{left}</RingValue>
          </FocusRing>
          <Stack gap={8} grow>
            <Stack gap={0}>
              <Text kind="title" tone="primary">
                {p.running ? "Focusing" : "Paused"}
              </Text>
              <Text>Session {p.session} of 4</Text>
            </Stack>
            <Sessions session={p.session} />
            {buttons}
          </Stack>
        </Row>
      </Live>
    );
  return (
    <Live
      id="pomodoro"
      size="L"
      title="Focus timer"
      chip={state}
      footer={
        <Row between grow>
          {buttons}
          <Stack gap={4} align="end">
            <Text>Session {p.session} of 4</Text>
            <Sessions session={p.session} />
          </Stack>
        </Row>
      }
    >
      <Stack gap={0} align="center">
        <FocusRing progress={p.progress} d={120} stroke={10}>
          <RingValue time>{left}</RingValue>
          <Text>{p.running ? "Focus" : "Paused"}</Text>
        </FocusRing>
      </Stack>
    </Live>
  );
}

/* ---------- Game and Stream readings (round 13): FPS, GPU temperature, live timer, viewers ---------- */

/**
 * One reading at the three desktop sizes: S shows the number (and a trace where
 * there is one), M adds the trace beside it, L a taller trace; M and L end on two
 * or three small stats. Sample numbers, tagged so; the live timer says Live.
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
  const big = <Hero unit={unit}>{<RollingNumber value={value} />}</Hero>;
  const chip = live ? (
    <Chip tone="error" icon={<span className="wf-chip-dot live-dot" />}>
      Live
    </Chip>
  ) : (
    SAMPLE
  );
  if (size === "S")
    return (
      <Live id={id} size="S" title={WIDGET_NAMES[id]}>
        <Row gap={12} align="end">
          {big}
          {trace && (
            <Grow>
              <Area pts={trace.slice(-16)} h={26} />
            </Grow>
          )}
        </Row>
      </Live>
    );
  if (size === "M")
    return (
      <Live id={id} size="M" title={WIDGET_NAMES[id]} chip={chip} footer={<Stats stats={stats} />}>
        <Row gap={16} align="end">
          {big}
          {trace && (
            <Grow>
              <Area pts={trace} h={36} />
            </Grow>
          )}
        </Row>
      </Live>
    );
  return (
    <Live id={id} size="L" title={WIDGET_NAMES[id]} chip={chip} footer={<Stats stats={stats} />}>
      {big}
      {trace && <Area pts={trace} />}
    </Live>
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
        // 2026-12-22 (owner): OBS's readings only (FPS, Bitrate, Dropped); viewer counts (Twitch) are coming soon.
        { k: "FPS", v: "60" },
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
  // KD-467: in the hero the visitor's own hours (no "AM"/"PM" in a 40px tile) and day or night.
  const h12 = useHour12();
  const realClock = useClockMode() === "real";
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
          <span className={`${NUM} text-[12px] leading-none`}>{now ? `${h12 ? now.getHours() % 12 || 12 : pad(now.getHours())}:${pad(now.getMinutes())}` : ""}</span>
        </span>
      );
    case "weather": {
      const d = w.data;
      return (
        <span className={`${base} content-center gap-0.5`} style={box}>
          {d ? <WeatherGlyph sky={describe(d.code).sky} isDay={realClock && now ? now.getHours() >= 6 && now.getHours() < 18 : d.isDay} size={Math.round(size * 0.42)} /> : <Skeleton className="h-4 w-4" />}
          <span className={`${NUM} text-[11px] leading-[12px]`}>{d ? `${temp(d.temp, u)}°` : ""}</span>
        </span>
      );
    }
    case "nowplaying":
      return (
        <Press still={still} onClick={music.toggle} label={m.playing ? "Pause music" : "Play music"} className="relative block overflow-hidden rounded-[12px]" style={box}>
          <AlbumArt track={m.index} size={size} radius={12} />
          {!m.playing && !still && (
            <span className="absolute inset-0 grid place-items-center bg-[rgb(14_16_19/0.45)] text-[var(--ink)]" data-tone="dark">
              <KitPlaySolid16 style={{ width: 14, height: 14 }} />
            </span>
          )}
        </Press>
      );
    case "calendar":
      return (
        <span className={`${base} grid-rows-[12px_1fr] place-items-stretch text-center`} style={box}>
          <span className="bg-[var(--kd-accent-chip)] text-[8px] font-bold uppercase leading-[12px] tracking-[0.04em] text-[var(--kd-accent-on)]">{now ? DAYS[now.getDay()] : ""}</span>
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
          <SweepRing progress={p.progress} size={size - 6} stroke={3} />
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
          <GpuTempGlyph px={Math.round(size * 0.34)} />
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
          <KitEye16 style={{ width: Math.round(size * 0.34), height: Math.round(size * 0.34) }} aria-hidden />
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
