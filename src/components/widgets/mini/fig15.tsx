"use client";

/**
 * Widget faces from the Figma round 15 desks (Widgets 1440 and 390): the
 * cards that moved, changed size or joined another desk (Money, Trading,
 * Travel, Health, Social, News), and the lists that now show two rows and a
 * "+N more" line. They follow the same three zones as fig.tsx: a header
 * (drawn by the card), the body, a footer pinned to the bottom.
 *
 * Sample numbers only. The sample moment is Sat 5 Dec 2026, 21:27, New York;
 * durations read "5d 11h", "4h 10m". Numbers are tabular.
 */

import {
  type FluentIcon,
  Add16Regular,
  Airplane16Regular,
  ArrowDown16Regular,
  ArrowRepeatAll16Regular,
  ArrowUp16Regular,
  CalendarLtr16Regular,
  Clock16Regular,
  Copy16Regular,
  CurrencyDollarEuro16Regular,
  DataPie16Regular,
  Eye16Regular,
  Next16Regular,
  Pause16Regular,
  Play16Regular,
  Receipt16Regular,
  Savings16Regular,
  TextQuote16Regular,
  Timer16Regular,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { ACCENT, Big, Cap, Col, DOWN, FIG, INK, INK2, Meter, More, NEUTRAL, Pill, TRACK, UP, WARNC, type Fig } from "./fig";
import type { Z } from "./parts";

/* ---------- Pieces ---------- */

/** A price move chip: an arrow and the change, up or down. */
function Move({ v, down }: { v: string; down?: boolean }) {
  return down ? <Pill v={v} tone="down" icon={<ArrowDown16Regular aria-hidden />} /> : <Pill v={v} tone="up" icon={<ArrowUp16Regular aria-hidden />} />;
}

/** A footer: a chip or caption on the left, a caption on the right. */
function Foot({ l, r }: { l: ReactNode; r?: ReactNode }) {
  return (
    <span className="flex w-full min-w-0 items-center justify-between gap-2">
      {l}
      {r && <span className={`t-caption ${INK2} shrink-0`}>{r}</span>}
    </span>
  );
}

/** A label over a value, in a well (Figma's stat wells). */
function Well({ k, v }: { k: string; v: string }) {
  return (
    <span className="fg15-well flex min-w-0 flex-1 flex-col gap-1">
      <span className={`t-label ${INK2} truncate`}>{k}</span>
      <span className={`fd-s ${INK} truncate`}>{v}</span>
    </span>
  );
}

/** A ring with a value in it. */
function Arc({ p, d, v, sub, w = 8, tone = ACCENT }: { p: number; d: number; v: string; sub?: string; w?: number; tone?: string }) {
  const r = (d - w) / 2;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg width={d} height={d} className="absolute inset-0 -rotate-90" aria-hidden>
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={TRACK} strokeWidth={w} />
        <circle cx={d / 2} cy={d / 2} r={r} fill="none" stroke={tone} strokeWidth={w} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      <span className="relative flex flex-col items-center">
        <span className={`${d >= 96 ? "fd-m" : "fd-s"} ${INK}`}>{v}</span>
        {sub && <span className={`t-caption ${INK2}`}>{sub}</span>}
      </span>
    </span>
  );
}

/** An area chart through fixed points (0 to 1, bottom to top). */
function Trend({ pts, h, tone = ACCENT }: { pts: number[]; h: number; tone?: string }) {
  const d = pts.map((y, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 100).toFixed(2)},${(30 - y * 28 - 1).toFixed(2)}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="block w-full shrink-0 overflow-visible" style={{ height: h }} aria-hidden>
      <path d={`${d} L100,30 L0,30 Z`} fill={`color-mix(in srgb, ${tone} 18%, transparent)`} />
      <path d={d} fill="none" stroke={tone} strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
const RISE = [0.12, 0.2, 0.26, 0.38, 0.42, 0.55, 0.6, 0.72, 0.78, 0.9];
const BTC = [0.1, 0.18, 0.06, 0.22, 0.4, 0.36, 0.58, 0.7, 0.64, 0.86, 0.74];

/** Segments, n of them filled (glasses, hours with a stand). */
function Segs({ n, of, h = 10, gap = 4 }: { n: number; of: number; h?: number; gap?: number }) {
  return (
    <span className="flex w-full" style={{ gap }}>
      {Array.from({ length: of }, (_, i) => (
        <span key={i} className="block min-w-0 flex-1 rounded-[3px]" style={{ height: h, background: i < n ? ACCENT : TRACK }} />
      ))}
    </span>
  );
}

/** A row: a title (and a small note beside it), a value on the right. */
function Line({ t, note, r, rTone, logo }: { t: string; note?: string; r: ReactNode; rTone?: string; logo?: Brand }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      {logo && <BrandLogo brand={logo} className="h-4 w-4 shrink-0" />}
      <span className={`t-title ${INK} shrink-0`}>{t}</span>
      {note && <span className={`t-label ${INK2} min-w-0 truncate`}>{note}</span>}
      <span className={`t-title ml-auto shrink-0 ${INK}`} style={rTone ? { color: rTone } : undefined}>
        {r}
      </span>
    </span>
  );
}

/** Initials in a circle (people in sample data). */
function Who({ i }: { i: string }) {
  return <span className={`fg-avatar t-caption ${INK2} !h-8 !w-8 shrink-0`}>{i}</span>;
}

/** A soft button (Add a glass, Start, Copy). */
function Btn({ icon, children, accent, wide }: { icon?: ReactNode; children: ReactNode; accent?: boolean; wide?: boolean }) {
  return (
    <span className={`fg15-btn t-title ${accent ? "is-accent" : ""} ${wide ? "is-wide" : ""}`}>
      {icon}
      {children}
    </span>
  );
}

/** A value with a unit, the unit riding the baseline 4px after it. */
function Num({ v, unit, size = "xl", tone }: { v: string; unit?: string; size?: "xl" | "l" | "m" | "s"; tone?: string }) {
  return <Big v={v} unit={unit} size={size} tone={tone} />;
}

/* ---------- Faces ---------- */

const R15: Record<string, Fig> = {
  /* Money */
  "Exchange rates": {
    icon: CurrencyDollarEuro16Regular,
    chip: (z) => (z === "l" ? <Pill v="Friday close" icon={<Clock16Regular aria-hidden />} /> : null),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="0.8640" size="l" /></span>} foot={<Foot l={<Move v="+0.2%" />} r="Fri close" />} />;
      const rows: [string, string, string, boolean][] = [
        ["EUR", "86.40", "+0.2%", false],
        ["GBP", "74.10", "−0.1%", true],
        ["JPY", "15,320", "+0.4%", false],
        ["CAD", "139.06", "0.0%", false],
        ["CHF", "80.51", "−0.3%", true],
      ];
      const list = (n: number) => (
        <span className="flex w-full flex-col gap-1">
          {rows.slice(0, n).map(([c, v, ch, dn]) => (
            <span key={c} className="grid grid-cols-[40px_1fr_auto] items-center t-label">
              <span className={INK2}>{c}</span>
              <span className={`${INK} font-semibold`}>{v}</span>
              <span style={{ color: ch === "0.0%" ? undefined : dn ? DOWN : UP }} className={ch === "0.0%" ? INK2 : ""}>
                {ch}
              </span>
            </span>
          ))}
        </span>
      );
      if (z === "m")
        return (
          <span className="fg-m-split">
            <Col top={<span className="pt-2"><Num v="0.8640" size="l" /></span>} foot={<Foot l={<Move v="+0.2%" />} />} />
            <span className="flex flex-col justify-between">
              <Cap>100 USD in</Cap>
              {list(3)}
            </span>
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col gap-3">
          <span className="fg15-field">
            <span className={`fd-s ${INK}`}>100</span>
            <span className={`t-label ${INK2}`}>USD</span>
          </span>
          {list(5)}
          <span className="mt-auto flex flex-col gap-2">
            <Trend pts={[0.3, 0.5, 0.35, 0.2, 0.5, 0.62, 0.55, 0.45, 0.7, 0.62, 0.8]} h={60} />
            <More>EUR over 30 days. Markets reopen Sun 17:00.</More>
          </span>
        </span>
      );
    },
  },
  Subscriptions: {
    icon: ArrowRepeatAll16Regular,
    keepChip: true,
    chip: (z) => (z === "s" ? null : <Pill v="$81.47/mo" tone="neutral" />),
    body: (z) => {
      const rows: [string, string, string][] = [
        ["Northwave Music", "Wed 9 Dec", "$10.99"],
        ["Reelhouse", "Mon 14 Dec", "$15.49"],
        ["Cloudnest 2 TB", "Fri 18 Dec", "$9.99"],
        ["Domains", "Sat 2 Jan", "$32.00"],
        ["VPN", "Tue 12 Jan", "$13.00"],
      ];
      if (z === "s") return <Col top={<span className="pt-3"><Num v="$81.47" size="l" /></span>} foot={<Cap>a month, next Wed 9 Dec</Cap>} />;
      const n = z === "m" ? 3 : 5;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, n).map(([t, d, v]) => (
            <Line key={t} t={t} note={d} r={v} />
          ))}
          {z === "m" && <Line t="+2 more" note="Domains, VPN" r="$45.00" />}
        </span>
      );
    },
  },
  "Bills due": {
    icon: Receipt16Regular,
    body: (z) => {
      const top = (
        <span className="flex flex-col gap-2 pt-2">
          <Num v="$84.20" size="l" />
          <span className={`t-label ${INK2}`}>Electricity, Tue 8 Dec</span>
        </span>
      );
      const chip = <Pill v="In 3 days" tone="warn" />;
      if (z === "s") return <Col top={top} foot={chip} />;
      return (
        <span className="fg-m-split">
          <Col top={top} foot={chip} />
          <span className="flex flex-col justify-between">
            <Line t="Phone" note="Fri 11 Dec" r="$25.00" />
            <Line t="Internet" note="Mon 14 Dec" r="$40.00" />
            <More>2 more this month, $96.50</More>
          </span>
        </span>
      );
    },
  },
  Budget: {
    icon: DataPie16Regular,
    head: (z) => (z === "s" ? "Budget" : "December budget"),
    body: (z) => {
      const segs = (
        <span className="flex w-full gap-[3px]">
          {[
            [212, 0.55],
            [148, 0.7],
            [96, 0.85],
            [184, 1],
          ].map(([f, o], i) => (
            <span key={i} className="block h-2 rounded-[3px]" style={{ flex: f, background: ACCENT, opacity: o }} />
          ))}
          <span className="block h-2 rounded-[3px]" style={{ flex: 1160, background: TRACK }} />
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Num v="$640" size="l" /><span className={`t-label ${INK2} mt-2 block`}>of $1,800 spent</span></span>} foot={segs} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end gap-1 pt-2">
            <Num v="$640" size="l" />
            <span className={`t-title ${INK2}`}>of $1,800 spent</span>
          </span>
          {z === "l" && (
            <span className="flex flex-col gap-2">
              <Line t="Groceries" r="$212" />
              <Line t="Eating out" r="$148" />
              <Line t="Transport" r="$96" />
              <Line t="Gifts" r="$184" />
            </span>
          )}
          {segs}
        </span>
      );
    },
  },
  "Savings goal": {
    icon: Savings16Regular,
    head: (z) => (z === "s" ? "Trip" : "Lisbon trip"),
    body: (z) => {
      if (z === "s")
        return (
          <span className="flex h-full w-full flex-col justify-between">
            <Arc p={0.83} d={80} v="83%" />
            <Cap>$1,240 of $1,500</Cap>
          </span>
        );
      return (
        <span className="flex h-full w-full items-center gap-5">
          <Arc p={0.83} d={z === "m" ? 96 : 140} v="83%" w={z === "m" ? 9 : 12} />
          <span className="flex min-w-0 flex-col gap-1">
            <Num v="$1,240" size="l" />
            <span className={`t-label ${INK2}`}>of $1,500, $260 to go</span>
            <Cap>By Sat 19 Dec</Cap>
          </span>
        </span>
      );
    },
  },
  /* Trading */
  "Crypto price": {
    icon: "Bitcoin",
    head: (z) => (z === "s" ? "Bitcoin" : "Bitcoin, BTC"),
    chip: (z) =>
      z === "l" ? (
        <span className="fg-seg t-caption">
          <span data-on>1D</span>
          <span>1W</span>
          <span>1M</span>
        </span>
      ) : null,
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="$97,420" size="l" /></span>} foot={<Foot l={<Move v="+2.4%" />} r="24h" />} />;
      if (z === "m")
        return (
          <span className="fg-m-split">
            <Col top={<span className="pt-2"><Num v="$97,420" size="l" /></span>} foot={<Foot l={<Move v="+2.4%" />} r="24h" />} />
            <span className="flex flex-col justify-end">
              <Trend pts={BTC} h={72} tone={UP} />
            </span>
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col justify-between gap-3">
          <span className="flex items-center gap-3 pt-1">
            <Num v="$97,420" />
            <Move v="+2.4%" />
          </span>
          <Trend pts={BTC} h={96} tone={UP} />
          <span className="flex gap-2">
            <Well k="24h high" v="$98,150" />
            <Well k="24h low" v="$94,880" />
            <Well k="Volume" v="$41.2B" />
          </span>
        </span>
      );
    },
  },
  "Price alert": {
    iconAt: (z) => (z === "s" ? "Bitcoin" : undefined),
    head: (z) => (z === "s" ? "BTC above" : "Price alerts"),
    chip: (z) => (z === "s" ? null : <Pill v="3 active" />),
    body: (z) => {
      if (z === "s")
        return (
          <span className="flex h-full w-full flex-col justify-between">
            <span className="pt-3">
              <Num v="$100,000" size="m" />
            </span>
            <span className="flex flex-col gap-2">
              <Meter p={0.974} tone={WARNC} />
              <Cap>$97,420 now, 2.6% away</Cap>
            </span>
          </span>
        );
      const rows: [Brand, string, string, number][] = [
        ["Bitcoin", "BTC above $100,000", "2.6% away", 0.974],
        ["Ethereum", "ETH below $3,400", "5.9% away", 0.94],
        ["Solana", "SOL above $240", "8.1% away", 0.92],
      ];
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 3).map(([b, t, away, p]) => (
            <span key={t} className="flex flex-col gap-1.5">
              <span className="flex items-center gap-2">
                <BrandLogo brand={b} className="h-4 w-4 shrink-0" />
                <span className={`t-title ${INK}`}>{t}</span>
                <span className={`t-label ${INK2} ml-auto`}>{away}</span>
              </span>
              <Meter p={p} tone={WARNC} />
            </span>
          ))}
          <More>SOL crossed $210 at 14:12</More>
        </span>
      );
    },
  },
  "Crypto watchlist": {
    only: ["s"],
    iconAt: () => "Ethereum",
    body: () => <Col top={<span className="pt-3"><Num v="$3,512" size="l" /></span>} foot={<Foot l={<Move v="+1.1%" />} r="24h" />} />,
  },
  "Forex pairs": {
    head: (z) => (z === "s" ? "EUR/USD" : "Forex"),
    icon: CurrencyDollarEuro16Regular,
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="1.1574" size="l" /></span>} foot={<Foot l={<Move v="−0.2%" down />} r="Closed" />} />;
      const rows: [string, string, string, boolean][] = [
        ["EUR/USD", "1.1574", "−0.2%", true],
        ["GBP/USD", "1.3495", "+0.1%", false],
        ["USD/JPY", "153.20", "+0.4%", false],
        ["AUD/USD", "0.6612", "+0.3%", false],
        ["USD/CAD", "1.3870", "−0.1%", true],
      ];
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 3 : 5).map(([p, v, ch, dn]) => (
            <span key={p} className="grid grid-cols-[72px_1fr_auto] items-center">
              <span className={`t-label ${INK2}`}>{p}</span>
              <span className={`fd-s ${INK}`}>{v}</span>
              <Move v={ch} down={dn} />
            </span>
          ))}
        </span>
      );
    },
  },
  "Market hours": {
    head: (z) => (z === "s" ? "Forex" : "Market hours"),
    body: (z) => {
      const top = (
        <span className="flex flex-col gap-2 pt-3">
          <Num v="19h 33m" size="m" />
          <span className={`t-label ${INK2}`}>Sun 17:00, Sydney session</span>
        </span>
      );
      if (z === "s") return <Col top={top} />;
      const rows: [string, string][] = [
        ["Sydney", "Opens Sun 17:00"],
        ["Tokyo", "Opens Sun 19:00"],
        ["London", "Opens Mon 03:00"],
        ["New York", "Opens Mon 08:00"],
      ];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between gap-3"}>
          <Col top={top} />
          <span className="flex flex-col justify-between gap-2">
            {rows.slice(0, z === "m" ? 2 : 4).map(([c, s]) => (
              <span key={c} className="flex items-center gap-2 t-label">
                <span className="block h-1.5 w-1.5 rounded-full" style={{ background: NEUTRAL }} aria-hidden />
                <span className={`${INK} font-semibold`}>{c}</span>
                <span className={`${INK2} ml-auto`}>{s}</span>
              </span>
            ))}
            {z === "m" && <More>All 4 markets closed for the weekend</More>}
          </span>
        </span>
      );
    },
  },
  "Stock ticker": {
    head: (z) => (z === "s" ? "FLDN" : "Stocks"),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="$48.62" size="l" /></span>} foot={<Foot l={<Move v="+1.8%" />} r="Fri close" />} />;
      const rows: [string, string, string, boolean][] = [
        ["FLDN", "$48.62", "+1.8%", false],
        ["HRBR", "$112.40", "−0.6%", true],
        ["NTHG", "$23.15", "+0.9%", false],
        ["MRDN", "$76.08", "+0.2%", false],
      ];
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 4).map(([s, v, ch, dn]) => (
            <span key={s} className="grid grid-cols-[64px_1fr_auto] items-center">
              <span className={`t-title ${INK}`}>{s}</span>
              <span className={`fd-s ${INK}`}>{v}</span>
              <Move v={ch} down={dn} />
            </span>
          ))}
          {z === "m" && <More>2 more, markets closed until Mon 09:30</More>}
        </span>
      );
    },
  },
  "MT5 positions": {
    head: (z) => (z === "s" ? "MT5" : "MT5, +$210.00"),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="+$210.00" size="m" tone={UP} /></span>} foot={<Cap>3 open, market closed</Cap>} />;
      const rows: [string, string, string, boolean][] = [
        ["EURUSD", "Buy 0.50", "+$210.00", false],
        ["GBPUSD", "Sell 0.30", "+$78.00", false],
        ["USDJPY", "Buy 0.20", "−$78.00", true],
      ];
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.map(([s, n, v, dn]) => (
            <Line key={s} t={s} note={n} r={v} rTone={dn ? DOWN : UP} />
          ))}
          {z === "l" && <More>Market closed, opens Sun 17:00</More>}
        </span>
      );
    },
  },
  /* Travel */
  "Time zones": {
    head: (z) => (z === "s" ? "Lisbon" : "Time zones"),
    chip: (z) => (z === "s" ? null : <Pill v="Now, 21:27" icon={<Clock16Regular aria-hidden />} />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="02:27" size="l" /></span>} foot={<Cap>Sun, 5h ahead</Cap>} />;
      // 24 hour cells from 09:00 New York; work hours (09:00 to 18:00 local) shaded, now marked.
      const cells = (offset: number) => (
        <span className="flex w-full gap-[3px]">
          {Array.from({ length: 24 }, (_, i) => {
            const h = (i + offset) % 24;
            const now = i === 21;
            return <span key={i} className="block h-3 min-w-0 flex-1 rounded-[2px]" style={{ background: now ? ACCENT : h >= 9 && h < 18 ? `color-mix(in srgb, ${ACCENT} 28%, transparent)` : TRACK }} />;
          })}
        </span>
      );
      const rows: [string, string, string, number][] = [
        ["New York", "Home", "Sat 21:27", 0],
        ["Lisbon", "+5h", "Sun 02:27", 5],
        ["Tokyo", "+14h", "Sun 11:27", 14],
      ];
      return (
        <span className="flex h-full w-full flex-col justify-between gap-2">
          {rows.slice(0, z === "m" ? 2 : 3).map(([c, n, t, o]) => (
            <span key={c} className="flex flex-col gap-1.5">
              <Line t={c} note={n} r={t} />
              {cells(o)}
            </span>
          ))}
          {z === "l" && (
            <span className="fg15-well flex flex-col gap-1">
              <span className={`t-label ${INK2}`}>Best overlap</span>
              <span className={`t-title ${INK}`}>Mon 09:00 New York, 14:00 Lisbon</span>
            </span>
          )}
          {z === "l" && <Cap>Shaded hours are 09:00 to 18:00 local.</Cap>}
        </span>
      );
    },
  },
  "Trip countdown": {
    head: (z) => (z === "s" ? "Trip" : "Holiday trip, Lisbon"),
    chip: (z) => (z === "s" ? null : <Pill v="Sat 19 Dec" icon={<CalendarLtr16Regular aria-hidden />} />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="13" unit="days" /></span>} foot={<Cap>Lisbon, Sat 19 Dec</Cap>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between gap-3">
          <span className="flex gap-2">
            <Well k="days" v="13" />
            <Well k="hours" v="21" />
            <Well k="min" v="13" />
          </span>
          {z === "l" && (
            <span className="flex flex-col gap-2">
              <Line t="Flight" note="AU 214 from JFK" r="18:40" />
              <Line t="Hotel" note="Casa do Rio, 4 nights" r="Booked" />
              <Line t="Packing" note="5 left" r="9 of 14" />
            </span>
          )}
          <span className={`flex items-center gap-1.5 t-label ${INK2}`}>
            <Airplane16Regular aria-hidden className="h-4 w-4 shrink-0" />
            <span className="truncate">Flight 18:40 from JFK, packed 9 of 14</span>
          </span>
        </span>
      );
    },
  },
  Flight: {
    head: (z) => (z === "s" ? "AU 214" : "Aurelia Air, AU 214"),
    body: (z) => {
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-2 pt-2">
                <span className={`fd-m ${INK}`}>JFK to LIS</span>
                <span className={`t-label ${INK2}`}>Sat 19 Dec, 18:40</span>
              </span>
            }
            foot={<Pill v="On time" tone="up" />}
          />
        );
      const end = (code: string, t: string, right?: boolean) => (
        <span className={`flex flex-col gap-1 ${right ? "items-end" : ""}`}>
          <span className={`fd-l ${INK}`}>{code}</span>
          <span className={`t-label ${INK2}`}>{t}</span>
        </span>
      );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-center justify-between gap-3 pt-1">
            {end("JFK", "18:40")}
            <span className={`flex flex-col items-center gap-1 t-caption ${INK2}`}>
              <Airplane16Regular aria-hidden className="h-4 w-4" />
              6h 55m
            </span>
            {end("LIS", "06:35 +1", true)}
          </span>
          {z === "l" && (
            <span className="flex gap-2">
              <Well k="Terminal" v="4" />
              <Well k="Gate" v="B27" />
              <Well k="Seat" v="23A" />
            </span>
          )}
          <More>Sat 19 Dec, gate opens about 17:40</More>
        </span>
      );
    },
  },
  "Packing list": {
    head: (z) => (z === "s" ? "Packing" : "Packing list"),
    body: (z) => {
      const top = <span className="pt-3"><Num v="9" unit="of 14" /></span>;
      if (z === "s") return <Col top={top} foot={<Meter p={9 / 14} />} />;
      const rows = ["Passport", "Adapter", "Charger", "Headphones", "Swim shorts"];
      return (
        <span className={z === "m" ? "fg-m-split" : "flex h-full w-full flex-col justify-between gap-3"}>
          <Col top={top} foot={<Meter p={9 / 14} />} />
          <span className="flex flex-col justify-between gap-2">
            {rows.slice(0, z === "m" ? 2 : 5).map((t) => (
              <span key={t} className={`flex items-center gap-2 t-label ${INK}`}>
                <span className="block h-3.5 w-3.5 shrink-0 rounded-[4px] border border-[rgb(var(--ink-rgb)/0.3)]" aria-hidden />
                {t}
              </span>
            ))}
            {z === "m" && <More>+3 more to pack</More>}
          </span>
        </span>
      );
    },
  },
  Transit: {
    head: (z) => (z === "s" ? "Line 3" : "Transit, 14 St"),
    body: (z) => {
      const top = <span className="pt-3"><Num v="4" unit="min" /></span>;
      if (z === "s") return <Col top={top} foot={<Cap>Then 12, every 8 min</Cap>} />;
      return (
        <span className="fg-m-split">
          <Col top={top} foot={<Cap>Line 3 uptown</Cap>} />
          <span className="flex flex-col justify-between">
            <Line t="Line 3" note="uptown" r="4, 12 min" />
            <Line t="Line 1" note="downtown" r="7 min" />
            <More>1 more line at 14 St</More>
          </span>
        </span>
      );
    },
  },
  Commute: {
    head: (z) => (z === "s" ? "To work" : "Commute, Monday"),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="32" unit="min" /></span>} foot={<Cap>Leave by 08:13 Mon</Cap>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end gap-1 pt-2">
            <Num v="32" />
            <span className={`t-title ${INK2}`}>min, leave by 08:13</span>
          </span>
          <span className="flex w-full gap-1">
            <span className="block h-2 rounded-full" style={{ flex: 18, background: TRACK }} />
            <span className="block h-2 rounded-full" style={{ flex: 64, background: ACCENT }} />
            <span className="block h-2 rounded-full" style={{ flex: 18, background: TRACK }} />
          </span>
        </span>
      );
    },
  },
  /* Health */
  "Break reminder": {
    chip: (z) => (z === "s" ? null : <Pill v="Every 50 min" icon={<Timer16Regular aria-hidden />} />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="43" unit="min" /></span>} foot={<span className="flex flex-col gap-2"><Meter p={7 / 50} /><Cap>to your break</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end gap-1 pt-2">
            <Num v="43" size="l" />
            <span className={`t-title ${INK2}`}>min to your break</span>
          </span>
          <span className="flex flex-col gap-2">
            <Meter p={7 / 50} />
            <Cap>7 of 50 min since your last break, next at 22:10</Cap>
          </span>
        </span>
      );
    },
  },
  "Eye rest": {
    chip: (z) => (z === "s" ? null : <Pill v="20-20-20" icon={<Eye16Regular aria-hidden />} />),
    body: (z) => {
      if (z === "s") return <Col top={<Arc p={0.6} d={84} v="12" sub="min to rest" />} />;
      const stats = (
        <span className="flex flex-col gap-2">
          {[
            ["Next rest", "21:39"],
            ["Rests today", "14"],
            ["Skipped", "2"],
          ]
            .slice(0, z === "m" ? 2 : 3)
            .map(([k, v]) => (
            <span key={k} className="flex flex-col">
              <span className={`t-caption ${INK2}`}>{k}</span>
              <span className={`t-title ${INK}`}>{v}</span>
            </span>
          ))}
        </span>
      );
      if (z === "m")
        return (
          <span className="flex h-full w-full items-center gap-5">
            <Arc p={0.6} d={96} v="12" sub="min to rest" w={9} />
            {stats}
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col justify-between gap-3">
          <span className="flex items-center gap-6">
            <Arc p={0.6} d={128} v="12" sub="min to rest" w={10} />
            {stats}
          </span>
          <span className={`t-label ${INK2}`}>Every 20 minutes, look 20 ft away for 20 seconds</span>
          <span className="grid grid-cols-2 gap-2">
            <Btn wide accent icon={<Eye16Regular aria-hidden />}>Rest now</Btn>
            <Btn wide icon={<Next16Regular aria-hidden />}>Skip</Btn>
          </span>
        </span>
      );
    },
  },
  "Stand up": {
    chip: (z) => (z === "s" ? null : <Pill v="Sitting 27 min" tone="warn" />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="9" unit="of 12h" /></span>} foot={<Cap>Stand up at 22:00</Cap>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end gap-1 pt-2">
            <Num v="9" size="l" />
            <span className={`t-title ${INK2}`}>of 12 hours with a stand</span>
          </span>
          <span className="flex flex-col gap-1.5">
            <Segs n={9} of={12} />
            <span className={`flex justify-between t-caption ${INK2}`}>
              <span>10:00</span>
              <span>21:00</span>
            </span>
          </span>
        </span>
      );
    },
  },
  Water: {
    chip: (z) => (z === "s" ? null : <Pill v="Last glass 20:45" icon={<Clock16Regular aria-hidden />} />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="1.25" unit="L" /></span>} foot={<span className="flex flex-col gap-2"><Meter p={0.625} /><Cap>of 2 L today</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-center justify-between gap-3 pt-1">
            <span className="flex items-end gap-1">
              <Num v="1.25" size="l" />
              <span className={`t-title ${INK2}`}>of 2 L</span>
            </span>
            <Btn accent icon={<Add16Regular aria-hidden />}>Add a glass</Btn>
          </span>
          <span className="flex flex-col gap-2">
            <Segs n={5} of={8} />
            <Cap>5 of 8 glasses, 250 ml each</Cap>
          </span>
        </span>
      );
    },
  },
  Breathing: {
    head: "Breathe",
    body: (z) => {
      const rings = (d: number) => (
        <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }} aria-hidden>
          <span className="absolute inset-0 rounded-full" style={{ background: `color-mix(in srgb, ${ACCENT} 14%, transparent)` }} />
          <span className="absolute rounded-full" style={{ inset: d * 0.14, background: `color-mix(in srgb, ${ACCENT} 22%, transparent)` }} />
          <span className="absolute rounded-full" style={{ inset: d * 0.28, background: ACCENT }} />
        </span>
      );
      if (z === "s") return <Col top={rings(76)} foot={<Cap>One minute, six breaths</Cap>} />;
      return (
        <span className={`flex h-full w-full gap-5 ${z === "m" ? "items-center" : "flex-col items-start justify-between"}`}>
          {rings(z === "m" ? 100 : 140)}
          <span className="flex min-w-0 flex-col gap-2">
            <span className={`t-title ${INK}`}>One minute</span>
            <span className={`t-label ${INK2}`}>In for 4 seconds, out for 6. Six slow breaths.</span>
            <Btn accent icon={<Play16Regular aria-hidden />}>Start</Btn>
          </span>
        </span>
      );
    },
  },
  Steps: {
    body: (z) => {
      const week = (h: number) => (
        <span className="flex items-end gap-1.5" style={{ height: h }} aria-hidden>
          {[0.6, 0.75, 0.45, 0.85, 0.62, 0.4, 0.78].map((y, i) => (
            <span key={i} className="block w-3 rounded-[3px]" style={{ height: `${y * 100}%`, background: i === 6 ? ACCENT : TRACK }} />
          ))}
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Num v="6,240" size="l" /></span>} foot={<span className="flex flex-col gap-2"><Meter p={0.78} /><Cap>of 8,000 today</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end justify-between gap-3">
            <span className="flex items-end gap-1">
              <Num v="6,240" size="l" />
              <span className={`t-title ${INK2}`}>of 8,000</span>
            </span>
            {week(z === "m" ? 44 : 80)}
          </span>
          <Meter p={0.78} />
        </span>
      );
    },
  },
  Sleep: {
    body: (z) => {
      const week = (h: number) => (
        <span className="flex items-end gap-1.5" style={{ height: h }} aria-hidden>
          {[0.8, 0.86, 0.7, 0.82, 0.78, 0.92, 0.88].map((y, i) => (
            <span key={i} className="block w-3 rounded-[3px]" style={{ height: `${y * 100}%`, background: i === 6 ? ACCENT : TRACK }} />
          ))}
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Num v="7h 12m" size="l" /></span>} foot={<Cap>23:48 to 07:00</Cap>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end justify-between gap-3">
            <span className="flex flex-col gap-1">
              <Num v="7h 12m" size="l" />
              <span className={`t-label ${INK2}`}>Last night, 23:48 to 07:00</span>
            </span>
            {week(z === "m" ? 48 : 80)}
          </span>
          <More>Bedtime in 2h 03m</More>
        </span>
      );
    },
  },
  /* Social */
  "YouTube channel counter": {
    head: (z) => (z === "s" ? "Subscribers" : z === "m" ? "Fieldnote Studio" : "Paperlane Builds"),
    chip: (z) => (z === "m" ? <Move v="96 this week" /> : z === "l" ? <Move v="312 this week" /> : null),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="48.2K" /></span>} foot={<Move v="312 this week" />} />;
      if (z === "m")
        return (
          <span className="flex h-full w-full flex-col justify-between">
            <span className="flex items-center gap-4">
              <span className="flex shrink-0 flex-col gap-1.5">
                <Num v="12,874" size="l" />
                <span className={`t-label ${INK2}`}>subscribers</span>
              </span>
              <span className="min-w-0 flex-1"><Trend pts={RISE} h={48} /></span>
            </span>
            <Foot l={<span className={`t-label ${INK2}`}>88K views, 28 days</span>} r={<span className="t-label">2.1K watch hours</span>} />
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col justify-between gap-2">
          <span className="flex items-end gap-1">
            <Num v="48,206" />
            <span className={`t-title ${INK2}`}>subscribers</span>
          </span>
          <Trend pts={RISE} h={56} />
          <span className="flex gap-2">
            <Well k="Views" v="412K" />
            <Well k="Watch h" v="9.8K" />
            <Well k="Videos" v="6" />
          </span>
          <span className="flex items-center gap-2.5">
            <span className="fg15-thumb h-10 w-14 shrink-0 rounded-[8px]" aria-hidden />
            <span className="flex min-w-0 flex-col">
              <span className={`t-label ${INK} truncate`}>A week of desk setups</span>
              <span className={`t-caption ${INK2}`}>18K views, 2 days ago</span>
            </span>
          </span>
        </span>
      );
    },
  },
  "Instagram followers": {
    head: (z) => (z === "s" ? "Instagram" : "@paperlane.builds"),
    body: (z) => social(z, "12,418", "12.4K", "126 this week", "Reach 38K, 7 days", "Saves 1.2K"),
  },
  "X followers": {
    head: (z) => (z === "s" ? "Followers" : "@paperlane"),
    body: (z) => social(z, "8,930", "8,930", "41 this week", "Impressions 96K, 7 days", "Replies 214"),
  },
  "TikTok followers": {
    head: (z) => (z === "s" ? "Followers" : "@paperlanebuilds"),
    body: (z) => social(z, "21,684", "21.7K", "640 this week", "Views 214K, 7 days", "Likes 18K"),
  },
  /* News */
  Headlines: {
    chip: (z) => (z === "s" ? null : <Pill v="Top stories" />),
    body: (z) => {
      const rows: [string, string][] = [
        ["Ferry service adds late sailings for the holidays", "Harbor Post, 12 min ago"],
        ["Researchers map an ancient coral reef", "The Meridian, 40 min ago"],
        ["City library extends weekend hours", "Harbor Post, 1h ago"],
        ["Northgate opens a new cycle bridge", "The Meridian, 2h ago"],
      ];
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-1 pt-1">
                <span className={`t-title ${INK} line-clamp-3`}>{rows[0][0]}</span>
                <Cap>{rows[0][1]}</Cap>
              </span>
            }
            foot={<More>7 more in Top stories</More>}
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 4).map(([t, s]) => (
            <span key={t} className="flex min-w-0 flex-col">
              <span className={`t-label ${INK} truncate font-semibold`}>{t}</span>
              <Cap>{s}</Cap>
            </span>
          ))}
          <More>{z === "m" ? "6 more in Top stories" : "4 more in Top stories"}</More>
        </span>
      );
    },
  },
  "Quote of the day": {
    icon: TextQuote16Regular,
    head: (z) => (z === "s" ? "" : "Quote of the day"),
    chip: (z) => (z === "s" ? null : <Pill v="Sat 5 Dec" />),
    body: (z) => (
      <span className="flex h-full w-full flex-col justify-between gap-2">
        <span className={`${z === "s" ? "t-title" : "fd-s"} ${INK} ${z === "s" ? "line-clamp-4" : ""}`}>While we are postponing, life speeds by.</span>
        <More>{z === "s" ? "Seneca" : "Seneca, Letters to Lucilius"}</More>
      </span>
    ),
  },
  "Sports scores": {
    body: (z) => {
      const team = (b: string, name: string, score: string) => (
        <span className="flex items-center gap-2.5">
          <span className={`fg-avatar t-caption ${INK2} !h-7 !w-7 shrink-0`}>{b}</span>
          <span className={`t-title ${INK} min-w-0 truncate`}>{name}</span>
          <span className={`fd-s ${INK} ml-auto`}>{score}</span>
        </span>
      );
      if (z === "s")
        return (
          <span className="flex h-full w-full flex-col justify-between">
            <span className="flex flex-col gap-2 pt-1">
              {team("H", "HAR", "2")}
              {team("N", "NOR", "1")}
            </span>
            <Cap>Harbor City vs Northgate</Cap>
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {team("H", "Harbor City", "2")}
          {team("N", "Northgate United", "1")}
          <More>Second half. Harbor City ahead since 52&apos;</More>
        </span>
      );
    },
  },
  /* Utilities, Calendar, Productivity */
  "Headphone battery": {
    head: "Aura Buds Pro",
    chip: (z) => (z === "s" ? null : <Pill v="Connected" tone="up" />),
    body: (z) => {
      if (z === "s") return <Col top={<span className="pt-3"><Num v="66%" /><span className={`t-label ${INK2} mt-2 block`}>About 4h left</span></span>} foot={<Cap>Case 40%</Cap>} />;
      const rings: [string, number][] = [
        ["Left", 0.68],
        ["Right", 0.64],
        ["Case", 0.4],
      ];
      return (
        <span className="flex h-full w-full items-center justify-around">
          {rings.map(([k, p]) => (
            <span key={k} className="flex flex-col items-center gap-1.5">
              <Arc p={p} d={z === "m" ? 60 : 84} v={`${Math.round(p * 100)}%`} w={6} tone={k === "Case" ? WARNC : ACCENT} />
              <span className={`t-label ${INK2}`}>{k}</span>
            </span>
          ))}
        </span>
      );
    },
  },
  Birthdays: {
    body: (z) => {
      const rows: [string, string, string, string][] = [
        ["SC", "Sarah Chen", "Tuesday 8 Dec", "in 3 days"],
        ["DP", "Daniel Park", "Saturday 19 Dec", "in 14 days"],
        ["AM", "Alex Morgan", "Saturday 2 Jan", "in 28 days"],
        ["LF", "Lena Fischer", "Thursday 14 Jan", "in 40 days"],
      ];
      if (z === "s")
        return (
          <Col
            top={<Who i="SC" />}
            foot={
              <span className="flex flex-col">
                <span className={`t-title ${INK}`}>Sarah Chen</span>
                <Cap>Tuesday, in 3 days</Cap>
              </span>
            }
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 4).map(([i, n, d, when]) => (
            <span key={n} className="flex items-center gap-2.5">
              <Who i={i} />
              <span className="flex min-w-0 flex-col">
                <span className={`t-title ${INK} truncate`}>{n}</span>
                <Cap>{d}</Cap>
              </span>
              <span className={`t-label ${INK2} ml-auto shrink-0`}>{when}</span>
            </span>
          ))}
          <More>{z === "m" ? "Then Alex Morgan, Sat 2 Jan" : "Then Mateo Silva, Sun 31 Jan"}</More>
        </span>
      );
    },
  },
  Snippets: {
    body: (z) => {
      const rows: [string, string][] = [
        ["Out of office reply", ";ooo"],
        ["Weekly update", ";wk"],
        ["Code review checklist", ";cr"],
        ["Invoice note", ";inv"],
        ["My address", ";addr"],
      ];
      const copy = (
        <span className="fg-roundbtn" aria-hidden>
          <Copy16Regular />
        </span>
      );
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-1 pt-1">
                <span className={`t-title ${INK}`}>Out of office reply</span>
                <Cap>Type ;ooo to paste</Cap>
              </span>
            }
            foot={<Btn icon={<Copy16Regular aria-hidden />}>Copy</Btn>}
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 3 : 5).map(([t, k]) => (
            <span key={t} className="flex items-center gap-2">
              <span className={`t-label ${INK} font-semibold truncate`}>{t}</span>
              {z === "l" && <span className={`t-caption ${INK2}`}>{k}</span>}
              <span className="ml-auto">{copy}</span>
            </span>
          ))}
        </span>
      );
    },
  },
  "Stream schedule": {
    head: "Schedule",
    chip: (z) => (z === "s" ? null : <span className={`t-label ${INK2}`}>Next 7 days</span>),
    body: (z) => {
      const rows: [string, string, string][] = [
        ["Sun 6 Dec", "Sunday chill stream", "18:00"],
        ["Tue 8 Dec", "Building a synth, live", "20:00"],
        ["Thu 10 Dec", "Skyward Drift, part 2", "19:30"],
        ["Sat 12 Dec", "Viewer games night", "20:00"],
      ];
      if (z === "s")
        return (
          <Col
            top={
              <span className="flex flex-col gap-1 pt-1">
                <span className={`t-label ${INK2}`}>Sun 6 Dec, 18:00</span>
                <span className={`t-title ${INK} line-clamp-2`}>Sunday chill stream</span>
              </span>
            }
            foot={<More>3 more this week</More>}
          />
        );
      return (
        <span className="flex h-full w-full flex-col justify-between">
          {rows.slice(0, z === "m" ? 2 : 4).map(([d, t, h]) => (
            <span key={d} className="grid grid-cols-[84px_1fr] items-start">
              <span className="t-label" style={{ color: UP }}>
                {d}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className={`t-title ${INK} truncate`}>{t}</span>
                <Cap>{h}</Cap>
              </span>
            </span>
          ))}
          <More>{z === "m" ? "Then Thu 10 Dec, Skyward Drift, part 2" : "Then Tue 15 Dec, Q and A"}</More>
        </span>
      );
    },
  },
  "Download queue": {
    head: "Downloads",
    chip: (z) => (z === "s" ? null : <span className={`t-label ${INK2}`}>48 MB/s</span>),
    body: (z) => {
      const item = (
        <span className="flex min-w-0 items-center gap-3">
          <span className="fg15-thumb h-12 w-12 shrink-0 rounded-[10px]" aria-hidden />
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <span className="flex items-baseline justify-between gap-2">
              <span className={`t-title ${INK} truncate`}>Northbound, update 1.4</span>
              <span className={`t-label ${INK2}`}>62%</span>
            </span>
            <Meter p={0.62} />
            <Cap>2.1 of 3.4 GB, about 30s</Cap>
          </span>
        </span>
      );
      if (z === "s") return <Col top={<span className="pt-3"><Num v="62%" size="l" /></span>} foot={<span className="flex flex-col gap-2"><Meter p={0.62} /><Cap>Northbound, 30s left</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between gap-3">
          {item}
          {z === "l" && (
            <span className="flex flex-col gap-2">
              <Line t="Hollow Tide" note="Queued" r="8.2 GB" />
              <Line t="Ember Run" note="Queued" r="1.1 GB" />
            </span>
          )}
          <More>{z === "m" ? "2 more in the queue" : "Then the queue is clear"}</More>
        </span>
      );
    },
  },
  "Focus timer": {
    only: ["m"],
    head: "Focus",
    body: () => (
      <span className="flex h-full w-full items-center gap-5">
        <Arc p={0.26} d={104} v="18:24" sub="of 25 min" w={8} />
        <span className="flex min-w-0 flex-col gap-2">
          <span className="flex flex-col">
            <span className={`fd-s ${INK}`}>Round 2 of 4</span>
            <span className={`t-label ${INK2}`}>Break at 21:45</span>
          </span>
          <span className="flex items-center gap-1" aria-hidden>
            <span className="block h-1.5 w-1.5 rounded-full" style={{ background: ACCENT }} />
            <span className="block h-1.5 w-4 rounded-full" style={{ background: ACCENT }} />
            <span className="block h-1.5 w-1.5 rounded-full" style={{ background: TRACK }} />
            <span className="block h-1.5 w-1.5 rounded-full" style={{ background: TRACK }} />
          </span>
          <span className="flex items-center gap-2">
            <Btn icon={<Pause16Regular aria-hidden />}>Pause</Btn>
            <span className="fg-roundbtn" aria-hidden>
              <Next16Regular />
            </span>
          </span>
        </span>
      </span>
    ),
  },
  "Time until": {
    body: (z) => {
      const top = <span className="pt-3"><Num v="5d 11h" size="l" /></span>;
      const bar = <Meter p={0.72} />;
      if (z === "s") return <Col top={top} foot={<span className="flex flex-col gap-2">{bar}<Cap>Release day, Fri 09:00</Cap></span>} />;
      return (
        <span className="flex h-full w-full flex-col justify-between">
          <span className="flex items-end justify-between gap-3">
            {top}
            <span className={`t-label ${INK2} pb-1`}>Release day, Fri 09:00</span>
          </span>
          {bar}
          {z === "l" && (
            <span className="flex flex-col gap-2">
              <Line t="Started" r="Mon 30 Nov" />
              <Line t="Days left" r="5" />
            </span>
          )}
          <More>Counting from Mon 30 Nov, 72% of the way</More>
        </span>
      );
    },
  },
};

/** The follower faces (Instagram, X, TikTok): S is the count, M adds the trend and the week, L the month. */
function social(z: Z, full: string, short: string, week: string, reach: string, extra: string) {
  if (z === "s") return <Col top={<span className="pt-3"><Num v={short} /></span>} foot={<Move v={week} />} />;
  return (
    <span className="flex h-full w-full flex-col justify-between gap-2">
      <span className="flex items-center gap-4">
        <span className="flex shrink-0 flex-col gap-1.5">
          <Num v={full} size="l" />
          <span className={`t-label ${INK2}`}>followers</span>
        </span>
        <span className="min-w-0 flex-1"><Trend pts={RISE} h={z === "m" ? 48 : 120} /></span>
      </span>
      {z === "l" && <Move v={week} />}
      <Foot l={<span className={`t-label ${INK2}`}>{reach}</span>} r={<span className="t-label">{extra}</span>} />
    </span>
  );
}

/** Round 15 faces take over from the older ones where both exist. */
const ALL: Record<string, Fig> = { ...FIG, ...R15 };

/** The Figma face for a widget at a size, if one is drawn. */
export function figFor(name: string, z: Z): Fig | undefined {
  const f = ALL[name];
  return f && (!f.only || f.only.includes(z)) ? f : undefined;
}

/** A widget's Figma face at any size (for its icon). */
export const figAny = (name: string): Fig | undefined => ALL[name];

/** The header icon for a widget at a size, where a face sets one. */
export function figIcon(name: string, z?: Z): Brand | FluentIcon | undefined {
  const f = z ? figFor(name, z) : ALL[name];
  return (z && f?.iconAt?.(z)) || f?.icon;
}
