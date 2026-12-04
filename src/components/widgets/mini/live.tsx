"use client";

/**
 * Previews that read live sources: the visitor's clock (one scoped minute
 * tick) and the shared New York weather reading.
 */

import { useWeatherReading } from "@/components/hero/widgets";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { T } from "@/components/widgets/ui";
import { useMinuteLive } from "@/lib/state";
import { CITY, describe, temp, useTempUnit } from "@/lib/weather";
import { Bar, Cap, Dot, MUTED, OK, Ring, Rows, Stats, TRACK, Val, pad, type Z } from "./parts";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Shown on the server and during hydration, before the visitor's clock is read. */
export const FALLBACK_DAY = new Date(2026, 11, 3, 10, 8);

function isoWeek(now: Date) {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  return Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}
function dayOfYear(d: Date) {
  return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 86400000) + 1;
}
const hm = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const longDate = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });

/* ---------- Clock ---------- */

export function LiveClock({ z }: { z: Z }) {
  const now = useMinuteLive();
  const d = now ?? FALLBACK_DAY;
  const time = now ? hm(now) : "00:00";
  const hide = now ? "" : "opacity-0";
  if (z === "s")
    return (
      <span className="flex flex-col">
        <span className={`${T.d32} ${T.ink} ${hide}`}>{time}</span>
        <span className={`${T.label} ${T.ink2} truncate`}>{d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}</span>
      </span>
    );
  const dayP = (d.getHours() * 60 + d.getMinutes()) / 1440;
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-5">
        <span className={`${T.d48} ${T.ink} shrink-0 ${hide}`}>{time}</span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="flex min-w-0 flex-col">
            <span className={`${T.title} ${T.ink} truncate`}>{d.toLocaleDateString("en-GB", { weekday: "long" })}</span>
            <span className={`${T.label} ${T.ink2} truncate`}>{d.toLocaleDateString("en-GB", { day: "numeric", month: "long" })}</span>
          </span>
          <Bar p={dayP} />
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col">
      <span className={`${T.d48} ${T.ink} ${hide}`}>{time}</span>
      <span className={`${T.title} ${T.ink} mt-1 truncate`}>{longDate(d)}</span>
      <span className="flex flex-1 flex-col justify-center gap-1.5 py-3">
        <Bar p={dayP} h={6} />
        <Cap right={`${Math.round(dayP * 100)}%`}>Day so far</Cap>
      </span>
      <span>
        <Stats
          items={[
            ["Week", String(isoWeek(d))],
            ["Day", `${dayOfYear(d)}`],
            ["Zone", `UTC${d.getTimezoneOffset() <= 0 ? "+" : "−"}${Math.abs(d.getTimezoneOffset() / 60)}`],
          ]}
        />
      </span>
    </span>
  );
}

/** A clock face at any size. */
export function Face({ h, m, d, night }: { h: number; m: number; d: number; night?: boolean }) {
  const thin = d < 48;
  return (
    <svg width={d} height={d} viewBox="0 0 40 40" className="shrink-0" aria-hidden>
      <circle cx="20" cy="20" r="19" fill={night ? "rgb(var(--ink-rgb) / 0.16)" : "rgb(var(--ink-rgb) / 0.06)"} stroke="rgb(var(--ink-rgb) / 0.2)" strokeWidth="0.6" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="20" y1="3.2" x2="20" y2={i % 3 ? 4.8 : 6.2} stroke="var(--ink)" strokeOpacity={i % 3 ? 0.4 : 0.7} strokeWidth={thin ? 1.4 : 1} strokeLinecap="round" transform={`rotate(${i * 30} 20 20)`} />
      ))}
      <line x1="20" y1="20" x2="20" y2="11.5" stroke="var(--ink)" strokeWidth={thin ? 2.6 : 2} strokeLinecap="round" transform={`rotate(${(h % 12) * 30 + m / 2} 20 20)`} />
      <line x1="20" y1="20" x2="20" y2="7" stroke="var(--accent)" strokeWidth={thin ? 1.8 : 1.3} strokeLinecap="round" transform={`rotate(${m * 6} 20 20)`} />
      <circle cx="20" cy="20" r="1.6" fill="var(--accent)" />
    </svg>
  );
}

export function LiveFace({ z }: { z: Z }) {
  const now = useMinuteLive();
  const d = now ?? FALLBACK_DAY;
  if (z === "s")
    return (
      <span className="flex w-full items-center justify-center">
        <Face h={d.getHours()} m={d.getMinutes()} d={72} />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex items-center gap-4">
        <Face h={d.getHours()} m={d.getMinutes()} d={80} />
        <Val v={hm(d)} s={longDate(d)} z="m" />
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col items-center justify-center gap-3">
      <Face h={d.getHours()} m={d.getMinutes()} d={164} />
      <span className="flex items-baseline gap-2">
        <span className={`${T.d24} ${T.ink}`}>{hm(d)}</span>
        <span className={`${T.label} ${T.ink2}`}>{longDate(d)}</span>
      </span>
    </span>
  );
}

/* ---------- World clock ---------- */

const zoneFormats = new Map<string, Intl.DateTimeFormat>();
function zoneFormat(tz: string) {
  let f = zoneFormats.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23", day: "numeric" });
    zoneFormats.set(tz, f);
  }
  return f;
}

function zoneParts(now: Date, tz: string) {
  const parts = zoneFormat(tz).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const h = get("hour");
  const m = get("minute");
  const local = now.getHours() * 60 + now.getMinutes();
  let diff = h * 60 + m - local;
  const dayDiff = get("day") - now.getDate();
  const ahead = dayDiff > 0 || dayDiff < -20;
  const behind = dayDiff < 0 || dayDiff > 20;
  if (ahead) diff += 1440;
  else if (behind) diff -= 1440;
  const hrs = Math.round(diff / 30) / 2;
  const off = hrs === 0 ? "Same time" : `${hrs > 0 ? "+" : "−"}${Math.abs(hrs)} h${ahead ? ", tomorrow" : behind ? ", yesterday" : ""}`;
  return { h, m, off, night: h < 7 || h >= 19 };
}

export function Zones({ rows, z }: { rows: [string, string][]; z: Z }) {
  const now = useMinuteLive();
  const list = rows.map(([city, tz]) => ({ city, ...(now ? zoneParts(now, tz) : { h: 0, m: 0, off: " ", night: false }) }));
  const time = (r: { h: number; m: number }) => (now ? `${pad(r.h)}:${pad(r.m)}` : "--:--");
  if (z === "s") {
    const r = list[0];
    return (
      <span className="flex min-w-0 flex-col">
        <span className={`${T.label} ${T.ink2} truncate`}>{r.city}</span>
        <span className={`${T.d32} ${T.ink}`}>{time(r)}</span>
        <span className={`${T.label} ${T.ink2} truncate`}>{r.off}</span>
      </span>
    );
  }
  if (z === "m")
    return (
      <span className="grid w-full grid-cols-3 gap-3">
        {list.slice(0, 3).map((r) => (
          <span key={r.city} className="flex min-w-0 flex-col">
            <span className={`${T.label} ${T.ink2} truncate`}>{r.city}</span>
            <span className={`${T.d24} ${T.ink}`}>{time(r)}</span>
            <span className={`${T.cap} ${T.ink2} truncate`}>{r.off}</span>
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col divide-y divide-[var(--ink-4)]">
      {list.slice(0, 4).map((r) => (
        <span key={r.city} className="flex min-h-0 flex-1 items-center gap-3">
          <Face h={r.h} m={r.m} d={36} night={r.night} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`${T.row} ${T.ink} truncate font-semibold`}>{r.city}</span>
            <span className={`${T.cap} ${T.ink2} truncate`}>{r.off}</span>
          </span>
          <span className={`${T.d24} ${T.ink}`}>{time(r)}</span>
        </span>
      ))}
    </span>
  );
}

/* ---------- Date, week, month, today ---------- */

function DateChip({ d, big }: { d: Date; big?: boolean }) {
  return (
    <span className={`flex shrink-0 flex-col overflow-hidden rounded-[8px] bg-[var(--chip)] text-center ${big ? "h-[68px] w-[60px]" : "h-[56px] w-12"}`}>
      <span className={`block bg-[var(--accent)] font-bold uppercase tracking-[0.06em] text-[var(--accent-ink)] ${big ? "text-[11px] leading-[18px]" : "text-[10px] leading-[16px]"}`}>{DAYS[d.getDay()]}</span>
      <span className={`${big ? T.d32 : T.d24} ${T.ink} flex flex-1 items-center justify-center`}>{d.getDate()}</span>
    </span>
  );
}

/** Monday-first days of the week around a date. */
function weekOf(d: Date) {
  const mon = new Date(d);
  mon.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const x = new Date(mon);
    x.setDate(mon.getDate() + i);
    return x;
  });
}

function WeekStrip({ d, numbers = true }: { d: Date; numbers?: boolean }) {
  const today = (d.getDay() + 6) % 7;
  return (
    <span className="grid w-full grid-cols-7 gap-1">
      {weekOf(d).map((x, i) => (
        <span key={i} className={`flex flex-col items-center rounded-[8px] py-1 ${i === today ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "bg-[var(--chip)]"}`}>
          <span className={`${T.cap} ${i === today ? "" : T.ink2}`}>{LETTERS[i]}</span>
          {numbers && <span className={`${T.label} ${T.num} font-semibold ${i === today ? "" : T.ink}`}>{x.getDate()}</span>}
        </span>
      ))}
    </span>
  );
}

export function LiveDate({ z }: { z: Z }) {
  const d = useMinuteLive() ?? FALLBACK_DAY;
  if (z === "s")
    return (
      <span className="flex items-center gap-3">
        <DateChip d={d} />
        <span className="flex min-w-0 flex-col">
          <span className={`${T.title} ${T.ink}`}>{MONTHS[d.getMonth()].slice(0, 3)}</span>
          <span className={`${T.label} ${T.ink2}`}>{d.getFullYear()}</span>
        </span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex items-center gap-4">
        <DateChip d={d} big />
        <Val v={d.toLocaleDateString("en-GB", { weekday: "long" })} s={`${d.getDate()} ${MONTHS[d.getMonth()]}, week ${isoWeek(d)}`} z="m" />
      </span>
    );
  const doy = dayOfYear(d);
  const len = new Date(d.getFullYear(), 1, 29).getDate() === 29 ? 366 : 365;
  return (
    <span className="flex h-full w-full flex-col">
      <span className="flex items-center gap-4">
        <DateChip d={d} big />
        <Val v={d.toLocaleDateString("en-GB", { weekday: "long" })} s={`${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`} z="m" />
      </span>
      <span className="flex flex-1 flex-col justify-center py-3">
        <WeekStrip d={d} />
      </span>
      <span className="flex flex-col gap-1.5">
        <Cap right={`${len - doy} days left`}>
          Day {doy} of {len}
        </Cap>
        <Bar p={doy / len} />
      </span>
    </span>
  );
}

export function WeekNo({ z }: { z: Z }) {
  const d = useMinuteLive() ?? FALLBACK_DAY;
  const week = isoWeek(d);
  const days = weekOf(d);
  const range = `${days[0].getDate()} ${MONTHS[days[0].getMonth()].slice(0, 3)} to ${days[6].getDate()} ${MONTHS[days[6].getMonth()].slice(0, 3)}`;
  if (z === "s") return <Val v={`Week ${week}`} s={range} z="s" />;
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-5">
        <Val v={`Week ${week}`} s="of 52" z="m" className="shrink-0" />
        <WeekStrip d={d} numbers={false} />
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col">
      <span className="flex items-end justify-between gap-3">
        <Val v={week} s={`Week, ${range}`} z="l" />
        <span className={`${T.label} ${T.ink2} pb-0.5`}>of 52</span>
      </span>
      <span className="flex flex-1 flex-col justify-center py-3">
        <WeekStrip d={d} />
      </span>
      <span className="flex flex-col gap-1.5">
        <Cap right={`${52 - week} to go`}>Year so far</Cap>
        <Bar p={week / 52} />
      </span>
    </span>
  );
}

/** Monday-first cells for a month: null for the blanks before the 1st. */
function monthCells(y: number, m: number) {
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  return [...Array.from({ length: first }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

export function Month({ z }: { z: Z }) {
  const now = useMinuteLive() ?? FALLBACK_DAY;
  const cells = monthCells(now.getFullYear(), now.getMonth());
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-2">
        <span className="flex items-baseline justify-between gap-2">
          <span className={`${T.title} ${T.ink} truncate`}>{MONTHS[now.getMonth()]}</span>
          <span className={`${T.label} ${T.ink2} ${T.num}`}>{now.getDate()}</span>
        </span>
        <span className="grid grid-cols-7 gap-[3px]">
          {cells.map((c, i) => (
            <span
              key={i}
              className="block h-[6px] rounded-full"
              style={{ background: !c ? "transparent" : c === now.getDate() ? "var(--accent)" : c < now.getDate() ? "rgb(var(--ink-rgb) / 0.32)" : "rgb(var(--ink-rgb) / 0.12)" }}
            />
          ))}
        </span>
      </span>
    );
  if (z === "m") {
    const week = weekOf(now);
    const next = week.map((x) => {
      const y = new Date(x);
      y.setDate(x.getDate() + 7);
      return y;
    });
    return (
      <span className="flex w-full items-center gap-5">
        <Val v={MONTHS[now.getMonth()].slice(0, 3)} s={String(now.getFullYear())} z="m" className="shrink-0" />
        <span className={`grid min-w-0 flex-1 grid-cols-7 gap-y-1 text-center ${T.label} ${T.num}`}>
          {LETTERS.map((l, i) => (
            <span key={`h${i}`} className={`${T.cap} ${T.ink2}`}>
              {l}
            </span>
          ))}
          {[...week, ...next].map((x, i) => {
            const today = x.toDateString() === now.toDateString();
            return (
              <span key={i} className="grid place-items-center">
                <span className={`grid h-6 w-6 place-items-center rounded-full ${today ? "bg-[var(--accent)] font-semibold text-[var(--accent-ink)]" : x.getMonth() !== now.getMonth() ? T.ink2 : T.ink}`}>{x.getDate()}</span>
              </span>
            );
          })}
        </span>
      </span>
    );
  }
  return (
    <span className="flex h-full w-full flex-col gap-2">
      <span className="flex items-baseline justify-between">
        <span className={`${T.d24} ${T.ink}`}>{MONTHS[now.getMonth()]}</span>
        <span className={`${T.label} ${T.ink2} ${T.num}`}>{now.getFullYear()}</span>
      </span>
      <span className={`grid min-h-0 flex-1 grid-cols-7 content-between text-center ${T.label} ${T.num}`}>
        {LETTERS.map((l, i) => (
          <span key={`h${i}`} className={`${T.cap} ${T.ink2} pb-1`}>
            {l}
          </span>
        ))}
        {cells.map((c, i) => (
          <span key={i} className="grid h-7 place-items-center">
            {c && (
              <span className={`grid h-7 w-7 place-items-center rounded-full ${c === now.getDate() ? "bg-[var(--accent)] font-semibold text-[var(--accent-ink)]" : i % 7 > 4 ? T.ink2 : T.ink}`}>{c}</span>
            )}
          </span>
        ))}
      </span>
    </span>
  );
}

const EVENTS: [string, string, string][] = [
  ["09:30", "Standup", "Video call"],
  ["11:00", "Design review", "Room 2.14"],
  ["13:00", "Lunch with Sami", "Cafe Lumen"],
  ["15:00", "Seminar", "Room 1.02"],
  ["17:00", "Gym", "Downtown"],
];

export function Today({ z }: { z: Z }) {
  const now = useMinuteLive() ?? FALLBACK_DAY;
  if (z === "s") return <Val v={`${DAYS[now.getDay()]} ${now.getDate()}`} s={`${EVENTS.length} events, next 09:30`} z="s" />;
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-5">
        <span className="flex shrink-0 flex-col items-start">
          <span className={`${T.label} ${T.ink2} uppercase tracking-[0.06em]`}>{DAYS[now.getDay()]}</span>
          <span className={`${T.d32} ${T.ink}`}>{now.getDate()}</span>
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          {EVENTS.slice(0, 2).map(([t, name]) => (
            <span key={t} className="flex min-w-0 items-stretch gap-2">
              <span className="w-[3px] shrink-0 rounded-full bg-[var(--accent)]" />
              <span className="flex min-w-0 flex-col">
                <span className={`${T.row} ${T.ink} truncate font-semibold`}>{name}</span>
                <span className={`${T.cap} ${T.ink2} ${T.num}`}>{t}</span>
              </span>
            </span>
          ))}
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col gap-3">
      <span className="flex items-baseline gap-2">
        <span className={`${T.d32} ${T.ink}`}>{now.getDate()}</span>
        <span className={`${T.title} ${T.ink}`}>{now.toLocaleDateString("en-GB", { weekday: "long" })}</span>
        <span className={`${T.label} ${T.ink2} ml-auto`}>{EVENTS.length} events</span>
      </span>
      <span className="flex min-h-0 flex-1 flex-col justify-between">
        {EVENTS.slice(0, 4).map(([t, name, place], i) => (
          <span key={t} className={`grid h-9 grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-2 rounded-[8px] px-2 ${i === 0 ? "bg-[var(--accent)] text-[var(--accent-ink)]" : ""}`}>
            <span className={`${T.label} ${T.num} ${i === 0 ? "" : T.ink2}`}>{t}</span>
            <span className={`${T.row} truncate font-semibold ${i === 0 ? "" : T.ink}`}>{name}</span>
            <span className={`${T.label} whitespace-nowrap ${i === 0 ? "" : T.ink2}`}>{place}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

/* ---------- Weather ---------- */

function Loading({ z }: { z: Z }) {
  return (
    <span className="flex w-full flex-col gap-2" aria-label="Loading weather">
      <span className="skeleton block h-7 w-20 rounded-[8px]" />
      {z !== "s" && <span className="skeleton block h-4 w-full rounded-[8px]" />}
    </span>
  );
}

function HourCols({ n, z }: { n: number; z: Z }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return null;
  return (
    <span className="grid w-full" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {w.data.hours.slice(0, n).map((h) => (
        <span key={h.time} className="flex flex-col items-center gap-1">
          <span className={`${T.cap} ${T.ink2} ${T.num}`}>{h.time.slice(11, 13)}</span>
          <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={z === "s" ? 20 : 24} />
          <span className={`${T.label} ${T.ink} ${T.num} font-semibold`}>{temp(h.temp, u)}°</span>
        </span>
      ))}
    </span>
  );
}

export function WeatherNow({ z }: { z: Z }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Loading z={z} />;
  if (z === "s")
    return (
      <span className="flex items-center gap-3">
        <WeatherGlyph sky={w.sky} isDay={w.isDay} size={40} />
        <Val v={`${temp(w.temp, u)}°`} s={CITY.name} z="s" />
      </span>
    );
  const head = (
    <span className="flex w-full items-center gap-3">
      <WeatherGlyph sky={w.sky} isDay={w.isDay} size={z === "l" ? 56 : 48} />
      <span className={`${T.d48} ${T.ink} shrink-0`}>{temp(w.temp, u)}°</span>
      <span className="ml-1 flex min-w-0 flex-col">
        <span className={`${T.row} ${T.ink} truncate font-semibold`}>{w.label}</span>
        <span className={`${T.label} ${T.ink2} ${T.num} truncate`}>
          H {temp(w.data.high, u)}° · L {temp(w.data.low, u)}°
        </span>
        <span className={`${T.label} ${T.ink2} truncate`}>{CITY.name}</span>
      </span>
    </span>
  );
  if (z === "m") return head;
  return (
    <span className="flex h-full w-full flex-col">
      {head}
      <span className="flex flex-1 flex-col justify-center py-3">
        <HourCols n={6} z="l" />
      </span>
      <span>
        <Stats
          items={[
            ["Feels like", `${temp(w.data.feels, u)}°`],
            ["Humidity", `${Math.round(w.data.humidity)}%`],
            ["Wind", u === "F" ? `${Math.round(w.data.wind * 0.621)} mph` : `${Math.round(w.data.wind)} km/h`],
          ]}
        />
      </span>
    </span>
  );
}

export function WeatherHours({ z }: { z: Z }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Loading z={z} />;
  if (z === "s") return <HourCols n={3} z="s" />;
  if (z === "m") return <HourCols n={6} z="m" />;
  // L: the next six hours as a line, then the columns.
  const ts = w.data.hours.map((h) => temp(h.temp, u));
  const lo = Math.min(...ts) - 1;
  const hi = Math.max(...ts) + 1;
  const pts = ts.map((t, i) => `${(i / (ts.length - 1)) * 100},${28 - ((t - lo) / Math.max(1, hi - lo)) * 24}`);
  return (
    <span className="flex h-full w-full flex-col">
      <span className="flex items-baseline justify-between gap-3">
        <Val v={`${temp(w.temp, u)}°`} s={`${w.label}, ${CITY.name}`} z="m" />
        <span className={`${T.label} ${T.ink2} ${T.num} shrink-0`}>
          H {temp(w.data.high, u)}° · L {temp(w.data.low, u)}°
        </span>
      </span>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="my-3 block min-h-0 w-full flex-1 overflow-visible" aria-hidden>
        <path d={`M${pts.join(" L")} L100,30 L0,30 Z`} fill="color-mix(in srgb, var(--accent) 16%, transparent)" />
        <path d={`M${pts.join(" L")}`} fill="none" stroke="var(--accent)" strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
      </svg>
      <span className="mt-auto">
        <HourCols n={6} z="l" />
      </span>
    </span>
  );
}

export function WeatherDays({ z }: { z: Z }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Loading z={z} />;
  const day = (date: string) => DAYS[new Date(`${date}T12:00`).getDay()];
  if (z !== "l") {
    const n = z === "s" ? 3 : 5;
    return (
      <span className="grid w-full" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {w.data.days.slice(0, n).map((d, i) => (
          <span key={d.date} className="flex flex-col items-center gap-1">
            <span className={`${T.cap} ${T.ink2}`}>{i === 0 ? "Today" : day(d.date)}</span>
            <WeatherGlyph sky={describe(d.code).sky} isDay size={z === "s" ? 20 : 24} />
            <span className={`${T.label} ${T.num} font-semibold ${T.ink}`}>
              {temp(d.high, u)}°{z === "m" && <span className={`${T.ink2} font-medium`}> {temp(d.low, u)}°</span>}
            </span>
          </span>
        ))}
      </span>
    );
  }
  const lo = Math.min(...w.data.days.map((d) => d.low));
  const hi = Math.max(...w.data.days.map((d) => d.high));
  const span = Math.max(1, hi - lo);
  return (
    <span className="flex h-full w-full flex-col">
      <Val v={`${temp(w.temp, u)}°`} s={`${w.label}, ${CITY.name}`} z="m" />
      <span className={`mt-auto flex flex-col gap-1.5 ${T.row} ${T.num}`}>
        {w.data.days.slice(0, 5).map((d, i) => (
          <span key={d.date} className="grid h-6 grid-cols-[44px_22px_30px_1fr_30px] items-center gap-2">
            <span className={`${T.ink} font-semibold`}>{i === 0 ? "Today" : day(d.date)}</span>
            <WeatherGlyph sky={describe(d.code).sky} isDay size={20} />
            <span className={`${T.ink2} text-right`}>{temp(d.low, u)}°</span>
            <span className="relative h-1 rounded-full" style={{ background: TRACK }}>
              <span
                className="absolute inset-y-0 rounded-full bg-[linear-gradient(90deg,#5E97E0,var(--accent),#F2B45A)]"
                style={{ left: `${((d.low - lo) / span) * 100}%`, right: `${((hi - d.high) / span) * 100}%` }}
              />
            </span>
            <span className={`${T.ink} font-semibold`}>{temp(d.high, u)}°</span>
          </span>
        ))}
      </span>
    </span>
  );
}

export function Wind({ z }: { z: Z }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Loading z={z} />;
  const speed = u === "F" ? Math.round(w.data.wind * 0.621) : Math.round(w.data.wind);
  const unit = u === "F" ? "mph" : "km/h";
  const word = speed < (u === "F" ? 8 : 12) ? "Light breeze" : speed < (u === "F" ? 19 : 30) ? "Breezy" : "Windy";
  // No direction in the reading, so the dial shows strength: a full ring is a gale.
  const p = Math.min(1, w.data.wind / 62);
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-3">
        <Ring p={p} v={speed} d={64} sub={unit} />
        <span className={`${T.label} ${T.ink2} line-clamp-2 min-w-0`}>{word}</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex items-center gap-4">
        <Ring p={p} v={speed} d={76} sub={unit} />
        <Val v={word} s={`Feels like ${temp(w.data.feels, u)}°, ${CITY.name}`} z="m" />
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col items-center">
      <Ring p={p} v={speed} d={144} sub={unit} />
      <span className={`${T.title} ${T.ink} mt-2`}>{word}</span>
      <span className="mt-auto w-full">
        <Stats
          items={[
            ["Feels like", `${temp(w.data.feels, u)}°`],
            ["Humidity", `${Math.round(w.data.humidity)}%`],
            ["City", CITY.name],
          ]}
        />
      </span>
    </span>
  );
}

/** New York's hours and minutes, for placing the sun. */
const nyTime = new Intl.DateTimeFormat("en-GB", { timeZone: CITY.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** Sunrise and sunset from the New York reading, the sun placed by New York's time now. */
export function Sun({ z }: { z: Z }) {
  const w = useWeatherReading();
  const now = useMinuteLive();
  const rise = w?.data.sunrise.slice(11, 16) ?? "--:--";
  const set = w?.data.sunset.slice(11, 16) ?? "--:--";
  const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  let p = 0.58;
  if (w && now) p = Math.min(1, Math.max(0, (mins(nyTime.format(now)) - mins(rise)) / Math.max(1, mins(set) - mins(rise))));
  const len = w ? mins(set) - mins(rise) : 0;
  const daylight = w ? `${Math.floor(len / 60)}h ${len % 60}m` : "--";
  const x = 2 + p * 96;
  const y = 28 - 72 * p * (1 - p);
  const arc = (h: number) => (
    // Inset by half the sun, so it never pokes past the card's padding at sunrise or sunset.
    <span className="relative mx-[7px] block w-[calc(100%-14px)]" style={{ height: h }}>
      <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
        <path d="M2 28 Q50 -8 98 28" fill="none" stroke="rgb(var(--ink-rgb) / 0.3)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
        <line x1="0" x2="100" y1="28" y2="28" stroke="rgb(var(--ink-rgb) / 0.16)" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F2B45A] shadow-[0_0_12px_#F2B45A]" style={{ left: `${x}%`, top: `${(y / 30) * 100}%` }} />
    </span>
  );
  const times = (
    <span className={`flex w-full justify-between ${T.num}`}>
      <span className="flex flex-col">
        <span className={`${T.cap} ${T.ink2}`}>Sunrise</span>
        <span className={`${z === "s" ? T.label : T.d18} ${T.ink} font-semibold`}>{rise}</span>
      </span>
      <span className="flex flex-col items-end">
        <span className={`${T.cap} ${T.ink2}`}>Sunset</span>
        <span className={`${z === "s" ? T.label : T.d18} ${T.ink} font-semibold`}>{set}</span>
      </span>
    </span>
  );
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-1.5">
        {arc(32)}
        {times}
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-end gap-5">
        <Val v={daylight} s="of daylight" z="m" className="shrink-0" />
        <span className="flex min-w-0 flex-1 flex-col gap-1.5">
          {arc(36)}
          {times}
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col">
      <Val v={daylight} s={`of daylight in ${CITY.name}`} z="l" />
      <span className="mt-auto flex flex-col gap-2">
        {arc(112)}
        {times}
      </span>
    </span>
  );
}

/* ---------- Market hours (Trading) ---------- */

/** Regular sessions, in minutes from midnight local to each exchange's city, Monday to Friday. Holidays aside. */
const MARKETS: [string, string, number, number][] = [
  ["New York", "America/New_York", 570, 960],
  ["London", "Europe/London", 480, 990],
  ["Frankfurt", "Europe/Berlin", 540, 1050],
  ["Tokyo", "Asia/Tokyo", 540, 930],
  ["Hong Kong", "Asia/Hong_Kong", 570, 960],
  ["Sydney", "Australia/Sydney", 600, 960],
];

const marketFormats = new Map<string, Intl.DateTimeFormat>();
function marketState(now: Date, tz: string, open: number, close: number) {
  let f = marketFormats.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    marketFormats.set(tz, f);
  }
  const parts = f.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const m = Number(get("hour")) * 60 + Number(get("minute"));
  const day = get("weekday");
  const weekday = day !== "Sat" && day !== "Sun";
  const span = (x: number) => (x >= 60 ? `${Math.floor(x / 60)}h${x % 60 ? ` ${x % 60}m` : ""}` : `${x}m`);
  if (weekday && m >= open && m < close) return { open: true, label: `Closes in ${span(close - m)}` };
  if (weekday && m < open) return { open: false, label: `Opens in ${span(open - m)}` };
  if (weekday && day !== "Fri") return { open: false, label: `Opens in ${span(1440 - m + open)}` };
  return { open: false, label: "Opens Monday" };
}

/** Which markets are open now, from the visitor's clock (the scoped minute tick). */
export function MarketHours({ z }: { z: Z }) {
  const now = useMinuteLive();
  const rows = MARKETS.map(([city, tz, o, c]) => ({ city, ...(now ? marketState(now, tz, o, c) : { open: false, label: " " }) }));
  const open = rows.filter((r) => r.open).length;
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-1.5">
        <Val v={now ? `${open} open` : "Markets"} s={`of ${rows.length} markets`} z="s" />
        <span className="flex gap-1">
          {rows.map((r) => (
            <Dot key={r.city} c={r.open ? OK : MUTED} />
          ))}
        </span>
      </span>
    );
  const list = rows.map((r) => ({ l: r.city, r: r.label, c: r.open ? OK : MUTED }));
  if (z === "m") return <Rows z="m" n={3} rows={list} />;
  return (
    <span className="flex h-full w-full min-w-0 flex-col gap-3">
      <Val v={now ? `${open} of ${rows.length} open` : "Markets"} s="Regular sessions, your time" z="m" />
      <Rows z="l" n={6} rows={list} lines fill />
    </span>
  );
}
