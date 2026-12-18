"use client";

/**
 * Time on the WidgetFrame (round 16, faces A): Figma Widgets page, section Time
 * (238:9342), "X - variants" frames, Size S, M, L in Clear Light and Dark. Clock is
 * in ./hero.tsx (the Hero set).
 *
 * Written exceptions: Analog clock, World clock and Date are the time or date as the
 * whole widget (exception="clock": the dial, or Display/Hero 64); Sunrise and sunset
 * and Week number put the number and chart on the chart baseline (exception="chartRow").
 * Where a Figma variant breaks the strict spec, the spec wins and the face keeps
 * Figma's content; each case is noted at the face. Sample moment: Sat 5 Dec 2026,
 * 21:27, New York. Static, so nothing moves.
 */

import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitAlarm16 } from "@/components/icons/kitset/KitAlarm16";
import { KitAlarm20 } from "@/components/icons/kitset/KitAlarm20";
import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCalendar20 } from "@/components/icons/kitset/KitCalendar20";
import { KitCalendarWeek16 } from "@/components/icons/kitset/KitCalendarWeek16";
import { KitCalendarWeek20 } from "@/components/icons/kitset/KitCalendarWeek20";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitClock20 } from "@/components/icons/kitset/KitClock20";
import { KitGlobeClock16 } from "@/components/icons/kitset/KitGlobeClock16";
import { KitGlobeClock20 } from "@/components/icons/kitset/KitGlobeClock20";
import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { KitHourglass20 } from "@/components/icons/kitset/KitHourglass20";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitMoon20 } from "@/components/icons/kitset/KitMoon20";
import { KitSunrise16 } from "@/components/icons/kitset/KitSunrise16";
import { KitSunrise20 } from "@/components/icons/kitset/KitSunrise20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import type { ReactNode } from "react";
import { Bars, Button, Chip, Meter, Ring, Tile, Toggle, Well } from "../parts";
import { ClockHero, Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";
import { Axis, Dial, MeterRow, StatWells, Track } from "./hero";

type V = { size: WidgetSize };

/* ---------- Analog clock (169:1838) ---------- */
// Figma draws S and L without a header and the dial alone; the frame's header names
// the place. M: the digital time is the clock hero (Display/Hero 64; Figma 48, off
// the M scale). L: the digital time is a Display/S figure under the dial (Figma 26,
// which only a ring or phrase hero may use).

function AnalogClock({ size }: V) {
  const icon = <KitClock16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="New York" exception="clock">
        <Stack align="center">
          <Dial d={100} />
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="New York" exception="clock">
        <Row gap={16}>
          <Dial d={102} />
          <Stack gap={8}>
            <ClockHero>21:27</ClockHero>
            <Text>Saturday 5 December</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="New York" chip={<Chip icon={<KitAlarm16 />}>Alarm 07:00</Chip>} exception="clock">
      <Stack align="center">
        <Dial d={216} />
      </Stack>
      <Stack gap={4}>
        <Small>21:27</Small>
        <Text>Saturday 5 December</Text>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- World clock (169:2889) ---------- */
// S: the footer reads "Here: New York 21:27" (Figma adds "Sat", which wraps on S).

type City = [name: string, time: string, day: string, h: number, from: number, to: number, now: number];
const CITIES: City[] = [
  ["London", "02:27", "Sun, +5h", 2, 0.33, 0.66, 0.1],
  ["Tokyo", "11:27", "Sun, +14h", 11, 0.27, 0.68, 0.48],
  ["Los Angeles", "18:27", "Sat, -3h", 18, 0.28, 0.69, 0.77],
  ["Sydney", "13:27", "Sun, +16h", 13, 0.24, 0.83, 0.56],
];

function WorldClock({ size }: V) {
  const icon = <KitGlobeClock16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="World clock" exception="clock" footer={<Text kind="caption">Here: New York 21:27</Text>}>
        <Stack gap={4}>
          {[CITIES[0], CITIES[1], CITIES[3], ["Dubai", "06:27"] as const].map(([n, t]) => (
            <Row key={n} between>
              <Text>{n}</Text>
              <Small>{t}</Small>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="World clock" exception="clock">
        <Row gap={8}>
          {CITIES.slice(0, 3).map(([n, t, d, h]) => (
            <Stack key={n} gap={4} align="center" grow>
              <Dial d={56} h={h} mini night={h < 7 || h >= 17} />
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text>
                {t}, {d.slice(0, 3)}
              </Text>
            </Stack>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="World clock" chip={<Text>New York 21:27</Text>} exception="clock">
      {CITIES.map(([n, t, d, , a, b, now]) => (
        <Stack key={n} gap={8}>
          <Row between>
            <Stack gap={0}>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{d}</Text>
            </Stack>
            <Small>{t}</Small>
          </Row>
          <Track h={4} box={12} segs={[[a, b, "var(--wf-mark)"]]} marks={[[now, "var(--wf-ink)"]]} />
        </Stack>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Date (169:4126) ---------- */
// The date is the whole widget: the day at Display/Hero 64 on S and M. S gets a
// header (Figma sets "Saturday" over the number).

const WEEK: [string, string][] = [
  ["M", "30"],
  ["T", "1"],
  ["W", "2"],
  ["T", "3"],
  ["F", "4"],
  ["S", "5"],
  ["S", "6"],
];
const MONTH: [string, string[]][] = [
  ["49", ["30", "1", "2", "3", "4", "5", "6"]],
  ["50", ["7", "8", "9", "10", "11", "12", "13"]],
  ["51", ["14", "15", "16", "17", "18", "19", "20"]],
  ["52", ["21", "22", "23", "24", "25", "26", "27"]],
  ["53", ["28", "29", "30", "31", "1", "2", "3"]],
];

/** One cell of the month grid: centred, 34 tall (22 for the weekday row). */
function Cell({ h, children }: { h: number; children: ReactNode }) {
  return <span style={{ flex: "1 1 0", minWidth: 0, height: h, display: "grid", placeItems: "center" }}>{children}</span>;
}

function DateFace({ size }: V) {
  const icon = <KitCalendar16 />;
  const week = <Chip icon={<KitCalendar16 />}>Week 49</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Saturday" exception="clock" footer={<Text>December, week 49</Text>}>
        <ClockHero>5</ClockHero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Saturday" exception="clock">
        <Row gap={16} align="start">
          <Stack gap={8} style={{ width: 96 }}>
            <ClockHero>5</ClockHero>
            <Text>December 2026</Text>
          </Stack>
          <Stack gap={8} grow>
            <Row between>
              <Text>This week</Text>
              {week}
            </Row>
            <Row gap={4}>
              {WEEK.map(([d, n], i) => (
                <Tile key={i} h={52} radius={8} strong={i !== 5} accent={i === 5}>
                  <span className={`wf-caption ${i === 5 ? "" : "wf-text"}`} data-tone={i === 5 ? undefined : "secondary"}>
                    {d}
                  </span>
                  <span className="wf-title">{n}</span>
                </Tile>
              ))}
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="December 2026" chip={week} exception="clock" footer={<Text>Day 339 of 365, 26 days left this year</Text>}>
      <Stack gap={0}>
        <Row gap={0}>
          {["Wk", "M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <Cell key={i} h={22}>
              <Text kind="caption">{d}</Text>
            </Cell>
          ))}
        </Row>
        {MONTH.map(([wk, days], r) => (
          <Row key={wk} gap={0}>
            <Cell h={34}>
              <Text kind="caption" tone="tertiary">
                {wk}
              </Text>
            </Cell>
            {days.map((d, c) => {
              const out = (r === 0 && c === 0) || (r === 4 && c > 3);
              const today = r === 0 && c === 5;
              return (
                <Cell key={c} h={34}>
                  {today ? (
                    <Tile h={30} w={30} radius={12} accent grow={false}>
                      <span className="wf-body-text">{d}</span>
                    </Tile>
                  ) : (
                    <Text kind="body" tone={out ? "tertiary" : "primary"}>
                      {d}
                    </Text>
                  )}
                </Cell>
              );
            })}
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Alarm (171:715) ---------- */

const DAYS = ["M", "T", "W", "T", "F", "S", "S"];

function Alarm({ size }: V) {
  const icon = <KitAlarm16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Alarm" chip={<Toggle />} footer={<Text>Tomorrow, in 9h 33m</Text>}>
        <Hero>07:00</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Next alarm"
        chip={<Toggle />}
        footer={
          <Row gap={4} grow>
            {DAYS.map((d, i) => (
              <Tile key={i} h={28} radius={12} accent={i !== 5}>
                <span className="wf-label">{d}</span>
              </Tile>
            ))}
          </Row>
        }
      >
        <Row gap={12} align="end">
          <Hero>07:00</Hero>
          <Stack gap={0}>
            <Text kind="title" tone="primary">
              Tomorrow
            </Text>
            <Text>In 9h 33m</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Alarms"
      chip={<Chip icon={<KitTimer16 />}>Next in 9h 33m</Chip>}
      gap={8}
      footer={
        <Button full icon={<KitAdd16 />}>
          Add alarm
        </Button>
      }
    >
      {(
        [
          ["07:00", "Sunday to Friday", true],
          ["08:30", "Saturday, long run", true],
          ["22:30", "Every day, wind down", false],
          ["06:45", "Tuesday, early train", false],
        ] as const
      ).map(([t, d, on]) => (
        <Well key={t} row pad={12} padY={8} gap={8}>
          <Stack gap={4} grow>
            <Small>{t}</Small>
            <Text>{d}</Text>
          </Stack>
          <Toggle on={on} />
        </Well>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Sunrise and sunset (171:1201) ---------- */
// Chart-row exception on M: the time and the sun's path sit on the baseline.

/**
 * The sun's path over the day (00:00 to 24:00): the horizon, the arc solid in the
 * accent while the sun is up (07:05 to 16:29) and dotted below it, the day under the
 * arc softly filled, and the sun now (21:27) as a dot below the horizon.
 */
function SunArc({ h }: { h: number }) {
  const k = Math.cos(2 * Math.PI * 0.19);
  const y = (x: number) => 40 - 42 * (Math.cos(2 * Math.PI * (x - 0.49)) - k);
  const pts = (a: number, b: number) =>
    Array.from({ length: 41 }, (_, i) => {
      const x = a + ((b - a) * i) / 40;
      return `${i ? "L" : "M"}${(x * 100).toFixed(2)},${y(x).toFixed(2)}`;
    }).join(" ");
  const rise = 0.295;
  const set = 0.687;
  const now = 0.893;
  return (
    <span style={{ position: "relative", display: "block", width: "100%", height: h, flexShrink: 0 }} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{ position: "absolute", inset: 0, overflow: "visible" }}>
        <path d={`${pts(rise, set)} L${set * 100},40 L${rise * 100},40 Z`} fill="var(--wf-soft)" />
        <line x1="0" y1="40" x2="100" y2="40" stroke="var(--wf-line)" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        <path d={pts(0, rise)} fill="none" stroke="var(--wf-ink-2)" strokeWidth="1.5" strokeDasharray="1 3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d={pts(set, 1)} fill="none" stroke="var(--wf-ink-2)" strokeWidth="1.5" strokeDasharray="1 3" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        <path d={pts(rise, set)} fill="none" stroke="var(--wf-mark)" strokeWidth="2" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span style={{ position: "absolute", left: `${now * 100}%`, top: `${y(now)}%`, width: 10, height: 10, borderRadius: 999, background: "var(--wf-ink)", transform: "translate(-50%, -50%)" }} />
    </span>
  );
}

function SunEnd({ t, k }: { t: string; k: string }) {
  return (
    <Stack gap={0} align="center">
      <Text kind="title" tone="primary">
        {t}
      </Text>
      <Text kind="caption">{k}</Text>
    </Stack>
  );
}

function Sunrise({ size }: V) {
  const icon = <KitSunrise16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Sunrise" footer={<Text>In 9h 38m</Text>}>
        <Hero>07:05</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Sunrise" exception="chartRow">
        <Row gap={16} align="end" grow>
          <Stack gap={4} style={{ width: 112 }}>
            <Hero>07:05</Hero>
            <Text>Sunset 16:29</Text>
          </Stack>
          <Stack gap={4} align="center" grow style={{ alignSelf: "stretch" }}>
            <Grow style={{ width: "100%" }}>
              <SunArc h={74} />
            </Grow>
            <Text>9h 24m of daylight</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Sunrise and sunset" chip={<Chip>9h 24m</Chip>}>
      <Stack gap={4}>
        <SunArc h={136} />
        <Row>
          <Grow />
          <SunEnd t="07:05" k="Sunrise" />
          <Grow />
          <SunEnd t="16:29" k="Sunset" />
          <Grow />
        </Row>
      </Stack>
      <StatWells
        items={[
          ["First light", "06:36"],
          ["Solar noon", "11:47"],
          ["Last light", "16:58"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Week number (171:3304) ---------- */
// Chart-row exception on M. L: Figma's 53-week grid at 24 tall tiles (Figma 28), so
// it fits under the 16 px L header gap with the footer.

const YEAR = <Track h={10} box={18} segs={[[0, 0.92, "var(--wf-mark)"]]} marks={[[0.92, "var(--wf-ink)"]]} />;

function WeekNumber({ size }: V) {
  const icon = <KitCalendarWeek16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Week"
        footer={
          <Stack gap={4} grow>
            {YEAR}
            <Text>4 weeks left in 2026</Text>
          </Stack>
        }
      >
        <Hero>49</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Week" exception="chartRow">
        <Row gap={16} align="end" grow>
          <Stack gap={4} style={{ width: 112 }}>
            <Hero>49</Hero>
            <Text>30 Nov to 6 Dec</Text>
          </Stack>
          <Stack gap={8} grow>
            <Row between>
              <Text kind="title" tone="primary">
                2026
              </Text>
              <Chip>93% done</Chip>
            </Row>
            <Track h={32} box={40} segs={[[0, 0.92, "var(--wf-mark)"]]} marks={[[0.92, "var(--wf-ink)"]]} />
            <Axis items={["Week 1", "Week 53"]} />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  const rows = Array.from({ length: 6 }, (_, r) => Array.from({ length: 9 }, (_, c) => r * 9 + c + 1));
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Week"
      chip={<Chip icon={<KitCalendar16 />}>2026</Chip>}
      footer={
        <Row between grow>
          <Text>4 weeks left</Text>
          <Text>Day 339 of 365</Text>
        </Row>
      }
    >
      <Stack gap={4}>
        <Hero>Week 49</Hero>
        <Text>30 November to 6 December</Text>
      </Stack>
      <Stack gap={4}>
        {rows.map((r, i) => (
          <Row key={i} gap={4}>
            {r.map((w) => (
              <span
                key={w}
                className={`wf-tile wf-grow ${w === 49 ? "is-accent" : ""}`}
                style={{ height: 24, borderRadius: 8, background: w > 53 ? "none" : w < 49 ? "var(--wf-soft)" : undefined }}
                aria-hidden
              >
                {w <= 53 && <span className="wf-caption">{w}</span>}
              </span>
            ))}
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Moon phase (171:3455) ---------- */

/** The moon at `lit` (0 to 1), waning: the lit limb on the left in off-white, the rest in shadow. */
function Moon({ d, lit = 0.1 }: { d: number; lit?: number }) {
  const r = 48;
  const rx = r * (1 - 2 * lit);
  return (
    <svg width={d} height={d} viewBox="0 0 100 100" style={{ display: "block", flexShrink: 0 }} aria-hidden>
      <circle cx="50" cy="50" r={r} fill="#25282d" stroke="var(--wf-line)" strokeWidth="1.5" />
      <path d={`M50 ${50 - r} A ${r} ${r} 0 0 0 50 ${50 + r} A ${rx} ${r} 0 0 1 50 ${50 - r} Z`} fill="#f4f1ea" />
    </svg>
  );
}

function MoonPhase({ size }: V) {
  const icon = <KitMoon16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Moon" footer={<Text>Waning crescent</Text>}>
        <Row gap={12}>
          <Moon d={40} />
          <Stack gap={4}>
            <Hero>10%</Hero>
            <Text>lit</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Moon phase">
        <Row gap={16}>
          <Moon d={88} />
          <Stack gap={8}>
            <Stack gap={4}>
              <Small>Waning crescent</Small>
              <Text>10% lit</Text>
            </Stack>
            <Text>New moon on 8 Dec</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Moon phase" chip={<Chip>10% lit</Chip>}>
      <Stack gap={8} align="center">
        <Moon d={120} />
        <Small>Waning crescent</Small>
      </Stack>
      <Row gap={8}>
        {(
          [
            ["New moon", "8 Dec"],
            ["First quarter", "16 Dec"],
            ["Full moon", "23 Dec"],
          ] as const
        ).map(([k, v]) => (
          <Well key={k} pad={12} padY={8} gap={0} grow>
            <Text>{k}</Text>
            <Text kind="title" tone="primary">
              {v}
            </Text>
          </Well>
        ))}
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Day progress (327:35357) ---------- */

const PROGRESS: [string, number, string][] = [
  ["Day", 0.89, "89%"],
  ["Week", 0.84, "84%"],
  ["Month", 0.16, "16%"],
  ["Year", 0.93, "93%"],
];
const HOURS = Array.from({ length: 24 }, () => 1);

function DayProgress({ size }: V) {
  const icon = <KitHourglass16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Today"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.89} />
            <Text kind="caption">2h 33m left</Text>
          </Stack>
        }
      >
        <Hero unit="%">89</Hero>
      </WidgetFrame>
    );
  const chip = <Chip>Sat 5 Dec</Chip>;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Day progress" chip={chip}>
        <Stack gap={8}>
          {PROGRESS.map(([k, p, v]) => (
            <MeterRow key={k} k={k} p={p} v={v} kw={48} vw={32} />
          ))}
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Day progress" chip={chip} footer={<Text kind="caption">2h 33m left today, 26 days left this year</Text>}>
      <Row gap={16}>
        <Ring p={0.89} d={120} stroke={10}>
          <RingValue>89%</RingValue>
          <Text kind="caption">of today</Text>
        </Ring>
        <Stack gap={8} grow>
          {PROGRESS.slice(1).map(([k, p, v]) => (
            <MeterRow key={k} k={k} p={p} v={v} kw={48} vw={32} />
          ))}
        </Stack>
      </Row>
      <Stack gap={4}>
        <Bars v={HOURS} h={18} gap={4} radius={2} tones={(i) => (i < 21 ? "var(--wf-mark)" : i === 21 ? "var(--wf-soft)" : "var(--wf-well-strong)")} />
        <Axis items={["00:00", "12:00", "24:00"]} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const TIME: Record<string, Face> = {
  "Analog clock": { icon: KitClock16, icon20: KitClock20, View: AnalogClock },
  "World clock": { icon: KitGlobeClock16, icon20: KitGlobeClock20, View: WorldClock },
  Date: { icon: KitCalendar16, icon20: KitCalendar20, View: DateFace },
  Alarm: { icon: KitAlarm16, icon20: KitAlarm20, View: Alarm },
  "Sunrise and sunset": { icon: KitSunrise16, icon20: KitSunrise20, View: Sunrise },
  "Week number": { icon: KitCalendarWeek16, icon20: KitCalendarWeek20, View: WeekNumber },
  "Moon phase": { icon: KitMoon16, icon20: KitMoon20, View: MoonPhase },
  "Day progress": { icon: KitHourglass16, icon20: KitHourglass20, View: DayProgress },
};
