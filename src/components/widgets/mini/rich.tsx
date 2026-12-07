"use client";

/**
 * Previews that draw their own thing: the moon, a radar, a player, an
 * equaliser, a calculator, a colour picker. S, M and L are composed
 * separately; nothing here is a scaled copy of another size.
 */

import { Next16Filled, Pause16Filled, Play16Filled, Previous16Filled, Search16Regular, Send16Filled } from "@fluentui/react-icons";
import { T } from "@/components/widgets/ui";
import { useMinuteLive } from "@/lib/state";
import { Badge, Bar, Cap, Chip, OK, Stats, TRACK, Val, type Z } from "./parts";
import { FALLBACK_DAY } from "./live";
import { JoinButton, KV, LTop, MSplit } from "./kinds";

/* ---------- Sky ---------- */

/** The moon's age as a share of the synodic month (0 new, 0.5 full), from a known new moon. */
function moonPhase(d: Date) {
  const known = Date.UTC(2000, 0, 6, 18, 14);
  const days = (d.getTime() - known) / 86400000;
  const p = (days / 29.530588853) % 1;
  return p < 0 ? p + 1 : p;
}
function moonName(p: number) {
  if (p < 0.03 || p > 0.97) return "New moon";
  if (p < 0.22) return "Waxing crescent";
  if (p < 0.28) return "First quarter";
  if (p < 0.47) return "Waxing gibbous";
  if (p < 0.53) return "Full moon";
  if (p < 0.72) return "Waning gibbous";
  if (p < 0.78) return "Last quarter";
  return "Waning crescent";
}

/** The lit part of the moon, drawn as two arcs. */
function MoonDisc({ p, d }: { p: number; d: number }) {
  const r = 20;
  const k = Math.cos(2 * Math.PI * p); // 1 new, -1 full
  const waxing = p < 0.5;
  const rx = Math.abs(k) * r;
  // The terminator bulges toward the dark side before the half, toward the lit side after.
  const sweepOuter = waxing ? 1 : 0;
  const sweepInner = k > 0 ? (waxing ? 0 : 1) : waxing ? 1 : 0;
  const path = `M20 0 A${r} ${r} 0 0 ${sweepOuter} 20 40 A${rx} ${r} 0 0 ${sweepInner} 20 0 Z`;
  return (
    <svg width={d} height={d} viewBox="-2 -2 44 44" className="shrink-0" aria-hidden>
      <circle cx="20" cy="20" r="20" fill="#2B3038" />
      <path d={path} fill="#EFE8D2" />
      <circle cx="20" cy="20" r="20" fill="none" stroke="rgb(var(--ink-rgb) / 0.25)" strokeWidth="0.6" />
    </svg>
  );
}

export function Moon({ z }: { z: Z }) {
  const now = useMinuteLive() ?? FALLBACK_DAY;
  const p = moonPhase(now);
  const lit = `${Math.round(((1 - Math.cos(2 * Math.PI * p)) / 2) * 100)}% lit`;
  const toFull = Math.round(((0.5 - p + 1) % 1) * 29.53);
  const toNew = Math.round(((1 - p) % 1) * 29.53);
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        <span className="flex items-center gap-2">
          <MoonDisc p={p} d={32} />
          <Val v={lit.replace(" lit", "")} z="s" />
        </span>
        <span className={`${T.label} ${T.ink2}`}>{moonName(p)}</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-4">
        <MoonDisc p={p} d={72} />
        <span className="flex min-w-0 flex-col">
          <Val v={lit.replace(" lit", "")} s={moonName(p)} z="m" />
          <span className={`${T.cap} ${T.ink2} mt-1`}>Full moon in {toFull} days</span>
        </span>
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex items-center gap-5">
          <MoonDisc p={p} d={112} />
          <Val v={lit.replace(" lit", "")} s={moonName(p)} z="l" />
        </span>
      }
      foot={
        <Stats
          items={[
            ["Full moon", toFull === 0 ? "Tonight" : `${toFull} days`],
            ["New moon", toNew === 0 ? "Tonight" : `${toNew} days`],
            ["Age", `${Math.round(p * 29.53)} days`],
          ]}
        />
      }
    />
  );
}

function RadarDisc({ d }: { d: number }) {
  return (
    <span className="relative block shrink-0 overflow-hidden rounded-full bg-[rgb(var(--ink-rgb)/0.06)] shadow-[inset_0_0_0_1px_rgb(var(--ink-rgb)/0.18)]" style={{ width: d, height: d }}>
      <span className="absolute inset-[22%] rounded-full shadow-[inset_0_0_0_1px_rgb(var(--ink-rgb)/0.16)]" />
      <span className="absolute left-1/2 top-0 h-full w-px bg-[rgb(var(--ink-rgb)/0.12)]" />
      <span className="absolute left-0 top-1/2 h-px w-full bg-[rgb(var(--ink-rgb)/0.12)]" />
      <span className="absolute left-[8%] top-[10%] h-[34%] w-[44%] rounded-full bg-[#5E97E0] opacity-50 blur-[3px]" />
      <span className="absolute left-[16%] top-[16%] h-[18%] w-[24%] rounded-full bg-[#3F6FD0] opacity-70 blur-[2px]" />
      <span className="absolute bottom-[14%] right-[10%] h-[20%] w-[26%] rounded-full bg-[#4FBF8A] opacity-60 blur-[3px]" />
      <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_0_2px_rgb(246_243_236/0.8)]" />
    </span>
  );
}

export function Radar({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-3">
        <RadarDisc d={56} />
        <Val v="Dry" s="for now" z="s" />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-4">
        <RadarDisc d={76} />
        <Val v="Dry for now" s="Light rain 30 km north-west" z="m" />
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="relative block min-h-0 flex-1 overflow-hidden rounded-[8px] bg-[rgb(var(--ink-rgb)/0.06)]">
        {[25, 50, 75].map((x) => (
          <span key={x} className="absolute top-0 h-full w-px bg-[rgb(var(--ink-rgb)/0.08)]" style={{ left: `${x}%` }} />
        ))}
        {[33, 66].map((y) => (
          <span key={y} className="absolute left-0 h-px w-full bg-[rgb(var(--ink-rgb)/0.08)]" style={{ top: `${y}%` }} />
        ))}
        <span className="absolute left-[4%] top-[6%] h-[46%] w-[40%] rounded-full bg-[#5E97E0] opacity-45 blur-[6px]" />
        <span className="absolute left-[12%] top-[14%] h-[22%] w-[20%] rounded-full bg-[#3F6FD0] opacity-70 blur-[4px]" />
        <span className="absolute bottom-[10%] right-[8%] h-[26%] w-[30%] rounded-full bg-[#4FBF8A] opacity-55 blur-[6px]" />
        <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[var(--accent)] shadow-[0_0_0_3px_rgb(246_243_236/0.8)]" />
      </span>
      <span className="mt-3 flex flex-col gap-1.5">
        <Bar p={0.4} />
        <Cap right="+2 h">Now</Cap>
      </span>
    </span>
  );
}

/* ---------- Music ---------- */

/** Spotify's brand green, kept for the now-playing preview; its logo (Simple Icons, CC0) sits in the title row. */
const SPOTIFY = "#1DB954";
const ART = "bg-[linear-gradient(135deg,#C6F24E,#2FD1A8_55%,#0E3B33)]";

function Art({ d, r = 8 }: { d: number; r?: number }) {
  return <span className={`block shrink-0 ${ART}`} style={{ width: d, height: d, borderRadius: r }} />;
}

function Track({ big }: { big?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className={`${big ? T.d18 : T.title} ${T.ink} whitespace-nowrap`}>Overpass</span>
      <span className={`${T.label} ${T.ink2}`}>Night Bus Club</span>
    </span>
  );
}

function Progress({ tone, p = 0.38 }: { tone?: string; p?: number }) {
  return (
    <span className="flex w-full flex-col gap-1">
      <Bar p={p} tone={tone} />
      <span className={`${T.cap} ${T.ink2} ${T.num} flex justify-between`}>
        <span>1:24</span>
        <span>3:41</span>
      </span>
    </span>
  );
}

function Transport({ tone = "var(--accent)", ink = "var(--accent-ink)", big, playing = true, compact }: { tone?: string; ink?: string; big?: boolean; playing?: boolean; compact?: boolean }) {
  const P = playing ? Pause16Filled : Play16Filled;
  return (
    <span className={`flex shrink-0 items-center ${big ? "gap-4" : "gap-2"}`}>
      {!compact && (
        <span className="grid h-8 w-8 place-items-center">
          <Previous16Filled className={`h-4 w-4 ${big ? T.ink : T.ink2}`} aria-hidden />
        </span>
      )}
      <span className={`grid place-items-center rounded-full ${big ? "h-11 w-11" : "h-8 w-8"}`} style={{ background: tone, color: ink }}>
        <P className="h-4 w-4" aria-hidden />
      </span>
      <span className="grid h-8 w-8 place-items-center">
        <Next16Filled className={`h-4 w-4 ${big ? T.ink : T.ink2}`} aria-hidden />
      </span>
    </span>
  );
}

export function NowPlaying({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-3">
        <Art d={56} />
        <Track />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-4">
        <Art d={76} />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <Track big />
          <Progress tone={SPOTIFY} />
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="flex min-w-0 items-end gap-4">
        <Art d={104} r={12} />
        <span className="flex min-w-0 flex-col gap-1 pb-1">
          <span className={`${T.cap} ${T.ink2}`}>Playing on Spotify</span>
          <Track big />
        </span>
      </span>
      <span className="mt-auto flex flex-col gap-2">
        <Progress tone={SPOTIFY} />
        <span className="flex justify-center">
          <Transport tone={SPOTIFY} ink="#0B1F12" big />
        </span>
      </span>
    </span>
  );
}

export function MiniPlayer({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col items-center gap-2">
        <Transport />
        <Bar p={0.38} />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-3">
        <Art d={48} />
        <span className="min-w-0 flex-1">
          <Track />
        </span>
        <Transport compact />
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex min-w-0 items-center gap-3">
          <Art d={64} />
          <Track big />
        </span>
      }
      mid={<Progress />}
      foot={
        <span className="flex items-center justify-between gap-3">
          <Transport big />
          <span className="flex w-28 items-center gap-2">
            <span className={`${T.cap} ${T.ink2}`}>Vol</span>
            <span className="min-w-0 flex-1">
              <Bar p={0.6} />
            </span>
          </span>
        </span>
      }
    />
  );
}

const LYRICS = ["under the overpass", "the city hums along", "and we drive with the windows down", "past the bakery lights", "nobody needs to talk"];

export function Lyrics({ z }: { z: Z }) {
  const n = z === "l" ? 5 : 3;
  const at = z === "s" ? 0 : 1;
  const lines = z === "s" ? LYRICS.slice(1, 3) : LYRICS.slice(0, n);
  const text = lines.map((l, i) => (
    <span key={l} className={i === at ? `${z === "s" ? T.title : T.d18} ${T.ink}` : `${z === "s" ? T.label : T.row} ${T.ink2}`}>
      {l}
    </span>
  ));
  if (z !== "l") return <span className="flex w-full min-w-0 flex-col gap-0.5">{text}</span>;
  // L: the verse centred in the card, the track anchored to the foot.
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="flex min-h-0 flex-1 flex-col justify-center gap-2">{text}</span>
      <span className="pt-3">
        <Cap right="1:24">Overpass, Night Bus Club</Cap>
      </span>
    </span>
  );
}

const BANDS = [0.3, 0.6, 0.45, 0.7, 0.4, 0.55, 0.65, 0.35, 0.5, 0.42];
const BAND_LABELS = ["32", "64", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"];

function Sliders({ n, h, labels }: { n: number; h: number; labels?: boolean }) {
  // Inset by half a knob, so the end knobs sit inside the card's padding line.
  return (
    <span className="flex w-full justify-between px-1">
      {BANDS.slice(0, n).map((y, i) => (
        <span key={i} className="flex flex-col items-center gap-1.5">
          <span className="relative block w-1 rounded-full" style={{ height: h, background: TRACK }}>
            <span className="absolute inset-x-0 bottom-0 rounded-full bg-[var(--accent)] opacity-50" style={{ height: `${y * 100}%` }} />
            <span className="absolute left-1/2 block h-3 w-3 -translate-x-1/2 translate-y-1/2 rounded-full bg-[#F6F3EC] shadow-[0_0_0_1.5px_var(--accent),0_1px_2px_rgb(0_0_0/0.25)]" style={{ bottom: `${y * 100}%` }} />
          </span>
          {labels && <span className={`${T.cap} ${T.ink2} ${T.num}`}>{BAND_LABELS[i]}</span>}
        </span>
      ))}
    </span>
  );
}

export function Eq({ z }: { z: Z }) {
  if (z === "s") return <Sliders n={6} h={60} />;
  if (z === "m") return <MSplit left={<Val v="Warm" s="Preset, speakers" z="m" />} right={<Sliders n={8} h={60} />} />;
  return (
    <LTop
      top={
        <span className="flex flex-wrap gap-1.5">
          <Chip v="Flat" />
          <Chip v="Warm" on />
          <Chip v="Voice" />
          <Chip v="Bass" />
        </span>
      }
      mid={<Sliders n={10} h={150} labels />}
    />
  );
}

/* ---------- Calendar ---------- */

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
const AGENDA: Record<string, [string, number, number, string][]> = {
  // title, start hour (from 8), length in hours, day
  default: [
    ["Standup", 1.5, 0.5, "Mon"],
    ["Review", 3, 1, "Tue"],
    ["Class", 7, 1.5, "Wed"],
    ["1:1 with Jo", 2, 0.5, "Thu"],
    ["Demo", 6, 1, "Fri"],
    ["Gym", 9, 1, "Mon"],
    ["Lunch", 5, 1, "Wed"],
  ],
  focus: [
    ["Deep", 1, 2.5, "Mon"],
    ["Deep", 1, 2, "Tue"],
    ["Write", 6, 2, "Wed"],
    ["Deep", 1, 3, "Thu"],
    ["Review", 6, 1.5, "Fri"],
  ],
  stream: [
    ["Ranked", 8, 2, "Mon"],
    ["Chat", 7, 1.5, "Wed"],
    ["Co-op", 8, 3, "Fri"],
    ["Retro", 7, 2, "Thu"],
  ],
};

export function Agenda({ z, focus, seed }: { z: Z; focus?: boolean; seed?: number }) {
  const set = focus ? AGENDA.focus : seed ? AGENDA.stream : AGENDA.default;
  const hours = 12;
  // h 0 fills the column (L).
  const col = (day: string, h: number, labels: boolean) => (
    <span key={day} className={`wq-agenda-col flex min-w-0 flex-col gap-1 ${h ? "" : "h-full"}`}>
      {labels && <span className={`${T.cap} ${T.ink2} text-center`}>{day}</span>}
      <span className={`relative block overflow-hidden rounded-[6px] bg-[var(--chip)] ${h ? "" : "min-h-0 flex-1"}`} style={h ? { height: h } : undefined}>
        {set
          .filter((e) => e[3] === day)
          .map(([t, start, len]) => (
            <span
              key={t + start}
              className="absolute inset-x-[2px] overflow-hidden rounded-[4px] bg-[var(--accent)] px-1 text-[var(--accent-ink)]"
              style={{ top: `${(start / hours) * 100}%`, height: `${(len / hours) * 100}%`, minHeight: 6 }}
            >
              {z === "l" && len >= 1 && <span className={`wq-agenda-label block whitespace-nowrap ${T.cap} font-semibold`}>{t}</span>}
            </span>
          ))}
      </span>
    </span>
  );
  if (z === "s") return <span className="grid w-full grid-cols-5 gap-1">{WEEKDAYS.map((d) => col(d, 64, false))}</span>;
  if (z === "m")
    return (
      <MSplit
        left={<Val v={`${set.length}`} s={`${focus ? "blocks" : seed ? "streams" : "events"} this week`} z="m" />}
        right={<span className="grid w-full grid-cols-5 gap-1">{WEEKDAYS.map((d) => col(d, 56, true))}</span>}
      />
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="flex items-baseline justify-between gap-2">
        <span className={`${T.title} ${T.ink}`}>This week</span>
        <span className={`${T.label} ${T.ink2}`}>{focus ? "11 h planned" : seed ? "8.5 h live" : "7 events"}</span>
      </span>
      <span className="mt-3 grid min-h-0 flex-1 grid-cols-5 gap-1.5">{WEEKDAYS.map((d) => col(d, 0, true))}</span>
    </span>
  );
}

/* ---------- Desk ---------- */

export function Sticky({ z }: { z: Z }) {
  const paper = "rounded-[8px] bg-[#F7DF7A] text-[#3A3112] shadow-[0_6px_14px_-8px_rgb(58_49_18/0.6)]";
  if (z === "s") return <span className={`block w-full px-3 py-2.5 ${T.row} font-semibold ${paper} -rotate-1`}>Water the plants</span>;
  if (z === "m")
    return (
      <span className={`flex w-full flex-col px-4 py-3 ${paper}`}>
        <span className={`${T.title}`}>Water the plants</span>
        <span className={`${T.label} opacity-80`}>and move the fern to the window</span>
      </span>
    );
  return (
    <span className={`flex h-full w-full flex-col px-4 py-3.5 ${paper}`}>
      <span className={T.d18}>This week</span>
      <span className={`mt-2 flex flex-col gap-1.5 ${T.row}`}>
        <span>Water the plants</span>
        <span>Return the library books</span>
        <span>Call the landlord about the heater</span>
        <span>Back up the photos</span>
      </span>
      <span className={`${T.cap} mt-auto opacity-75`}>Pinned to the desktop</span>
    </span>
  );
}

const HABITS: [string, number[]][] = [
  ["Read", [1, 1, 0, 1, 1, 1, 0]],
  ["Walk", [1, 1, 1, 1, 0, 1, 1]],
  ["No phone in bed", [0, 1, 1, 0, 1, 1, 0]],
  ["Stretch", [1, 0, 1, 1, 1, 0, 0]],
];

function Dots({ done, d, gap }: { done: number[]; d: number; gap: number }) {
  return (
    <span className="flex shrink-0" style={{ gap }}>
      {done.map((on, i) => (
        <span key={i} className="block rounded-full" style={{ width: d, height: d, background: on ? "var(--accent)" : "transparent", boxShadow: on ? undefined : "inset 0 0 0 1.5px rgb(var(--ink-rgb) / 0.3)" }} />
      ))}
    </span>
  );
}

export function Habit({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        <Val v="5 of 7" s="Read, this week" z="s" />
        <Dots done={HABITS[0][1]} d={12} gap={4} />
      </span>
    );
  const rows = (n: number, d: number) => (
    <span className="flex w-full flex-col gap-1.5">
      {HABITS.slice(0, n).map(([name, done]) => (
        <span key={name} className="flex min-w-0 items-center justify-between gap-3">
          <span className={`${T.row} ${T.ink} truncate`}>{name}</span>
          <Dots done={done} d={d} gap={5} />
        </span>
      ))}
    </span>
  );
  if (z === "m") return rows(3, 14);
  return (
    <LTop
      top={<Val v="3 day streak" s="Walk, your best this month" z="m" />}
      foot={
        <span className="flex flex-col gap-2">
          <span className="flex justify-end gap-[5px] pr-0">
            {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
              <span key={i} className={`${T.cap} ${T.ink2} w-[18px] text-center`}>
                {l}
              </span>
            ))}
          </span>
          {rows(4, 18)}
        </span>
      }
    />
  );
}

const APPS: [string, string][] = [
  ["VS Code", "/icons/vscode.svg"],
  ["Chrome", "/icons/chrome.svg"],
  ["Figma", "/icons/figma.svg"],
  ["Notion", "/icons/notion.svg"],
  ["Obsidian", "/icons/obsidian.svg"],
  ["Discord", "/icons/discord.svg"],
  ["Steam", "/icons/steam.svg"],
  ["OBS", "/icons/obs.svg"],
];

function AppIcon({ src, d }: { src: string; d: number }) {
  return (
    <span className="grid shrink-0 place-items-center rounded-[10px] bg-[var(--chip)]" style={{ width: d, height: d, borderRadius: d >= 44 ? 12 : 8 }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- tiny local SVG app icons */}
      <img src={src} alt="" className="block" style={{ width: d * 0.62, height: d * 0.62 }} loading="lazy" decoding="async" draggable={false} />
    </span>
  );
}

export function Apps({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="grid w-fit grid-cols-4 gap-1.5">
        {APPS.slice(0, 8).map(([n, src]) => (
          <AppIcon key={n} src={src} d={28} />
        ))}
      </span>
    );
  if (z === "m")
    return (
      <span className="grid w-full grid-cols-6 gap-2">
        {APPS.slice(0, 6).map(([n, src]) => (
          <span key={n} className="flex min-w-0 justify-center">
            <AppIcon src={src} d={40} />
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col">
      <span className={`flex h-9 items-center gap-2 rounded-[8px] bg-[var(--chip)] px-3 ${T.row} ${T.ink2}`}>
        <Search16Regular className="h-4 w-4" aria-hidden />
        Type to launch
      </span>
      <span className="grid min-h-0 flex-1 grid-cols-4 content-center gap-x-2 gap-y-4 pt-3">
        {APPS.map(([n, src]) => (
          <span key={n} className="flex min-w-0 flex-col items-center gap-1">
            <AppIcon src={src} d={48} />
            <span className={`${T.cap} ${T.ink2} whitespace-nowrap`}>{n}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

const COVERS: [string, string, string][] = [
  ["Ember Road", "#D8452F", "12 h played"],
  ["Tidewalk", "#2FD1A8", "4 h played"],
  ["Night Shift", "#3A3F8F", "31 h played"],
  ["Paper Kites", "#F29A7C", "New"],
];
const HOME: [string, string][] = [
  ["Relax", "#F2B45A"],
  ["Movie", "#4F8BE0"],
  ["Focus", "#8B7CF6"],
  ["Away", "#4FBF8A"],
];

function Cover({ c, w, h }: { c: string; w: number | string; h: number }) {
  return <span className="block shrink-0 rounded-[6px]" style={{ width: w, height: h, background: `linear-gradient(160deg, ${c}, color-mix(in srgb, ${c} 45%, #101217))` }} />;
}

export function Tiles({ z, home }: { z: Z; home?: boolean }) {
  if (home) {
    if (z === "s")
      return (
        <span className="grid w-full grid-cols-2 gap-1.5">
          {HOME.map(([n], i) => (
            <span key={n} className={`flex h-[30px] min-w-0 items-center justify-center rounded-[8px] px-1.5 ${T.cap} font-semibold ${i === 0 ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--chip)] ${T.ink}`}`}>
              <span className="whitespace-nowrap">{n}</span>
            </span>
          ))}
        </span>
      );
    const big = z === "l";
    return (
      <span className={`grid w-full gap-2 ${big ? "h-full grid-cols-2" : "grid-cols-4"}`}>
        {HOME.map(([n, c], i) => (
          <span key={n} className={`flex min-w-0 flex-col justify-between rounded-[10px] p-2.5 ${big ? "" : "h-[72px]"} ${i === 0 ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--chip)] ${T.ink}`}`}>
            <span className="block h-3 w-3 rounded-full" style={{ background: c }} />
            <span className="flex flex-col">
              <span className={`${T.label} truncate font-semibold`}>{n}</span>
              {big && <span className={`${T.cap} ${i === 0 ? "opacity-80" : T.ink2}`}>{i === 0 ? "On" : `${3 + i} lights`}</span>}
            </span>
          </span>
        ))}
      </span>
    );
  }
  if (z === "s")
    return (
      <span className="flex w-full gap-1.5">
        {COVERS.slice(0, 3).map(([n, c]) => (
          <span key={n} className="min-w-0 flex-1">
            <Cover c={c} w="100%" h={72} />
          </span>
        ))}
      </span>
    );
  if (z === "m")
    return (
      <span className="grid w-full grid-cols-3 gap-2">
        {COVERS.slice(0, 3).map(([n, c]) => (
          <span key={n} className="flex min-w-0 flex-col gap-1">
            <Cover c={c} w="100%" h={56} />
            <span className={`${T.cap} ${T.ink2} whitespace-nowrap`}>{n}</span>
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col">
      <span className="flex min-h-0 flex-1 items-center gap-4 pb-3">
        <Cover c={COVERS[2][1]} w={80} h={104} />
        <span className="flex min-w-0 flex-col items-start">
          <span className={`${T.cap} ${T.ink2}`}>Continue</span>
          <span className={`${T.d24} ${T.ink} max-w-full truncate`}>{COVERS[2][0]}</span>
          <span className={`${T.label} ${T.ink2} mb-2.5`}>{COVERS[2][2]}</span>
          <JoinButton v="Play" />
        </span>
      </span>
      <span className="grid grid-cols-3 gap-2">
        {[COVERS[0], COVERS[1], COVERS[3]].map(([n, c, t]) => (
          <span key={n} className="flex min-w-0 flex-col gap-1">
            <Cover c={c} w="100%" h={64} />
            <span className={`${T.label} ${T.ink} truncate font-semibold`}>{n}</span>
            <span className={`${T.cap} ${T.ink2} truncate`}>{t}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

/* ---------- Tools ---------- */

export function Calc({ z }: { z: Z }) {
  const display = (big: boolean) => (
    <span className="flex w-full min-w-0 flex-col items-end">
      <span className={`${T.label} ${T.ink2} ${T.num}`}>1,248 + 36</span>
      <span className={`${big ? T.d48 : z === "m" ? T.d32 : T.d24} ${T.ink}`}>1,284</span>
    </span>
  );
  if (z === "s") return display(false);
  const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "=", "+"];
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        <span className="grid shrink-0 grid-cols-4 gap-1">
          {["7", "8", "9", "+", "4", "5", "6", "="].map((k) => (
            <span key={k} className={`grid h-7 w-8 place-items-center rounded-[6px] ${T.label} font-semibold ${k === "=" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--chip)] ${T.ink}`}`}>
              {k}
            </span>
          ))}
        </span>
        {display(false)}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col">
      {display(true)}
      <span className="mt-auto grid grid-cols-4 gap-1.5">
        {keys.map((k) => (
          <span key={k} className={`grid h-8 place-items-center rounded-[8px] ${T.row} font-semibold ${k === "=" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : "÷×−+".includes(k) ? `bg-[rgb(var(--ink-rgb)/0.12)] ${T.ink}` : `bg-[var(--chip)] ${T.ink}`}`}>
            {k}
          </span>
        ))}
      </span>
    </span>
  );
}

export function SearchKind({ z }: { z: Z }) {
  const field = (h: string, text: string, key?: boolean) => (
    <span className={`flex w-full min-w-0 items-center gap-2 rounded-[8px] bg-[var(--chip)] px-3 ${h} ${T.row}`}>
      <Search16Regular className={`h-4 w-4 shrink-0 ${T.ink2}`} aria-hidden />
      <span className={`${T.ink2} truncate`}>{text}</span>
      {key && <span className={`ml-auto shrink-0 rounded-[6px] px-1.5 ${T.cap} ${T.ink} shadow-[inset_0_0_0_1px_rgb(var(--ink-rgb)/0.2)]`}>Alt Space</span>}
    </span>
  );
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-1.5">
        {field("h-9", "Search")}
        <span className={`${T.cap} ${T.ink2}`}>Apps, files, settings</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full flex-col gap-2">
        {field("h-10", "Apps, files and settings", true)}
        <span className={`${T.label} ${T.ink2} truncate`}>Recent: Budget.xlsx, Display settings</span>
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col gap-2">
      <span className={`flex h-10 w-full items-center gap-2 rounded-[8px] bg-[var(--chip)] px-3 shadow-[inset_0_0_0_1.5px_var(--accent)] ${T.row}`}>
        <Search16Regular className={`h-4 w-4 shrink-0 ${T.ink}`} aria-hidden />
        <span className={T.ink}>bud</span>
      </span>
      <span className="flex flex-col">
        {(
          [
            ["Budget.xlsx", "Documents", true],
            ["Budget 2025.pdf", "Downloads", false],
            ["Budget 2026.numbers", "OneDrive", false],
            ["Bluetooth and devices", "Settings", false],
          ] as const
        ).map(([n, where, on]) => (
          <span key={n} className={`flex h-9 min-w-0 items-center justify-between gap-3 rounded-[8px] px-2.5 ${on ? "bg-[rgb(var(--ink-rgb)/0.1)]" : ""}`}>
            <span className={`${T.row} ${T.ink} truncate ${on ? "font-semibold" : ""}`}>{n}</span>
            <span className={`${T.label} ${T.ink2} shrink-0`}>{where}</span>
          </span>
        ))}
      </span>
      <span className="mt-auto">
        <Cap right="4 of 12">Enter to open, Tab for actions</Cap>
      </span>
    </span>
  );
}

const FRIENDS: [string, string, string, boolean][] = [
  ["mika", "#E8558B", "Playing Ember Road", true],
  ["jo_r", "#4F8BE0", "In a party, 3 of 4", true],
  ["pix", "#F2B45A", "Online", true],
  ["devon", "#4FBF8A", "Playing Tidewalk", true],
  ["sol", "#8B7CF6", "Away, 20 min", false],
];

function Avatar({ c, d, on, letter }: { c: string; d: number; on?: boolean; letter?: string }) {
  return (
    <span className="relative grid shrink-0 place-items-center rounded-full text-[11px] font-bold text-[#101217]" style={{ width: d, height: d, background: c }}>
      {letter}
      {on !== undefined && <span className="absolute -bottom-0.5 -right-0.5 block h-2.5 w-2.5 rounded-full shadow-[0_0_0_2px_rgb(246_243_236)]" style={{ background: on ? OK : "#C98A1E" }} />}
    </span>
  );
}

export function Friends({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        <span className="flex">
          {FRIENDS.slice(0, 4).map(([n, c], i) => (
            <span key={n} className={`rounded-full shadow-[0_0_0_2px_rgb(var(--ink-rgb)/0.1)] ${i ? "-ml-2" : ""}`}>
              <Avatar c={c} d={28} />
            </span>
          ))}
        </span>
        <Val v="4 online" z="s" />
      </span>
    );
  const rows = (n: number, big: boolean) => (
    <span className={`flex w-full flex-col ${big ? "divide-y divide-[var(--ink-4)]" : "gap-1.5"}`}>
      {FRIENDS.slice(0, n).map(([name, c, what, on]) => (
        <span key={name} className={`flex min-w-0 items-center gap-2.5 ${big ? "h-10" : ""}`}>
          <Avatar c={c} d={big ? 28 : 20} on={on} letter={big ? name[0].toUpperCase() : undefined} />
          <span className={`${T.row} ${T.ink} shrink-0 font-semibold`}>{name}</span>
          {big && <span className={`${T.label} ${T.ink2} min-w-0 whitespace-nowrap`}>{what}</span>}
        </span>
      ))}
    </span>
  );
  if (z === "m") return <MSplit left={<Val v="4" s="friends online" z="m" />} right={rows(3, false)} />;
  return <LTop top={<Val v="4 online" s="of 23 friends" z="l" />} foot={rows(4, true)} />;
}

export function Shot({ z }: { z: Z }) {
  const frame = (w: number, h: number) => (
    <span className="relative block shrink-0 rounded-[6px] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_40%,transparent),rgb(var(--ink-rgb)/0.08))]" style={{ width: w, height: h }}>
      {["left-1 top-1 border-l-2 border-t-2", "right-1 top-1 border-r-2 border-t-2", "bottom-1 left-1 border-b-2 border-l-2", "bottom-1 right-1 border-b-2 border-r-2"].map((c) => (
        <span key={c} className={`absolute h-2.5 w-2.5 border-[var(--ink)] ${c}`} />
      ))}
    </span>
  );
  const keys = (
    <span className="flex items-center gap-1">
      {["Win", "Shift", "S"].map((k) => (
        <span key={k} className={`rounded-[6px] px-1.5 ${T.cap} ${T.ink} font-semibold shadow-[inset_0_0_0_1px_rgb(var(--ink-rgb)/0.25)]`}>
          {k}
        </span>
      ))}
    </span>
  );
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        {frame(72, 44)}
        {keys}
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        {frame(96, 64)}
        <span className="flex min-w-0 flex-col gap-2">
          <span className="flex gap-1.5">
            <Chip v="Area" on />
            <Chip v="Window" />
            <Chip v="Full" />
          </span>
          {keys}
        </span>
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex gap-1.5">
          <Chip v="Area" on />
          <Chip v="Window" />
          <Chip v="Full screen" />
        </span>
      }
      mid={
        <span className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className="block h-[80px] rounded-[6px]" style={{ background: `linear-gradient(135deg, color-mix(in srgb, var(--accent) ${50 - i * 10}%, transparent), rgb(var(--ink-rgb) / 0.08))` }} />
          ))}
        </span>
      }
      foot={<Cap right="Pictures, Screenshots">4 today</Cap>}
    />
  );
}

export function LiveTimer({ z }: { z: Z }) {
  const tag = <span className="inline-flex h-5 w-fit items-center rounded-[6px] bg-[#B83A26] px-1.5 text-[11px] font-bold tracking-[0.04em] text-[#FBEDEC]">LIVE</span>;
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-1.5">
        {tag}
        <span className={`${T.d24} ${T.ink}`}>1:12:43</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        <span className="flex flex-col gap-1.5">
          {tag}
          <span className={`${T.label} ${T.ink2}`}>Started 19:02</span>
        </span>
        <span className={`${T.d48} ${T.ink}`}>1:12:43</span>
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex flex-col gap-2">
          {tag}
          <Val v="1:12:43" s="Started 19:02, Ranked night" z="l" />
        </span>
      }
      foot={
        <Stats
          items={[
            ["Viewers", "1,295"],
            ["Peak", "1,410"],
            ["Chat", "84/min"],
          ]}
        />
      }
    />
  );
}

const MSGS: [string, string, string][] = [
  ["mika", "#B06CF0", "that dock though"],
  ["jo_r", "#2E9E6A", "gg"],
  ["pix", "#E8558B", "which wallpaper is that"],
  ["sol", "#C98A1E", "night scene is so calm"],
  ["devon", "#3F7FD8", "how do you switch so fast"],
  ["mika", "#B06CF0", "alt and a number"],
];

export function ChatKind({ z }: { z: Z }) {
  const n = z === "l" ? 6 : z === "s" ? 2 : 3;
  const msgs = (
    <span className={`flex w-full min-w-0 flex-col ${z === "l" ? "min-h-0 flex-1 justify-end gap-2" : "gap-1"}`}>
      {MSGS.slice(0, n).map(([who, c, t], i) => (
        <span key={i} className={z === "s" ? T.label : T.row}>
          <span className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle" style={{ background: c }} />
          <b className={`font-semibold ${T.ink}`}>{who}</b> <span className={T.ink2}>{t}</span>
        </span>
      ))}
    </span>
  );
  if (z !== "l") return msgs;
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      {msgs}
      <span className={`mt-3 flex h-9 shrink-0 items-center justify-between rounded-[8px] bg-[var(--chip)] pl-3 pr-1 ${T.row} ${T.ink2}`}>
        Send a message
        <span className="grid h-7 w-7 place-items-center rounded-[6px] bg-[var(--accent)] text-[var(--accent-ink)]">
          <Send16Filled className="h-4 w-4" aria-hidden />
        </span>
      </span>
    </span>
  );
}

const SCENES: [string, string][] = [
  ["Starting", "linear-gradient(135deg,#F2B45A,#D8452F)"],
  ["Game", "linear-gradient(135deg,#3A3F8F,#101217)"],
  ["Just chatting", "linear-gradient(135deg,#2FD1A8,#1F7A6B)"],
  ["Be right back", "linear-gradient(135deg,#8B7CF6,#3A1E3F)"],
];

export function SceneSwitch({ z }: { z: Z }) {
  const on = 1;
  if (z === "s")
    return (
      <span className="grid w-full grid-cols-2 gap-1.5">
        {SCENES.map(([n], i) => (
          <span key={n} className={`flex h-[30px] min-w-0 items-center justify-center rounded-[8px] px-1.5 ${T.cap} font-semibold ${i === on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `bg-[var(--chip)] ${T.ink}`}`}>
            <span className="whitespace-nowrap">{n === "Be right back" ? "BRB" : n === "Just chatting" ? "Chat" : n}</span>
          </span>
        ))}
      </span>
    );
  const big = z === "l";
  return (
    <span className={`grid w-full gap-2 ${big ? "h-full grid-cols-2" : "grid-cols-4"}`}>
      {SCENES.map(([n, bg], i) => (
        <span key={n} className="flex min-w-0 flex-col gap-1">
          <span className={`relative block w-full flex-1 rounded-[8px] ${big ? "" : "h-12 flex-none"} ${i === on ? "shadow-[0_0_0_2px_var(--accent)]" : ""}`} style={{ background: bg }}>
            {i === on && <span className="absolute left-1.5 top-1.5 rounded-[4px] bg-[#B83A26] px-1 text-[9px] font-bold leading-[14px] text-[#FBEDEC]">ON AIR</span>}
          </span>
          <span className={`${T.label} ${i === on ? `${T.ink} font-semibold` : T.ink2} whitespace-nowrap`}>{big ? n : n === "Be right back" ? "BRB" : n === "Just chatting" ? "Chat" : n}</span>
        </span>
      ))}
    </span>
  );
}

export function Picker({ z }: { z: Z }) {
  const area = (w: number | string, h: number) => (
    <span className="relative block shrink-0 rounded-[8px] bg-[linear-gradient(to_top,#101217,transparent),linear-gradient(to_right,#F6F3EC,#E8558B)]" style={{ width: w, height: h }}>
      <span className="absolute left-[72%] top-[28%] block h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_#F6F3EC,0_0_0_3px_rgb(0_0_0/0.3)]" />
    </span>
  );
  const values = (big: boolean) => (
    <span className="flex min-w-0 flex-col gap-1">
      <span className="flex items-center gap-2">
        <span className={`block shrink-0 rounded-[6px] bg-[#E8558B] ${big ? "h-6 w-6" : "h-4 w-4"}`} />
        <span className={`${T.ink} font-mono ${big ? "text-[18px] leading-[24px]" : "text-[13px] leading-[18px]"}`}>#E8558B</span>
      </span>
      <span className={`${T.label} ${T.ink2} font-mono`}>rgb 232 85 139</span>
      {big && <span className={`${T.label} ${T.ink2} font-mono`}>hsl 338 76% 62%</span>}
    </span>
  );
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-2.5">
        {area(44, 44)}
        <span className="flex min-w-0 flex-col">
          <span className={`${T.ink} font-mono text-[13px] leading-[18px]`}>#E8558B</span>
          <span className={`${T.cap} ${T.ink2}`}>Copied</span>
        </span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        {area(112, 72)}
        {values(false)}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col gap-3">
      {area("100%", 140)}
      <span className="block h-2.5 w-full rounded-full bg-[linear-gradient(90deg,#E84545,#E8C547,#4FBF8A,#2FD1A8,#4F8BE0,#8B7CF6,#E8558B)]" />
      {values(true)}
    </span>
  );
}

const SWATCHES: [string, string][] = [
  ["#1F7A6B", "Pine"],
  ["#9CC72F", "Lime"],
  ["#F2B45A", "Amber"],
  ["#D8452F", "Brick"],
  ["#8B7CF6", "Iris"],
];

export function Swatches({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex h-14 w-full overflow-hidden rounded-[8px]">
        {SWATCHES.map(([c]) => (
          <span key={c} className="block flex-1" style={{ background: c }} />
        ))}
      </span>
    );
  if (z === "m")
    return (
      <span className="grid w-full grid-cols-5 gap-2">
        {SWATCHES.map(([c]) => (
          <span key={c} className="flex min-w-0 flex-col gap-1">
            <span className="block h-11 rounded-[8px]" style={{ background: c }} />
            <span className={`${T.cap} ${T.ink2} whitespace-nowrap`}>{SWATCHES.find((x) => x[0] === c)?.[1]}</span>
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col divide-y divide-[var(--ink-4)]">
      {SWATCHES.map(([c, n]) => (
        <span key={c} className="flex min-h-0 flex-1 items-center gap-3">
          <span className="block h-7 w-12 shrink-0 rounded-[6px]" style={{ background: c }} />
          <span className={`${T.row} ${T.ink} flex-1 font-semibold`}>{n}</span>
          <span className={`${T.label} ${T.ink2} font-mono`}>{c}</span>
        </span>
      ))}
    </span>
  );
}

export function FontKind({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col">
        <span className={`font-display text-[40px] font-medium leading-[44px] tracking-[-0.02em] ${T.ink}`}>Aa</span>
        <span className={`${T.label} ${T.ink2} truncate`}>Funnel Display</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-center gap-4">
        <span className={`font-display text-[56px] font-medium leading-[60px] tracking-[-0.02em] ${T.ink}`}>Aa</span>
        <span className="flex min-w-0 flex-col">
          <span className={`${T.title} ${T.ink}`}>Funnel Display</span>
          <span className={`${T.label} ${T.ink2} truncate`}>Medium, 5 weights installed</span>
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className={`font-display text-[32px] font-medium leading-[36px] tracking-[-0.02em] ${T.ink}`}>Quiet desks make good work.</span>
      <span className={`mt-auto grid grid-cols-3 gap-2 ${T.ink}`}>
        {(
          [
            ["font-light", "Light 300"],
            ["font-normal", "Regular 400"],
            ["font-semibold", "Semibold 600"],
          ] as const
        ).map(([w, n]) => (
          <span key={n} className="flex min-w-0 flex-col gap-0.5 rounded-[8px] bg-[var(--chip)] px-2.5 py-2">
            <span className={`font-display text-[24px] leading-[28px] ${w}`}>Aa</span>
            <span className={`${T.cap} ${T.ink2} truncate`}>{n}</span>
          </span>
        ))}
      </span>
      <span className="mt-3">
        <Cap right="OpenType">Funnel Display</Cap>
      </span>
    </span>
  );
}

function Picture({ big }: { big?: boolean }) {
  return (
    <span className="relative block h-full w-full overflow-hidden rounded-[8px] bg-[linear-gradient(180deg,#F6C9A0,#E8558B_70%,#3A1E3F)]">
      <span className="absolute bottom-0 h-[36%] w-full bg-[#3A1E3F] [clip-path:polygon(0_100%,0_40%,30%_0,55%_60%,80%_20%,100%_70%,100%_100%)]" />
      <span className={`absolute right-[18%] top-[18%] rounded-full bg-[#F9E3C4] opacity-90 ${big ? "h-9 w-9" : "h-4 w-4"}`} />
    </span>
  );
}

export function ImgKind({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="block h-[64px] w-full">
        <Picture />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        <span className="block h-[72px] w-[112px] shrink-0">
          <Picture />
        </span>
        <span className="flex min-w-0 flex-col">
          <span className={`${T.title} ${T.ink} truncate`}>dusk-ref.png</span>
          <span className={`${T.label} ${T.ink2}`}>Pinned, 40% opacity</span>
        </span>
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col gap-2">
      <span className="block min-h-0 w-full flex-1">
        <Picture big />
      </span>
      <Cap right="40%">dusk-ref.png, click-through on</Cap>
    </span>
  );
}

export function Ruler({ z }: { z: Z }) {
  const ticks = (n: number, h: number) => (
    <span className="flex w-full items-start justify-between border-t-[1.5px] border-[rgb(var(--ink-rgb)/0.55)]" style={{ height: h }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="block w-px shrink-0 bg-[rgb(var(--ink-rgb)/0.55)]" style={{ height: i % 5 ? h * 0.35 : h * 0.8 }} />
      ))}
    </span>
  );
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-2">
        {ticks(16, 18)}
        <Val v="1440 px" z="s" />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full flex-col gap-2">
        {ticks(36, 22)}
        <span className="flex items-baseline justify-between">
          <span className={`${T.d24} ${T.ink}`}>1440 × 900</span>
          <span className={`${T.label} ${T.ink2}`}>Window, px</span>
        </span>
      </span>
    );
  return (
    <LTop
      top={<Val v="1440 px" s="Width of the window under the pointer" z="l" />}
      mid={ticks(46, 28)}
      foot={
        <Stats
          items={[
            ["Height", "900 px"],
            ["Ratio", "16:10"],
            ["Scale", "125%"],
          ]}
        />
      }
    />
  );
}

export function Contrast({ z }: { z: Z }) {
  const sample = (d: number) => (
    <span className="grid shrink-0 place-items-center rounded-[8px] bg-[#101217] font-display font-medium text-[#F6F3EC]" style={{ width: d, height: d, fontSize: d * 0.4 }}>
      Aa
    </span>
  );
  if (z === "s")
    return (
      <span className="flex min-w-0 flex-col gap-2">
        <span className="flex items-center gap-2">
          {sample(32)}
          <Val v="7.2:1" z="s" />
        </span>
        <span className={`${T.label} ${T.ink2}`}>Passes AAA</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        {sample(64)}
        <span className="flex min-w-0 flex-col gap-1.5">
          <span className={`${T.d32} ${T.ink}`}>7.2:1</span>
          <span className="flex gap-1.5">
            <Badge c={OK} v="AA" />
            <Badge c={OK} v="AAA" />
          </span>
        </span>
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex items-center gap-4">
          {sample(72)}
          <Val v="7.2:1" s="#F6F3EC on #101217" z="l" />
        </span>
      }
      foot={
        <KV
          d={[
            ["Body text, AA", "Pass"],
            ["Body text, AAA", "Pass"],
            ["Large text", "Pass"],
          ]}
        />
      }
    />
  );
}

function Breath({ d }: { d: number }) {
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <span className="absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--accent)_16%,transparent)]" />
      <span className="absolute inset-[16%] rounded-full bg-[color-mix(in_srgb,var(--accent)_28%,transparent)]" />
      <span className="absolute inset-[32%] rounded-full bg-[var(--accent)]" />
    </span>
  );
}

export function Breathing({ z }: { z: Z }) {
  if (z === "s")
    return (
      <span className="flex min-w-0 items-center gap-3">
        <Breath d={56} />
        <Val v="In" s="4 seconds" z="s" />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full items-center gap-4">
        <Breath d={76} />
        <Val v="Breathe in" s="4 in, 4 hold, 6 out" z="m" />
      </span>
    );
  return (
    <span className="flex h-full w-full flex-col items-center">
      <Breath d={128} />
      <span className={`${T.d24} ${T.ink} mt-3`}>Breathe in</span>
      <span className="mt-auto w-full">
        <Stats
          items={[
            ["Round", "2 of 5"],
            ["Pattern", "4, 4, 6"],
            ["Left", "1 min"],
          ]}
        />
      </span>
    </span>
  );
}

export function Flight({ z }: { z: Z }) {
  const route = (size: string) => (
    <span className={`flex w-full items-center gap-2 ${size} ${T.ink}`}>
      <span>JFK</span>
      <span className="relative mx-1 block h-px flex-1 bg-[rgb(var(--ink-rgb)/0.35)]">
        <span className="absolute left-[60%] top-1/2 block h-2 w-2 -translate-y-1/2 rotate-45 rounded-[1px] bg-[var(--accent)]" />
      </span>
      <span>LHR</span>
    </span>
  );
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-1">
        {route(T.d18)}
        <span className={`${T.label} ${T.ink2}`}>Lands 07:25</span>
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full flex-col gap-2">
        {route(T.d32)}
        <span className={`${T.label} ${T.ink2} ${T.num} flex justify-between`}>
          <span>Departs 19:40</span>
          <span>On time</span>
          <span>Lands 07:25</span>
        </span>
      </span>
    );
  return (
    <LTop
      top={
        <span className="flex flex-col gap-2">
          <span className="flex items-center justify-between">
            <span className={`${T.label} ${T.ink2}`}>KD 114, tonight</span>
            <Badge c={OK} v="On time" />
          </span>
          {route(T.d48)}
          <span className={`${T.label} ${T.ink2} ${T.num} flex justify-between`}>
            <span>New York, 19:40</span>
            <span>London, 07:25</span>
          </span>
        </span>
      }
      foot={
        <Stats
          items={[
            ["Gate", "B32"],
            ["Seat", "24A"],
            ["Boards", "19:05"],
          ]}
        />
      }
    />
  );
}

