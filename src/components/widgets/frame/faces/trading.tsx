"use client";

/**
 * Trading on the WidgetFrame (round 16). Figma Widgets page, section Trading
 * (297:31142), the "X - variants" frames, Size S, M, L in Clear Light and Dark;
 * Crypto watchlist from the Hero set (66:1698). Prices draw in their move (up
 * green, down red), as in Figma, through Area's and Spark's `tone`.
 *
 * Spec over Figma: list rows keep one gap (Figma's M lists drop the last row
 * lower); Crypto watchlist S gets the header title Figma leaves out, and
 * (round 44, owner: no two cards on a desk with the same content) its S, M and
 * L lead with Ethereum (M lists Ethereum and Solana), so they never repeat Crypto price's Bitcoin; Market
 * hours L puts its sentence in the footer. MetaTrader 5 has no logo here, so MT5
 * positions uses a Kitset glyph. Sample prices and tickers only (FLDN, PPLN,
 * NWAV, KLMR are made up); real names are integration labels.
 */

import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitBell16 } from "@/components/icons/kitset/KitBell16";
import { KitBell20 } from "@/components/icons/kitset/KitBell20";
import { KitChartBar16 } from "@/components/icons/kitset/KitChartBar16";
import { KitChartBar20 } from "@/components/icons/kitset/KitChartBar20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCurrencyExchange16 } from "@/components/icons/kitset/KitCurrencyExchange16";
import { KitCurrencyExchange20 } from "@/components/icons/kitset/KitCurrencyExchange20";
import { KitGlobeClock16 } from "@/components/icons/kitset/KitGlobeClock16";
import { KitGlobeClock20 } from "@/components/icons/kitset/KitGlobeClock20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitTrendUp16 } from "@/components/icons/kitset/KitTrendUp16";
import { KitTrendUp20 } from "@/components/icons/kitset/KitTrendUp20";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { Area, Button, Chip, Meter, Segmented, Spark, Toggle, Well } from "../parts";
import { Grow, Hero, Row, Small, Stack, Text, WidgetFrame, type Face, type Tone, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };
type Move = "up" | "down";

const logo = (b: Brand, d: 16 | 20 | 28 | 40 = 16) => <BrandLogo brand={b} className={d === 16 ? "h-4 w-4" : d === 20 ? "h-5 w-5" : d === 28 ? "h-7 w-7" : "h-10 w-10"} />;
const brandIcon = (b: Brand) => {
  const I = ({ className }: { className?: string }) => <BrandLogo brand={b} className={className ?? "h-4 w-4"} />;
  I.displayName = `${b}Icon`;
  return I;
};
const BtcIcon = brandIcon("Bitcoin");
const EthIcon = brandIcon("Ethereum");

const BTC = [0.3, 0.36, 0.22, 0.34, 0.5, 0.46, 0.64, 0.76, 0.7, 0.84, 0.96, 0.9, 0.8];

/** Three stats in wells, label over value. */
function Wells({ rows }: { rows: [string, string][] }) {
  return (
    <Row gap={8} align="stretch">
      {rows.map(([k, v]) => (
        <Well key={k} pad={12} gap={4} grow>
          <Text>{k}</Text>
          <Text kind="title" tone="primary">
            {v}
          </Text>
        </Well>
      ))}
    </Row>
  );
}

/* ---------- Crypto price (298:32113) ---------- */

function CryptoPrice({ size }: V) {
  const icon = <BtcIcon className="h-4 w-4" />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Bitcoin"
        footer={
          <Row between grow>
            <Chip tone="up">+2.4%</Chip>
            <Text tone="primary">24h</Text>
          </Row>
        }
      >
        <Hero>$97.4k</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Bitcoin, BTC" chip={<Chip tone="up">+2.4% today</Chip>} exception="chartRow">
        <Row gap={8} align="end">
          <Stack gap={4}>
            <Hero>$97,420</Hero>
            <Text kind="caption" tone="primary">
              24h high $98,150, low $94,880
            </Text>
          </Stack>
          <Grow>
            <Area pts={BTC.slice(4)} h={36} tone="up" />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Bitcoin, BTC" chip={<Segmented items={["1D", "1W", "1M"]} />}>
      <Row gap={12}>
        <Hero>$97,420</Hero>
        <Chip tone="up">+2.4%</Chip>
      </Row>
      <Area pts={BTC} tone="up" />
      <Wells
        rows={[
          ["24h high", "$98,150"],
          ["24h low", "$94,880"],
          ["Volume", "$41.2B"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Price alert (298:31633) ---------- */

const ALERTS: [Brand, string, string, number][] = [
  ["Bitcoin", "BTC above $100,000", "2.6% away", 0.974],
  ["Ethereum", "ETH below $3,400", "5.9% away", 0.94],
  ["Solana", "SOL above $250", "16.7% away", 0.83],
];

function PriceAlert({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={<BtcIcon className="h-4 w-4" />}
        title="BTC above"
        footer={
          <Stack gap={8} grow>
            <Meter p={0.974} tone="warn" />
            <Text kind="caption" tone="primary">
              $97.4k now, 2.6% away
            </Text>
          </Stack>
        }
      >
        <Hero>$100K</Hero>
      </WidgetFrame>
    );
  const icon = <KitBell16 />;
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Price alerts" chip={<Chip>3 active</Chip>} footer={<Text kind="caption" tone="primary">SOL crossed $210 at 14:12</Text>}>
        {ALERTS.slice(0, 2).map(([b, t, away, p]) => (
          <Stack key={t} gap={4}>
            <Row gap={8}>
              {logo(b)}
              <Grow>
                <Text kind="title" tone="primary">
                  {t}
                </Text>
              </Grow>
              <Text tone="primary">{away}</Text>
            </Row>
            <Meter p={p} h={4} tone="warn" />
          </Stack>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Price alerts"
      chip={<Button icon={<KitAdd16 />}>Add alert</Button>}
      footer={<Text kind="caption" tone="primary">Alerts arrive as a Windows notification.</Text>}
    >
      <Stack gap={12}>
        {ALERTS.map(([b, t, away]) => (
          <Row key={t} gap={8}>
            {logo(b, 20)}
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {t}
              </Text>
              <Text kind="caption" tone="primary">
                {away}
              </Text>
            </Stack>
            <Toggle />
          </Row>
        ))}
      </Stack>
      <Well row pad={12} gap={8}>
        <Stack gap={0} grow>
          <Text kind="title" tone="primary">
            SOL crossed $210
          </Text>
          <Text kind="caption" tone="primary">
            Today at 14:12
          </Text>
        </Stack>
        <Chip tone="success" icon={<KitCheck16 />}>
          Triggered
        </Chip>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Crypto watchlist (66:1698) ---------- */

type Coin = [Brand, string, string, string, string, Move, number[]];
const COINS: Coin[] = [
  ["Bitcoin", "Bitcoin", "BTC", "$97,420", "2.4%", "up", [0.3, 0.4, 0.28, 0.5, 0.44, 0.62, 0.56, 0.8, 0.74, 0.92]],
  ["Ethereum", "Ethereum", "ETH", "$3,612", "1.1%", "up", [0.3, 0.5, 0.2, 0.46, 0.4, 0.7, 0.54, 0.86, 0.66, 0.9]],
  ["Solana", "Solana", "SOL", "$214.30", "0.8%", "down", [0.8, 0.96, 0.66, 0.82, 0.5, 0.66, 0.34, 0.5, 0.24, 0.3]],
];

function CoinRow({ c }: { c: Coin }) {
  const [b, n, sym, price, move, dir, pts] = c;
  return (
    <Row gap={12}>
      {logo(b, 28)}
      <Stack gap={0} grow>
        <Text kind="title" tone="primary">
          {n}
        </Text>
        <Text kind="caption" tone="primary">
          {sym}
        </Text>
      </Stack>
      <Spark pts={pts} w={56} h={20} tone={dir} />
      <Stack gap={4} align="end" style={{ width: 72 }}>
        <Text kind="title" tone="primary">
          {price}
        </Text>
        <Chip tone={dir}>{move}</Chip>
      </Stack>
    </Row>
  );
}

function CryptoWatchlist({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<EthIcon className="h-4 w-4" />} title="ETH" chip={<Chip tone="up">1.1%</Chip>} footer={<Area pts={COINS[1][6]} h={28} tone="up" />}>
        <Hero>$3,612</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitTrendUp16 />} title="Watchlist">
        <CoinRow c={COINS[1]} />
        <CoinRow c={COINS[2]} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitTrendUp16 />} title="Watchlist" chip={<Segmented items={["1D", "1W", "1M"]} />}>
      <Row gap={8}>
        {logo("Ethereum", 28)}
        <Hero>$3,612</Hero>
        <Chip tone="up">1.1%</Chip>
      </Row>
      <Area pts={COINS[1][6]} h={72} tone="up" />
      <Stack gap={12}>
        <CoinRow c={COINS[0]} />
        <CoinRow c={COINS[2]} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Forex pairs (298:32347) ---------- */

const PAIRS: [string, string, string, Tone][] = [
  ["EUR/USD", "1.1574", "−0.2%", "down"],
  ["GBP/USD", "1.3495", "+0.1%", "up"],
  ["USD/JPY", "153.20", "+0.4%", "up"],
  ["AUD/USD", "0.6612", "+0.1%", "up"],
  ["USD/CAD", "1.3906", "0.0%", "primary"],
  ["USD/CHF", "0.8051", "+0.1%", "primary"],
  ["EUR/GBP", "0.8577", "−0.1%", "primary"],
];

function ForexPairs({ size }: V) {
  const icon = <KitCurrencyExchange16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="EUR/USD"
        footer={
          <Row between grow>
            <Chip tone="down">−0.2%</Chip>
            <Text tone="primary">Closed</Text>
          </Row>
        }
      >
        <Hero>1.1574</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Forex" chip={<Chip icon={<KitClock16 />}>Opens Sun 17:00</Chip>}>
        {PAIRS.slice(0, 3).map(([p, v, d, t]) => (
          <Row key={p} gap={8}>
            <span style={{ width: 62 }}>
              <Text tone="primary">{p}</Text>
            </span>
            <Grow>
              <Small>{v}</Small>
            </Grow>
            <Chip tone={t === "down" ? "down" : "up"}>{d}</Chip>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Forex pairs" chip={<Chip>Market closed</Chip>} footer={<Text kind="caption" tone="primary">Friday close. Opens Sun 17:00 New York time.</Text>} gap={8}>
      {PAIRS.map(([p, v, d, t]) => (
        <Row key={p} gap={8}>
          <span style={{ width: 62 }}>
            <Text tone="primary">{p}</Text>
          </span>
          <Grow>
            <Small>{v}</Small>
          </Grow>
          <Text tone={t}>{d}</Text>
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Stock ticker (298:32558) ---------- */

const STOCKS: [string, string, string, string, Move][] = [
  ["FLDN", "Fieldnote", "$48.62", "+1.8%", "up"],
  ["PPLN", "Paperlane", "$112.40", "−0.6%", "down"],
  ["NWAV", "Northwave", "$27.15", "+3.2%", "up"],
  ["KLMR", "Kelmar Foods", "$63.08", "−0.4%", "down"],
];
const FLDN = [0.3, 0.4, 0.2, 0.56, 0.66, 0.5, 0.74, 0.92, 0.8, 0.86];

function StockTicker({ size }: V) {
  const icon = <KitTrendUp16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="FLDN"
        footer={
          <Row between grow>
            <Chip tone="up">+1.8%</Chip>
            <Text tone="primary">Fri close</Text>
          </Row>
        }
      >
        <Hero>$48.62</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Stocks" chip={<Chip icon={<KitClock16 />}>Opens Mon 09:30</Chip>}>
        {STOCKS.slice(0, 3).map(([t, n, p, d, m]) => (
          <Row key={t} gap={8}>
            <span style={{ width: 44 }}>
              <Text kind="title" tone="primary">
                {t}
              </Text>
            </span>
            <Grow>
              <Text tone="primary">{n}</Text>
            </Grow>
            <Text kind="title" tone="primary">
              {p}
            </Text>
            <Chip tone={m}>{d}</Chip>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Fieldnote, FLDN" chip={<Chip>Market closed</Chip>} footer={<Text kind="caption" tone="primary">Friday close. Sample tickers.</Text>}>
      <Row gap={12}>
        <Hero>$48.62</Hero>
        <Chip tone="up">+1.8%</Chip>
      </Row>
      <Area pts={FLDN} h={64} tone="up" />
      <Stack gap={12}>
        {STOCKS.slice(1).map(([t, n, p, d, m]) => (
          <Row key={t} gap={8}>
            <Text kind="title" tone="primary">
              {t}
            </Text>
            <Grow>
              <Text tone="primary">{n}</Text>
            </Grow>
            <Text kind="title" tone="primary">
              {p}
            </Text>
            <span style={{ width: 40, textAlign: "right" }}>
              <Text tone={m}>{d}</Text>
            </span>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Market hours (298:32775) ---------- */

const MARKETS: [string, string, string | null][] = [
  ["Crypto", "Always open", null],
  ["Sydney, forex", "Sun 17:00", "In 19h 33m"],
  ["Tokyo", "Sun 19:00", "In 21h 33m"],
  ["London", "Mon 03:00", "In 29h 33m"],
  ["New York stocks", "Mon 09:30", "In 36h 03m"],
];

function MarketHours({ size }: V) {
  const icon = <KitGlobeClock16 />;
  const ny = <Chip icon={<KitClock16 />}>New York time</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Forex"
        footer={
          <Text tone="primary" wrap>
            Sun 17:00, Sydney session
          </Text>
        }
      >
        <Hero unit="33m">19h</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Market hours" chip={ny}>
        {[MARKETS[0], MARKETS[1], MARKETS[4]].map(([n, t, inn]) => (
          <Row key={n} gap={8}>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Grow>
              <Text tone="primary">{t}</Text>
            </Grow>
            {inn ? <Text tone="primary">{inn}</Text> : <Chip tone="success">Open</Chip>}
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Market hours" chip={ny} gap={8} footer={<Text tone="primary">Forex opens Sun 17:00, in 19h 33m</Text>}>
      {MARKETS.map(([n, t, inn]) => (
        <Row key={n} gap={8}>
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption" tone="primary">
              {t}
            </Text>
          </Stack>
          {inn ? <Chip icon={<KitTimer16 />}>{inn}</Chip> : <Chip tone="success">Open</Chip>}
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- MT5 positions (298:32954) ---------- */

const POSITIONS: [string, string, string, string, Move][] = [
  ["EURUSD", "Buy 0.50", "1.1532 to 1.1574", "+$210.00", "up"],
  ["GBPUSD", "Sell 0.30", "1.3521 to 1.3495", "+$78.00", "up"],
  ["USDJPY", "Buy 0.20", "153.80 to 153.20", "−$78.00", "down"],
];

function Mt5Positions({ size }: V) {
  const icon = <KitChartBar16 />;
  const closed = <Chip>Market closed</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="MT5" footer={<Text tone="primary">3 open, market closed</Text>}>
        <Small tone="up">+$210.00</Small>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="MT5, +$210.00" chip={closed}>
        {POSITIONS.map(([p, side, , v, m]) => (
          <Row key={p} gap={8} align="baseline">
            <Text kind="title" tone="primary">
              {p}
            </Text>
            <Grow>
              <Text tone="primary">{side}</Text>
            </Grow>
            <Text kind="title" tone={m}>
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
      title="MT5 positions"
      chip={closed}
      footer={
        <Well row pad={12} gap={8} grow>
          <Grow>
            <Text tone="primary">Balance $10,000.00</Text>
          </Grow>
          <Text tone="primary">Equity $10,210.00</Text>
        </Well>
      }
    >
      <Hero unit="floating" tone="up">
        +$210.00
      </Hero>
      <Stack gap={12}>
        {POSITIONS.map(([p, side, range, v, m]) => (
          <Row key={p} gap={8}>
            <Stack gap={0} grow>
              <Row gap={8}>
                <Text kind="title" tone="primary">
                  {p}
                </Text>
                <Text kind="title" tone="primary">
                  {side}
                </Text>
              </Row>
              <Text kind="caption" tone="primary">
                {range}
              </Text>
            </Stack>
            <Text kind="title" tone={m}>
              {v}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

export const TRADING: Record<string, Face> = {
  "Crypto price": { icon: BtcIcon, View: CryptoPrice },
  "Price alert": { icon: KitBell16, icon20: KitBell20, View: PriceAlert },
  "Crypto watchlist": { icon: KitTrendUp16, icon20: KitTrendUp20, View: CryptoWatchlist },
  "Forex pairs": { icon: KitCurrencyExchange16, icon20: KitCurrencyExchange20, View: ForexPairs },
  "Stock ticker": { icon: KitTrendUp16, icon20: KitTrendUp20, View: StockTicker },
  "Market hours": { icon: KitGlobeClock16, icon20: KitGlobeClock20, View: MarketHours },
  "MT5 positions": { icon: KitChartBar16, icon20: KitChartBar20, View: Mt5Positions },
};

