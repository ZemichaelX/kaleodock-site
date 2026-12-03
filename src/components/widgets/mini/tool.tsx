"use client";

/** Utilities, Trading, Social and the odd one out: sample data, real coin and social logos. */

import { Pause16Filled } from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { T } from "@/components/widgets/ui";
import type { Brand } from "@/lib/widgetCatalog";
import { BAD, Badge, Bar, Bars, Cap, Change, Chip, Dot, MUTED, OK, Ring, Rows, Spark, Stats, Toggle, Val, type Row, type Z } from "./parts";
import { KV, KVSmall, LTop, MSplit } from "./kinds";
import { MarketHours } from "./live";

export type ToolId =
  | "clip"
  | "screen"
  | "awake"
  | "timer"
  | "stopwatch"
  | "health"
  | "buds"
  | "watchlist"
  | "alert"
  | "crypto"
  | "forex"
  | "ticker"
  | "hours"
  | "mt5"
  | "youtube"
  | "instagram"
  | "x"
  | "tiktok"
  | "sports"
  | "event";

const CLIPS: Row[] = [
  { l: "#1F7A6B", r: "now", c: "#1F7A6B", mono: true },
  { l: "kaleodock.com/widgets", r: "2m" },
  { l: "npm run dev", r: "9m", mono: true },
  { l: "Meeting moved to 3pm", r: "14m" },
  { l: "Invoice 0142.pdf", r: "1h" },
  { l: "hello@kaleodock.com", r: "2h" },
];

const COINS: { b: Brand; sym: string; price: string; ch: string; seed: number }[] = [
  { b: "Bitcoin", sym: "BTC", price: "$96,840", ch: "+2.1%", seed: 21 },
  { b: "Ethereum", sym: "ETH", price: "$3,412", ch: "−0.8%", seed: 22 },
  { b: "Solana", sym: "SOL", price: "$238.50", ch: "+4.6%", seed: 23 },
];

const PAIRS: [string, string, string, number][] = [
  ["EUR/USD", "1.0712", "+0.18%", 31],
  ["GBP/USD", "1.2694", "+0.05%", 32],
  ["USD/JPY", "151.42", "−0.31%", 33],
  ["AUD/USD", "0.6538", "+0.22%", 34],
  ["USD/CHF", "0.8841", "−0.12%", 35],
];

/** Index CFD names, as brokers list them. */
const INDICES: [string, string, string][] = [
  ["US 500", "6,032", "+0.4%"],
  ["US Tech 100", "21,410", "−0.2%"],
  ["UK 100", "8,312", "+0.3%"],
  ["Germany 40", "19,870", "+0.6%"],
  ["Japan 225", "38,910", "−0.5%"],
];

const POSITIONS: [string, string, string, string][] = [
  ["EURUSD", "Buy 0.50", "+$42.10", "1.0688"],
  ["XAUUSD", "Sell 0.10", "−$8.40", "2,641.2"],
  ["US500", "Buy 0.20", "+$12.60", "6,018.4"],
  ["GBPJPY", "Sell 0.30", "−$12.60", "192.31"],
];

const down = (v: string) => v.startsWith("−");

/** A price line, green when up and red when down. */
function PriceRow({ logo, sym, name, price, ch, seed, z }: { logo?: Brand; sym: string; name?: string; price: string; ch: string; seed: number; z: Z }) {
  const big = z === "l";
  return (
    <span className={`flex min-w-0 items-center gap-2.5 ${big ? "h-11" : ""} ${z === "s" ? T.label : T.row}`}>
      {logo && <BrandLogo brand={logo} className={big ? "h-7 w-7" : z === "s" ? "h-4 w-4" : "h-5 w-5"} />}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`${T.ink} truncate font-semibold`}>{sym}</span>
        {big && name && <span className={`${T.cap} ${T.ink2} truncate`}>{name}</span>}
      </span>
      {big && <Spark seed={seed} tone={down(ch) ? BAD : OK} h={24} n={14} fill={false} className="!w-16" />}
      {z !== "s" && <span className={`${T.ink} ${T.num} shrink-0 text-right ${big ? "w-[76px]" : ""}`}>{price}</span>}
      <span className={`flex shrink-0 justify-end ${z === "s" ? "" : "w-[60px]"}`}>
        <Change v={ch} />
      </span>
    </span>
  );
}

/** A follower count: the number, the week's change, and a line for the month. */
function Followers({ v, d, seed, label = "followers", z, foot }: { v: string; d: string; seed: number; label?: string; z: Z; foot?: ReactNode }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-1">
        <Val v={v} s={label} z="s" />
        <Change v={`${d} this week`} />
      </span>
    );
  if (z === "m")
    return (
      <MSplit
        align="items-end"
        left={
          <span className="flex flex-col gap-1">
            <Val v={v} s={label} z="m" />
            <Change v={`${d} this week`} big />
          </span>
        }
        right={<Spark seed={seed} n={18} h={56} />}
      />
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col">
      <span className="flex items-end justify-between gap-2">
        <Val v={v} s={label} z="l" />
        <span className="pb-1">
          <Change v={`${d} this week`} big />
        </span>
      </span>
      <span className="mt-3 flex min-h-0 flex-1 flex-col justify-center gap-1">
        <Spark seed={seed} n={28} grid h={72} />
        <Cap right="today">30 days ago</Cap>
      </span>
      {foot && <span className="mt-3">{foot}</span>}
    </span>
  );
}

function Crest({ c, big }: { c: string; big?: boolean }) {
  return <span className={`block shrink-0 rounded-b-[6px] rounded-t-[2px] ${big ? "h-5 w-4" : "h-3.5 w-3"}`} style={{ background: c }} />;
}

/** Made-up clubs: home, colour, goals, away, colour, goals, the clock. */
const MATCHES: [string, string, number, string, string, number, string][] = [
  ["Harbour", "#3F7FD8", 2, "Rovers", "#D8452F", 1, "78'"],
  ["Athletic", "#2E9E6A", 0, "Wanderers", "#F2B45A", 0, "HT"],
  ["Northgate", "#8B7CF6", 3, "Albion", "#E8558B", 2, "FT"],
  ["Eastfield", "#1F7A6B", 1, "Castle", "#C98A1E", 1, "FT"],
];

const LIVE_RED = "#D8452F";

export function Tool({ id, z }: { id: ToolId; z: Z }): ReactNode {
  const s = z === "s";
  const l = z === "l";
  switch (id) {
    case "clip":
      if (s) return <Rows rows={CLIPS.map((c) => ({ ...c, r: undefined }))} z="s" n={3} />;
      if (z === "m") return <Rows rows={CLIPS} z="m" n={3} />;
      return (
        <span className="flex w-full flex-col gap-2">
          <Cap right="Win V">25 items, kept on this PC</Cap>
          <Rows rows={CLIPS} z="l" n={6} lines />
        </span>
      );
    case "screen": {
      const apps: [string, number, string][] = [
        ["Editor", 0.82, "2h 10m"],
        ["Browser", 0.54, "1h 25m"],
        ["Chat", 0.3, "48m"],
        ["Music", 0.18, "29m"],
      ];
      if (s)
        return (
          <span className="flex w-full flex-col gap-1.5">
            <Val v="4h 52m" s="today" z="s" />
            <Bars seed={3} n={7} h={22} hi={2} />
          </span>
        );
      if (z === "m")
        return <MSplit align="items-end" left={<Val v="4h 52m" s="today, this PC" z="m" />} right={<Bars seed={3} n={7} h={48} hi={2} labels={["M", "T", "W", "T", "F", "S", "S"]} />} />;
      return (
        <LTop
          top={<Val v="4h 52m" s="today, on this PC only" z="l" />}
          mid={<Bars seed={3} n={7} h={40} hi={2} labels={["M", "T", "W", "T", "F", "S", "S"]} />}
          foot={
            <span className="flex flex-col gap-2.5">
              {apps.slice(0, 3).map(([name, p, t]) => (
                <span key={name} className={`grid grid-cols-[64px_1fr_52px] items-center gap-2.5 ${T.row}`}>
                  <span className={`${T.ink} truncate`}>{name}</span>
                  <Bar p={p} />
                  <span className={`${T.ink2} ${T.num} text-right`}>{t}</span>
                </span>
              ))}
            </span>
          }
        />
      );
    }
    case "awake": {
      if (s)
        return (
          <span className="flex w-full items-center justify-between gap-2">
            <span className="flex min-w-0 flex-col">
              <span className={`${T.title} ${T.ink} truncate`}>Awake</span>
              <span className={`${T.label} ${T.ink2} truncate`}>until 18:00</span>
            </span>
            <Toggle on />
          </span>
        );
      const head = (
        <span className="flex w-full items-center justify-between gap-3">
          <Val v="Staying awake" s="until 18:00, then back to normal" z="m" />
          <Toggle on big />
        </span>
      );
      if (z === "m") return head;
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              {head}
              <span className="flex flex-wrap gap-1.5">
                <Chip v="30 min" />
                <Chip v="1 hour" />
                <Chip v="Until 18:00" on />
                <Chip v="Always" />
              </span>
            </span>
          }
          foot={
            <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
              {(
                [
                  ["Keep the screen on", true],
                  ["Only while plugged in", false],
                ] as const
              ).map(([k, on]) => (
                <span key={k} className={`flex h-10 items-center justify-between gap-3 ${T.row}`}>
                  <span className={T.ink}>{k}</span>
                  <Toggle on={on} />
                </span>
              ))}
            </span>
          }
        />
      );
    }
    case "timer":
      if (s)
        return (
          <span className="flex min-w-0 items-center gap-3">
            <Ring p={0.62} v="7:24" d={64} />
            <span className="flex min-w-0 flex-col">
              <span className={`${T.title} ${T.ink} truncate`}>Pasta</span>
              <span className={`${T.label} ${T.ink2}`}>of 12 min</span>
            </span>
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 items-center gap-4">
            <Ring p={0.62} v="7:24" d={76} />
            <span className="flex min-w-0 flex-col gap-2">
              <span className="flex min-w-0 flex-col">
                <span className={`${T.title} ${T.ink} truncate`}>Pasta</span>
                <span className={`${T.label} ${T.ink2}`}>7 min 24 s left of 12</span>
              </span>
              <span className="flex gap-1.5">
                <Chip v="+1 min" />
                <Chip v="Pause" on />
              </span>
            </span>
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col items-center">
          <Ring p={0.62} v="7:24" d={160} sub="Pasta" />
          <span className="mt-auto flex w-full items-center justify-center gap-2">
            <Chip v="+1 min" />
            <span className="grid h-8 w-8 place-items-center rounded-[8px] bg-[var(--accent)] text-[var(--accent-ink)]">
              <Pause16Filled className="h-4 w-4" aria-hidden />
            </span>
            <Chip v="Reset" />
          </span>
        </span>
      );
    case "stopwatch": {
      const laps: [string, string][] = [
        ["Lap 3", "0:27.9"],
        ["Lap 2", "0:28.4"],
        ["Lap 1", "0:28.3"],
      ];
      if (s) return <Val v="01:24.6" s="Lap 3, 0:27.9" z="s" mono />;
      const list = (
        <span className="flex w-full flex-col gap-1">
          {laps.map(([k, t], i) => (
            <span key={k} className={`flex justify-between gap-2 ${T.label}`}>
              <span className={T.ink2}>{k}</span>
              <span className={`${i === 0 ? T.ink : T.ink2} ${T.num}`}>{t}</span>
            </span>
          ))}
        </span>
      );
      if (z === "m") return <MSplit left={<Val v="01:24.6" z="m" mono />} right={list} />;
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              <Val v="01:24.6" s="running" z="l" mono />
              <span className="flex gap-1.5">
                <Chip v="Lap" />
                <Chip v="Stop" on />
              </span>
            </span>
          }
          foot={<KV d={laps.map(([k, t]) => [k, t])} n={3} />}
        />
      );
    }
    case "health":
      if (s)
        return (
          <span className="flex w-full flex-col gap-2">
            <Val v="92%" s="battery health" z="s" />
            <Bar p={0.92} />
          </span>
        );
      if (z === "m")
        return (
          <MSplit
            left={<Val v="92%" s="battery health" z="m" />}
            right={
              <KVSmall
                d={[
                  ["Full charge", "52.4 Wh"],
                  ["Cycles", "312"],
                ]}
              />
            }
          />
        );
      return (
        <LTop
          top={<Val v="92%" s="battery health, good" z="l" />}
          mid={
            <span className="flex flex-col gap-1">
              <Spark seed={24} n={12} grid h={56} />
              <Cap right="now">12 months ago</Cap>
            </span>
          }
          foot={
            <Stats
              items={[
                ["Full charge", "52.4 Wh"],
                ["Design", "57.0 Wh"],
                ["Cycles", "312"],
              ]}
            />
          }
        />
      );
    case "buds": {
      const parts: [string, number][] = [
        ["Left", 0.8],
        ["Right", 0.76],
        ["Case", 0.4],
      ];
      if (s)
        return (
          <span className="flex w-full flex-col gap-2">
            {parts.map(([k, p]) => (
              <span key={k} className={`grid grid-cols-[36px_1fr_24px] items-center gap-2 ${T.label}`}>
                <span className={T.ink2}>{k}</span>
                <Bar p={p} />
                <span className={`${T.ink} ${T.num} text-right font-semibold`}>{Math.round(p * 100)}</span>
              </span>
            ))}
          </span>
        );
      const rings = (d: number) => (
        <span className="grid w-full grid-cols-3 gap-3">
          {parts.map(([k, p]) => (
            <span key={k} className="flex flex-col items-center gap-1">
              <Ring p={p} v={`${Math.round(p * 100)}`} d={d} />
              <span className={`${T.label} ${T.ink2}`}>{k}</span>
            </span>
          ))}
        </span>
      );
      if (z === "m") return rings(60);
      return (
        <LTop
          top={<Val v="Earbuds" s="Connected, about 5 h left" z="m" />}
          mid={rings(76)}
          foot={<Rows z="l" n={1} rows={[{ l: "Headset", r: "64%", c: MUTED, tag: "Not connected" }]} />}
        />
      );
    }
    case "watchlist":
      if (s)
        return (
          <span className="flex w-full flex-col gap-1.5">
            {COINS.map((c) => (
              <PriceRow key={c.sym} logo={c.b} sym={c.sym} price={c.price} ch={c.ch} seed={c.seed} z="s" />
            ))}
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full flex-col gap-1.5">
            {COINS.map((c) => (
              <PriceRow key={c.sym} logo={c.b} sym={c.sym} price={c.price} ch={c.ch} seed={c.seed} z="m" />
            ))}
          </span>
        );
      return (
        <LTop
          top={<Val v="+1.9%" s="the watchlist today, on average" z="l" />}
          foot={
            <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
              {COINS.map((c) => (
                <PriceRow key={c.sym} logo={c.b} sym={c.sym} price={c.price} ch={c.ch} seed={c.seed} z="l" />
              ))}
            </span>
          }
        />
      );
    case "alert": {
      const track = (
        <span className="flex w-full flex-col gap-1.5">
          <span className="relative block h-1.5 w-full rounded-full bg-[rgb(var(--ink-rgb)/0.12)]">
            <span className="absolute inset-y-0 left-0 w-[78%] rounded-full bg-[var(--accent)]" />
            <span className="absolute -top-[3px] right-0 block h-3 w-[3px] rounded-full bg-[var(--ink)]" />
          </span>
          {!s && <Cap right="Target $100,000">Now $96,840</Cap>}
        </span>
      );
      const label = (
        <span className={`${T.label} ${T.ink2} flex items-center gap-1.5`}>
          <BrandLogo brand="Bitcoin" className="h-4 w-4" /> BTC above
        </span>
      );
      if (s)
        return (
          <span className="flex w-full min-w-0 flex-col gap-1.5">
            {label}
            <span className={`${T.d24} ${T.ink}`}>$100K</span>
            {track}
          </span>
        );
      const head = (
        <span className="flex w-full items-end justify-between gap-3">
          <span className="flex min-w-0 flex-col">
            {label}
            <span className={`${l ? T.d48 : T.d32} ${T.ink}`}>$100,000</span>
          </span>
          <Badge c="var(--accent)" v="3.3% away" />
        </span>
      );
      if (z === "m")
        return (
          <span className="flex w-full flex-col gap-2">
            {head}
            <Bar p={0.78} />
          </span>
        );
      return (
        <LTop
          top={
            <span className="flex flex-col gap-3">
              {head}
              {track}
            </span>
          }
          foot={
            <Rows
              z="l"
              n={2}
              lines
              rows={[
                { l: "ETH below $3,200", r: "Armed", brand: "Ethereum" },
                { l: "SOL above $230", r: "Hit 09:14", brand: "Solana" },
              ]}
            />
          }
        />
      );
    }
    case "crypto": {
      const c = COINS[0];
      if (s)
        return (
          <span className="flex w-full flex-col gap-1">
            <Val v={c.price} z="s" />
            <Change v={`${c.ch} today`} />
            <Spark seed={c.seed} tone={OK} h={22} />
          </span>
        );
      if (z === "m")
        return (
          <MSplit
            align="items-end"
            left={
              <span className="flex flex-col gap-1">
                <Val v={c.price} s="Bitcoin, BTC" z="m" />
                <Change v={`${c.ch} today`} big />
              </span>
            }
            right={<Spark seed={c.seed} n={18} h={56} tone={OK} />}
          />
        );
      return (
        <span className="flex h-full w-full min-w-0 flex-col">
          <span className="flex items-end justify-between gap-3">
            <Val v={c.price} s="Bitcoin, BTC" z="l" />
            <span className="pb-1">
              <Change v={`${c.ch} today`} big />
            </span>
          </span>
          <span className="mt-3 flex min-h-0 flex-1 items-center">
            <Spark seed={c.seed} n={28} grid tone={OK} h={80} />
          </span>
          <span className="mt-3">
            <Stats
              items={[
                ["24h high", "$97,310"],
                ["24h low", "$94,020"],
                ["Volume", "$41B"],
              ]}
            />
          </span>
        </span>
      );
    }
    case "forex":
      if (s)
        return (
          <span className="flex w-full flex-col gap-1">
            <span className={`${T.label} ${T.ink2}`}>EUR/USD</span>
            <Val v="1.0712" z="s" />
            <Change v="+0.18%" />
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 flex-col ${l ? "divide-y divide-[var(--ink-4)]" : "gap-1.5"}`}>
          {PAIRS.slice(0, l ? 5 : 3).map(([pair, bid, ch, seed]) => (
            <span key={pair} className={`flex min-w-0 items-center gap-3 ${l ? "h-11" : ""} ${T.row}`}>
              <span className={`${T.ink} w-[64px] shrink-0 font-semibold`}>{pair}</span>
              <span className="min-w-0 flex-1">
                <Spark seed={seed} tone={down(ch) ? BAD : OK} h={l ? 24 : 16} fill={false} />
              </span>
              <span className={`${T.ink} ${T.num} w-[56px] shrink-0 text-right`}>{bid}</span>
              <span className="flex w-[58px] shrink-0 justify-end">
                <Change v={ch} />
              </span>
            </span>
          ))}
        </span>
      );
    case "ticker": {
      const tape = (
        <span className={`flex w-full min-w-0 items-center gap-4 overflow-hidden whitespace-nowrap rounded-[8px] bg-[var(--chip)] px-3 py-1.5 ${T.label} [mask-image:linear-gradient(90deg,#000_80%,transparent)]`}>
          {INDICES.map(([n, v, ch]) => (
            <span key={n} className={`flex shrink-0 items-center gap-1.5 ${T.num}`}>
              <span className={`${T.ink} font-semibold`}>{n}</span>
              <span className={T.ink2}>{v}</span>
              <Change v={ch} />
            </span>
          ))}
        </span>
      );
      if (s)
        return (
          <span className="flex w-full flex-col gap-1">
            <Val v="6,032" s="US 500" z="s" />
            <Change v="+0.4% today" />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 flex-col gap-2">
            <MSplit align="items-end" left={<Val v="6,032" s="US 500" z="m" />} right={<Spark seed={25} n={18} h={40} tone={OK} />} />
            {tape}
          </span>
        );
      return (
        <LTop
          top={<Val v="6,032" s="US 500, +0.4% today" z="l" />}
          foot={
            <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
              {INDICES.slice(1, 5).map(([n, v, ch]) => (
                <span key={n} className={`flex h-8 items-center justify-between gap-3 ${T.row}`}>
                  <span className={`${T.ink} truncate`}>{n}</span>
                  <span className="flex items-center gap-3">
                    <span className={`${T.ink} ${T.num}`}>{v}</span>
                    <span className="flex w-[52px] justify-end">
                      <Change v={ch} />
                    </span>
                  </span>
                </span>
              ))}
            </span>
          }
        />
      );
    }
    case "hours":
      return <MarketHours z={z} />;
    case "mt5": {
      const rows = (n: number, big: boolean) => (
        <span className={`flex w-full min-w-0 flex-col ${big ? "divide-y divide-[var(--ink-4)]" : "gap-1.5"}`}>
          {POSITIONS.slice(0, n).map(([sym, side, pl, at]) => (
            <span key={sym} className={`flex min-w-0 items-center gap-2 ${big ? "h-9" : ""} ${big ? T.row : T.label}`}>
              <span className={`${T.ink} shrink-0 font-semibold ${big ? "w-[60px]" : "min-w-0 truncate"}`}>{sym}</span>
              {big && (
                <span className={`inline-flex h-5 shrink-0 items-center gap-1 rounded-[6px] bg-[var(--chip)] px-1.5 ${T.cap} ${T.ink} font-semibold`}>
                  <Dot c={side.startsWith("Buy") ? OK : BAD} size={6} />
                  {side}
                </span>
              )}
              {big && <span className={`${T.ink2} ${T.num} min-w-0 flex-1 truncate`}>at {at}</span>}
              <span className={`flex shrink-0 justify-end ${big ? "w-[72px]" : "ml-auto"}`}>
                <Change v={pl} big={big} />
              </span>
            </span>
          ))}
        </span>
      );
      if (s) return <Val v="+$33.70" s="4 open positions" z="s" />;
      if (z === "m") return <MSplit left={<Val v="+$33.70" s="open P/L" z="m" />} right={rows(2, false)} />;
      return (
        <LTop
          top={
            <span className="flex items-end justify-between gap-3">
              <Val v="+$33.70" s="MetaTrader 5, open P/L" z="l" />
              <span className={`${T.label} ${T.ink2} ${T.num} pb-1 text-right`}>
                Equity
                <br />
                <b className={`${T.ink} font-semibold`}>$10,273.70</b>
              </span>
            </span>
          }
          foot={rows(4, true)}
        />
      );
    }
    case "youtube":
      return (
        <Followers
          v="48,215"
          d="+312"
          seed={26}
          label="subscribers"
          z={z}
          foot={
            <span className="flex min-w-0 items-center gap-3">
              <span className="relative block h-9 w-16 shrink-0 rounded-[6px] bg-[linear-gradient(135deg,#F2B45A,#D8452F_60%,#3A1E3F)]">
                <span className="absolute bottom-0.5 right-0.5 rounded-[4px] bg-[rgb(16_18_23/0.75)] px-1 text-[10px] font-semibold leading-[14px] text-[#F6F3EC]">12:40</span>
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={`${T.row} ${T.ink} truncate font-semibold`}>My desk setup, 2026</span>
                <span className={`${T.label} ${T.ink2} ${T.num}`}>12K views, 2 days ago</span>
              </span>
            </span>
          }
        />
      );
    case "instagram":
      return (
        <Followers
          v="8,940"
          d="+126"
          seed={27}
          z={z}
          foot={
            <Stats
              items={[
                ["Posts", "214"],
                ["Reach", "31K"],
                ["Saves", "1.2K"],
              ]}
            />
          }
        />
      );
    case "x":
      return (
        <Followers
          v="12.4K"
          d="+86"
          seed={28}
          z={z}
          foot={
            <Stats
              items={[
                ["Posts", "3,108"],
                ["Views", "212K"],
                ["Replies", "412"],
              ]}
            />
          }
        />
      );
    case "tiktok":
      return (
        <Followers
          v="31.2K"
          d="+1,040"
          seed={29}
          z={z}
          foot={
            <Stats
              items={[
                ["Likes", "402K"],
                ["Views", "1.8M"],
                ["Videos", "96"],
              ]}
            />
          }
        />
      );
    case "sports": {
      const [h, hc, hs, a, ac, as, t] = MATCHES[0];
      const live = (
        <span className={`flex items-center gap-1.5 ${T.cap} font-semibold ${T.ink}`}>
          <span className="live-dot block h-2 w-2 rounded-full" style={{ background: LIVE_RED }} />
          Live {t}
        </span>
      );
      if (s)
        return (
          <span className={`flex w-full flex-col gap-1 ${T.label}`}>
            {(
              [
                [h, hc, hs],
                [a, ac, as],
              ] as const
            ).map(([n, c, g]) => (
              <span key={n} className="flex items-center gap-2">
                <Crest c={c} />
                <span className={`${T.ink} min-w-0 flex-1 truncate`}>{n}</span>
                <span className={`${T.d18} ${T.ink}`}>{g}</span>
              </span>
            ))}
            {live}
          </span>
        );
      const main = (
        <span className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <span className="flex min-w-0 items-center justify-end gap-2">
            <span className={`${T.title} ${T.ink} truncate`}>{h}</span>
            <Crest c={hc} big />
          </span>
          <span className="flex flex-col items-center gap-0.5">
            <span className={`${l ? T.d48 : T.d32} ${T.ink}`}>
              {hs}:{as}
            </span>
            {live}
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <Crest c={ac} big />
            <span className={`${T.title} ${T.ink} truncate`}>{a}</span>
          </span>
        </span>
      );
      if (!l) return main;
      return (
        <LTop
          top={main}
          foot={
            <span className="flex w-full flex-col divide-y divide-[var(--ink-4)]">
              {MATCHES.slice(1).map(([h2, hc2, hs2, a2, ac2, as2, t2]) => (
                <span key={h2} className={`grid h-9 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_28px] items-center gap-2 ${T.row}`}>
                  <span className="flex min-w-0 items-center justify-end gap-1.5">
                    <span className={`${T.ink} truncate`}>{h2}</span>
                    <Crest c={hc2} />
                  </span>
                  <span className={`${T.ink} ${T.num} font-semibold`}>
                    {hs2}:{as2}
                  </span>
                  <span className="flex min-w-0 items-center gap-1.5">
                    <Crest c={ac2} />
                    <span className={`${T.ink} truncate`}>{a2}</span>
                  </span>
                  <span className={`${T.cap} ${T.ink2} text-right font-semibold`}>{t2}</span>
                </span>
              ))}
            </span>
          }
        />
      );
    }
    case "event":
      if (s)
        return (
          <span className="flex w-full flex-col gap-2">
            <Val v="12 days" s="to the launch party" z="s" />
            <Bar p={0.6} />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 items-center gap-4">
            <Ring p={0.6} v="12d" d={76} />
            <span className="flex min-w-0 flex-col">
              <span className={`${T.title} ${T.ink} truncate`}>Launch party</span>
              <span className={`${T.label} ${T.ink2}`}>Tuesday 15 December, 19:00</span>
            </span>
          </span>
        );
      return (
        <LTop
          top={
            <span className="flex items-center gap-4">
              <Ring p={0.6} v="12" d={104} sub="days" />
              <span className="flex min-w-0 flex-col">
                <span className={`${T.d24} ${T.ink}`}>Launch party</span>
                <span className={`${T.label} ${T.ink2}`}>Tue 15 Dec, 19:00</span>
              </span>
            </span>
          }
          foot={
            <KV
              d={[
                ["Sami's birthday", "31 days"],
                ["Trip to Lisbon", "48 days"],
              ]}
              n={2}
            />
          }
        />
      );
  }
}
