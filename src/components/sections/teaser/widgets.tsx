"use client";

import {
  ArrowDown12Regular,
  ArrowDownload16Regular,
  ArrowUp12Regular,
  ArrowUpload16Regular,
  Battery1016Regular,
  Calculator16Regular,
  CheckboxChecked16Regular,
  CheckboxUnchecked16Regular,
  CheckmarkCircle16Regular,
  ClockAlarm16Regular,
  Desktop16Regular,
  Link16Regular,
  Next16Filled,
  Pause20Filled,
  Play20Filled,
  Previous16Filled,
  Server16Regular,
  Trophy16Regular,
  WeatherPartlyCloudyNight20Regular,
  Wifi120Regular,
} from "@fluentui/react-icons";
import { useState } from "react";
import { KBar, KCard, KChip, KHead, KLogo, KRound } from "./kit";

/**
 * Round 14: the widgets on the home teaser's desk (Figma 124:530), built to
 * the widget layout rules at their Figma sizes. Sample numbers throughout (the
 * section says so under the desk); Builder sample data is the made-up project
 * Fieldnote. Three of them work: the calculator, the player and the to-dos.
 */

const g16 = { width: 16, height: 16 };
const g12 = { width: 12, height: 12 };

/* ---------- Builders ---------- */

/** Claude Code usage, M: tokens today on the left, the two limits on the right. */
export function ClaudeCodeWidget() {
  const limit = (name: string, p: number, reset: string) => (
    <div className="flex w-full flex-col gap-1.5">
      <div className="t-title flex items-center justify-between text-[var(--ink)]">
        <span>{name}</span>
        <span className="tabular-nums">{Math.round(p * 100)}%</span>
      </div>
      <KBar value={p} color="#d97757" />
      <span className="t-caption text-[var(--ink-2)]">{reset}</span>
    </div>
  );
  return (
    <KCard size="M" label="Claude Code usage" className="!flex-row gap-4">
      <div className="flex h-full w-[112px] shrink-0 flex-col justify-between">
        <KHead icon={<KLogo src="/logos/claude-code.svg" />} title="Claude Code" />
        <div className="flex flex-col">
          <span className="t-d-xl t-trim !font-medium text-[var(--ink)]">1.4M</span>
          <span className="t-label mt-1 text-[var(--ink-2)]">tokens today</span>
        </div>
      </div>
      <div className="flex h-full min-w-0 flex-1 flex-col justify-between">
        {limit("5-hour block", 0.62, "Resets 23:19")}
        {limit("This week", 0.38, "Resets Mon 09:00")}
      </div>
    </KCard>
  );
}

/** A year of contributions, the last five months: 16 weeks by 7 days, the same every render. */
const GREENS = ["var(--kt-cell)", "#0e4429", "#006d32", "#26a641", "#39d353"];
const CELLS = Array.from({ length: 16 * 7 }, (_, i) => {
  const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  const r = x - Math.floor(x);
  return r < 0.28 ? 0 : r < 0.5 ? 1 : r < 0.68 ? 2 : r < 0.86 ? 3 : 4;
});

/** GitHub streak, M: the streak and the best one, the contribution grid. */
export function StreakWidget() {
  return (
    <KCard size="M" label="GitHub streak" className="!flex-row items-center gap-4">
      <div className="flex h-full min-w-0 flex-1 flex-col items-start justify-between">
        <KHead icon={<KLogo src="/logos/github.svg" mono />} title="Streak" />
        <div className="flex flex-col">
          <span className="t-d-xl t-trim !font-medium text-[var(--ink)]">23</span>
          <span className="t-label mt-1 text-[var(--ink-2)]">day streak</span>
        </div>
        <KChip icon={<Trophy16Regular style={g12} />}>Best 41 days</KChip>
      </div>
      <div className="flex shrink-0 flex-col gap-1.5" aria-hidden>
        <div className="t-caption flex w-[221px] justify-between text-[var(--ink-2)]">
          {["Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
        <div className="grid h-[95px] w-[221px] grid-flow-col grid-cols-[repeat(16,11px)] grid-rows-[repeat(7,11px)] gap-[3px]">
          {CELLS.map((c, i) => (
            <span key={i} className="block h-[11px] w-[11px] rounded-[3px]" style={{ background: GREENS[c] }} />
          ))}
        </div>
      </div>
    </KCard>
  );
}

/** Dev servers, M: three local servers with their ports (JetBrains Mono) and a link glyph. */
export function DevServersWidget() {
  const rows = [
    { port: ":3000", what: "next dev" },
    { port: ":5173", what: "vite" },
    { port: ":5432", what: "postgres" },
  ];
  return (
    <KCard size="M" label="Dev servers" className="justify-between">
      <KHead icon={<Server16Regular style={g16} />} title="Dev servers" chip={<KChip tone="up">3 running</KChip>} />
      <ul className="flex w-full flex-col gap-1">
        {rows.map((r) => (
          <li key={r.port} className="flex min-h-8 items-center gap-3">
            <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--kt-up)]" aria-hidden />
            <span className="flex min-w-0 flex-1 items-center gap-1.5">
              <span className="t-code-l font-medium text-[var(--ink)]">{r.port}</span>
              <span className="t-label text-[var(--ink-2)]">{r.what}</span>
            </span>
            <span className="kround grid h-8 w-8 shrink-0 place-items-center rounded-full" aria-hidden>
              <Link16Regular style={g16} />
            </span>
          </li>
        ))}
      </ul>
    </KCard>
  );
}

/** GitHub CI, L: the last run on main, each step's time, the last 20 runs. */
export function CiWidget() {
  const steps = [
    { name: "Install", p: 0.13, t: "0 m 48 s" },
    { name: "Build", p: 0.35, t: "2 m 10 s" },
    { name: "Tests", p: 0.65, t: "4 m 02 s" },
    { name: "Lint", p: 0.08, t: "0 m 31 s" },
  ];
  const runs = [14, 21, 19, 17, 15, 22, 20, 18, 16, 14, 21, 19, 10, 15, 22, 20, 18, 16, 14, 21];
  return (
    <KCard size="L" label="GitHub CI, fieldnote-site" className="justify-between">
      <KHead icon={<KLogo src="/logos/github.svg" mono />} title="fieldnote-site" chip={<KChip tone="up">Passing</KChip>} />
      <div className="flex w-full flex-col gap-0.5 rounded-[12px] bg-[var(--kt-well)] p-3">
        <span className="t-d-s t-trim text-[var(--ink)]">Run 418 on main</span>
        <span className="t-label mt-1 truncate text-[var(--ink-2)]">Tighten result card gaps, 6 m 12 s, 3 min ago</span>
      </div>
      <ul className="flex w-full flex-col gap-2">
        {steps.map((s) => (
          <li key={s.name} className="flex items-center gap-2.5">
            <CheckmarkCircle16Regular style={g16} className="shrink-0 text-[var(--ink)]" aria-hidden />
            <span className="t-label w-[52px] shrink-0 text-[var(--ink)]">{s.name}</span>
            <KBar value={s.p} color="var(--kt-up)" className="min-w-0 flex-1" />
            <span className="t-caption w-14 shrink-0 text-right tabular-nums text-[var(--ink-2)]">{s.t}</span>
          </li>
        ))}
      </ul>
      <div className="flex w-full flex-col gap-1.5">
        <div className="t-caption flex justify-between text-[var(--ink-2)]">
          <span>Last 20 runs</span>
          <span>19 passed</span>
        </div>
        <div className="flex h-6 items-end gap-[3px]" aria-hidden>
          {runs.map((h, i) => (
            <span key={i} className="block min-w-0 flex-1 rounded-full" style={{ height: h, background: i === 12 ? "var(--kt-down)" : "var(--kt-up)" }} />
          ))}
        </div>
      </div>
    </KCard>
  );
}

/* ---------- Everyday ---------- */

/** Clock, S: the date in the accent, the time, the city and the next alarm. */
export function ClockWidget() {
  return (
    <KCard size="S" label="Clock" className="justify-between">
      <span className="t-label text-[var(--accent-text)]">Sat 5 Dec</span>
      <div className="flex flex-col">
        <span className="t-d-xl t-trim !font-medium text-[var(--ink)]">21:27</span>
        <span className="t-label mt-1 text-[var(--ink-2)]">New York</span>
      </div>
      <span className="flex items-center gap-1.5 text-[var(--ink-2)]">
        <ClockAlarm16Regular style={g16} className="shrink-0 text-[var(--ink)]" aria-hidden />
        <span className="t-caption truncate">Alarm 07:00 tomorrow</span>
      </span>
    </KCard>
  );
}

/** Weather, S: the city and the sky, the temperature (Display Hero), the conditions. */
export function WeatherWidget() {
  return (
    <KCard size="S" label="Weather in New York" className="justify-between">
      <span className="flex w-full items-center justify-between">
        <span className="t-label text-[var(--ink-2)]">New York</span>
        <WeatherPartlyCloudyNight20Regular style={{ width: 20, height: 20 }} className="text-[var(--ink)]" aria-hidden />
      </span>
      <div className="flex flex-col">
        <span className="t-d-hero t-trim !font-medium text-[var(--ink)]">64°</span>
        <span className="t-label mt-1.5 text-[var(--ink)]">Partly cloudy</span>
        <span className="t-label whitespace-pre text-[var(--ink-2)]">{"H 68°  L 55°"}</span>
      </div>
    </KCard>
  );
}

/** Now playing, M: the cover, the song, progress and transport. Play and pause work. */
export function NowPlayingWidget() {
  const [playing, setPlaying] = useState(true);
  return (
    <KCard size="M" label="Now playing" className="!flex-row gap-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/painted/hero/low-tide-study.webp" alt="" width={132} height={132} className="h-[132px] w-[132px] shrink-0 rounded-[16px] object-cover" />
      <div className="flex h-full min-w-0 flex-1 flex-col justify-between">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col">
            <span className="t-d-s t-trim whitespace-nowrap text-[var(--ink)]">Low Tide Study</span>
            <span className="t-label mt-1.5 text-[var(--ink-2)]">Mara Ilse</span>
          </div>
          <KLogo src="/logos/spotify.svg" />
        </div>
        <div className="flex flex-col gap-1">
          <KBar value={71 / 214} h={4} />
          <div className="t-caption flex justify-between tabular-nums text-[var(--ink-2)]">
            <span>1:11</span>
            <span>3:34</span>
          </div>
        </div>
        <div className="flex items-center justify-center gap-2">
          <span className="kround grid h-8 w-8 place-items-center rounded-full" aria-hidden>
            <Previous16Filled style={g16} />
          </span>
          <KRound size={40} primary label={playing ? "Pause Low Tide Study" : "Play Low Tide Study"} onClick={() => setPlaying((p) => !p)}>
            {playing ? <Pause20Filled style={{ width: 20, height: 20 }} /> : <Play20Filled style={{ width: 20, height: 20 }} />}
          </KRound>
          <span className="kround grid h-8 w-8 place-items-center rounded-full" aria-hidden>
            <Next16Filled style={g16} />
          </span>
        </div>
      </div>
    </KCard>
  );
}

/** A sparkline in 56 x 22. */
function Spark({ pts, up }: { pts: number[]; up: boolean }) {
  const max = Math.max(...pts);
  const min = Math.min(...pts);
  const d = pts.map((v, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 56).toFixed(1)} ${(20 - ((v - min) / (max - min || 1)) * 18).toFixed(1)}`).join(" ");
  return (
    <svg width="56" height="22" viewBox="0 0 56 22" className="shrink-0 overflow-visible" aria-hidden>
      <path d={d} fill="none" stroke={up ? "var(--kt-up)" : "var(--kt-down)"} strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/** Crypto watchlist, M: three coins, a sparkline, the price and the day's move. */
export function CryptoWidget() {
  const coins = [
    { name: "Bitcoin", sym: "BTC", logo: "/logos/bitcoin.svg", price: "$97,420", move: "2.4%", up: true, pts: [3, 4, 3.4, 5, 4.6, 6, 5.5, 7, 6.6, 8] },
    { name: "Ethereum", sym: "ETH", logo: "/logos/ethereum.svg", price: "$3,612", move: "1.1%", up: true, pts: [3, 4.4, 3.2, 4.8, 4.1, 5.4, 4.6, 6.2, 5.6, 7] },
    { name: "Solana", sym: "SOL", logo: "/logos/solana.svg", price: "$214.30", move: "0.8%", up: false, pts: [6, 7.2, 5.6, 6.4, 4.8, 5.6, 4, 4.8, 3.6, 3] },
  ];
  return (
    <KCard size="M" label="Crypto watchlist" className="justify-between gap-2">
      {coins.map((c) => (
        <div key={c.sym} className="flex w-full items-center gap-3">
          <KLogo src={c.logo} size={28} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="t-title text-[var(--ink)]">{c.name}</span>
            <span className="t-caption text-[var(--ink-2)]">{c.sym}</span>
          </span>
          <Spark pts={c.pts} up={c.up} />
          <span className="flex w-[84px] shrink-0 flex-col items-end gap-0.5">
            <span className="t-title tabular-nums text-[var(--ink)]">{c.price}</span>
            <KChip tone={c.up ? "up" : "down"} icon={c.up ? <ArrowUp12Regular style={g12} /> : <ArrowDown12Regular style={g12} />}>
              <span className="sr-only">{c.up ? "Up " : "Down "}</span>
              {c.move}
            </KChip>
          </span>
        </div>
      ))}
    </KCard>
  );
}

/* ---------- Utilities ---------- */

const KEYS = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "−", "0", ".", "%", "="];
const OPS = new Set(["÷", "×", "−", "%"]);

function calc(a: number, op: string, b: number) {
  if (op === "÷") return b === 0 ? NaN : a / b;
  if (op === "×") return a * b;
  if (op === "−") return a - b;
  return a;
}

const show = (n: number) => (Number.isFinite(n) ? String(Math.round(n * 1e6) / 1e6) : "Error");

/**
 * Calculator, M: the sum above the answer, a keypad on the right. It works:
 * digits, the four operations (× 15% takes the percent) and equals.
 */
export function CalculatorWidget() {
  const [s, setS] = useState({ line: "1,240 × 15%", value: "186", acc: null as number | null, op: null as string | null, fresh: true });
  const press = (k: string) =>
    setS((p) => {
      if (/^[0-9.]$/.test(k)) {
        const v = p.fresh ? (k === "." ? "0." : k) : p.value.length >= 9 || (k === "." && p.value.includes(".")) ? p.value : p.value + k;
        return { ...p, value: v, fresh: false, line: p.op ? p.line : "" };
      }
      const cur = Number(p.value) || 0;
      if (k === "%") {
        const v = p.acc !== null && p.op === "×" ? (p.acc * cur) / 100 : cur / 100;
        return { line: p.acc !== null && p.op ? `${show(p.acc)} ${p.op} ${show(cur)}%` : `${show(cur)}%`, value: show(v), acc: null, op: null, fresh: true };
      }
      if (k === "=") {
        if (p.acc === null || !p.op) return p;
        return { line: `${show(p.acc)} ${p.op} ${show(cur)}`, value: show(calc(p.acc, p.op, cur)), acc: null, op: null, fresh: true };
      }
      const acc = p.acc !== null && p.op && !p.fresh ? calc(p.acc, p.op, cur) : cur;
      return { line: `${show(acc)} ${k}`, value: show(acc), acc, op: k, fresh: true };
    });
  return (
    <KCard size="M" label="Calculator" className="!flex-row gap-4">
      <div className="flex h-full w-[112px] shrink-0 flex-col justify-between">
        <KHead icon={<Calculator16Regular style={g16} />} title="Calculator" />
        <div className="flex min-w-0 flex-col" aria-live="polite">
          <span className="t-label truncate text-[var(--ink-2)]">{s.line || " "}</span>
          <span className="t-d-xl t-trim mt-1.5 truncate !font-medium text-[var(--ink)]">{s.value}</span>
        </div>
      </div>
      <div className="grid min-w-0 flex-1 grid-cols-4 gap-1" role="group" aria-label="Keypad">
        {KEYS.map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => press(k)}
            aria-label={k === "−" ? "minus" : k === "×" ? "times" : k === "÷" ? "divided by" : k === "%" ? "percent" : k === "=" ? "equals" : k}
            className={`kkey t-title h-[27px] rounded-[8px] ${k === "=" ? "is-eq" : OPS.has(k) ? "is-op" : ""}`}
          >
            {k}
          </button>
        ))}
      </div>
    </KCard>
  );
}

/** Network speed, M: download and upload on the left, the last minute as an area chart. */
export function NetworkWidget() {
  const pts = [30, 22, 48, 36, 70, 52, 88, 60, 96, 66, 78, 58, 84, 72, 90];
  const w = 160;
  const line = pts.map((v, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * w).toFixed(1)} ${(96 - v).toFixed(1)}`).join(" ");
  return (
    <KCard size="M" label="Network speed" className="!flex-row gap-4">
      <div className="flex h-full w-[112px] shrink-0 flex-col justify-between">
        <KHead icon={<Wifi120Regular style={g16} />} title="Studio 5G" />
        <div className="flex flex-col gap-1">
          <span className="flex items-center gap-1.5">
            <ArrowDownload16Regular style={g16} className="shrink-0 text-[var(--ink)]" aria-hidden />
            <span className="t-d-m t-trim !font-medium text-[var(--ink)]">84.2</span>
            <span className="t-label text-[var(--ink-2)]">Mb/s</span>
          </span>
          <span className="flex items-center gap-1.5">
            <ArrowUpload16Regular style={g16} className="shrink-0 text-[var(--ink)]" aria-hidden />
            <span className="t-title tabular-nums text-[var(--ink)]">12.6</span>
            <span className="t-label text-[var(--ink-2)]">Mb/s</span>
          </span>
        </div>
      </div>
      <div className="flex h-full min-w-0 flex-1 flex-col justify-end gap-1">
        <svg viewBox={`0 0 ${w} 96`} preserveAspectRatio="none" className="h-24 w-full overflow-visible" aria-hidden>
          <path d={`${line} L${w} 96 L0 96 Z`} fill="var(--accent)" fillOpacity="0.16" />
          <path d={line} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="t-caption flex justify-between text-[var(--ink-2)]">
          <span>1 min ago</span>
          <span>Now</span>
        </div>
      </div>
    </KCard>
  );
}

/** Battery health, S: the capacity left against the design capacity. */
export function BatteryHealthWidget() {
  return (
    <KCard size="S" label="Battery health" className="justify-between">
      <KHead icon={<Battery1016Regular style={g16} />} title="Battery health" />
      <div className="flex flex-col">
        <span className="t-d-xl t-trim !font-medium text-[var(--ink)]">91%</span>
        <span className="t-label mt-1 text-[var(--ink-2)]">of design capacity</span>
      </div>
      <KChip tone="up">Good</KChip>
    </KCard>
  );
}

/** Screen time, S: today so far, against Friday. */
export function ScreenTimeWidget() {
  return (
    <KCard size="S" label="Screen time" className="justify-between">
      <KHead icon={<Desktop16Regular style={g16} />} title="Screen time" />
      <div className="flex flex-col">
        <span className="t-d-l t-trim !font-medium whitespace-nowrap text-[var(--ink)]">5 h 12 m</span>
        <span className="t-label mt-1 text-[var(--ink-2)]">today</span>
      </div>
      <KChip>38 m under Friday</KChip>
    </KCard>
  );
}

/** To-dos, M: today's list; a click ticks one off. */
export function TodosWidget() {
  const [items, setItems] = useState([
    { t: "Book the dentist for Thursday", done: false },
    { t: "Send the invoice to Daniel Park", done: false },
    { t: "Renew the domain", done: false },
  ]);
  const done = 2 + items.filter((i) => i.done).length;
  return (
    <KCard size="M" label="To-dos" className="justify-between">
      <KHead icon={<CheckboxChecked16Regular style={g16} />} title="Today" chip={<KChip>{`${done} of 6 done`}</KChip>} />
      <ul className="flex w-full flex-col gap-1.5">
        {items.map((it, n) => (
          <li key={it.t}>
            <button
              type="button"
              role="checkbox"
              aria-checked={it.done}
              onClick={() => setItems((xs) => xs.map((x, i) => (i === n ? { ...x, done: !x.done } : x)))}
              className="ktodo flex w-full items-center gap-2.5 rounded-[8px] py-1 text-left"
            >
              {it.done ? <CheckboxChecked16Regular style={g16} className="shrink-0 text-[var(--accent)]" aria-hidden /> : <CheckboxUnchecked16Regular style={g16} className="shrink-0 text-[var(--ink)]" aria-hidden />}
              <span className={`min-w-0 flex-1 truncate text-[13px] leading-[18px] text-[var(--ink)] ${it.done ? "line-through opacity-60" : ""}`}>{it.t}</span>
            </button>
          </li>
        ))}
      </ul>
    </KCard>
  );
}
