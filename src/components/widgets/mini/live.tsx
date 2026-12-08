"use client";

/**
 * Previews that read live sources: the visitor's clock (one scoped minute
 * tick) and the shared New York weather reading.
 */

import { T } from "@/components/widgets/ui";
import { SAMPLE_START, sampleInstant, useMinuteLive } from "@/lib/state";
import { Dot, MUTED, OK, Rows, Val, pad, type Z } from "./parts";

const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Shown on the server and during hydration: the sample moment every clock reads (Sat 5 Dec, 21:27, New York). */
export const FALLBACK_DAY = SAMPLE_START;

/* ---------- Clock ---------- */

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
  const parts = zoneFormat(tz).formatToParts(sampleInstant(now));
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

/* ---------- Weather ---------- */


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
  const parts = f.formatToParts(sampleInstant(now));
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

/** Which markets are open at the sample moment (the scoped minute tick). */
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
