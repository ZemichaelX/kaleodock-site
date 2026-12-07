"use client";

/**
 * The Scene desks' widgets (Figma page "Widgets", as placed in "Scenes desk"
 * 142:5808): S 164 x 164 (padding 12, radius 24), M 344 x 164 and L 344 x 344
 * (padding 16, radius 28). Clear glass in CSS (md-glass, globals.css): the WebGL
 * engine draws the hero only. Text styles are the Figma ones (md-* classes).
 *
 * Sample data is the sample moment (Sat 5 Dec, 21:27, New York). The clock, the
 * focus timer and the song are live and shared with the hero, so the Island, the
 * dock and the widgets always agree. Builder widgets use the made-up Fieldnote.
 */

import {
  Alert16Regular,
  ArrowUpload16Regular,
  BranchRequest16Regular,
  CalendarLtr16Regular,
  CheckboxChecked16Regular,
  CheckmarkCircle16Regular,
  CheckmarkCircle20Regular,
  ClipboardTextLtr16Regular,
  ClockAlarm16Regular,
  Desktop16Regular,
  DeveloperBoard16Regular,
  DismissCircle16Regular,
  DrinkCoffee16Regular,
  Drop16Regular,
  Edit16Regular,
  Eyedropper16Regular,
  Flash16Regular,
  Headphones16Regular,
  Hourglass16Regular,
  Image16Regular,
  Link16Regular,
  Location16Regular,
  Next16Filled,
  Next20Filled,
  Pause16Filled,
  Pause20Filled,
  Pin16Regular,
  Play16Filled,
  Play20Filled,
  Previous20Filled,
  Search16Regular,
  Server16Regular,
  Speaker216Regular,
  Temperature16Regular,
  Video16Regular,
  WeatherCloudy20Regular,
  WeatherDrizzle20Regular,
  WeatherPartlyCloudyDay20Regular,
  WeatherPartlyCloudyNight20Regular,
  WeatherRainShowersDay20Regular,
  WeatherSunny16Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import type { CSSProperties, ReactNode } from "react";
import { AlbumArt, fmt, useMusic, usePomodoro } from "@/components/hero/widgets";
import { useMinuteLive } from "@/lib/state";
import { CITY } from "@/lib/weather";

export const S = 164;
export const M = 344;
export const GAP = 16;

const I16: CSSProperties = { width: 16, height: 16 };
const I20: CSSProperties = { width: 20, height: 20 };

/* ---------- Pieces ---------- */

type Size = "S" | "M" | "L";

function Card({ size, label, className = "", children, style }: { size: Size; label: string; className?: string; children: ReactNode; style?: CSSProperties }) {
  const s = size === "S";
  return (
    <section
      aria-label={label}
      className={`md-glass md-w relative flex flex-col justify-between overflow-hidden ${s ? "p-3" : "p-4"} ${className}`}
      style={{ width: s ? S : M, height: size === "L" ? M : S, borderRadius: s ? 24 : 28, ...style }}
    >
      {children}
    </section>
  );
}

/** Header: a 16px Fluent icon and a Text/Label title, something on the right. */
function Head({ icon, title, accent = false, right }: { icon?: ReactNode; title: string; accent?: boolean; right?: ReactNode }) {
  return (
    <span className="flex w-full items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-1.5">
        {icon && <span className="md-ink-2 grid shrink-0 place-items-center">{icon}</span>}
        <span className={`md-label truncate ${accent ? "md-accent-text" : "md-ink-2"}`}>{title}</span>
      </span>
      {right}
    </span>
  );
}

/** Figma Chip (59:118): 22 tall, a 6px dot or a 12px icon, a label. */
export function Chip({ dot, icon, children, accent = false }: { dot?: string; icon?: ReactNode; children: ReactNode; accent?: boolean }) {
  return (
    <span className="md-chip inline-flex h-[22px] shrink-0 items-center gap-[5px] rounded-full pl-[7px] pr-[9px]">
      {dot && <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: dot }} />}
      {icon && <span className="md-ink-2 grid place-items-center [&>svg]:h-3 [&>svg]:w-3">{icon}</span>}
      <span className={`md-label whitespace-nowrap ${accent ? "md-accent-text" : "md-ink-2"}`}>{children}</span>
    </span>
  );
}

function Bar({ p, h = 4, from = 0 }: { p: number; h?: number; from?: number }) {
  return (
    <span className="md-track relative block w-full overflow-hidden rounded-full" style={{ height: h }}>
      <span className="absolute inset-y-0 rounded-full bg-[var(--md-mark)]" style={{ left: `${from * 100}%`, width: `${(p - from) * 100}%` }} />
    </span>
  );
}

function Ring({ d, stroke, p, children }: { d: number; stroke: number; p: number; children: ReactNode }) {
  const r = (d - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" className="md-ring-track" strokeWidth={stroke} />
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke="var(--md-mark)" strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * Math.max(0, Math.min(1, p))} ${c}`} />
      </svg>
      <span className="relative flex flex-col items-center">{children}</span>
    </span>
  );
}

function IconButton({ size = 32, main = false, children }: { size?: 32 | 40; main?: boolean; children: ReactNode }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${main ? "md-btn-main" : "md-well md-ink"}`} style={{ width: size, height: size }} aria-hidden>
      {children}
    </span>
  );
}

/** Spotify, as the integration label on the media widgets. */
function SpotifyLogo({ size = 16 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logos/spotify.svg" alt="" width={size} height={size} className="shrink-0" style={{ width: size, height: size }} draggable={false} />;
}

function GitHubLogo() {
  return <span className="md-github shrink-0" aria-hidden />;
}

/** The art for the playing song: the painted cover for the first, drawn ones for the rest. */
function Art({ index, size, radius }: { index: number; size: number | string; radius: number }) {
  if (index === 0)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/painted/hero/low-tide-study.webp" alt="" className="block shrink-0 object-cover" style={{ width: size, height: size, borderRadius: radius }} draggable={false} />;
  return <AlbumArt track={index} size={size} radius={radius} />;
}

const two = (n: number) => String(n).padStart(2, "0");
const hhmm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;

const nyParts = new Intl.DateTimeFormat("en-GB", { timeZone: CITY.tz, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
function nyNow(d: Date | null) {
  if (!d) return { date: "Saturday 5 December", time: "21:27", mins: 21 * 60 + 27 };
  const p = Object.fromEntries(nyParts.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.weekday} ${p.day} ${p.month}`, time: `${p.hour}:${p.minute}`, mins: Number(p.hour) * 60 + Number(p.minute) };
}

/* ---------- Time and focus ---------- */

/** Clock M (live, New York): the date and alarm, the time, the day's light. */
export function ClockM() {
  const t = nyNow(useMinuteLive());
  const day = 24 * 60;
  const rise = (7 * 60 + 5) / day;
  const set = (16 * 60 + 29) / day;
  return (
    <Card size="M" label="Clock">
      <Head title={t.date} right={<Chip icon={<ClockAlarm16Regular />}>Alarm 07:00</Chip>} />
      <span className="flex items-end gap-2">
        <span className="md-d-hero md-ink tabular-nums">{t.time}</span>
        <span className="md-label md-ink-2 pb-[10px]">New York</span>
      </span>
      <span className="flex flex-col gap-1.5">
        <span className="md-track relative block h-1.5 rounded-full" role="img" aria-label="Daylight from 07:05 to 16:29">
          <span className="absolute inset-y-0 rounded-full bg-[var(--md-mark)]" style={{ left: `${rise * 100}%`, width: `${(set - rise) * 100}%` }} />
          <span className="md-tick absolute top-1/2 h-3.5 w-[3px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: `${(t.mins / day) * 100}%` }} />
        </span>
        <span className="md-caption md-ink-2 flex justify-between tabular-nums">
          <span>Sunrise 07:05</span>
          <span>Sunset 16:29</span>
        </span>
      </span>
    </Card>
  );
}

/** Clock S (live, New York): the date, the time, the city, tomorrow's alarm. */
export function ClockS() {
  const now = useMinuteLive();
  const t = nyNow(now);
  const short = now ? new Intl.DateTimeFormat("en-GB", { timeZone: CITY.tz, weekday: "short", day: "numeric", month: "short" }).format(now) : "Sat 5 Dec";
  return (
    <Card size="S" label="Clock">
      <span className="md-label md-accent-text">{short}</span>
      <span className="flex flex-col gap-1.5">
        <span className="md-d-xl md-ink tabular-nums">{t.time}</span>
        <span className="md-label md-ink-2">New York</span>
      </span>
      <span className="md-caption md-ink-2 flex items-center gap-1.5">
        <ClockAlarm16Regular style={{ width: 14, height: 14 }} />
        Alarm 07:00 tomorrow
      </span>
    </Card>
  );
}

function RoundDots({ round }: { round: number }) {
  return (
    <span className="flex items-center gap-1" aria-label={`Round ${round} of 4`}>
      {[1, 2, 3, 4].map((i) => (
        <span key={i} className={`h-2 rounded-full ${i === round ? "w-5 bg-[var(--md-mark)]" : i < round ? "w-2 bg-[var(--md-mark)]" : "md-track w-2"}`} />
      ))}
    </span>
  );
}

/** Focus timer M (live, the shared pomodoro): a ring with the time left, the round, Pause. */
export function FocusM() {
  const p = usePomodoro();
  const now = useMinuteLive();
  const round = Math.min(4, Math.max(1, p.session));
  const brk = now ? hhmm(new Date(now.getTime() + p.left * 1000)) : "21:45";
  return (
    <Card size="M" label="Focus timer" className="!flex-row items-center gap-4">
      <Ring d={132} stroke={10} p={1 - p.progress}>
        <span className="md-d-m md-ink tabular-nums">{p.label}</span>
        <span className="md-caption md-ink-2 mt-1">of 25 min</span>
      </Ring>
      <span className="flex h-full min-w-0 flex-1 flex-col justify-between">
        <span className="flex flex-col gap-1">
          <span className="md-label md-accent-text">Focus</span>
          <span className="md-d-s md-ink">{p.running ? `Round ${round} of 4` : "Paused"}</span>
          <span className="md-label md-ink-2 tabular-nums">Break at {brk}</span>
        </span>
        <RoundDots round={round} />
        <span className="flex items-center gap-2" aria-hidden>
          <span className="md-well-strong md-ink flex h-8 items-center gap-1.5 rounded-[10px] px-3">
            {p.running ? <Pause16Filled style={I16} /> : <Play16Filled style={I16} />}
            <span className="md-title">{p.running ? "Pause" : "Start"}</span>
          </span>
          <IconButton>
            <Next16Filled style={I16} />
          </IconButton>
        </span>
      </span>
    </Card>
  );
}

/** Focus timer S (Create): the round and a ring with the minutes left. */
export function FocusS() {
  const p = usePomodoro();
  const round = Math.min(4, Math.max(1, p.session));
  return (
    <Card size="S" label="Focus timer" className="items-center">
      <Head title="Focus" accent right={<RoundDots round={round} />} />
      <Ring d={100} stroke={8} p={1 - p.progress}>
        <span className="md-d-l md-ink tabular-nums">{Math.ceil(p.left / 60)}</span>
        <span className="md-caption md-ink-2 mt-1">min left</span>
      </Ring>
    </Card>
  );
}

/** Timer S: a kitchen timer, "Pasta". */
export function TimerS() {
  return (
    <Card size="S" label="Timer">
      <Head icon={<Hourglass16Regular style={I16} />} title="Pasta" />
      <span className="flex w-full justify-center">
        <Ring d={96} stroke={6} p={12.5 / 20}>
          <span className="md-d-s md-ink tabular-nums">12:30</span>
          <span className="md-caption md-ink-2 mt-1">of 20:00</span>
        </Ring>
      </span>
    </Card>
  );
}

/** Keep awake S. */
export function KeepAwakeS() {
  return (
    <Card size="S" label="Keep awake">
      <Head icon={<DrinkCoffee16Regular style={I16} />} title="Keep awake" />
      <span className="flex flex-col gap-0.5">
        <span className="md-d-xl md-ink tabular-nums">1:40</span>
        <span className="md-label md-ink-2">left, until 23:30</span>
      </span>
      <span className="flex items-center justify-between">
        <span className="md-label md-ink">Screen on</span>
        <span className="md-toggle relative block h-[22px] w-9 rounded-full" aria-hidden>
          <span className="absolute right-[3px] top-[3px] h-4 w-4 rounded-full" />
        </span>
      </span>
    </Card>
  );
}

/* ---------- Everyday ---------- */

export function TodosS() {
  return (
    <Card size="S" label="To-dos">
      <Head icon={<CheckboxChecked16Regular style={I16} />} title="To-dos" />
      <span className="flex flex-col gap-0.5">
        <span className="md-d-l md-ink">4 left</span>
        <span className="md-label md-ink-2">2 due today</span>
      </span>
      <span className="md-label md-ink truncate">Next: Book the dentist</span>
    </Card>
  );
}

export function NoteS() {
  return (
    <Card size="S" label="Quick note">
      <Head title="Note" accent right={<Edit16Regular className="md-ink-2" style={I16} />} />
      <span className="md-d-s md-ink">Buy filters, ask about the 3rd PC</span>
      <span className="md-caption md-ink-2">Edited 9:40</span>
    </Card>
  );
}

export function BatteryS() {
  return (
    <Card size="S" label="Battery">
      <Head title="Battery" right={<Flash16Regular className="md-ink-2" style={I16} />} />
      <span className="flex flex-col gap-0.5">
        <span className="md-d-xl md-ink tabular-nums">82%</span>
        <span className="md-label md-ink">4 h 10 m left</span>
      </span>
      <span className="flex items-center gap-0.5" aria-hidden>
        <span className="md-cell relative block h-[22px] w-[135px] rounded-[6.6px]">
          <span className="absolute inset-y-[1.5px] left-[1.5px] rounded-[4.6px] bg-[var(--md-mark)]" style={{ width: "calc(82% - 3px)" }} />
        </span>
        <span className="md-cell-nub block h-2 w-[3px] rounded-r-[2px]" />
      </span>
    </Card>
  );
}

export function HeadphonesS() {
  return (
    <Card size="S" label="Headphone battery">
      <Head icon={<Headphones16Regular style={I16} />} title="Aura Buds Pro" />
      <span className="flex flex-col gap-0.5">
        <span className="md-d-xl md-ink tabular-nums">66%</span>
        <span className="md-label md-ink-2">About 4 h left</span>
      </span>
      <span className="md-label md-ink">Case 40%</span>
    </Card>
  );
}

export function ScreenTimeS() {
  return (
    <Card size="S" label="Screen time">
      <Head icon={<Desktop16Regular style={I16} />} title="Screen time" />
      <span className="flex flex-col gap-0.5">
        <span className="md-d-l md-ink whitespace-nowrap">5 h 12 m</span>
        <span className="md-label md-ink-2">today</span>
      </span>
      <Chip dot="var(--md-ink-2)">38 m under Friday</Chip>
    </Card>
  );
}

export function NetworkS() {
  return (
    <Card size="S" label="Network speed">
      <Head icon={<Wifi120Regular style={I16} />} title="Network" />
      <span className="flex flex-col gap-0.5">
        <span className="flex items-baseline gap-1.5">
          <span className="md-d-xl md-ink tabular-nums">84.2</span>
          <span className="md-title md-ink-2">Mb/s</span>
        </span>
        <span className="md-label md-ink-2">down</span>
      </span>
      <span className="flex items-center gap-1.5">
        <ArrowUpload16Regular className="md-ink-2" style={I16} />
        <span className="md-label md-ink">12.6 Mb/s up</span>
      </span>
    </Card>
  );
}

export function ColourS() {
  return (
    <Card size="S" label="Colour picker">
      <Head icon={<Eyedropper16Regular style={I16} />} title="Picked" />
      <span className="block h-12 w-full rounded-[12px] bg-[#E0734A]" />
      <span className="flex flex-col gap-0.5">
        <span className="md-mono-xl md-ink">#E0734A</span>
        <span className="md-label md-ink-2">RGB 224, 115, 74</span>
      </span>
    </Card>
  );
}

/* ---------- Weather ---------- */

const NIGHT = <WeatherPartlyCloudyNight20Regular style={I20} />;
const HOURS: [string, ReactNode, string][] = [
  ["22:00", NIGHT, "62°"],
  ["23:00", NIGHT, "60°"],
  ["00:00", NIGHT, "59°"],
  ["01:00", NIGHT, "57°"],
];

export function WeatherM() {
  return (
    <Card size="M" label="Weather" className="!flex-row gap-3">
      <span className="flex h-full flex-col justify-between">
        <span className="flex items-center gap-1">
          <Location16Regular className="md-ink-2" style={I16} />
          <span className="md-label md-ink-2">New York</span>
        </span>
        <span className="flex flex-col gap-0.5">
          <span className="md-d-hero md-ink">64°</span>
          <span className="md-label md-ink">Partly cloudy</span>
        </span>
      </span>
      <span className="md-well flex h-full min-w-0 flex-1 items-center justify-between rounded-[12px] p-2">
        {HOURS.map(([h, icon, t]) => (
          <span key={h} className="flex flex-col items-center gap-2">
            <span className="md-caption md-ink-2">{h}</span>
            <span className="md-ink">{icon}</span>
            <span className="md-title md-ink">{t}</span>
          </span>
        ))}
      </span>
    </Card>
  );
}

const DAYS: [string, ReactNode, string, string, number, number][] = [
  ["Sun", <WeatherPartlyCloudyDay20Regular key="a" style={I20} />, "52°", "66°", 0.3, 0.75],
  ["Mon", <WeatherCloudy20Regular key="b" style={I20} />, "49°", "58°", 0.15, 0.5],
  ["Tue", <WeatherRainShowersDay20Regular key="c" style={I20} />, "45°", "54°", 0, 0.38],
];

export function WeatherL() {
  const hours: [string, ReactNode, string][] = [["Now", NIGHT, "64°"], ...HOURS, ["02:00", <WeatherDrizzle20Regular key="d" style={I20} />, "56°"]];
  return (
    <Card size="L" label="Weather">
      <span className="flex w-full items-end justify-between">
        <span className="flex flex-col gap-0.5">
          <span className="flex items-center gap-1">
            <Location16Regular className="md-ink-2" style={I16} />
            <span className="md-label md-ink-2">New York</span>
          </span>
          <span className="md-d-hero md-ink">64°</span>
          <span className="md-label md-ink">Partly cloudy</span>
        </span>
        <span className="flex flex-col gap-1.5 pb-0.5">
          {(
            [
              [<Temperature16Regular key="t" style={I16} />, "Feels 61°"],
              [<WeatherSunny16Regular key="s" style={I16} />, "H 68°  L 55°"],
              [<Drop16Regular key="r" style={I16} />, "Rain 20%"],
            ] as const
          ).map(([icon, text]) => (
            <span key={text} className="flex items-center gap-1.5">
              <span className="md-ink-2 grid place-items-center">{icon}</span>
              <span className="md-label md-ink">{text}</span>
            </span>
          ))}
        </span>
      </span>
      <span className="md-well flex w-full items-start justify-between rounded-[12px] p-2">
        {hours.map(([h, icon, t], i) => (
          <span key={h} className="flex flex-col items-center gap-1.5">
            <span className={`md-caption ${i === 0 ? "md-ink" : "md-ink-2"}`}>{h}</span>
            <span className="md-ink">{icon}</span>
            <span className="md-title md-ink">{t}</span>
          </span>
        ))}
      </span>
      <span className="flex w-full flex-col gap-1">
        {DAYS.map(([d, icon, lo, hi, a, b]) => (
          <span key={d} className="flex items-center gap-2">
            <span className="md-title md-ink w-9">{d}</span>
            <span className="md-ink-2">{icon}</span>
            <span className="md-label md-ink-2 w-7 text-right">{lo}</span>
            <span className="flex-1">
              <Bar p={b} from={a} h={6} />
            </span>
            <span className="md-label md-ink w-7">{hi}</span>
          </span>
        ))}
      </span>
      <span className="flex w-full items-center gap-1.5">
        <Drop16Regular className="md-ink-2 shrink-0" style={I16} />
        <span className="md-caption md-ink-2">Drizzle 02:00 to 04:00, 60% at 03:00</span>
      </span>
    </Card>
  );
}

/* ---------- Media ---------- */

/** Now playing M (live, the hero's song). */
export function NowPlayingM() {
  const m = useMusic();
  return (
    <Card size="M" label="Now playing" className="!flex-row gap-4">
      <Art index={m.index} size={132} radius={12} />
      <span className="flex h-full min-w-0 flex-1 flex-col justify-between">
        <span className="flex items-start justify-between gap-2">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="md-d-s md-ink truncate">{m.track.title}</span>
            <span className="md-label md-ink-2 truncate">{m.track.artist}</span>
          </span>
          <SpotifyLogo />
        </span>
        <span className="flex flex-col gap-1">
          <Bar p={m.progress} />
          <span className="md-caption md-ink-2 flex justify-between tabular-nums">
            <span>{fmt(m.pos).replace(/^0/, "")}</span>
            <span>{fmt(m.track.length).replace(/^0/, "")}</span>
          </span>
        </span>
        <span className="flex items-center justify-center gap-2">
          <IconButton>
            <Previous20Filled style={I16} />
          </IconButton>
          <IconButton size={40} main>
            {m.playing ? <Pause20Filled style={I20} /> : <Play20Filled style={I20} />}
          </IconButton>
          <IconButton>
            <Next20Filled style={I16} />
          </IconButton>
        </span>
      </span>
    </Card>
  );
}

/** Now playing L (Chill): the cover, the song, the controls and what's next. */
export function NowPlayingL() {
  const m = useMusic();
  return (
    <Card size="L" label="Now playing">
      <span className="block h-[168px] w-full overflow-hidden rounded-[12px]">
        <Art index={m.index} size="100%" radius={12} />
      </span>
      <span className="flex w-full items-center justify-between gap-2">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="md-d-s md-ink truncate">{m.track.title}</span>
          <span className="md-label md-ink-2 truncate">{m.track.artist}</span>
        </span>
        <SpotifyLogo size={20} />
      </span>
      <span className="flex w-full flex-col gap-1">
        <Bar p={m.progress} />
        <span className="md-caption md-ink-2 flex justify-between tabular-nums">
          <span>{fmt(m.pos).replace(/^0/, "")}</span>
          <span>{fmt(m.track.length).replace(/^0/, "")}</span>
        </span>
      </span>
      <span className="flex w-full items-center justify-between">
        <Speaker216Regular className="md-ink-2" style={I16} />
        <span className="flex items-center gap-3">
          <IconButton>
            <Previous20Filled style={I16} />
          </IconButton>
          <IconButton size={40} main>
            {m.playing ? <Pause20Filled style={I20} /> : <Play20Filled style={I20} />}
          </IconButton>
          <IconButton>
            <Next20Filled style={I16} />
          </IconButton>
        </span>
        <span className="md-well flex items-center gap-2 rounded-[10px] py-1.5 pl-1.5 pr-2.5">
          <span className="block h-7 w-7 rounded-[8px]" style={{ background: "linear-gradient(135deg, #C6F24E 14%, #0E3B33 86%)" }} />
          <span className="flex flex-col">
            <span className="md-caption md-ink-2">Up next</span>
            <span className="md-label md-ink">Overpass</span>
          </span>
        </span>
      </span>
    </Card>
  );
}

/* ---------- System ---------- */

const CORES = [0.42, 0.18, 0.31, 0.66, 0.22, 0.12, 0.28, 0.19];
const SPARK = [0.18, 0.26, 0.2, 0.42, 0.5, 0.3, 0.24, 0.4, 0.74, 0.46, 0.3, 0.22, 0.36, 0.48, 0.3, 0.2, 0.36, 0.54, 0.4, 0.34, 0.28, 0.44, 0.36];

function Spark({ w, h, data = SPARK }: { w: number; h: number; data?: number[] }) {
  const step = w / (data.length - 1);
  const pts = data.map((v, i) => `${(i * step).toFixed(1)},${(h - v * h * 0.95).toFixed(1)}`);
  const line = `M${pts.join(" L")}`;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="block overflow-visible" aria-hidden>
      <defs>
        <linearGradient id={`md-spark-${w}-${h}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--md-mark)" stopOpacity="0.32" />
          <stop offset="1" stopColor="var(--md-mark)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${line} L${w},${h} L0,${h} Z`} fill={`url(#md-spark-${w}-${h})`} />
      <path d={line} fill="none" stroke="var(--md-mark)" strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function Meter({ k, v, p }: { k: string; v: string; p: number }) {
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span className="flex items-center justify-between">
        <span className="md-label md-ink-2">{k}</span>
        <span className="md-title md-ink">{v}</span>
      </span>
      <Bar p={p} />
    </span>
  );
}

/** CPU L: the load now and over the last minute, per core, memory and GPU. */
export function CpuL() {
  return (
    <Card size="L" label="CPU">
      <Head icon={<DeveloperBoard16Regular style={I16} />} title="CPU" right={<span className="md-label md-ink-2">8 cores, 3.6 GHz</span>} />
      <span className="flex w-full items-end justify-between">
        <span className="md-d-xl md-ink tabular-nums">24%</span>
        <Chip dot="var(--md-mark)">52°C</Chip>
      </span>
      <Spark w={312} h={52} />
      <span className="flex w-full flex-col gap-1.5">
        <span className="md-label md-ink-2 flex justify-between">
          <span>Per core</span>
          <span>Peak 66%, core 4</span>
        </span>
        <span className="flex items-start justify-between">
          {CORES.map((c, i) => (
            <span key={i} className="flex flex-col items-center gap-1">
              <span className="md-track relative block h-9 w-2.5 overflow-hidden rounded-full">
                <span className="absolute inset-x-0 bottom-0 rounded-full bg-[var(--md-mark)]" style={{ height: `${c * 100}%` }} />
              </span>
              <span className={`md-caption ${i === 3 ? "md-ink" : "md-ink-2"}`}>{i + 1}</span>
            </span>
          ))}
        </span>
      </span>
      <Meter k="Memory" v="9.8 of 16 GB" p={0.61} />
      <Meter k="GPU" v="33%" p={0.33} />
    </Card>
  );
}

/** CPU M (Before and after): the load and a sparkline, memory, GPU and temperature. */
export function CpuM() {
  return (
    <Card size="M" label="CPU" className="!flex-row gap-4">
      <span className="flex h-full w-[136px] shrink-0 flex-col justify-between">
        <Head icon={<DeveloperBoard16Regular style={I16} />} title="CPU" />
        <span className="md-d-xl md-ink tabular-nums">24%</span>
        <Spark w={136} h={36} data={[0.1, 0.3, 0.12, 0.5, 0.62, 0.3, 0.2, 0.86, 0.4, 0.22, 0.5, 0.2, 0.14, 0.44, 0.24, 0.32]} />
      </span>
      <span className="flex h-full min-w-0 flex-1 flex-col justify-between">
        <Meter k="Memory" v="9.8 of 16 GB" p={0.61} />
        <Meter k="GPU" v="33%" p={0.33} />
        <Meter k="CPU temp" v="52°C" p={0.52} />
      </span>
    </Card>
  );
}

/* ---------- Calendar ---------- */

/** Calendar - Today L (Focus): the evening as a timeline, a now line, Join on the call. */
export function CalendarL() {
  const hours = ["19:00", "20:00", "21:00", "22:00", "23:00"];
  const ys = [0, 63, 125, 188, 250];
  return (
    <Card size="L" label="Calendar, today" className="!justify-start gap-2">
      <span className="flex w-full items-center justify-between">
        <span className="flex flex-col">
          <span className="md-label md-accent-text">Saturday</span>
          <span className="md-d-s md-ink">5 December</span>
        </span>
        <Chip icon={<CalendarLtr16Regular />}>3 events</Chip>
      </span>
      <span className="relative block w-full flex-1">
        {hours.map((h, i) => (
          <span key={h}>
            <span className="md-caption md-ink-2 absolute left-0" style={{ top: ys[i] }}>
              {h}
            </span>
            <span className="md-line-bg absolute h-px w-3" style={{ left: 40, top: ys[i] + 7 }} />
          </span>
        ))}
        <span className="md-well absolute left-14 right-0 top-2 flex h-[61px] flex-col justify-center rounded-[8px] pl-3.5 pr-2">
          <span className="md-track absolute bottom-1.5 left-[5px] top-1.5 w-[3px] rounded-full" />
          <span className="md-title md-ink-2">Gym</span>
          <span className="md-label md-ink-2">19:00 to 20:00</span>
        </span>
        <span className="absolute left-14 right-0 top-[133px] flex h-[61px] items-center gap-2 rounded-[8px] bg-[var(--md-soft)] pl-3.5 pr-2">
          <span className="absolute bottom-1.5 left-[5px] top-1.5 w-[3px] rounded-full bg-[var(--md-mark)]" />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="md-title md-ink truncate">Call with Alex Morgan</span>
            <span className="md-label md-ink-2">21:00 to 22:00</span>
          </span>
          <span className="md-btn-main flex h-8 items-center gap-1.5 rounded-[10px] px-3" aria-hidden>
            <Video16Regular style={I16} />
            <span className="md-title">Join</span>
          </span>
        </span>
        <span className="md-well absolute left-14 right-0 top-[211px] flex h-[45px] flex-col justify-center rounded-[8px] pl-3.5 pr-2">
          <span className="absolute bottom-1.5 left-[5px] top-1.5 w-[3px] rounded-full bg-[var(--md-mark)]" />
          <span className="md-title md-ink">Write release notes</span>
          <span className="md-label md-ink-2">22:15 to 23:00</span>
        </span>
        <span className="md-btn-main md-caption absolute left-0 top-[149px] rounded-[8px] px-[5px] py-px">21:27</span>
        <span className="absolute left-[38px] top-[156px] h-0.5 w-[18px] bg-[var(--md-base)]" />
      </span>
    </Card>
  );
}

/** Calendar - Today M (Before and after): the date, and the evening as a list. */
export function CalendarM() {
  const rows: [string, string, "past" | "now" | "next"][] = [
    ["Gym", "19:00 to 20:00", "past"],
    ["Call with Alex Morgan", "21:00 to 22:00", "now"],
    ["Write release notes", "22:15 to 23:00", "next"],
  ];
  return (
    <Card size="M" label="Calendar, today" className="!flex-row gap-4">
      <span className="flex h-full w-16 shrink-0 flex-col justify-between">
        <span className="flex flex-col gap-1">
          <span className="md-label md-accent-text">SAT</span>
          <span className="md-d-xl md-ink">5</span>
        </span>
        <span className="md-label md-ink-2">December</span>
      </span>
      <span className="md-line-bg block h-full w-px shrink-0" />
      <span className="flex h-full min-w-0 flex-1 flex-col justify-between">
        {rows.map(([t, w, s]) => (
          <span key={t} className="flex w-full items-start gap-2">
            <span className={`w-[3px] self-stretch rounded-full ${s === "past" ? "md-track" : "bg-[var(--md-mark)]"}`} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className={`md-title truncate ${s === "past" ? "md-ink-2" : "md-ink"}`}>{t}</span>
              <span className="md-label md-ink-2">{w}</span>
            </span>
            {s === "now" && (
              <span className="ml-auto">
                <Chip dot="var(--md-mark)" accent>
                  Now
                </Chip>
              </span>
            )}
          </span>
        ))}
      </span>
    </Card>
  );
}

/* ---------- Builders (Fieldnote sample data) ---------- */

export function PullRequestsM() {
  const rows: [string, string, "ok" | "run" | "fail"][] = [
    ["Saved searches", "#142, fieldnote-site", "ok"],
    ["Pricing page copy", "#137, fieldnote-site", "run"],
    ["Fix filter chip spacing", "#139, fieldnote-api", "fail"],
  ];
  return (
    <Card size="M" label="GitHub pull requests">
      <Head icon={<GitHubLogo />} title="Pull requests" right={<Chip dot="var(--md-mark)" accent>2 to review</Chip>} />
      <span className="flex w-full flex-col gap-1.5">
        {rows.map(([t, meta, s]) => (
          <span key={t} className="flex w-full items-center gap-2.5">
            <BranchRequest16Regular className="md-up shrink-0" style={I16} />
            <span className="flex h-8 min-w-0 flex-1 flex-col">
              <span className="md-title md-ink truncate">{t}</span>
              <span className="md-caption md-ink-2">{meta}</span>
            </span>
            {s === "ok" ? (
              <CheckmarkCircle16Regular className="md-up shrink-0" style={I16} aria-label="Checks passed" />
            ) : s === "fail" ? (
              <DismissCircle16Regular className="md-down shrink-0" style={I16} aria-label="Checks failed" />
            ) : (
              <span className="md-pending block h-3.5 w-3.5 shrink-0 rounded-full" aria-label="Checks running" />
            )}
          </span>
        ))}
      </span>
    </Card>
  );
}

export function DevServersS() {
  return (
    <Card size="S" label="Dev servers">
      <Head icon={<Server16Regular style={I16} />} title="Dev servers" />
      <span className="flex items-end gap-2">
        <span className="md-d-xl md-ink">4</span>
        <span className="md-label md-ink-2 pb-2">running</span>
      </span>
      <span className="flex items-center gap-1.5">
        <span className="md-up-bg block h-2 w-2 rounded-full" />
        <span className="md-mono-l md-ink">:3000</span>
        <span className="md-label md-ink-2">next dev</span>
      </span>
    </Card>
  );
}

export function CiS() {
  const runs = [14, 21, 19, 17, 15, 22, 10, 18, 16, 14];
  return (
    <Card size="S" label="GitHub CI">
      <Head icon={<GitHubLogo />} title="CI, main" />
      <span className="flex flex-col gap-1">
        <span className="flex items-center gap-2">
          <CheckmarkCircle20Regular className="md-up" style={{ width: 22, height: 22 }} />
          <span className="md-d-m md-ink">Passing</span>
        </span>
        <span className="md-label md-ink-2">Run 418, 3 min ago</span>
      </span>
      <span className="flex h-6 w-full items-end gap-[3px]" aria-label="Last 10 runs: 9 passed, 1 failed">
        {runs.map((h, i) => (
          <span key={i} className={`block flex-1 rounded-full ${i === 6 ? "md-down-bg" : "md-up-bg"}`} style={{ height: h }} />
        ))}
      </span>
    </Card>
  );
}

/** Clipboard history L (Create). */
export function ClipboardL() {
  const rows: [ReactNode, string, string, boolean?][] = [
    [<Link16Regular key="l" style={I16} />, "fieldnote.app/pricing", "2 min ago", true],
    [<ClipboardTextLtr16Regular key="c" style={I16} />, "Ship the search page on Friday", "6 min ago"],
    [null, "#1F7A6B", "11 min ago"],
    [<Image16Regular key="i" style={I16} />, "Screenshot 21:14", "13 min ago"],
    [<ClipboardTextLtr16Regular key="d" style={I16} />, "npm run dev", "38 min ago"],
  ];
  return (
    <Card size="L" label="Clipboard history">
      <span className="flex w-full items-center gap-2">
        <span className="md-well flex h-8 min-w-0 flex-1 items-center gap-2 rounded-[10px] px-2.5">
          <Search16Regular className="md-ink-2" style={I16} />
          <span className="md-label md-ink-2">Search clips</span>
        </span>
        <span className="md-well flex gap-0.5 rounded-[10px] p-0.5">
          <span className="md-seg-on md-label md-ink flex h-6 items-center rounded-[8px] px-3">All</span>
          <span className="md-label md-ink-2 flex h-6 items-center rounded-[8px] px-3">Pinned</span>
        </span>
      </span>
      <span className="flex w-full flex-col gap-2">
        {rows.map(([icon, t, when, pin]) => (
          <span key={t} className="flex w-full items-center gap-3">
            {icon ? (
              <span className="md-well-strong md-ink grid h-8 w-8 shrink-0 place-items-center rounded-[8px]">{icon}</span>
            ) : (
              <span className="grid h-8 w-8 shrink-0 place-items-center">
                <span className="block h-4 w-4 rounded-full bg-[#1F7A6B]" />
              </span>
            )}
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={`${icon ? "md-title" : "md-mono-l"} md-ink truncate`}>{t}</span>
              <span className="md-caption md-ink-2">{when}</span>
            </span>
            {pin && <Pin16Regular className="md-accent-text shrink-0" style={I16} aria-label="Pinned" />}
          </span>
        ))}
      </span>
      <span className="flex w-full items-center justify-between">
        <Chip dot="var(--md-ink-2)">12 clips</Chip>
        <span className="md-caption md-ink-2">Stored on this PC</span>
      </span>
    </Card>
  );
}

/* ---------- Dock chips (40 tall pills) ---------- */

function DockChip({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <span className={`md-glass md-chip-dock flex h-10 shrink-0 items-center gap-2 overflow-hidden rounded-full ${className}`}>{children}</span>;
}

export function DockCpu() {
  return (
    <DockChip className="px-3">
      <DeveloperBoard16Regular className="md-ink-2" style={I16} />
      <span className="md-d-s md-ink tabular-nums">24%</span>
      <svg width="32" height="16" viewBox="0 0 32 16" aria-hidden>
        <path d="M1 12 L7 6 L12 10 L17 4 L22 9 L26 7 L31 12" fill="none" stroke="var(--md-mark)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
      </svg>
    </DockChip>
  );
}

export function DockNowPlaying() {
  const m = useMusic();
  return (
    <DockChip className="pl-1.5 pr-3">
      <Art index={m.index} size={28} radius={14} />
      <span className="flex min-w-0 max-w-[120px] flex-col">
        <span className="md-label md-ink truncate">{m.track.title}</span>
        <span className="md-caption md-ink-2 truncate">{m.track.artist}</span>
      </span>
      <span className="md-ink">{m.playing ? <Pause16Filled style={I16} /> : <Play16Filled style={I16} />}</span>
    </DockChip>
  );
}

export function DockClock() {
  const t = nyNow(useMinuteLive());
  return (
    <DockChip className="px-3">
      <span className="md-d-s md-ink tabular-nums">{t.time}</span>
    </DockChip>
  );
}

export function DockWeather() {
  return (
    <DockChip className="pl-2 pr-3">
      <span className="md-ink-2">{NIGHT}</span>
      <span className="md-d-s md-ink">64°</span>
    </DockChip>
  );
}

export function DockFocus() {
  const p = usePomodoro();
  return (
    <DockChip className="pl-1.5 pr-3">
      <Ring d={28} stroke={3} p={1 - p.progress}>
        {null}
      </Ring>
      <span className="md-d-s md-ink tabular-nums">{p.label}</span>
    </DockChip>
  );
}

export function DockCalendar() {
  return (
    <DockChip className="pl-1.5 pr-3">
      <span className="md-well-strong flex h-8 w-[30px] flex-col items-center justify-center rounded-[8px]">
        <span className="md-caption -mb-0.5 text-[#9E2E15]">SAT</span>
        <span className="md-title md-ink">5</span>
      </span>
      <span className="flex flex-col">
        <span className="md-label md-ink whitespace-nowrap">Call with Alex Morgan</span>
        <span className="md-caption md-ink-2 whitespace-nowrap">Now, until 22:00</span>
      </span>
    </DockChip>
  );
}

/** The pill on the left of a desk: alerts held by the Scene. */
export function AlertPill({ children, accent }: { children: ReactNode; accent: string }) {
  return (
    <span className="md-glass md-tone-dark flex items-center gap-2 rounded-[14px] py-2 pl-2.5 pr-3.5">
      <Alert16Regular className="shrink-0" style={{ ...I16, color: accent }} />
      <span className="md-title md-ink whitespace-nowrap">{children}</span>
    </span>
  );
}
