"use client";

/**
 * Health on the WidgetFrame (round 16). Figma Widgets page, section Health
 * (267:26561), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 *
 * Steps, Sleep and Water are chart-row widgets (exception="chartRow" on M): the
 * number and its chart sit on the chart baseline, the calm area above them.
 * Spec over Figma: a stat label sits right on its value (0, Figma 6); the
 * Breathing L phrase is "Breathe in" at Display/S, as a label, not a second hero.
 * Sample moment: Sat 5 Dec 2026, 21:27.
 */

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitBed16 } from "@/components/icons/kitset/KitBed16";
import { KitBed20 } from "@/components/icons/kitset/KitBed20";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCoffee16 } from "@/components/icons/kitset/KitCoffee16";
import { KitCoffee20 } from "@/components/icons/kitset/KitCoffee20";
import { KitEye16 } from "@/components/icons/kitset/KitEye16";
import { KitEye20 } from "@/components/icons/kitset/KitEye20";
import { KitLeaf16 } from "@/components/icons/kitset/KitLeaf16";
import { KitLeaf20 } from "@/components/icons/kitset/KitLeaf20";
import { KitMapPin16 } from "@/components/icons/kitset/KitMapPin16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitNext16 } from "@/components/icons/kitset/KitNext16";
import { KitPersonStanding16 } from "@/components/icons/kitset/KitPersonStanding16";
import { KitPersonStanding20 } from "@/components/icons/kitset/KitPersonStanding20";
import { KitPlay16 } from "@/components/icons/kitset/KitPlay16";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitWalk16 } from "@/components/icons/kitset/KitWalk16";
import { KitWalk20 } from "@/components/icons/kitset/KitWalk20";
import { KitWater16 } from "@/components/icons/kitset/KitWater16";
import { KitWater20 } from "@/components/icons/kitset/KitWater20";
import type { ReactNode } from "react";
import { Bars, Button, Chip, Meter, Ring, Segmented } from "../parts";
import { Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

/** Label over value, stacked (the stats beside a ring). */
function Stats({ rows }: { rows: [string, string][] }) {
  return (
    <Stack gap={8} grow>
      {rows.map(([k, v]) => (
        <Stack key={k} gap={0}>
          <Text>{k}</Text>
          <Text kind="title" tone="primary">
            {v}
          </Text>
        </Stack>
      ))}
    </Stack>
  );
}

/** A ring with its value and a caption under it. */
function RingStat({ p, v, cap, d = 120 }: { p: number; v: string; cap: string; d?: number }) {
  return (
    <Ring p={p} d={d} stroke={10}>
      <RingValue>{v}</RingValue>
      <Text kind="caption" tone="primary">
        {cap}
      </Text>
    </Ring>
  );
}

/** Two buttons sharing the footer: the primary action in the accent. */
function TwoButtons({ a, b }: { a: [ReactNode, string]; b: [ReactNode, string] }) {
  return (
    <Row gap={8} grow>
      <Grow>
        <Button full accent icon={a[0]}>
          {a[1]}
        </Button>
      </Grow>
      <Grow>
        <Button full icon={b[0]}>
          {b[1]}
        </Button>
      </Grow>
    </Row>
  );
}

/** Segments that fill: `on` of `n` in the accent (glasses, hours). */
function Segments({ on, n, h = 12 }: { on: number; n: number; h?: number }) {
  return <Bars v={Array.from({ length: n }, () => 1)} h={h} hi={null} radius={4} tones={(i) => (i < on ? "var(--wf-mark)" : "var(--wf-well-strong)")} />;
}

/* ---------- Break reminder (274:28811) ---------- */

function BreakReminder({ size }: V) {
  const icon = <KitCoffee16 />;
  const every = <Chip icon={<KitTimer16 />}>Every 50 min</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Break" footer={<Text tone="primary">Next break at 22:10</Text>}>
        <Hero unit="min">43</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Break reminder"
        chip={every}
        footer={
          <Stack gap={8} grow>
            <Meter p={7 / 50} />
            <Text kind="caption" tone="primary">
              7 of 50 min since your last break, next at 22:10
            </Text>
          </Stack>
        }
      >
        <Hero unit="min to your break">43</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Break reminder" chip={every} footer={<TwoButtons a={[<KitCoffee16 key="a" />, "Take it now"]} b={[<KitTimer16 key="b" />, "Snooze 10 min"]} />}>
      <Row gap={24}>
        <RingStat p={7 / 50} v="43" cap="min to break" />
        <Stats
          rows={[
            ["Next break", "22:10"],
            ["Breaks today", "6"],
            ["Longest stretch", "1h 05m"],
          ]}
        />
      </Row>
      <Text tone="primary">Paused during calls and full-screen games</Text>
    </WidgetFrame>
  );
}

/* ---------- Water (274:29482) ---------- */

function Water({ size }: V) {
  const icon = <KitWater16 />;
  const last = <Chip icon={<KitClock16 />}>Last glass 20:45</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Water"
        footer={
          <Stack gap={8} grow>
            <Meter p={0.625} />
            <Text tone="primary">of 2 L today</Text>
          </Stack>
        }
      >
        <Hero unit="L">1.25</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Water" chip={last} exception="chartRow">
        <Row between align="end">
          <Hero unit="of 2 L">1.25</Hero>
          <Button accent icon={<KitAdd16 />}>
            Add a glass
          </Button>
        </Row>
        <Stack gap={4}>
          <Segments on={5} n={8} />
          <Text kind="caption" tone="primary">
            5 of 8 glasses, 250 ml each
          </Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Water"
      chip={last}
      footer={
        <Button full accent icon={<KitAdd16 />}>
          Add a glass
        </Button>
      }
    >
      <Row gap={24}>
        <RingStat p={0.625} v="1.25" cap="of 2 L" />
        <Stats
          rows={[
            ["Glasses", "5 of 8"],
            ["Next nudge", "22:00"],
            ["Goal", "2 L a day"],
          ]}
        />
      </Row>
      <Segments on={5} n={8} />
    </WidgetFrame>
  );
}

/* ---------- Stand up (274:30187) ---------- */

function StandUp({ size }: V) {
  const icon = <KitPersonStanding16 />;
  const sitting = <Chip tone="warning">Sitting 27 min</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Stand" footer={<Text tone="primary">Stand up at 22:00</Text>}>
        <Hero unit="of 12h">9</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Stand up"
        chip={sitting}
        footer={
          <Stack gap={4} grow>
            <Segments on={9} n={12} />
            <Row between>
              <Text kind="caption" tone="primary">
                10:00
              </Text>
              <Text kind="caption" tone="primary">
                21:00
              </Text>
            </Row>
          </Stack>
        }
      >
        <Hero unit="of 12 hours with a stand">9</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Stand up"
      chip={sitting}
      footer={
        <Button full icon={<KitTimer16 />}>
          Snooze 15 min
        </Button>
      }
    >
      <Stack gap={4}>
        <Hero unit="of 12 hours">9</Hero>
        <Text tone="primary">Stand for a minute in each hour</Text>
      </Stack>
      <Stack gap={4}>
        <Segments on={9} n={12} h={24} />
        <Row between>
          <Text kind="caption" tone="primary">
            10:00
          </Text>
          <Text kind="caption" tone="primary">
            15:00
          </Text>
          <Text kind="caption" tone="primary">
            21:00
          </Text>
        </Row>
      </Stack>
      <Stack gap={4}>
        {[
          ["Next reminder", "22:00"],
          ["Sitting since", "21:00"],
        ].map(([k, v]) => (
          <Row key={k} between>
            <Text tone="primary">{k}</Text>
            <Text tone="primary">{v}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Breathing (274:30604) ---------- */

/** The breath: three soft circles in the accent, still (no motion in a preview). */
function Breath({ d }: { d: number }) {
  return (
    <span className="wf-box" style={{ width: d, height: d, flexShrink: 0 }} aria-hidden>
      <svg width={d} height={d} viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="50" fill="var(--wf-mark)" opacity="0.22" />
        <circle cx="50" cy="50" r="36" fill="var(--wf-mark)" opacity="0.32" />
        <circle cx="50" cy="50" r="25" fill="var(--wf-mark)" />
      </svg>
    </span>
  );
}

const Segmented3 = () => <Segmented items={["1 min", "3 min", "5 min"]} />;

function Breathing({ size }: V) {
  const icon = <KitLeaf16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Breathe">
        <Breath d={88} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Breathe">
        <Row gap={16}>
          <Breath d={88} />
          <Stack gap={8} align="start" grow>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                One minute
              </Text>
              <Text tone="primary" wrap>
                In for 4 seconds, out for 6. Six slow breaths.
              </Text>
            </Stack>
            <Button accent icon={<KitPlay16 />}>
              Start
            </Button>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Breathe"
      chip={<Segmented3 />}
      footer={
        <Row between grow>
          <Text tone="primary">Today: 2 sessions, 4 min</Text>
          <Button accent icon={<KitPlay16 />}>
            Start
          </Button>
        </Row>
      }
    >
      <Stack gap={16} align="center">
        <Breath d={120} />
        <Stack gap={4} align="center">
          <Small>Breathe in</Small>
          <Text tone="primary">4 seconds in, 6 out</Text>
        </Stack>
      </Stack>
    </WidgetFrame>
  );
}


/* ---------- Eye rest (274:31130) ---------- */

function EyeRest({ size }: V) {
  const icon = <KitEye16 />;
  const rule = <Chip icon={<KitEye16 />}>20-20-20</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Eye rest" footer={<Text tone="primary">Next rest at 21:39</Text>}>
        <Hero unit="min">12</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Eye rest"
        chip={rule}
        footer={
          <Stack gap={8} grow>
            <Meter p={0.4} />
            <Text kind="caption" tone="primary">
              At 21:39, look 20 ft away for 20s
            </Text>
          </Stack>
        }
      >
        <Hero unit="min to your next rest">12</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Eye rest" chip={rule} footer={<TwoButtons a={[<KitEye16 key="a" />, "Rest now"]} b={[<KitNext16 key="b" />, "Skip"]} />}>
      <Row gap={24}>
        <RingStat p={0.6} v="12" cap="min to rest" />
        <Stats
          rows={[
            ["Next rest", "21:39"],
            ["Rests today", "14"],
            ["Skipped", "2"],
          ]}
        />
      </Row>
      <Text tone="primary">Every 20 minutes, look 20 ft away for 20 seconds</Text>
    </WidgetFrame>
  );
}

/* ---------- Steps (274:31371) ---------- */

const WEEK_STEPS = [0.56, 0.62, 0.46, 0.7, 0.58, 0.38, 0.6];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function Steps({ size }: V) {
  const icon = <KitWalk16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Steps"
        footer={
          <Stack gap={8} grow>
            <Meter p={0.78} />
            <Text tone="primary">of 8,000 today</Text>
          </Stack>
        }
      >
        <Hero>6,240</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Steps" chip={<Chip icon={<KitMapPin16 />}>2.9 mi</Chip>} exception="chartRow">
        <Row gap={16} align="end">
          <Grow>
            <Hero unit="of 8,000" unitKind="label">
              6,240
            </Hero>
          </Grow>
          <span style={{ width: 120 }}>
            <Bars v={[0.7, 0.92, 0.56, 0.98, 0.8, 0.46, 0.72]} h={48} />
          </span>
        </Row>
        <Meter p={0.78} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Steps" chip={<Chip icon={<KitCalendar16 />}>Last 7 days</Chip>}>
      <Row gap={24}>
        <RingStat p={0.78} v="6,240" cap="of 8,000" />
        <Stats
          rows={[
            ["Distance", "2.9 mi"],
            ["Active", "58 min"],
            ["Week average", "6,734"],
          ]}
        />
      </Row>
      <Bars v={WEEK_STEPS} labels={DAYS} radius={4} grow />
    </WidgetFrame>
  );
}

/* ---------- Sleep (274:31560) ---------- */

const NIGHTS = [0.74, 0.8, 0.66, 0.76, 0.7, 0.86, 0.82];

function Sleep({ size }: V) {
  const icon = <KitBed16 />;
  const bed = <Chip icon={<KitMoon16 />}>Bedtime 23:30</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Sleep"
        footer={
          <Text tone="primary" wrap>
            Last night, 23:48 to 07:00
          </Text>
        }
      >
        <Hero proportional>7h 12m</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Sleep" chip={bed} exception="chartRow" footer={<Text tone="primary">Bedtime in 2h 03m</Text>}>
        <Row gap={16} align="end">
          <Stack gap={4} grow>
            <Hero proportional>7h 12m</Hero>
            <Text tone="primary">Last night, 23:48 to 07:00</Text>
          </Stack>
          <span style={{ width: 120 }}>
            <Bars v={NIGHTS} h={44} />
          </span>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Sleep"
      chip={bed}
      footer={
        <Stack gap={4} grow>
          {[
            ["Week average", "7h 00m"],
            ["Bedtime", "23:30, in 2h 03m"],
          ].map(([k, v]) => (
            <Row key={k} between>
              <Text tone="primary">{k}</Text>
              <Text tone="primary">{v}</Text>
            </Row>
          ))}
        </Stack>
      }
    >
      <Stack gap={4}>
        <Hero proportional>7h 12m</Hero>
        <Text tone="primary">Last night, 23:48 to 07:00</Text>
      </Stack>
      <Bars v={NIGHTS} labels={DAYS} h={84} radius={4} />
    </WidgetFrame>
  );
}

export const HEALTH: Record<string, Face> = {
  "Break reminder": { icon: KitCoffee16, icon20: KitCoffee20, View: BreakReminder },
  Water: { icon: KitWater16, icon20: KitWater20, View: Water },
  "Stand up": { icon: KitPersonStanding16, icon20: KitPersonStanding20, View: StandUp },
  Breathing: { icon: KitLeaf16, icon20: KitLeaf20, View: Breathing },
  "Eye rest": { icon: KitEye16, icon20: KitEye20, View: EyeRest },
  Steps: { icon: KitWalk16, icon20: KitWalk20, View: Steps },
  Sleep: { icon: KitBed16, icon20: KitBed20, View: Sleep },
};
