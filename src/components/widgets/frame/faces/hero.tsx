"use client";

/**
 * The Hero set on the WidgetFrame (round 16, faces A): Figma Widgets page, section
 * Hero set (238:4), "X - variants" frames, Size S, M, L in Clear Light and Dark.
 * Clipboard history and Quick note are in ./utilities.tsx. The rest of the set
 * lives here whatever its catalogue category: Clock (Time), Weather (Weather), Now
 * playing (Music), Focus timer (Productivity), Calendar - Today (Calendar), CPU and
 * Battery (System), GitHub streak and Claude Code usage (Builders), Crypto
 * watchlist (Trading).
 *
 * Also the small pieces of art the A faces share (./builders, ./time, ./weather):
 * brand marks as header icons, the clock dial, the contribution grid, a liquid
 * battery, a two-tone trend line, tracks with marks, segment rows and event bars.
 * Art sizes itself; spacing comes from the frame only.
 *
 * Where a Figma variant breaks the strict spec, the spec wins and the face keeps
 * Figma's content; each case is noted at the face. Common ones: the frame always
 * draws a header (icon and title), so variants Figma draws without one (Clock S,
 * Now playing S and M, Calendar S and M, GitHub streak S, Crypto S) get one made
 * from the content they already show; header to body is 12 on S and M and 16 on
 * L, so a few lists lose a row to a "1 more" caption or a column shrinks.
 * Sample moment: Sat 5 Dec 2026, 21:27, New York.
 */

import {
  ArrowTrending16Regular,
  Battery1016Regular,
  CalendarLtr16Regular,
  Clock16Regular,
  ClockAlarm16Regular,
  Desktop16Regular,
  DeveloperBoard16Regular,
  Drop16Regular,
  Flash16Regular,
  Location16Regular,
  Next16Filled,
  Pause16Filled,
  Pause20Filled,
  Previous16Filled,
  Speaker216Regular,
  TargetArrow16Regular,
  Temperature16Regular,
  Trophy16Regular,
  Video16Regular,
  WeatherCloudy20Regular,
  WeatherDrizzle20Regular,
  WeatherPartlyCloudyDay20Regular,
  WeatherPartlyCloudyNight20Regular,
  WeatherRainShowersDay20Regular,
  WeatherSunny16Regular,
} from "@fluentui/react-icons";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { Area, Bars, Button, Chip, IconButton, Meter, Ring, Segmented, Tile, Toggle, Well, toneColor } from "../parts";
import { ClockHero, Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type Gap, type Tone, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

/* ====================================================================== */
/* Shared art for the A faces                                              */
/* ====================================================================== */

/** A service's logo as a header icon (and inline): 16 px by default, 20 or 28 for a coin or a row lead. */
export function brand(b: Brand, px: 16 | 20 | 28 = 16): ComponentType<{ className?: string }> {
  const cls = px === 28 ? "h-7 w-7" : px === 20 ? "h-5 w-5" : "h-4 w-4";
  const I = () => <BrandLogo brand={b} className={`${cls} wf-logo`} />;
  I.displayName = `Logo(${b})`;
  return I;
}

/** A Fluent glyph inline at 16 px in secondary ink, or in a tone (a status icon in a row). */
export function Glyph({ icon: I, tone }: { icon: ComponentType<{ className?: string; style?: CSSProperties }>; tone?: Tone }) {
  return <I className="wf-check" style={tone ? { color: toneColor(tone) } : undefined} />;
}

/** A 20 px weather glyph in primary ink (forecast columns). */
export function Wx({ icon: I }: { icon: ComponentType<{ className?: string; style?: CSSProperties }> }) {
  return <I className="wf-check" style={{ width: 20, height: 20, color: "var(--wf-ink)" }} />;
}

/** "Running": a small open ring (Figma's spinner glyph), static. */
export function Spinner({ tone = "warn" }: { tone?: Tone }) {
  return <Ring p={0.3} d={14} stroke={2} tone={tone} />;
}

/** A row of n rounded segments, `on` of them lit (Codex S, Netlify steps, Docker S, Pollen). `tones` colours each one. */
export function Segs({ n, on, h = 6, w, tones }: { n: number; on: number; h?: number; w?: number; tones?: (i: number) => string | undefined }) {
  return (
    <span className="wf-row" style={{ gap: 4, width: w ?? "100%", flexShrink: 0 }} aria-hidden>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} style={{ flex: "1 1 0", height: h, borderRadius: 999, background: tones?.(i) ?? (i < on ? "var(--wf-mark)" : "var(--wf-track)") }} />
      ))}
    </span>
  );
}

/** A 3 px bar beside an event or a ticket, full height of its row. */
export function EventBar({ color = "var(--wf-mark)" }: { color?: string }) {
  return <span style={{ width: 3, alignSelf: "stretch", flexShrink: 0, borderRadius: 999, background: color }} aria-hidden />;
}

/**
 * A track with parts: coloured segments (from, to, colour), thin marks (at, colour)
 * and dots (at, colour, diameter). `h` is the track, `box` the art's height, so
 * marks and dots that stand above the track stay inside it.
 */
export function Track({
  h,
  box = h,
  segs = [],
  marks = [],
  dots = [],
}: {
  h: number;
  box?: number;
  segs?: [number, number, string][];
  marks?: [number, string][];
  dots?: [number, string, number][];
}) {
  return (
    <span style={{ position: "relative", display: "block", width: "100%", height: box, flexShrink: 0 }} aria-hidden>
      <span style={{ position: "absolute", left: 0, right: 0, top: (box - h) / 2, height: h, borderRadius: 999, background: "var(--wf-track)", overflow: "hidden" }}>
        {segs.map(([a, b, c], i) => (
          <span key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `${a * 100}%`, width: `${(b - a) * 100}%`, background: c, borderRadius: 999 }} />
        ))}
      </span>
      {marks.map(([at, c], i) => (
        <span key={i} style={{ position: "absolute", top: 0, bottom: 0, left: `calc((100% - 3px) * ${at})`, width: 3, borderRadius: 999, background: c }} />
      ))}
      {dots.map(([at, c, d], i) => (
        <span key={i} style={{ position: "absolute", top: (box - d) / 2, left: `calc((100% - ${d}px) * ${at})`, width: d, height: d, borderRadius: 999, background: c }} />
      ))}
    </span>
  );
}

/** A low-to-high range on a track (forecast rows): the accent from `a` to `b`. */
export const Range = ({ a, b, h = 6 }: { a: number; b: number; h?: number }) => <Track h={h} segs={[[a, b, "var(--wf-mark)"]]} />;

/** A trend line in a tone (green up, red down), 56 x 22 by default. */
export function Trend({ pts, w = 56, h = 22, tone = "up" }: { pts: number[]; w?: number; h?: number; tone?: Tone }) {
  const d = pts.map((y, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 100).toFixed(2)},${(30 - y * 28 - 1).toFixed(2)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox="0 0 100 30" preserveAspectRatio="none" className="wf-spark" aria-hidden>
      <path d={d} fill="none" stroke={toneColor(tone)} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/**
 * A clock dial (Analog clock, World clock): a face with 60 ticks (12 when `mini`),
 * hour and minute hands in ink, the second hand in the accent. `night` greys the
 * face (World clock M). Static: the sample moment.
 */
export function Dial({ d, h = 21, m = 27, s = 40, mini, night }: { d: number; h?: number; m?: number; s?: number; mini?: boolean; night?: boolean }) {
  const at = (deg: number, r: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    return [50 + r * Math.cos(a), 50 + r * Math.sin(a)].map((n) => n.toFixed(2));
  };
  const hand = (deg: number, len: number, back: number) => {
    const [x1, y1] = at(deg + 180, back);
    const [x2, y2] = at(deg, len);
    return { x1, y1, x2, y2 };
  };
  const ticks = Array.from({ length: mini ? 12 : 60 }, (_, i) => {
    const deg = (i * 360) / (mini ? 12 : 60);
    const major = mini || i % 5 === 0;
    const [x1, y1] = at(deg, 45);
    const [x2, y2] = at(deg, major ? (mini ? 39 : 37) : 41.5);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={major ? "var(--wf-ink)" : "var(--wf-ink-3)"} strokeWidth={major ? 2.2 : 1} strokeLinecap="round" />;
  });
  return (
    <svg width={d} height={d} viewBox="0 0 100 100" style={{ display: "block", flexShrink: 0 }} aria-hidden>
      <circle cx="50" cy="50" r="49.25" fill={night ? "var(--wf-well-strong)" : "var(--wf-selected)"} stroke="var(--wf-line)" strokeWidth="1.5" />
      {ticks}
      <line {...hand(((h % 12) + m / 60) * 30, 25, 4)} stroke="var(--wf-ink)" strokeWidth={mini ? 5 : 4} strokeLinecap="round" />
      <line {...hand((m + s / 60) * 6, 37, 4)} stroke="var(--wf-ink)" strokeWidth={mini ? 3.5 : 3} strokeLinecap="round" />
      {!mini && <line {...hand(s * 6, 40, 10)} stroke="var(--wf-mark)" strokeWidth="1.4" strokeLinecap="round" />}
      <circle cx="50" cy="50" r={mini ? 3 : 3.2} fill={mini ? "var(--wf-ink)" : "var(--wf-mark)"} />
    </svg>
  );
}

/**
 * A contribution grid (GitHub streak, LeetCode): `cols` weeks of `rows` days, a
 * seeded made-up history, the last cell today. `palette` holds the empty colour
 * and four levels.
 */
export function Contrib({ cols, rows = 7, cell, gap, palette, seed = 3 }: { cols: number; rows?: number; cell: number; gap: number; palette: string[]; seed?: number }) {
  const cells: ReactNode[] = [];
  for (let c = 0; c < cols; c++)
    for (let r = 0; r < rows; r++) {
      const v = (c * 7 + r * 13 + c * r * seed + seed) % 11;
      const recent = c > cols - 4 ? 1 : 0;
      const lvl = v < 2 ? 0 : Math.min(4, Math.floor(v / 2.6) + recent);
      cells.push(<span key={`${c}-${r}`} style={{ borderRadius: cell >= 12 ? 3 : 2, background: palette[c === cols - 1 && r === rows - 1 ? 4 : lvl] }} />);
    }
  return (
    <span
      style={{ display: "grid", gridTemplateRows: `repeat(${rows}, ${cell}px)`, gridAutoColumns: cell, gridAutoFlow: "column", gap, flexShrink: 0, width: "fit-content" }}
      aria-hidden
    >
      {cells}
    </span>
  );
}

/** GitHub's contribution greens (a brand tint the owner asked for, round 8). */
export const GITHUB_GREENS = ["var(--wf-well-strong)", "#9be9a8", "#40c463", "#30a14e", "#216e39"];

/** A battery as liquid: the accent fills `p` of a rounded tank, with a soft wave on top. */
export function Liquid({ p, w }: { p: number; w: number }) {
  const y = 100 - p * 100;
  return (
    <span style={{ position: "relative", width: w, alignSelf: "stretch", flexShrink: 0, borderRadius: 12, overflow: "hidden", background: "var(--wf-well-strong)" }} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <path d={`M0 ${y + 2} Q 25 ${y - 3} 50 ${y + 2} T 100 ${y + 2} V100 H0 Z`} fill="var(--wf-mark)" opacity="0.55" />
      </svg>
    </span>
  );
}

/** A vertical meter (CPU per core): the accent rises from the bottom of a w x h track. */
export function VMeter({ p, w = 10, h = 36 }: { p: number; w?: number; h?: number }) {
  return (
    <span style={{ position: "relative", width: w, height: h, flexShrink: 0, borderRadius: 999, overflow: "hidden", background: "var(--wf-track)" }} aria-hidden>
      <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${p * 100}%`, borderRadius: 999, background: "var(--wf-mark)" }} />
    </span>
  );
}

/** Two stats in a well: a label over a Display/S figure (Week 49, Commits 1,284). */
export function StatWell({ k, v, pad = 12 }: { k: ReactNode; v: ReactNode; pad?: Gap }) {
  return (
    <Well pad={12} padY={pad} gap={4} grow>
      <Text>{k}</Text>
      <Small>{v}</Small>
    </Well>
  );
}

/** Three stat wells in a row. */
export function StatWells({ items, pad }: { items: [ReactNode, ReactNode][]; pad?: Gap }) {
  return (
    <Row gap={8}>
      {items.map(([k, v], i) => (
        <StatWell key={i} k={k} v={v} pad={pad} />
      ))}
    </Row>
  );
}

/** A label on the left and a Title value on the right. */
export function KV({ k, v, kTone = "secondary", caption }: { k: ReactNode; v: ReactNode; kTone?: Tone; caption?: boolean }) {
  return (
    <Row between>
      <Text kind={caption ? "caption" : "label"} tone={kTone}>
        {k}
      </Text>
      <Text kind={caption ? "caption" : "title"} tone="primary">
        {v}
      </Text>
    </Row>
  );
}

/** A label, a meter and a value on one 16 px row (limits, usage, day progress). */
export function MeterRow({ k, p, v, lead, kw = 108, vw, tone = "accent", h = 6 }: { k: ReactNode; p: number; v: ReactNode; lead?: ReactNode; kw?: number; vw?: number; tone?: Tone; h?: 4 | 6 }) {
  return (
    <Row gap={8}>
      <Row gap={8} style={{ width: kw, flexShrink: 0 }}>
        {lead}
        <Text truncate>{k}</Text>
      </Row>
      <Grow>
        <Meter p={p} h={h} tone={tone} />
      </Grow>
      <span style={{ width: vw, flexShrink: 0, textAlign: "right" }}>
        <Text tone="primary">{v}</Text>
      </span>
    </Row>
  );
}

/** Captions spread under a chart (Row between). `grow` when it sits alone in a footer. */
export function Axis({ items, grow }: { items: string[]; grow?: boolean }) {
  return (
    <Row between grow={grow}>
      {items.map((t, i) => (
        <Text key={i} kind="caption">
          {t}
        </Text>
      ))}
    </Row>
  );
}

/** A footer line: a 16 px glyph and a caption. */
export function Note({ icon, children, kind = "caption", wrap }: { icon?: ComponentType<{ className?: string; style?: CSSProperties }>; children: ReactNode; kind?: "caption" | "label"; wrap?: boolean }) {
  return (
    <Row gap={4} align={wrap ? "start" : "center"}>
      {icon && <Glyph icon={icon} />}
      <Text kind={kind} truncate={!wrap} wrap={wrap}>
        {children}
      </Text>
    </Row>
  );
}

/* ====================================================================== */
/* Clock (61:350)                                                          */
/* ====================================================================== */
// Clock exception: Display/Hero 64 on M and L. S keeps the size's value hero (36): 64
// "21:27" is wider than the 132 px S body (Figma draws 48, off the S scale).

function Daylight({ box }: { box: number }) {
  return (
    <Track
      h={box === 18 ? 10 : 6}
      box={box}
      segs={[
        [0, 0.51, "var(--wf-mark)"],
        [0.51, 0.78, "var(--wf-well-strong)"],
      ]}
      marks={[
        [0.51, "var(--wf-ink-2)"],
        [0.85, "var(--wf-ink)"],
      ]}
    />
  );
}

function Clock({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<Clock16Regular />} title="Sat 5 Dec" footer={<Note icon={ClockAlarm16Regular} wrap>Alarm 07:00 tomorrow</Note>}>
        <Stack gap={4}>
          <Hero>21:27</Hero>
          <Text>New York</Text>
        </Stack>
      </WidgetFrame>
    );
  const chip = <Chip icon={<ClockAlarm16Regular />}>Alarm 07:00</Chip>;
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={<Clock16Regular />}
        title="Saturday 5 December"
        chip={chip}
        exception="clock"
        footer={
          <Stack gap={4} grow>
            <Daylight box={12} />
            <Axis items={["Sunrise 07:05, sunset 16:29", "4h 58m since sunset"]} />
          </Stack>
        }
      >
        <Row gap={8} align="end">
          <ClockHero>21:27</ClockHero>
          <Text>New York</Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<Clock16Regular />} title="Saturday 5 December" chip={chip} exception="clock">
      <Row gap={8} align="end">
        <ClockHero>21:27</ClockHero>
        <Text>New York</Text>
      </Row>
      <Well pad={12} gap={12}>
        <Row between>
          <Text kind="title" tone="primary">
            Daylight
          </Text>
          <Text>9h 24m</Text>
        </Row>
        <Daylight box={18} />
        <Row between>
          <Text>Sunrise 07:05, sunset 16:29</Text>
          <Text>4h 58m since sunset</Text>
        </Row>
      </Well>
      <StatWells
        items={[
          ["Week", "49"],
          ["Day", "339"],
          ["Zone", "EST"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Weather (62:894)                                                        */
/* ====================================================================== */

const NIGHT = WeatherPartlyCloudyNight20Regular;
const HOURS: [string, ComponentType<{ className?: string; style?: CSSProperties }>, string][] = [
  ["Now", NIGHT, "64°"],
  ["22:00", NIGHT, "62°"],
  ["23:00", NIGHT, "60°"],
  ["00:00", NIGHT, "59°"],
  ["01:00", NIGHT, "57°"],
  ["02:00", WeatherDrizzle20Regular, "56°"],
];

function HourCols({ hours, gap }: { hours: typeof HOURS; gap: Gap }) {
  return (
    <>
      {hours.map(([t, I, v]) => (
        <Stack key={t} gap={gap} align="center" grow>
          <Text kind="caption">{t}</Text>
          <Wx icon={I} />
          <Text kind="title" tone="primary">
            {v}
          </Text>
        </Stack>
      ))}
    </>
  );
}

function Weather({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<WeatherPartlyCloudyNight20Regular />} title="New York">
        <Stack gap={4}>
          <Hero>64°</Hero>
          <Text>Partly cloudy</Text>
          <Text>H 68°  L 55°</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<Location16Regular />} title="New York">
        <Row gap={12} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 84 }}>
            <Hero>64°</Hero>
            <Text>Partly cloudy</Text>
          </Stack>
          <Well row pad={8} gap={0} grow>
            <HourCols hours={HOURS.slice(1, 5)} gap={8} />
          </Well>
        </Row>
      </WidgetFrame>
    );
  const days: [string, ComponentType<{ className?: string; style?: CSSProperties }>, string, number, number, string][] = [
    ["Sun", WeatherPartlyCloudyDay20Regular, "52°", 0.35, 0.8, "66°"],
    ["Mon", WeatherCloudy20Regular, "49°", 0.25, 0.6, "58°"],
    ["Tue", WeatherRainShowersDay20Regular, "45°", 0.1, 0.48, "54°"],
  ];
  return (
    <WidgetFrame size="L" icon={<Location16Regular />} title="New York" footer={<Note icon={Drop16Regular}>Drizzle 02:00 to 04:00, 60% at 03:00</Note>}>
      <Row between align="start">
        <Stack gap={4}>
          <Hero>64°</Hero>
          <Text>Partly cloudy</Text>
        </Stack>
        <Stack gap={4}>
          <Note icon={Temperature16Regular} kind="label">
            Feels 61°
          </Note>
          <Note icon={WeatherSunny16Regular} kind="label">
            H 68°  L 55°
          </Note>
          <Note icon={Drop16Regular} kind="label">
            Rain 20%
          </Note>
        </Stack>
      </Row>
      <Well row pad={8} gap={0}>
        <HourCols hours={HOURS} gap={4} />
      </Well>
      <Stack gap={4}>
        {days.map(([d, I, lo, a, b, hi]) => (
          <Row key={d} gap={8}>
            <span style={{ width: 32 }}>
              <Text kind="title" tone="primary">
                {d}
              </Text>
            </span>
            <Wx icon={I} />
            <Text>{lo}</Text>
            <Grow>
              <Range a={a} b={b} />
            </Grow>
            <Text>{hi}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Now playing (62:1545)                                                   */
/* ====================================================================== */
// Figma draws S and M without a header: the frame's header carries the Spotify mark.
// M: the 1:11 and 3:34 times sit beside the progress bar so the body fits under the
// 12 px header gap. Album art is a drawn stand-in (no real cover art).

export function AlbumArt({ d }: { d: number }) {
  return (
    <span
      className="wf-thumb"
      style={{
        width: d,
        height: d,
        borderRadius: d >= 88 ? 12 : 8,
        background: "radial-gradient(circle at 72% 28%, #f7e3c4 0 16%, rgb(247 227 196 / 0) 34%), linear-gradient(180deg, #b9dccd 0%, #9cc9b8 52%, #2f6b5e 53%, #3f7d6f 100%)",
      }}
      aria-hidden
    />
  );
}

const Spotify = brand("Spotify");

function Controls({ big }: { big?: boolean }) {
  return (
    <Row gap={big ? 12 : 8}>
      <IconButton>
        <Previous16Filled />
      </IconButton>
      <IconButton size={40} accent>
        <Pause20Filled />
      </IconButton>
      <IconButton>
        <Next16Filled />
      </IconButton>
    </Row>
  );
}

function NowPlaying({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<Spotify />} title="Spotify" footer={<Meter p={0.33} h={4} />}>
        <Row between>
          <AlbumArt d={32} />
          <IconButton accent>
            <Pause16Filled />
          </IconButton>
        </Row>
        <Stack gap={0}>
          <Text kind="title" tone="primary" truncate>
            Low Tide Study
          </Text>
          <Text>Mara Ilse</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<Spotify />} title="Now playing">
        <Row gap={16} align="start">
          <AlbumArt d={88} />
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Small>Low Tide Study</Small>
              <Text>Mara Ilse</Text>
            </Stack>
            <Row gap={8}>
              <Text kind="caption">1:11</Text>
              <Grow>
                <Meter p={0.33} h={4} />
              </Grow>
              <Text kind="caption">3:34</Text>
            </Row>
            <Controls />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<Spotify />} title="Now playing">
      <AlbumArt d={120} />
      <Stack gap={4}>
        <Small>Low Tide Study</Small>
        <Text>Mara Ilse</Text>
      </Stack>
      <Stack gap={4}>
        <Meter p={0.33} h={4} />
        <Axis items={["1:11", "3:34"]} />
      </Stack>
      <Row between>
        <Glyph icon={Speaker216Regular} />
        <Controls big />
        <Well row pad={8} padY={8} gap={8} radius={12}>
          <AlbumArt d={28} />
          <Stack gap={0}>
            <Text kind="caption">Up next</Text>
            <Text tone="primary">Overpass</Text>
          </Stack>
        </Well>
      </Row>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Focus timer (63:945)                                                    */
/* ====================================================================== */
// Figma sets the ring value at Display/S 18; the spec's ring style is 26 on S and M, 36 on L.

function Rounds() {
  return (
    <Row gap={4}>
      {[8, 20, 8, 8].map((w, i) => (
        <span key={i} style={{ width: w, height: 8, borderRadius: 999, background: i < 2 ? "var(--wf-mark)" : "var(--wf-track)" }} aria-hidden />
      ))}
    </Row>
  );
}

function FocusTimer({ size }: V) {
  const icon = <TargetArrow16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Focus">
        <Stack align="center">
          <Ring p={0.26} d={96} stroke={6}>
            <RingValue>18:24</RingValue>
            <Text kind="caption">of 25 min</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Focus">
        <Row gap={16}>
          <Ring p={0.26} d={96} stroke={6}>
            <RingValue>18:24</RingValue>
            <Text kind="caption">of 25 min</Text>
          </Ring>
          <Stack gap={8}>
            <Stack gap={4}>
              <Small>Round 2 of 4</Small>
              <Text>Break at 21:45</Text>
            </Stack>
            <Rounds />
            <Row gap={8}>
              <Button icon={<Pause16Filled />}>Pause</Button>
              <IconButton>
                <Next16Filled />
              </IconButton>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Focus">
      <Row between>
        <Segmented items={["Focus", "Break"]} />
        <Rounds />
      </Row>
      <Stack align="center">
        <Ring p={0.26} d={144} stroke={10}>
          <RingValue>18:24</RingValue>
          <Text>of 25 min</Text>
        </Ring>
      </Stack>
      <Row between>
        <Stack gap={0}>
          <Text>Today</Text>
          <Text kind="title" tone="primary">
            1h 15m
          </Text>
        </Stack>
        <Row gap={8}>
          <IconButton>
            <Next16Filled />
          </IconButton>
          <Button accent icon={<Pause16Filled />}>
            Pause
          </Button>
        </Row>
      </Row>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Calendar - Today (63:1593)                                              */
/* ====================================================================== */
// S and M get a header (Figma has none). M: the past event (Gym) drops out and the
// time is a caption, so the list fits under the 12 px header gap. L: Figma's hour
// grid becomes one row per event, the time on the left (the now pill on the call).

type Ev = { t: string; time: string; when: string; now?: boolean; past?: boolean };
const EVENTS: Ev[] = [
  { t: "Gym", time: "19:00 to 20:00", when: "19:00", past: true },
  { t: "Call with Alex Morgan", time: "21:00 to 22:00", when: "21:27", now: true },
  { t: "Write release notes", time: "22:15 to 23:00", when: "22:15" },
];

function NowPill({ children }: { children: ReactNode }) {
  return (
    <Tile h={16} w={40} radius={8} accent grow={false}>
      <span className="wf-caption">{children}</span>
    </Tile>
  );
}

function CalendarToday({ size }: V) {
  const icon = <CalendarLtr16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Saturday">
        <Hero>5</Hero>
        <Row gap={8} align="stretch">
          <EventBar />
          <Stack gap={0}>
            <Text kind="title" tone="primary" wrap>
              Call with Alex Morgan
            </Text>
            <Text>Now, until 22:00</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Today">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 64 }}>
            <Text tone="accent">SAT</Text>
            <Hero>5</Hero>
            <Text>December</Text>
          </Stack>
          <Stack gap={4} grow>
            {EVENTS.filter((e) => !e.past).map((e) => (
              <Row key={e.t} gap={8} align="stretch">
                <EventBar color={e.past ? "var(--wf-track)" : undefined} />
                <Stack gap={0} grow>
                  <Text kind="title" tone="primary" truncate>
                    {e.t}
                  </Text>
                  <Text kind="caption">{e.time}</Text>
                </Stack>
                {e.now && (
                  <Row>
                    <Chip tone="accent">Now</Chip>
                  </Row>
                )}
              </Row>
            ))}
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Saturday 5 December" chip={<Chip icon={<CalendarLtr16Regular />}>3 events</Chip>}>
      <Stack gap={8}>
        {EVENTS.map((e) => (
          <Row key={e.t} gap={8}>
            <span style={{ width: 40, flexShrink: 0 }}>{e.now ? <NowPill>{e.when}</NowPill> : <Text kind="caption">{e.when}</Text>}</span>
            <Well row pad={12} padY={8} gap={8} radius={8} grow style={e.now ? { background: "var(--wf-soft)" } : undefined}>
              <EventBar color={e.past ? "var(--wf-track)" : undefined} />
              <Stack gap={0} grow>
                <Text kind="title" tone="primary" truncate>
                  {e.t}
                </Text>
                <Text>{e.time}</Text>
              </Stack>
              {e.now && (
                <Button accent icon={<Video16Regular />}>
                  Join
                </Button>
              )}
            </Well>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* CPU (64:1359)                                                           */
/* ====================================================================== */

const LOAD = [0.3, 0.42, 0.28, 0.5, 0.38, 0.62, 0.44, 0.36, 0.55, 0.4, 0.48, 0.33, 0.46];
const CORES = [0.42, 0.17, 0.3, 0.66, 0.22, 0.11, 0.28, 0.19];

function CpuRow({ k, v, p }: { k: string; v: string; p: number }) {
  return (
    <Stack gap={4}>
      <KV k={k} v={v} />
      <Meter p={p} h={4} />
    </Stack>
  );
}

function Cpu({ size }: V) {
  const icon = <DeveloperBoard16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="CPU" chip={<Text>3.6 GHz</Text>} footer={<Area pts={LOAD} h={36} />}>
        <Hero>24%</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="CPU">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} style={{ width: 136 }}>
            <Hero>24%</Hero>
            <Area pts={LOAD} />
          </Stack>
          <Stack gap={8} grow>
            <CpuRow k="Memory" v="9.8 of 16 GB" p={0.61} />
            <CpuRow k="GPU" v="33%" p={0.33} />
            <CpuRow k="CPU temp" v="52°C" p={0.52} />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="CPU" chip={<Text>8 cores, 3.6 GHz</Text>} footer={<Grow><CpuRow k="GPU" v="33%" p={0.33} /></Grow>}>
      <Row between>
        <Hero>24%</Hero>
        <Chip>52°C</Chip>
      </Row>
      <Area pts={LOAD} h={52} />
      <Stack gap={4}>
        <Row between>
          <Text>Per core</Text>
          <Text>Peak 66%, core 4</Text>
        </Row>
        <Row>
          {CORES.map((p, i) => (
            <Stack key={i} gap={4} align="center" grow>
              <VMeter p={p} />
              <Text kind="caption">{i + 1}</Text>
            </Stack>
          ))}
        </Row>
      </Stack>
      <CpuRow k="Memory" v="9.8 of 16 GB" p={0.61} />
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Battery (64:1846)                                                       */
/* ====================================================================== */
// L: Figma says "4h 10m left" where S and M say 5h 10m; the face keeps one reading.

const CHARGE = [0.62, 0.52, 0.42, 0.33, 0.25, 0.2, 0.18, 0.4, 0.72, 0.86, 0.88, 0.86, 0.84, 0.83, 0.82];

function Battery({ size }: V) {
  const icon = <Flash16Regular />;
  const chip = <Chip icon={<Battery1016Regular />}>On battery</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Battery">
        <Row gap={12} align="stretch" grow>
          <Stack gap={4} grow>
            <Hero>82%</Hero>
            <Text>5h 10m left</Text>
          </Stack>
          <Liquid p={0.82} w={36} />
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Battery" chip={chip}>
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} grow>
            <Hero>82%</Hero>
            <Stack gap={0}>
              <Text kind="title" tone="primary">
                5h 10m left
              </Text>
              <Text>Balanced</Text>
            </Stack>
          </Stack>
          <Liquid p={0.82} w={112} />
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Battery" chip={chip}>
      <Row between>
        <Hero>82%</Hero>
        <Stack gap={0} align="end">
          <Text kind="title" tone="primary">
            5h 10m left
          </Text>
          <Text>Unplugged at 17:05</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        <Area pts={CHARGE} h={64} />
        <Axis items={["00:00", "06:00", "12:00", "18:00", "Now"]} />
      </Stack>
      <Well pad={12} gap={8}>
        <Row between>
          <Text kind="title" tone="primary">
            Battery saver
          </Text>
          <Toggle on={false} />
        </Row>
        <Row between>
          <Text>Health</Text>
          <Text>91%, 214 cycles</Text>
        </Row>
      </Well>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* GitHub streak (65:3876)                                                 */
/* ====================================================================== */
// S gets a header (Figma puts the mark beside the number). L: the header title is
// Text/Label like every header (Figma sets the account name in Title 14).

const GitHub = brand("GitHub");

function GitHubStreak({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<GitHub />} title="Streak">
        <Hero unit="day streak" unitKind="label">
          23
        </Hero>
        <Contrib cols={8} rows={4} cell={12} gap={4} palette={GITHUB_GREENS} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<GitHub />} title="Streak">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} justify="end" style={{ width: 104 }}>
            <Stack gap={4}>
              <Hero>23</Hero>
              <Text>day streak</Text>
            </Stack>
            <Chip icon={<Trophy16Regular />}>Best 41 days</Chip>
          </Stack>
          <Stack gap={4} grow>
            <Axis items={["Aug", "Sep", "Oct", "Nov", "Dec"]} />
            <Contrib cols={16} cell={8} gap={3} palette={GITHUB_GREENS} />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<GitHub />}
      title="mara-builds"
      chip={<Chip icon={<CalendarLtr16Regular />}>Last 24 weeks</Chip>}
      footer={
        <Row between grow>
          <Text kind="caption">Contributions</Text>
          <Row gap={4}>
            <Text kind="caption">Less</Text>
            {GITHUB_GREENS.map((c) => (
              <span key={c} style={{ width: 10, height: 10, borderRadius: 3, background: c }} aria-hidden />
            ))}
            <Text kind="caption">More</Text>
          </Row>
        </Row>
      }
    >
      <StatWells
        items={[
          ["Streak", "23 days"],
          ["Best", "41 days"],
          ["Commits", "1,284"],
        ]}
      />
      <Stack gap={4}>
        <Axis items={["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]} />
        <Contrib cols={24} cell={10} gap={3} palette={GITHUB_GREENS} />
      </Stack>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Claude Code usage (65:4578)                                             */
/* ====================================================================== */
// S: Figma's caption under the ring is cut by the tile; it moves to the footer.

const Claude = brand("Claude Code");

function Block({ k, v, p, note, well }: { k: string; v: string; p: number; note: string; well?: boolean }) {
  const inner = (
    <>
      <Row between>
        <Text kind={well ? "label" : "title"} tone={well ? "secondary" : "primary"}>
          {k}
        </Text>
        <Text kind="title" tone="primary">
          {v}
        </Text>
      </Row>
      <Meter p={p} />
      <Text kind="caption">{note}</Text>
    </>
  );
  return well ? (
    <Well pad={12} gap={4} grow>
      {inner}
    </Well>
  ) : (
    <Stack gap={4}>{inner}</Stack>
  );
}

function ClaudeCode({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<Claude />} title="Claude Code" footer={<Text>Resets 23:19</Text>}>
        <Ring p={0.62} d={72} stroke={6}>
          <RingValue>62%</RingValue>
        </Ring>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<Claude />} title="Claude Code">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 104 }}>
            <Hero>1.4M</Hero>
            <Text>tokens today</Text>
          </Stack>
          <Stack gap={8} grow>
            <Block k="5-hour block" v="62%" p={0.62} note="Resets 23:19" />
            <Block k="This week" v="38%" p={0.38} note="Resets Mon 09:00" />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<Claude />} title="Claude Code" chip={<Chip icon={<Desktop16Regular />}>This PC</Chip>}>
      <Hero unit="tokens today" unitKind="label">
        1.4M
      </Hero>
      <Row gap={8}>
        <Block well k="5-hour block" v="62%" p={0.62} note="Resets 23:19" />
        <Block well k="This week" v="38%" p={0.38} note="Resets Mon" />
      </Row>
      <Bars v={[35, 52, 26, 61, 45, 19, 40].map((x) => x / 61)} h={64} labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} gap={8} />
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* Crypto watchlist (66:1698)                                              */
/* ====================================================================== */
// S gets a "Watchlist" header (Figma puts the coin mark and the chip on the first row);
// the change chip moves beside "Bitcoin", where the S header has no room for it.

const BTC = [0.1, 0.18, 0.06, 0.22, 0.4, 0.36, 0.58, 0.7, 0.64, 0.86, 0.74, 0.92];
const UP = [0.2, 0.32, 0.26, 0.5, 0.44, 0.62, 0.58, 0.8];
const DOWN = [0.8, 0.62, 0.7, 0.48, 0.56, 0.38, 0.42, 0.24];

const Btc = brand("Bitcoin");
const BtcBig = brand("Bitcoin", 28);

function Coin({ b, name, sym, price, ch, down }: { b: "Bitcoin" | "Ethereum" | "Solana"; name: string; sym: string; price: string; ch: string; down?: boolean }) {
  return (
    <Row gap={12}>
      <BrandLogo brand={b} className="h-7 w-7 wf-logo" />
      <Stack gap={0} grow>
        <Text kind="title" tone="primary">
          {name}
        </Text>
        <Text kind="caption">{sym}</Text>
      </Stack>
      <Trend pts={down ? DOWN : UP} tone={down ? "down" : "up"} />
      <Stack gap={0} align="end" style={{ width: 84 }}>
        <Text kind="title" tone="primary">
          {price}
        </Text>
        <Chip tone={down ? "down" : "up"}>{ch}</Chip>
      </Stack>
    </Row>
  );
}

function Crypto({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<Btc />} title="Watchlist" footer={<Area pts={BTC} h={28} />}>
        <Stack gap={4}>
          <Hero>$97,420</Hero>
          <Row gap={8}>
            <Text>Bitcoin</Text>
            <Chip tone="up">2.4%</Chip>
          </Row>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<ArrowTrending16Regular />} title="Watchlist">
        <Coin b="Bitcoin" name="Bitcoin" sym="BTC" price="$97,420" ch="2.4%" />
        <Coin b="Ethereum" name="Ethereum" sym="ETH" price="$3,612" ch="1.1%" />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<Btc />} title="Watchlist" chip={<Segmented items={["1D", "1W", "1M"]} />}>
      <Row between>
        <Row gap={8}>
          <BtcBig />
          <Hero>$97,420</Hero>
        </Row>
        <Chip tone="up">2.4% today</Chip>
      </Row>
      <Area pts={BTC} h={80} />
      <Stack gap={8}>
        <Coin b="Ethereum" name="Ethereum" sym="ETH" price="$3,612" ch="1.1%" />
        <Coin b="Solana" name="Solana" sym="SOL" price="$214.30" ch="0.8%" down />
      </Stack>
    </WidgetFrame>
  );
}

/* ====================================================================== */
/* The set                                                                 */
/* ====================================================================== */

export const HERO_SET: Record<string, Face> = {
  Clock: { icon: Clock16Regular, View: Clock },
  Weather: { icon: WeatherPartlyCloudyNight20Regular, View: Weather },
  "Now playing": { icon: Spotify, View: NowPlaying },
  "Focus timer": { icon: TargetArrow16Regular, View: FocusTimer },
  "Calendar - Today": { icon: CalendarLtr16Regular, View: CalendarToday },
  CPU: { icon: DeveloperBoard16Regular, View: Cpu },
  Battery: { icon: Flash16Regular, View: Battery },
  "GitHub streak": { icon: GitHub, View: GitHubStreak },
  "Claude Code usage": { icon: Claude, View: ClaudeCode },
  "Crypto watchlist": { icon: Btc, View: Crypto },
};
