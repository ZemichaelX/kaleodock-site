"use client";

/**
 * Travel on the WidgetFrame (round 16). Figma Widgets page, section Travel
 * (297:31143), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 *
 * Spec over Figma: list rows keep one gap (Figma's M lists drop the last row
 * lower); Trip countdown L sets the countdown in its wells at Display/S, since
 * the L hero is the city (Figma 26 in the wells). The airline (Aurelia Air) and
 * line names are made up. Sample moment: Sat 5 Dec 2026, 21:27, New York.
 */

import { KitBus16 } from "@/components/icons/kitset/KitBus16";
import { KitBus20 } from "@/components/icons/kitset/KitBus20";
import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitGlobeClock16 } from "@/components/icons/kitset/KitGlobeClock16";
import { KitGlobeClock20 } from "@/components/icons/kitset/KitGlobeClock20";
import { KitPlane16 } from "@/components/icons/kitset/KitPlane16";
import { KitPlane20 } from "@/components/icons/kitset/KitPlane20";
import { KitSuitcase16 } from "@/components/icons/kitset/KitSuitcase16";
import { KitSuitcase20 } from "@/components/icons/kitset/KitSuitcase20";
import { KitTrain16 } from "@/components/icons/kitset/KitTrain16";
import { KitTrain20 } from "@/components/icons/kitset/KitTrain20";
import { Check, Chip, Meter, Well } from "../parts";
import { Grow, Hero, Row, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

/** Three stats in wells, label over value. `hero` sets the value at the size's hero style. */
function Wells({ rows, hero }: { rows: [string, string][]; hero?: boolean }) {
  return (
    <Row gap={8} align="stretch">
      {rows.map(([k, v]) => (
        <Well key={k} pad={12} gap={4} grow>
          <Text>{k}</Text>
          {hero ? <Hero>{v}</Hero> : <Small>{v}</Small>}
        </Well>
      ))}
    </Row>
  );
}

const glyph = (I: typeof KitPlane16) => <I className="wf-check" />;

/* ---------- Time zones (303:33611) ---------- */

/**
 * A day as 24 hour cells: the working hours (09:00 to 18:00 local) shaded in the
 * accent, the current hour as a taller accent bar. `offset` is the zone's hours
 * ahead of New York; the strip starts at New York's midnight.
 */
function HourStrip({ offset, h = 14 }: { offset: number; h?: number }) {
  const now = 21;
  const cells = Array.from({ length: 24 }, (_, i) => {
    const local = (i + offset + 24) % 24;
    return local >= 9 && local < 18;
  });
  const w = 100 / 24;
  return (
    <span className="wf-chart wf-grow" style={{ height: h }} aria-hidden>
      <svg width="100%" height={h} viewBox={`0 0 100 ${h}`} preserveAspectRatio="none">
        {cells.map((work, i) => (
          <rect key={i} x={i * w + 0.2} y={2} width={w - 0.4} height={h - 4} rx="1" fill={work ? "var(--wf-soft)" : "var(--wf-track)"} />
        ))}
        <rect x={now * w + 0.2} y={0} width={w - 0.4} height={h} rx="1" fill="var(--wf-mark)" />
      </svg>
    </span>
  );
}

const ZONES: [string, string, number, string, string][] = [
  ["New York", "Home", 0, "21:27", "Sat 21:27"],
  ["Lisbon", "+5h", 5, "02:27", "Sun 02:27"],
  ["Tokyo", "+14h", 14, "11:27", "Sun 11:27"],
];

function TimeZones({ size }: V) {
  const icon = <KitGlobeClock16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Lisbon" footer={<Text tone="primary">Sun, 5h ahead</Text>}>
        <Hero>02:27</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Time zones" chip={<Chip icon={<KitClock16 />}>Good to call 09:00</Chip>}>
        {ZONES.map(([n, , o, t]) => (
          <Row key={n} gap={8}>
            <span style={{ width: 64 }}>
              <Text tone="primary">{n}</Text>
            </span>
            <HourStrip offset={o} />
            <Text kind="title" tone="primary">
              {t}
            </Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Time zones" chip={<Chip icon={<KitClock16 />}>Now, 21:27</Chip>} footer={<Text kind="caption" tone="primary">Shaded hours are 09:00 to 18:00 local.</Text>}>
      {ZONES.map(([n, note, o, , full]) => (
        <Stack key={n} gap={4}>
          <Row gap={8} align="baseline">
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Grow>
              <Text kind="caption" tone="primary">
                {note}
              </Text>
            </Grow>
            <Text kind="title" tone="primary">
              {full}
            </Text>
          </Row>
          <Row gap={0}>
            <HourStrip offset={o} h={16} />
          </Row>
        </Stack>
      ))}
      <Well pad={12} gap={4}>
        <Text kind="caption" tone="primary">
          Best overlap
        </Text>
        <Text kind="title" tone="primary">
          Mon 09:00 New York, 14:00 Lisbon
        </Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Trip countdown (303:34138) ---------- */

const LEFT: [string, string][] = [
  ["days", "13"],
  ["hours", "21"],
  ["min", "13"],
];

function TripCountdown({ size }: V) {
  const icon = <KitSuitcase16 />;
  const date = <Chip icon={<KitCalendar16 />}>Sat 19 Dec</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Lisbon" footer={<Text tone="primary">Sat 19 Dec, 18:40</Text>}>
        <Hero unit="days">13</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Holiday trip, Lisbon"
        chip={date}
        footer={
          <Row gap={4}>
            {glyph(KitPlane16)}
            <Text tone="primary">Flight 18:40 from JFK, packed 9 of 14</Text>
          </Row>
        }
      >
        <Wells rows={LEFT} hero />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Holiday trip"
      chip={date}
      footer={
        <Row gap={4}>
          {glyph(KitPlane16)}
          <Text kind="caption" tone="primary">
            Aurelia Air AU 214, seat 23A
          </Text>
        </Row>
      }
    >
      <Stack gap={4}>
        <Hero>Lisbon</Hero>
        <Text tone="primary">Flight at 18:40, back Sun 3 Jan</Text>
      </Stack>
      <Wells rows={LEFT} />
      <Stack gap={4}>
        <Row between>
          <Text tone="primary">Packed</Text>
          <Text tone="primary">9 of 14</Text>
        </Row>
        <Meter p={9 / 14} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Flight (303:34345) ---------- */

function Flight({ size }: V) {
  const icon = <KitPlane16 />;
  const onTime = <Chip tone="success">On time</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="AU 214" footer={onTime}>
        <Stack gap={4}>
          <Small>JFK to LIS</Small>
          <Text tone="primary">Sat 19 Dec, 18:40</Text>
        </Stack>
      </WidgetFrame>
    );
  const route = (from: string, to: string) => (
    <Row gap={8} align="end">
      <Stack gap={4}>
        <Hero>JFK</Hero>
        <Text tone="primary">{from}</Text>
      </Stack>
      <Grow>
        {size === "M" && (
          <Stack gap={4} align="center">
            {glyph(KitPlane16)}
            <Text kind="caption" tone="primary">
              6h 55m
            </Text>
          </Stack>
        )}
      </Grow>
      <Stack gap={4} align="end">
        <Hero>LIS</Hero>
        <Text tone="primary">{to}</Text>
      </Stack>
    </Row>
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Aurelia Air, AU 214" chip={onTime} footer={<Text tone="primary">Sat 19 Dec, gate opens about 17:40</Text>}>
        {route("18:40", "06:35 +1")}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Aurelia Air, AU 214" chip={onTime} footer={<Text kind="caption" tone="primary">Check-in opens Fri 18 Dec, 18:40</Text>}>
      {route("New York, 18:40", "Lisbon, 06:35 +1")}
      <Stack gap={4}>
        <Meter p={0.02} h={4} />
        <Text tone="primary">6h 55m, departs in 13 days</Text>
      </Stack>
      <Wells
        rows={[
          ["Terminal", "4"],
          ["Gate", "B22"],
          ["Seat", "23A"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Commute (303:34508) ---------- */

/** The trip as legs: walk, subway, walk, each its share of the 32 minutes. */
function Legs() {
  const legs: [number, boolean][] = [
    [6, false],
    [21, true],
    [5, false],
  ];
  return (
    <Row gap={4} grow style={{ height: 8 }}>
      {legs.map(([m, ride], i) => (
        <span key={i} style={{ flex: `${m} 1 0`, height: 8, borderRadius: 999, background: ride ? "var(--wf-mark)" : "var(--wf-track)" }} aria-hidden />
      ))}
    </Row>
  );
}

function Commute({ size }: V) {
  const icon = <KitTrain16 />;
  const usual = <Chip tone="success">Usual</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="To work" footer={<Text tone="primary">Leave by 08:13 Mon</Text>}>
        <Hero unit="min">32</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Commute, Monday" chip={usual} footer={<Legs />}>
        <Hero unit="min, leave by 08:13">32</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Commute, Monday" chip={usual} footer={<Text kind="caption" tone="primary">Home and work are places you set.</Text>}>
      <Hero unit="min door to door">32</Hero>
      <Stack gap={8}>
        {[
          ["08:13", "Walk to the station", "6 min"],
          ["08:19", "Subway, 7 stops", "21 min"],
          ["08:40", "Walk to the office", "5 min"],
        ].map(([t, what, m]) => (
          <Row key={t} gap={12}>
            <Text kind="title" tone="primary">
              {t}
            </Text>
            <Grow>
              <Text tone="primary">{what}</Text>
            </Grow>
            <Text tone="primary">{m}</Text>
          </Row>
        ))}
      </Stack>
      <Wells
        rows={[
          ["Leave", "08:13"],
          ["Arrive", "08:45"],
          ["Home by", "18:25"],
        ]}
      />
      <Row gap={4}>
        {glyph(KitTrain16)}
        <Text kind="caption" tone="primary">
          Subway every 6 min around 08:00
        </Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Packing list (303:34692) ---------- */

const PACK: [string, boolean][] = [
  ["Passport", true],
  ["Chargers", true],
  ["Rain jacket", true],
  ["Adapter, EU plug", false],
  ["Sunglasses", false],
  ["Gifts", false],
];

function PackRow({ item, on }: { item: string; on: boolean }) {
  return (
    <Row gap={8}>
      <Check on={on} />
      <Text kind="title" tone="primary">
        {item}
      </Text>
    </Row>
  );
}

function PackingList({ size }: V) {
  const icon = <KitSuitcase16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Packing" footer={<Meter p={9 / 14} />}>
        <Hero unit="of 14">9</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Lisbon, 9 of 14 packed" chip={<Chip icon={<KitCalendar16 />}>13 days</Chip>}>
        {PACK.slice(2, 5).map(([n, on]) => (
          <PackRow key={n} item={n} on={on} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Packing list, Lisbon"
      chip={<Chip icon={<KitCheck16 />}>9 of 14</Chip>}
      footer={<Text kind="caption" tone="primary">+ 8 more, 6 of them packed</Text>}
    >
      <Meter p={9 / 14} />
      <Stack gap={12}>
        {PACK.map(([n, on]) => (
          <PackRow key={n} item={n} on={on} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Transit (303:34905) ---------- */

/** A line's badge: its number on accent/chip (round 22). */
function LineBadge({ n }: { n: string }) {
  return (
    <span className="wf-tile is-chip" style={{ width: n.length > 1 ? 28 : 20, height: 20, borderRadius: 999 }} aria-hidden>
      <span className="wf-caption wf-text wf-nowrap wf-on-chip">{n}</span>
    </span>
  );
}

const DEPARTURES: [string, string, string, string][] = [
  ["3", "To Harbor Point", "Then 12, 20 min", "4 min"],
  ["8", "To Northgate", "Then 23 min", "11 min"],
  ["41", "Market St bus", "Then 18 min", "6 min"],
  ["41", "Downtown bus", "Then 24 min", "9 min"],
  ["3", "Harbor Point express", "Then 28 min", "14 min"],
];

function Transit({ size }: V) {
  const icon = <KitBus16 />;
  const live = <Chip>Live</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Line 3" footer={<Text tone="primary">Then 12, every 8 min</Text>}>
        <Hero unit="min">4</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Nearby departures" chip={live}>
        {[DEPARTURES[0], DEPARTURES[1], ["41", "Bus, Market St", "", "6 min"]].map(([n, to, , m]) => (
          <Row key={to} gap={8}>
            <LineBadge n={n} />
            <Grow>
              <Text kind="title" tone="primary">
                {to}
              </Text>
            </Grow>
            <Text kind="title" tone="primary">
              {m}
            </Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Nearby departures" chip={live} footer={<Text kind="caption" tone="primary">Stops within 400m of home.</Text>}>
      {DEPARTURES.map(([n, to, then, m]) => (
        <Row key={to} gap={8}>
          <LineBadge n={n} />
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {to}
            </Text>
            <Text kind="caption" tone="primary">
              {then}
            </Text>
          </Stack>
          <Small>{m}</Small>
        </Row>
      ))}
    </WidgetFrame>
  );
}

export const TRAVEL: Record<string, Face> = {
  "Time zones": { icon: KitGlobeClock16, icon20: KitGlobeClock20, View: TimeZones },
  "Trip countdown": { icon: KitSuitcase16, icon20: KitSuitcase20, View: TripCountdown },
  Flight: { icon: KitPlane16, icon20: KitPlane20, View: Flight },
  Commute: { icon: KitTrain16, icon20: KitTrain20, View: Commute },
  "Packing list": { icon: KitSuitcase16, icon20: KitSuitcase20, View: PackingList },
  Transit: { icon: KitBus16, icon20: KitBus20, View: Transit },
};
