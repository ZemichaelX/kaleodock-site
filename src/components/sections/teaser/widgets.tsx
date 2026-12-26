"use client";

import { KitAlarm16 } from "@/components/icons/kitset/KitAlarm16";
import { KitCalculator16 } from "@/components/icons/kitset/KitCalculator16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitCheckbox16 } from "@/components/icons/kitset/KitCheckbox16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCloudMoon16 } from "@/components/icons/kitset/KitCloudMoon16";
import { KitCloudSun16 } from "@/components/icons/kitset/KitCloudSun16";
import { KitLink16 } from "@/components/icons/kitset/KitLink16";
import { KitNextSolid16 } from "@/components/icons/kitset/KitNextSolid16";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitPreviousSolid16 } from "@/components/icons/kitset/KitPreviousSolid16";
import { KitServer16 } from "@/components/icons/kitset/KitServer16";
import { KitTrophy16 } from "@/components/icons/kitset/KitTrophy16";
import { useState, type ReactNode } from "react";
import { FrameFace } from "@/components/widgets/frame/FrameFace";
import { Bars, Check, Chip, Dot, IconButton, Meter, Thumb, Well } from "@/components/widgets/frame/parts";
import { CalcResult, Code, Grow, Hero, HostProvider, Row, Small, Stack, Text, WidgetFrame, type WidgetSize } from "@/components/widgets/frame/WidgetFrame";
import { KCard, KLogo, KRound } from "./kit";
import { formatHM, useClock } from "@/lib/state";

/**
 * The widgets on the home teaser's desk (Figma 124:530, round 14), on the shared
 * WidgetFrame since round 16: the kit's card (KCard) draws the glass and its 1 px
 * rim, the frame owns every gap. Where the catalogue has the same widget on the
 * frame (Screen time, Battery health, Network speed, Exchange rates), the desk
 * shows that face as it is. Sample numbers throughout (the section says so under
 * the desk); Builder sample data is the made-up project Fieldnote. Three of them
 * work: the calculator, the player and the to-dos.
 */

/** A desk card: the kit's glass at its Figma size, the frame inside it. */
function Card({ size, label, name, children }: { size: WidgetSize; label: string; name: string; children: ReactNode }) {
  return (
    <KCard size={size} label={label} style={{ padding: 0 }}>
      <HostProvider value={{ name, soon: false, live: true }}>{children}</HostProvider>
    </KCard>
  );
}

/** A catalogue face on the desk. */
function Catalogue({ size, name }: { size: WidgetSize; name: string }) {
  return (
    <KCard size={size} label={name} style={{ padding: 0 }}>
      <FrameFace name={name} size={size} live />
    </KCard>
  );
}

/* ---------- Builders ---------- */

/** A limit as a bar in the service's colour. */
function Bar({ p, color }: { p: number; color: string }) {
  return (
    <span className="wf-meter" style={{ height: 6 }} aria-hidden>
      <span style={{ width: `${Math.round(p * 1000) / 10}%`, background: color }} />
    </span>
  );
}

/** Claude Code usage, M: tokens today on the left, the two limits on the right. */
export function ClaudeCodeWidget() {
  const limit = (name: string, p: number, reset: string) => (
    <Stack gap={4}>
      <Row between>
        <Text kind="title" tone="primary">
          {name}
        </Text>
        <Text kind="title" tone="primary">
          {Math.round(p * 100)}%
        </Text>
      </Row>
      <Bar p={p} color="#d97757" />
      <Text kind="caption">{reset}</Text>
    </Stack>
  );
  return (
    <Card size="M" label="Claude Code usage" name="Claude Code usage">
      <WidgetFrame size="M" icon={<KLogo src="/logos/claude-code.svg" />} title="Claude Code">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" style={{ width: 112 }}>
            <Hero>1.4M</Hero>
            <Text>tokens today</Text>
          </Stack>
          <Stack gap={12} grow>
            {limit("5-hour block", 0.62, "Resets 23:19")}
            {limit("This week", 0.38, "Resets Mon 09:00")}
          </Stack>
        </Row>
      </WidgetFrame>
    </Card>
  );
}

/**
 * A year of contributions, the last five months: 16 weeks by 7 days, column
 * by column, the levels as Figma's streak M (65:2403) has them.
 */
const GREENS = ["var(--wf-well-strong)", "#0e4429", "#006d32", "#26a641", "#39d353"];
const CELLS = [
  1, 2, 3, 1, 4, 0, 0, 0, 3, 4, 0, 1, 0, 0, 0, 4, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 2, 0, 2, 2, 3, 2, 1, 1, 0, 0, 0, 0, 2, 3, 3, 1, 3, 4, 2, 4, 2, 4, 3, 3, 2, 0, 3, 2, 4,
  2, 3, 0, 2, 3, 0, 1, 0, 2, 0, 3, 0, 1, 1, 2, 3, 4, 0, 2, 3, 0, 0, 2, 3, 1, 0, 2, 4, 0, 1, 1, 0, 0, 1, 3, 2, 2, 1, 3, 2, 1, 3, 4, 4, 2, 4, 4, 2, 1, 1, 1, 3, 3, 4, 2, 2,
];

/** The contribution grid as a chart: 186 wide, 9.26 px cells 2.52 apart. */
function Grid() {
  const c = 9.26;
  const g = 2.52;
  return (
    <svg width="186" height="80" viewBox="0 0 186 80" className="wf-spark" aria-hidden>
      {CELLS.map((v, i) => (
        <rect key={i} x={Math.floor(i / 7) * (c + g)} y={(i % 7) * (c + g)} width={c} height={c} rx="2.5" fill={GREENS[v]} />
      ))}
    </svg>
  );
}

/** GitHub streak, M (Figma 65:2403): the streak and the best one on the left, the grid on the right. */
export function StreakWidget() {
  return (
    <Card size="M" label="GitHub streak" name="GitHub streak">
      <WidgetFrame size="M" icon={<KLogo src="/logos/github.svg" mono />} title="Streak">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} justify="end" align="start" grow>
            <Stack gap={4}>
              <Hero>23</Hero>
              <Text>day streak</Text>
            </Stack>
            <Chip icon={<KitTrophy16 />}>Best 41 days</Chip>
          </Stack>
          <Stack gap={4} justify="end">
            <Row between>
              {["Aug", "Sep", "Oct", "Nov", "Dec"].map((m) => (
                <Text key={m} kind="caption">
                  {m}
                </Text>
              ))}
            </Row>
            <Grid />
          </Stack>
        </Row>
      </WidgetFrame>
    </Card>
  );
}

/** Dev servers, M: three local servers with their ports (code text) and a link. */
export function DevServersWidget() {
  const rows = [
    { port: ":3000", what: "next dev" },
    { port: ":5173", what: "vite" },
    { port: ":5432", what: "postgres" },
  ];
  return (
    <Card size="M" label="Dev servers" name="Dev servers">
      <WidgetFrame size="M" icon={<KitServer16 />} title="Dev servers" chip={<Chip tone="success">3 running</Chip>} code gap={4}>
        {rows.map((r) => (
          <Row key={r.port} gap={12}>
            <Dot tone="up" d={8} />
            <Grow>
              <Row gap={8} align="baseline">
                <Code size="l">{r.port}</Code>
                <Text>{r.what}</Text>
              </Row>
            </Grow>
            <IconButton>
              <KitLink16 />
            </IconButton>
          </Row>
        ))}
      </WidgetFrame>
    </Card>
  );
}

/** GitHub CI, L: the last run on main, each step's time, the last 20 runs. */
export function CiWidget() {
  const steps = [
    { name: "Install", p: 0.13, t: "48s" },
    { name: "Build", p: 0.35, t: "2m 10s" },
    { name: "Tests", p: 0.65, t: "4m 02s" },
    { name: "Lint", p: 0.08, t: "31s" },
  ];
  const runs = [14, 21, 19, 17, 15, 22, 20, 18, 16, 14, 21, 19, 10, 15, 22, 20, 18, 16, 14, 21];
  return (
    <Card size="L" label="GitHub CI, fieldnote-site" name="GitHub CI">
      <WidgetFrame
        size="L"
        icon={<KLogo src="/logos/github.svg" mono />}
        title="fieldnote-site"
        chip={<Chip tone="success">Passing</Chip>}
        footer={
          <Stack gap={4} grow>
            <Row between>
              <Text kind="caption">Last 20 runs</Text>
              <Text kind="caption">19 passed</Text>
            </Row>
            <Bars v={runs.map((h) => h / 22)} h={24} hi={null} radius={999} tones={(i) => (i === 12 ? "var(--wf-down)" : "var(--wf-up)")} />
          </Stack>
        }
      >
        <Well pad={12} gap={4}>
          <Small>Run 418 on main</Small>
          <Text truncate>Tighten result card gaps, 6m 12s, 3 min ago</Text>
        </Well>
        <Stack gap={8}>
          {steps.map((s) => (
            <Row key={s.name} gap={8}>
              <KitCheckCircle16 className="wf-check" style={{ color: "var(--wf-ink)" }} />
              <span style={{ width: 52 }}>
                <Text tone="primary">{s.name}</Text>
              </span>
              <Grow>
                <Meter p={s.p} tone="up" />
              </Grow>
              <span style={{ width: 52, textAlign: "right" }}>
                <Text kind="caption">{s.t}</Text>
              </span>
            </Row>
          ))}
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/* ---------- Everyday ---------- */

/**
 * Clock, S: the date, the time, the place and the next alarm. KD-467: in a dock the visitor can use
 * ("Try the dock here", RealClock) the visitor's own date and time, in their 12 or 24 hours, and no city;
 * on a picture (SampleClock) Sat 5 Dec, 21:27, New York. Until the real time is read the parts keep
 * their space and show nothing.
 */
export function ClockWidget() {
  const { p, h12, real, pending } = useClock();
  const hide = pending ? ({ visibility: "hidden" } as const) : undefined;
  return (
    <Card size="S" label="Clock" name="Clock">
      <WidgetFrame
        size="S"
        icon={<KitClock16 />}
        title={pending ? "\u00a0" : p.short}
        footer={
          <Row gap={4}>
            <KitAlarm16 className="wf-check" />
            <Text kind="caption" wrap>
              Alarm {formatHM("07:00", h12)}
            </Text>
          </Row>
        }
      >
        <Stack gap={4}>
          {/* In 12 hours the AM or PM is set small after the time, so "12:50 AM" fits the S card. */}
          <Hero>
            <span style={hide}>
              {p.hm}
              {p.ampm && <span style={{ fontSize: "0.4em", fontWeight: 600, letterSpacing: "0.02em", marginLeft: 3 }}>{p.ampm}</span>}
            </span>
          </Hero>
          <Text>{real ? "Local time" : "New York"}</Text>
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/** Weather, S: the city and the sky, the temperature, the conditions. */
export function WeatherWidget() {
  // The weather stays a New York sample; in a real-time dock its sky follows the visitor's hour (06:00 to 18:00 day).
  const { now, real } = useClock();
  const day = real && now ? now.getHours() >= 6 && now.getHours() < 18 : false;
  return (
    <Card size="S" label="Weather in New York" name="Weather">
      <WidgetFrame size="S" icon={day ? <KitCloudSun16 /> : <KitCloudMoon16 />} title="New York">
        <Stack gap={4}>
          <Hero>64°</Hero>
          <Stack gap={0}>
            <Text tone="primary">Partly cloudy</Text>
            <Text>H 68° L 55°</Text>
          </Stack>
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/** Now playing, M: the cover, the song, progress and transport. Play and pause work. */
export function NowPlayingWidget() {
  const [playing, setPlaying] = useState(true);
  return (
    <Card size="M" label="Now playing" name="Now playing">
      <WidgetFrame size="M" icon={<KLogo src="/logos/spotify.svg" />} title="Now playing">
        <Row gap={16} align="stretch" grow>
          <Thumb src="/painted/hero/low-tide-study.webp" square radius={12} />
          <Stack gap={8} grow>
            {/* Round 25: the song as Figma's Now playing M sets it, Display/S 18 over a 12 label, 4 apart. */}
            <Stack gap={4}>
              <Small>Low Tide Study</Small>
              <Text>Mara Ilse</Text>
            </Stack>
            <Stack gap={4}>
              <Meter p={71 / 214} h={4} />
              <Row between>
                <Text kind="caption">1:11</Text>
                <Text kind="caption">3:34</Text>
              </Row>
            </Stack>
            <Row gap={8} style={{ justifyContent: "center" }}>
              <KRound label="Previous song">
                <KitPreviousSolid16 />
              </KRound>
              <KRound primary label={playing ? "Pause Low Tide Study" : "Play Low Tide Study"} onClick={() => setPlaying((p) => !p)}>
                {playing ? <KitPauseSolid16 /> : <KitPlaySolid16 />}
              </KRound>
              <KRound label="Next song">
                <KitNextSolid16 />
              </KRound>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    </Card>
  );
}

/**
 * Exchange rates, M: the catalogue face. 2026-12-22 (owner): the home desk shows only at-launch
 * widgets, and Crypto watchlist is coming soon; Exchange rates holds its slot until Design names one.
 */
export function RatesWidget() {
  return <Catalogue size="M" name="Exchange rates" />;
}

/* ---------- Utilities ---------- */

const KEYS = [
  ["7", "8", "9", "÷"],
  ["4", "5", "6", "×"],
  ["1", "2", "3", "−"],
  ["0", ".", "%", "="],
];
const OPS = new Set(["÷", "×", "−", "%"]);
const SAY: Record<string, string> = { "−": "minus", "×": "times", "÷": "divided by", "%": "percent", "=": "equals" };

function calc(a: number, op: string, b: number) {
  if (op === "÷") return b === 0 ? NaN : a / b;
  if (op === "×") return a * b;
  if (op === "−") return a - b;
  return a;
}

/** A result as the calculator shows it: six decimals at most, a long one in short scientific form. */
const show = (n: number) => {
  if (!Number.isFinite(n)) return "Error";
  const t = String(Math.round(n * 1e6) / 1e6);
  return t.replace("-", "").length > 9 ? n.toPrecision(4).replace(/\.?0+e/, "e") : t;
};

/**
 * Calculator, M: the sum above the answer, a keypad on the right (the catalogue
 * face's layout, 103:2332). It works: digits, the four operations (× 15% takes
 * the percent) and equals.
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
  const keypad = (
    <span style={{ width: 182 }} role="group" aria-label="Keypad">
      <Stack gap={4}>
        {KEYS.map((row) => (
          <Row key={row[0]} gap={4}>
            {row.map((k) => (
              <button key={k} type="button" onClick={() => press(k)} aria-label={SAY[k] ?? k} className={`kkey wf-grow ${k === "=" ? "is-eq" : OPS.has(k) ? "is-op" : ""}`} style={{ height: 28, borderRadius: 8 }}>
                <Text kind="title" tone={k === "=" ? undefined : OPS.has(k) ? "accent" : "primary"} className={k === "=" ? "wf-on-mark" : ""}>
                  {k}
                </Text>
              </button>
            ))}
          </Row>
        ))}
      </Stack>
    </span>
  );
  return (
    <Card size="M" label="Calculator" name="Calculator">
      <WidgetFrame size="M" icon={<KitCalculator16 />} title="Calculator" exception="calculator" aside={keypad}>
        <span aria-live="polite">
          <Stack gap={4}>
            <Text truncate>{s.line || " "}</Text>
            <CalcResult fit={s.value}>{s.value}</CalcResult>
          </Stack>
        </span>
      </WidgetFrame>
    </Card>
  );
}

/** Network speed, M: the catalogue face (Studio 5G). */
export function NetworkWidget() {
  return <Catalogue size="M" name="Network speed" />;
}

/** Battery health, S: the catalogue face. */
export function BatteryHealthWidget() {
  return <Catalogue size="S" name="Battery health" />;
}

/** Screen time, S: the catalogue face. */
export function ScreenTimeWidget() {
  return <Catalogue size="S" name="Screen time" />;
}

/** To-dos, M: today's list (the catalogue face's layout); a click ticks one off. */
export function TodosWidget() {
  const [items, setItems] = useState([
    { t: "Book the dentist for Thursday", done: false },
    { t: "Send the invoice to Daniel Park", done: false },
    { t: "Renew the domain", done: false },
  ]);
  const done = 2 + items.filter((i) => i.done).length;
  return (
    <Card size="M" label="To-dos" name="To-dos">
      <WidgetFrame size="M" icon={<KitCheckbox16 />} title="Today" chip={<Chip>{`${done} of 6 done`}</Chip>} gap={12}>
        {items.map((it, n) => (
          <button
            key={it.t}
            type="button"
            role="checkbox"
            aria-checked={it.done}
            onClick={() => setItems((xs) => xs.map((x, i) => (i === n ? { ...x, done: !x.done } : x)))}
            className="w-full text-left"
            style={{ borderRadius: 8 }}
          >
            <Row gap={8}>
              <Check on={it.done} />
              <Text kind="body" tone={it.done ? "secondary" : "primary"} strike={it.done} truncate>
                {it.t}
              </Text>
            </Row>
          </button>
        ))}
      </WidgetFrame>
    </Card>
  );
}
