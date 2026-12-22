"use client";

/**
 * Weather on the WidgetFrame (round 16, faces A): Figma Widgets page, section
 * Weather (238:9343), "X - variants" frames, Size S, M, L in Clear Light and Dark.
 * Weather itself is in ./hero.tsx (the Hero set).
 *
 * Where a Figma variant breaks the strict spec, the spec wins and the face keeps
 * Figma's content; each case is noted at the face. Sample moment: Sat 5 Dec 2026,
 * 21:27, New York. Maps and charts are drawn stand-ins, never real data.
 */

import { KitAlertTriangle16 } from "@/components/icons/kitset/KitAlertTriangle16";
import { KitAlertTriangle20 } from "@/components/icons/kitset/KitAlertTriangle20";
import { KitBell16 } from "@/components/icons/kitset/KitBell16";
import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCalendar20 } from "@/components/icons/kitset/KitCalendar20";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitClock20 } from "@/components/icons/kitset/KitClock20";
import { KitCloud20 } from "@/components/icons/kitset/KitCloud20";
import { KitCloudDrizzle20 } from "@/components/icons/kitset/KitCloudDrizzle20";
import { KitCloudFog20 } from "@/components/icons/kitset/KitCloudFog20";
import { KitCloudMoon20 } from "@/components/icons/kitset/KitCloudMoon20";
import { KitCloudRain16 } from "@/components/icons/kitset/KitCloudRain16";
import { KitCloudRain20 } from "@/components/icons/kitset/KitCloudRain20";
import { KitCloudSun20 } from "@/components/icons/kitset/KitCloudSun20";
import { KitCloudSunRain20 } from "@/components/icons/kitset/KitCloudSunRain20";
import { KitDrop16 } from "@/components/icons/kitset/KitDrop16";
import { KitGauge16 } from "@/components/icons/kitset/KitGauge16";
import { KitLeaf16 } from "@/components/icons/kitset/KitLeaf16";
import { KitLeaf20 } from "@/components/icons/kitset/KitLeaf20";
import { KitMapPin16 } from "@/components/icons/kitset/KitMapPin16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitSun16 } from "@/components/icons/kitset/KitSun16";
import { KitSun20 } from "@/components/icons/kitset/KitSun20";
import { KitWater16 } from "@/components/icons/kitset/KitWater16";
import { KitWater20 } from "@/components/icons/kitset/KitWater20";
import { KitWind16 } from "@/components/icons/kitset/KitWind16";
import { KitWind20 } from "@/components/icons/kitset/KitWind20";
import type { ComponentType, CSSProperties } from "react";
import { Area, Bars, Chip, Dot, IconButton, Ring, Tile, Well } from "../parts";
import { Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize, useHost } from "../WidgetFrame";
import { Axis, Glyph, Note, Range, Segs, StatWells, Track, Wx } from "./hero";

type V = { size: WidgetSize };
type Ic = ComponentType<{ className?: string; style?: CSSProperties }>;

const NIGHT = KitCloudMoon20;
const DRIZZLE = KitCloudDrizzle20;

/** A forecast column: caption, glyph, Title value, and an optional caption under it. */
function Col({ top, icon, v, sub, flip }: { top: string; icon: Ic; v: string; sub?: string; flip?: boolean }) {
  return (
    <Stack gap={4} align="center" grow>
      {flip ? (
        <Text kind="title" tone="primary">
          {v}
        </Text>
      ) : (
        <Text kind="caption">{top}</Text>
      )}
      <Wx icon={icon} />
      {flip ? (
        <Text kind="caption">{top}</Text>
      ) : (
        <Text kind="title" tone="primary">
          {v}
        </Text>
      )}
      {sub && <Text kind="caption">{sub}</Text>}
    </Stack>
  );
}

/* ---------- Hourly forecast (175:983) ---------- */
// L: the temperature line runs the full width (Figma insets it to the column centres).

function Hourly({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitClock16 />} title="Next 3 hours" footer={<Note icon={KitDrop16}>Drizzle from 02:00</Note>}>
        <Stack gap={4}>
          {(
            [
              ["22:00", "62°"],
              ["23:00", "60°"],
              ["00:00", "59°"],
            ] as const
          ).map(([t, v]) => (
            <Row key={t} between>
              <Row gap={8}>
                <Text>{t}</Text>
                <Wx icon={NIGHT} />
              </Row>
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitMapPin16 />} title="New York" chip={<Text>Drizzle from 02:00</Text>}>
        <Row gap={0}>
          {(
            [
              ["22:00", NIGHT, "62°", "10%"],
              ["23:00", NIGHT, "60°", "20%"],
              ["00:00", NIGHT, "59°", "30%"],
              ["01:00", NIGHT, "57°", "40%"],
              ["02:00", DRIZZLE, "56°", "50%"],
              ["03:00", DRIZZLE, "55°", "60%"],
            ] as const
          ).map(([t, I, v, r]) => (
            <Col key={t} top={t} icon={I} v={v} sub={r} />
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitMapPin16 />} title="New York" chip={<Chip icon={<KitMoon16 />}>Overnight</Chip>}>
      <Area pts={[0.86, 0.72, 0.6, 0.48, 0.4, 0.34, 0.3, 0.28, 0.32, 0.4, 0.52, 0.62]} h={96} />
      <Row gap={0}>
        {(
          [
            ["22:00", NIGHT, "62°"],
            ["00:00", NIGHT, "59°"],
            ["02:00", DRIZZLE, "56°"],
            ["04:00", DRIZZLE, "55°"],
            ["06:00", NIGHT, "54°"],
            ["08:00", KitCloudSun20, "57°"],
          ] as const
        ).map(([t, I, v]) => (
          <Col key={t} top={t} icon={I} v={v} flip />
        ))}
      </Row>
      <Stack gap={4}>
        <Row between>
          <Note icon={KitDrop16} kind="label">
            Rain chance
          </Note>
          <Text>Peaks at 60% around 03:00</Text>
        </Row>
        <Bars v={[5, 11, 16, 21, 27, 32, 27, 16, 11, 5, 5, 3].map((x) => x / 32)} h={32} gap={4} radius={2} hi={5} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- 5-day forecast (175:2029) ---------- */
// L: five rows, as the chip says (Figma adds a sixth, Thursday, with "10%" where the low
// should be).

type Day = [d: string, icon: Ic, hi: string, lo: string, rain: string, a: number, b: number];
const DAYS: Day[] = [
  ["Today", KitCloudSun20, "68°", "55°", "20%", 0.4, 0.92],
  ["Sun", KitCloudSun20, "66°", "52°", "60%", 0.3, 0.86],
  ["Mon", KitCloud20, "58°", "49°", "20%", 0.2, 0.56],
  ["Tue", KitCloudSunRain20, "54°", "45°", "60%", 0.08, 0.44],
  ["Wed", KitSun20, "51°", "43°", "", 0, 0.32],
];

function FiveDay({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitCalendar16 />} title="Next days" footer={<Note icon={KitDrop16}>Rain Tuesday, 60%</Note>}>
        <Stack gap={4}>
          {DAYS.slice(0, 3).map(([d, I, hi, lo]) => (
            <Row key={d} between>
              <Row gap={8}>
                <span style={{ width: 36 }}>
                  <Text>{d}</Text>
                </span>
                <Wx icon={I} />
              </Row>
              <Row gap={4} align="baseline">
                <Text kind="title" tone="primary">
                  {hi}
                </Text>
                <Text>{lo}</Text>
              </Row>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitMapPin16 />} title="New York" chip={<Text>Drizzle tonight, rain Tuesday</Text>}>
        <Row gap={0}>
          {DAYS.map(([d, I, hi, lo]) => (
            <Col key={d} top={d} icon={I} v={hi} sub={lo} />
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitMapPin16 />} title="New York" chip={<Chip icon={<KitCalendar16 />}>Five days</Chip>} footer={<Row between grow><Text>Coldest on Wednesday, 43°</Text><Text kind="caption">Weather: MET Norway</Text></Row>}>
      <Stack gap={4}>
        {DAYS.map(([d, I, hi, lo, rain, a, b]) => (
          <Row key={d} gap={8} padY={8}>
            <span style={{ width: 44 }}>
              <Text kind="title" tone="primary">
                {d}
              </Text>
            </span>
            <Wx icon={I} />
            <Row gap={4} style={{ width: 48 }}>
              {rain && (
                <>
                  <Glyph icon={KitDrop16} />
                  <Text kind="caption">{rain}</Text>
                </>
              )}
            </Row>
            <span style={{ width: 28, textAlign: "right" }}>
              <Text>{lo}</Text>
            </span>
            <Grow>
              <Range a={a} b={b} />
            </Grow>
            <Text kind="title" tone="primary">
              {hi}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Air quality and UV index: a three-band scale with a marker ---------- */

function Scale({ at, bands, h = 6, box = 14 }: { at: number; bands: [number, number][]; h?: number; box?: number }) {
  const tone = ["var(--wf-up)", "var(--wf-warn)", "var(--wf-down)"];
  return <Track h={h} box={box} segs={bands.map(([a, b], i) => [a, b, tone[i]])} marks={[[at, "var(--wf-ink)"]]} />;
}
const THIRDS: [number, number][] = [
  [0, 0.32],
  [0.34, 0.66],
  [0.68, 1],
];
const UV_BANDS: [number, number][] = [
  [0, 0.26],
  [0.28, 0.54],
  [0.56, 1],
];

/* ---------- Air quality (175:2694) ---------- */

function AirQuality({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitLeaf16 />} title="Air quality" footer={<Text kind="caption">Mostly PM2.5, 9 µg/m³</Text>}>
        <Row gap={8}>
          <Hero>42</Hero>
          <Chip tone="success">Good</Chip>
        </Row>
        <Scale at={0.14} bands={THIRDS} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitLeaf16 />} title="Air quality">
        <Row gap={16}>
          <Ring p={0.14} d={88} stroke={6}>
            <RingValue>42</RingValue>
            <Text kind="caption">AQI</Text>
          </Ring>
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Chip tone="success">Good</Chip>
              <Text>Fine for everyone outdoors</Text>
            </Stack>
            <Row gap={8}>
              {(
                [
                  ["PM2.5", "9"],
                  ["PM10", "18"],
                  ["O3", "31"],
                ] as const
              ).map(([k, v]) => (
                <Well key={k} pad={8} gap={4} grow>
                  <Text kind="caption">{k}</Text>
                  <Text kind="title" tone="primary">
                    {v}
                  </Text>
                </Well>
              ))}
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitLeaf16 />} title="Air quality, New York" chip={<Chip tone="success">Good</Chip>} footer={<Text>Updated 21:00 from the nearest monitor</Text>}>
      <Row gap={12} align="end">
        <Hero>42</Hero>
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            AQI
          </Text>
          <Text>Fine for everyone outdoors</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        <Scale at={0.14} bands={THIRDS} h={8} box={16} />
        <Row>
          {["Good", "Moderate", "Unhealthy"].map((t) => (
            <Grow key={t}>
              <Text kind="caption">{t}</Text>
            </Grow>
          ))}
        </Row>
      </Stack>
      <Row gap={8}>
        {(
          [
            ["PM2.5", "9", "µg/m³"],
            ["PM10", "18", "µg/m³"],
            ["Ozone", "31", "ppb"],
          ] as const
        ).map(([k, v, u]) => (
          <Well key={k} pad={12} gap={4} grow>
            <Text>{k}</Text>
            <Row gap={4} align="baseline">
              <Small>{v}</Small>
              <Text kind="caption">{u}</Text>
            </Row>
          </Well>
        ))}
      </Row>
    </WidgetFrame>
  );
}

/* ---------- UV index (176:1468) ---------- */

const UV = [3, 22, 22, 44, 44, 44, 22, 3, 3].map((x) => x / 44);

function UvIndex({ size }: V) {
  const icon = <KitSun16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="UV index"
        footer={
          <Stack gap={4} grow>
            <Scale at={0.02} bands={UV_BANDS} />
            <Text>Peak 2 around 12:00</Text>
          </Stack>
        }
      >
        <Row gap={8} align="end">
          <Hero>0</Hero>
          <Stack gap={0}>
            <Text kind="title" tone="primary">
              Low
            </Text>
            <Text kind="caption">right now</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="UV index">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 104 }}>
            <Hero>0</Hero>
            <Text>Low right now</Text>
          </Stack>
          <Stack gap={8} grow>
            <Row between>
              <Text kind="title" tone="primary">
                Tomorrow
              </Text>
              <Chip>Peak 2</Chip>
            </Row>
            <Bars v={UV} h={40} gap={4} radius={2} hi={4} />
            <Axis items={["08:00", "12:00", "16:00"]} />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="UV index, New York" chip={<Chip tone="success">Low</Chip>} footer={<Note icon={KitSun16}>Stays low all day tomorrow, peak 2</Note>}>
      <Row gap={12} align="end">
        <Hero>0</Hero>
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Right now
          </Text>
          <Text>The sun is down</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        <Scale at={0.02} bands={UV_BANDS} h={8} box={16} />
        <Row>
          <span style={{ width: "28%" }}>
            <Text kind="caption">Low</Text>
          </span>
          <span style={{ width: "28%" }}>
            <Text kind="caption">Moderate</Text>
          </span>
          <Text kind="caption">High and above</Text>
        </Row>
      </Stack>
      <Stack gap={4}>
        <Row between>
          <Text kind="title" tone="primary">
            Tomorrow
          </Text>
          <Text>Peak 2 around 12:00</Text>
        </Row>
        <Bars v={UV} h={40} gap={4} radius={2} hi={4} />
        <Axis items={["08:00", "10:00", "12:00", "14:00", "16:00"]} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Wind (176:2210) ---------- */

/** A compass: a soft disc, eight ticks, N E S W (from `letters` up), and the wind's arrow in the accent, from the northwest. */
function Compass({ d, letters }: { d: number; letters?: boolean }) {
  const tick = (deg: number, i: number) => {
    const a = ((deg - 90) * Math.PI) / 180;
    const r1 = 46;
    const r2 = i % 2 ? 43 : 41;
    return <line key={deg} x1={50 + r1 * Math.cos(a)} y1={50 + r1 * Math.sin(a)} x2={50 + r2 * Math.cos(a)} y2={50 + r2 * Math.sin(a)} stroke="var(--wf-ink-3)" strokeWidth="1.5" strokeLinecap="round" />;
  };
  const L = (t: string, x: string, y: string) => (
    <span key={t} className="wf-caption wf-text" data-tone="secondary" style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", lineHeight: "14px" }}>
      {t}
    </span>
  );
  return (
    <span style={{ position: "relative", display: "block", width: d, height: d, flexShrink: 0 }} aria-hidden>
      <svg width={d} height={d} viewBox="0 0 100 100" style={{ position: "absolute", inset: 0 }}>
        <circle cx="50" cy="50" r="49" fill="var(--wf-well)" stroke="var(--wf-line)" strokeWidth="1" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map(tick)}
        <line x1="34" y1="34" x2="62" y2="62" stroke="var(--wf-mark)" strokeWidth={letters ? 3.5 : 5} strokeLinecap="round" />
        <path d="M66 52 L66 66 L52 66 Z" fill="var(--wf-mark)" strokeLinejoin="round" />
        <circle cx="34" cy="34" r={letters ? 3 : 4} fill="var(--wf-mark)" />
      </svg>
      {letters && [L("N", "50%", "18%"), L("E", "82%", "50%"), L("S", "50%", "82%"), L("W", "18%", "50%")]}
    </span>
  );
}

function Wind({ size }: V) {
  const speed = (
    <Hero unit="mph" unitKind="title">
      8
    </Hero>
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitWind16 />} title="Wind" footer={<Text>NW, gusts 15 mph</Text>}>
        <Row between>
          {speed}
          <Compass d={48} />
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitGauge16 />} title="Wind">
        <Row gap={16}>
          <Compass d={96} letters />
          <Stack gap={8}>
            <Stack gap={8}>
              {speed}
              <Text>From the northwest</Text>
            </Stack>
            <Text>Gusts up to 15 mph</Text>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitWind16 />} title="Wind, New York" chip={<Chip icon={<KitWind16 />}>Gentle breeze</Chip>}>
      <Row gap={16}>
        <Compass d={120} letters />
        <Stack gap={8}>
          {speed}
          <Text>From the northwest</Text>
        </Stack>
      </Row>
      <StatWells
        items={[
          ["Gusts", "15 mph"],
          ["Tomorrow", "12 mph"],
          ["Direction", "NW"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Rain radar (177:7751) ---------- */
// M: "Light rain" keeps the value hero (36); the map is 120 wide (Figma 136) so the
// words fit beside it.

/** A drawn stand-in map: roads, a coast, rain bands in the accent and the place as a dot. */
function RadarMap({ w, h, grow }: { w?: number; h?: number; grow?: boolean }) {
  return (
    <span className={`wf-well ${grow ? "wf-grow" : ""}`} style={{ position: "relative", width: w ?? "100%", height: h, flexShrink: 0, borderRadius: 12, overflow: "hidden" }} aria-hidden>
      <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <path d="M-4 70 C 30 60, 60 78, 100 66 S 150 58, 168 64" fill="none" stroke="var(--wf-ink-3)" strokeWidth="0.8" opacity="0.6" />
        <path d="M70 -4 C 74 30, 96 44, 104 104" fill="none" stroke="var(--wf-ink-3)" strokeWidth="0.8" opacity="0.6" />
        <path d="M118 -4 C 112 20, 132 40, 168 36" fill="none" stroke="var(--wf-ink-3)" strokeWidth="0.8" opacity="0.5" />
        <path d="M10 -6 C 44 10, 52 40, 40 70 C 32 92, 6 104, -6 100 Z" fill="var(--wf-soft)" />
        <path d="M18 10 C 40 22, 42 44, 34 62 C 28 74, 14 80, 8 74 C 2 56, 6 28, 18 10 Z" fill="var(--wf-soft)" />
        <path d="M24 36 C 32 38, 34 48, 30 56 C 26 62, 20 60, 19 52 C 18 44, 20 38, 24 36 Z" fill="var(--wf-mark)" />
      </svg>
      <span style={{ position: "absolute", left: "64%", top: "44%", width: 10, height: 10, borderRadius: 999, background: "var(--wf-ink)", transform: "translate(-50%, -50%)" }} />
    </span>
  );
}

function RainRadar({ size }: V) {
  const icon = <KitCloudRain16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Rain radar" footer={<Text>Light rain from 23:00</Text>}>
        <RadarMap grow />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Rain radar">
        <Row gap={16} align="stretch" grow>
          <RadarMap w={112} />
          <Stack gap={8}>
            <Stack gap={4}>
              <Hero>Light rain</Hero>
              <Text>From 23:00, 90 min</Text>
            </Stack>
            <Row gap={12}>
              <Row gap={4}>
                <Dot d={8} color="var(--wf-soft)" />
                <Text kind="caption">Light</Text>
              </Row>
              <Row gap={4}>
                <Dot d={8} tone="accent" />
                <Text kind="caption">Heavier</Text>
              </Row>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Rain radar, New York" chip={<Chip icon={<KitCloudRain16 />}>Light rain</Chip>} footer={<Text>Light rain from 23:00, heaviest around 03:00</Text>}>
      <RadarMap h={164} />
      <Row gap={12}>
        <IconButton>
          <KitPlaySolid16 />
        </IconButton>
        <Stack gap={4} grow>
          <Track h={4} box={12} dots={[[0, "var(--wf-mark)", 12]]} />
          <Axis items={["Now", "+1h", "+2h", "+3h"]} />
        </Stack>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Pollen (177:8039) ---------- */

const POLLEN: [string, Ic, string, number][] = [
  ["Tree", KitLeaf16, "Low", 1],
  ["Grass", KitLeaf16, "Low", 1],
  ["Weed", KitLeaf16, "None", 0],
];
const level = (on: number) => (i: number) => (i < on ? "var(--wf-up)" : undefined);

function Pollen({ size }: V) {
  const { soon } = useHost();
  const icon = <KitLeaf16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Pollen">
        <Hero>Low</Hero>
        <Stack gap={4}>
          {(soon ? POLLEN.slice(0, 2) : POLLEN).map(([k, , , on]) => (
            <Row key={k} between>
              <Text kind="caption">{k}</Text>
              <Segs n={5} on={on} h={5} w={76} tones={level(on)} />
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Pollen, New York" chip={<Chip tone="success">Low</Chip>}>
        <Row gap={8}>
          {POLLEN.map(([k, , v, on]) => (
            <Well key={k} pad={12} gap={4} grow>
              <Text>{k}</Text>
              <Text kind="title" tone="primary">
                {v}
              </Text>
              <Segs n={5} on={on} h={5} tones={level(on)} />
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Pollen, New York"
      chip={<Chip tone="success">Low</Chip>}
      footer={
        <Row between grow>
          {(
            [
              ["Sun", "Low"],
              ["Mon", "None"],
              ["Tue", "None"],
            ] as const
          ).map(([d, v]) => (
            <Row key={d} gap={4} align="baseline">
              <Text>{d}</Text>
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Row>
          ))}
        </Row>
      }
    >
      <Stack gap={4}>
        <Hero>Low</Hero>
        <Text>Little pollen in the air today</Text>
      </Stack>
      <Stack gap={8}>
        {POLLEN.map(([k, I, v, on]) => (
          <Well key={k} row pad={12} padY={8} gap={8}>
            <Row gap={8} grow>
              <Glyph icon={I} />
              <Text kind="title" tone="primary">
                {k}
              </Text>
            </Row>
            <Segs n={5} on={on} w={96} tones={level(on)} />
            <span style={{ width: 32 }}>
              <Text>{v}</Text>
            </span>
          </Well>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Weather alerts (177:8163) ---------- */
// L: Figma repeats the issue time under the card ("Issued 20:40 by the National
// Weather Service" beside "Issued at 20:45" in it); the face keeps the one in the card.

function WeatherAlerts({ size }: V) {
  const icon = <KitAlertTriangle16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Alert" footer={<Chip icon={<KitAlertTriangle16 />}>Advisory</Chip>}>
        <Stack gap={4}>
          <Hero>Fog</Hero>
          <Text>Dense until 10:00</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Weather alert" footer={<Note icon={KitClock16} kind="label">01:00 to 10:00 Sunday</Note>}>
        <Row gap={12}>
          <Wx icon={KitCloudFog20} />
          <Hero>Dense fog</Hero>
        </Row>
        <Text wrap>Visibility may drop below a quarter mile overnight.</Text>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Weather alerts, New York" chip={<Chip>1 active</Chip>} footer={<Note icon={KitCheckCircle16} kind="label">No other alerts for New York</Note>}>
      <Well pad={16} gap={12}>
        <Row gap={12}>
          <Tile h={40} w={40} radius={8} strong grow={false}>
            <KitCloudFog20 />
          </Tile>
          <Stack gap={0}>
            <Text kind="title" tone="primary">
              Dense fog advisory
            </Text>
            <Text>01:00 to 10:00 Sunday</Text>
          </Stack>
        </Row>
        <Text kind="body" tone="primary" wrap>
          Fog may cut visibility to under a quarter mile overnight. Leave extra time if you drive early on Sunday.
        </Text>
        <Note icon={KitBell16}>Issued at 20:45 by the local weather service</Note>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Tides (327:35550) ---------- */

/** The tide over the day as a soft wave, with "now" as a line and a dot (3.3 ft, rising). */
function TideChart({ h, now = 0.52 }: { h?: number; now?: number }) {
  const y = (x: number) => 50 - 34 * Math.sin(2 * Math.PI * (x - 0.3) * 0.95);
  const d = Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${(i * 2.5).toFixed(2)},${y(i / 40).toFixed(2)}`).join(" ");
  return (
    <span className={h ? "" : "wf-grow"} style={{ position: "relative", display: "block", width: "100%", height: h, flexShrink: 0 }} aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <path d={`${d} L100,100 L0,100 Z`} fill="var(--wf-soft)" />
        <path d={d} fill="none" stroke="var(--wf-mark)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span style={{ position: "absolute", left: `${now * 100}%`, top: `${y(now)}%`, bottom: 0, width: 2, marginLeft: -1, background: "var(--wf-ink-2)" }} />
      <span style={{ position: "absolute", left: `${now * 100}%`, top: `${y(now)}%`, width: 10, height: 10, borderRadius: 999, background: "var(--wf-mark)", boxShadow: "0 0 0 2px var(--wf-chip-base)", transform: "translate(-50%, -50%)" }} />
    </span>
  );
}

function Tides({ size }: V) {
  const icon = <KitWater16 />;
  const place = <Chip>The Battery, NY</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Tide" footer={<Text kind="caption">Rising, high at 23:42</Text>}>
        <Hero unit="ft">3.3</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Tides" chip={place} footer={<Axis grow items={["Low 17:36, 0.6 ft", "Now 3.3 ft", "High 23:42, 4.4 ft"]} />}>
        <TideChart />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Tides" chip={place} footer={<Text kind="caption">NOAA predictions, not for navigation</Text>}>
      <Row between>
        <Hero unit="ft">3.3</Hero>
        <Chip tone="up">Rising</Chip>
      </Row>
      <Stack gap={4}>
        <TideChart h={72} />
        <Axis items={["15:00", "21:00", "03:00"]} />
      </Stack>
      <Stack gap={4}>
        {(
          [
            ["High 23:42", "4.4 ft"],
            ["Low 05:54", "0.6 ft"],
            ["High 12:07", "4.4 ft"],
          ] as const
        ).map(([k, v]) => (
          <Row key={k} between>
            <Text tone="primary">{k}</Text>
            <Text tone="primary">{v}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const WEATHER: Record<string, Face> = {
  "Hourly forecast": { icon: KitClock16, icon20: KitClock20, View: Hourly },
  "5-day forecast": { icon: KitCalendar16, icon20: KitCalendar20, View: FiveDay },
  "Air quality": { icon: KitLeaf16, icon20: KitLeaf20, View: AirQuality },
  "UV index": { icon: KitSun16, icon20: KitSun20, View: UvIndex },
  Wind: { icon: KitWind16, icon20: KitWind20, View: Wind },
  "Rain radar": { icon: KitCloudRain16, icon20: KitCloudRain20, View: RainRadar },
  Pollen: { icon: KitLeaf16, icon20: KitLeaf20, View: Pollen },
  "Weather alerts": { icon: KitAlertTriangle16, icon20: KitAlertTriangle20, View: WeatherAlerts },
  Tides: { icon: KitWater16, icon20: KitWater20, View: Tides },
};
