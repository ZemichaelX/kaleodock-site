"use client";

/**
 * Money on the WidgetFrame (round 16). Figma Widgets page, section Money
 * (286:29789), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 *
 * Spec over Figma: stat labels sit right on their values (0, Figma 6); list rows
 * keep 8 between them. Sample services are made up (Northwave Music, Reelhouse,
 * Cloudnest, Paperlane Pro). Sample moment: Sat 5 Dec 2026, 21:27.
 */

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitChartPie16 } from "@/components/icons/kitset/KitChartPie16";
import { KitChartPie20 } from "@/components/icons/kitset/KitChartPie20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCurrencyExchange16 } from "@/components/icons/kitset/KitCurrencyExchange16";
import { KitCurrencyExchange20 } from "@/components/icons/kitset/KitCurrencyExchange20";
import { KitPiggyBank16 } from "@/components/icons/kitset/KitPiggyBank16";
import { KitPiggyBank20 } from "@/components/icons/kitset/KitPiggyBank20";
import { KitReceipt16 } from "@/components/icons/kitset/KitReceipt16";
import { KitReceipt20 } from "@/components/icons/kitset/KitReceipt20";
import { KitSync16 } from "@/components/icons/kitset/KitSync16";
import { KitSync20 } from "@/components/icons/kitset/KitSync20";
import { Area, Button, Chip, Meter, Ring, Well, RingRow } from "../parts";
import { Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type Tone, type WidgetSize, useHost } from "../WidgetFrame";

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

/* ---------- Exchange rates (289:30687) ---------- */

const RATES: [string, string, string, "up" | "down"][] = [
  ["EUR", "0.8640", "+0.2%", "up"],
  ["GBP", "0.7410", "−0.1%", "down"],
  ["JPY", "153.20", "+0.4%", "up"],
];
const EUR_30 = [0.3, 0.45, 0.6, 0.38, 0.18, 0.62, 0.74, 0.66, 0.5, 0.6, 0.86, 0.78, 0.96];

function ExchangeRates({ size }: V) {
  const icon = <KitCurrencyExchange16 />;
  const close = <Chip icon={<KitClock16 />}>Friday close</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="USD to EUR"
        footer={
          <Row between grow>
            <Chip tone="up">+0.2%</Chip>
            <Text tone="primary">Fri close</Text>
          </Row>
        }
      >
        <Hero>0.8640</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Exchange rates" chip={close}>
        {RATES.map(([c, v, d, t]) => (
          <Row key={c} gap={8}>
            <span style={{ width: 34 }}>
              <Text tone="primary">{c}</Text>
            </span>
            <Grow>
              <Small>{v}</Small>
            </Grow>
            <Chip tone={t}>{d}</Chip>
          </Row>
        ))}
      </WidgetFrame>
    );
  const rows: [string, string, string, Tone][] = [
    ["EUR", "86.40", "+0.2%", "up"],
    ["GBP", "74.10", "−0.1%", "down"],
    ["JPY", "15,320", "+0.4%", "up"],
    ["CAD", "139.06", "0.0%", "primary"],
    ["CHF", "80.51", "−0.3%", "down"],
  ];
  return (
    <WidgetFrame size="L" icon={icon} title="Exchange rates" chip={close} footer={<Text kind="caption" tone="primary">EUR over 30 days. Markets reopen Sun 17:00.</Text>}>
      <Well row pad={12} gap={8}>
        <Grow>
          <Small>100</Small>
        </Grow>
        <Text tone="primary">USD</Text>
      </Well>
      <Stack gap={4}>
        {rows.map(([c, v, d, t]) => (
          <Row key={c} gap={8}>
            <span style={{ width: 34 }}>
              <Text tone="primary">{c}</Text>
            </span>
            <Grow>
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Grow>
            <Text tone={t}>{d}</Text>
          </Row>
        ))}
      </Stack>
      <Area pts={EUR_30} />
    </WidgetFrame>
  );
}

/* ---------- Budget (289:30907) ---------- */

const CATS: [string, number, number][] = [
  ["Groceries", 212, 500],
  ["Dining out", 148, 300],
  ["Transport", 96, 250],
  ["Fun", 184, 350],
  ["Home", 0, 400],
];

/** Spending by category as one bar: a segment per category, the rest is the budget left. */
function SpendBar() {
  const total = 1800;
  const shades = [55, 70, 85, 100];
  return (
    <Row gap={4} grow style={{ height: 8 }}>
      {CATS.slice(0, 4).map(([n, v], i) => (
        <span key={n} style={{ flex: `${v / total} 1 0`, height: 8, borderRadius: 999, background: `color-mix(in srgb, var(--wf-mark) ${shades[i]}%, transparent)` }} aria-hidden />
      ))}
      <span style={{ flex: `${1 - 640 / total} 1 0`, height: 8, borderRadius: 999, background: "var(--wf-track)" }} aria-hidden />
    </Row>
  );
}

function Budget({ size }: V) {
  const icon = <KitChartPie16 />;
  const left = <Chip icon={<KitCalendar16 />}>26 days left</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="December"
        footer={
          <Stack gap={8} grow>
            <Meter p={640 / 1800} />
            <Text tone="primary">left of $1,800</Text>
          </Stack>
        }
      >
        <Hero>$1,160</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="December budget" chip={left} footer={<SpendBar />}>
        <Hero unit="of $1,800 spent">$640</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="December budget" chip={left} footer={<Text tone="primary">About $45 a day left to spend</Text>}>
      <Hero unit="of $1,800 spent">$640</Hero>
      <Stack gap={8}>
        {CATS.map(([n, v, of]) => (
          <Stack key={n} gap={4}>
            <Row between>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text tone="primary">
                ${v} of ${of}
              </Text>
            </Row>
            <Meter p={v / of} />
          </Stack>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Subscriptions (289:31107) ---------- */

const SUBS: [string, string, string][] = [
  ["Northwave Music", "Wed 9 Dec", "$10.99"],
  ["Reelhouse", "Mon 14 Dec", "$15.49"],
  ["Cloudnest 2 TB", "Fri 18 Dec", "$4.99"],
  ["Paperlane Pro", "Tue 22 Dec", "$12.00"],
  ["Gym", "Fri 1 Jan", "$33.00"],
];

function Subscriptions({ size }: V) {
  const icon = <KitSync16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Subscriptions" footer={<Text tone="primary">a month, 5 active</Text>}>
        <Hero>$81.47</Hero>
      </WidgetFrame>
    );
  if (size === "M") {
    const rows: [string, string, string][] = [...SUBS.slice(0, 3), ["+2 more", "Domains, VPN", "$45.00"]];
    return (
      <WidgetFrame size="M" icon={icon} title="Subscriptions" chip={<Chip dot={false}>$81.47/mo</Chip>}>
        {rows.map(([n, d, p]) => (
          <Row key={n} gap={8} align="baseline">
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Grow>
              <Text kind="caption" tone="primary">
                {d}
              </Text>
            </Grow>
            <Text kind="title" tone="primary">
              {p}
            </Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  }
  return (
    <WidgetFrame size="L" icon={icon} title="Subscriptions" chip={<Chip>5 active</Chip>}>
      <Hero unit="a month">$81.47</Hero>
      <Stack gap={8}>
        {SUBS.map(([n, d, p]) => (
          <Row key={n} gap={8}>
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption" tone="primary">
                Renews {d}
              </Text>
            </Stack>
            <Text kind="title" tone="primary">
              {p}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Bills due (289:31315) ---------- */

const BILLS: [string, string, string, string][] = [
  ["Electricity", "$84.20", "Tue 8 Dec", "In 3 days"],
  ["Internet", "$60.00", "Thu 10 Dec", "In 5 days"],
  ["Phone", "$35.00", "Mon 14 Dec", "In 9 days"],
];

function BillsDue({ size }: V) {
  const icon = <KitReceipt16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Next bill">
        <Stack gap={4}>
          <Hero>$84.20</Hero>
          <Text tone="primary">Electricity, Tue 8 Dec</Text>
        </Stack>
        <Chip tone="warning">In 3 days</Chip>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Bills due" chip={<Chip icon={<KitCalendar16 />}>$179.20 in 9 days</Chip>}>
        {BILLS.map(([n, v, d]) => (
          <Row key={n} gap={8} align="baseline">
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Grow>
              <Text kind="caption" tone="primary">
                {d}
              </Text>
            </Grow>
            <Text kind="title" tone="primary">
              {v}
            </Text>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Bills due"
      chip={<Chip icon={<KitCalendar16 />}>Next 9 days</Chip>}
      footer={
        <Button full icon={<KitCheck16 />}>
          Mark Electricity paid
        </Button>
      }
    >
      <Hero unit="in 3 bills">$179.20</Hero>
      <Stack gap={8}>
        {BILLS.map(([n, v, d, when], i) => (
          <Row key={n} gap={8}>
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}, {v}
              </Text>
              <Text kind="caption" tone="primary">
                Due {d}
              </Text>
            </Stack>
            <Chip tone={i === 0 ? "warning" : "neutral"}>{when}</Chip>
          </Row>
        ))}
      </Stack>
      <Text tone="primary">Last month: $212.40 in 4 bills</Text>
    </WidgetFrame>
  );
}

/* ---------- Savings goal (289:31486) ---------- */

function SavingsGoal({ size }: V) {
  const { soon } = useHost();
  const icon = <KitPiggyBank16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Trip">
        {soon ? (
          <RingRow p={0.83} value="83%" caption="saved" stroke={8} />
        ) : (
          <Ring p={0.83} d={88} stroke={8}>
            <RingValue>83%</RingValue>
          </Ring>
        )}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Holiday trip, Sat 19 Dec"
        chip={<Chip icon={<KitCalendar16 />}>13 days</Chip>}
        footer={
          <Stack gap={8} grow>
            <Meter p={0.83} />
            <Text kind="caption" tone="primary">
              $260 to go, about $20 a day
            </Text>
          </Stack>
        }
      >
        <Hero unit="of $1,500">$1,240</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Holiday trip"
      chip={<Chip icon={<KitCalendar16 />}>Sat 19 Dec</Chip>}
      footer={
        <Button full accent icon={<KitAdd16 />}>
          Add to savings
        </Button>
      }
    >
      <Row gap={24}>
        <Ring p={0.83} d={120} stroke={10}>
          <RingValue>83%</RingValue>
          <Text kind="caption" tone="primary">
            saved
          </Text>
        </Ring>
        <Stats
          rows={[
            ["Saved", "$1,240 of $1,500"],
            ["To go", "$260"],
            ["Per day", "About $20"],
          ]}
        />
      </Row>
      <Text tone="primary">On track for 19 Dec at about $20 a day</Text>
    </WidgetFrame>
  );
}

export const MONEY: Record<string, Face> = {
  "Exchange rates": { icon: KitCurrencyExchange16, icon20: KitCurrencyExchange20, View: ExchangeRates },
  Budget: { icon: KitChartPie16, icon20: KitChartPie20, View: Budget },
  Subscriptions: { icon: KitSync16, icon20: KitSync20, View: Subscriptions },
  "Bills due": { icon: KitReceipt16, icon20: KitReceipt20, View: BillsDue },
  "Savings goal": { icon: KitPiggyBank16, icon20: KitPiggyBank20, View: SavingsGoal },
};
