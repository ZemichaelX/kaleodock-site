"use client";

/**
 * System on the WidgetFrame (round 16, faces B). Figma Widgets page, section
 * System (238:9346), "X - variants" frames, Size S, M, L in Clear Light and
 * Dark; CPU and Battery from the Hero set (64:1359, 64:1846). Where a Figma
 * variant breaks the strict spec, the spec wins and the face keeps Figma's
 * content; each case is noted at the face.
 */

import {
  Add16Regular,
  AlertOff16Regular,
  Airplane16Regular,
  ArrowSyncCircle16Regular,
  Battery1016Regular,
  BatterySaver20Regular,
  Bluetooth16Regular,
  BrightnessHigh16Regular,
  CameraOff16Regular,
  Checkmark16Regular,
  DataBarVertical16Regular,
  Delete16Regular,
  Desktop16Regular,
  DeveloperBoard16Regular,
  Document16Regular,
  Flash16Regular,
  HardDrive16Regular,
  Headphones16Regular,
  History16Regular,
  Image16Regular,
  Keyboard16Regular,
  Laptop16Regular,
  LocalLanguage16Regular,
  LockClosed16Regular,
  Mic16Regular,
  MicOff16Regular,
  MicOff20Regular,
  PhoneLaptop16Regular,
  Ram16Regular,
  ShieldCheckmark16Regular,
  ShieldTask16Regular,
  Speaker216Regular,
  Temperature16Regular,
  Timer12Regular,
  ToggleMultiple16Regular,
  TopSpeed16Regular,
  Video16Regular,
  WeatherMoon16Regular,
  WeatherSunnyLow20Regular,
  Wifi120Regular,
  XboxController16Regular,
} from "@fluentui/react-icons";
import { useId, type ComponentType, type CSSProperties, type ReactNode } from "react";
import { Area, Bars, Button, Chip, Dot, IconButton, KeyCap, Meter, Ring, Segmented, Toggle, Well } from "../parts";
import { Grow, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type Tone, type WidgetSize } from "../WidgetFrame";
import { AppIcon, Signal, Slider } from "./kit-b";

type V = { size: WidgetSize };
type Icon = ComponentType<{ className?: string; style?: CSSProperties }>;

/* ---------- Shared pieces ---------- */

const CPU_PTS = [0.2, 0.35, 0.3, 0.55, 0.4, 0.62, 0.45, 0.5, 0.3, 0.42, 0.36, 0.58, 0.4, 0.48, 0.33, 0.45];

/** A label on the left, a reading on the right, a 4 px meter under them (CPU M, Memory). */
function MeterStat({ k, v, p }: { k: string; v: string; p: number }) {
  return (
    <Stack gap={4}>
      <Row between>
        <Text>{k}</Text>
        <Text kind="title" tone="primary">
          {v}
        </Text>
      </Row>
      <Meter p={p} h={4} />
    </Stack>
  );
}

/** A meter row: a label of fixed width, the meter, the reading right-aligned. */
function MeterRow({ k, v, p, kw = 40, vw = 40, tone = "accent", vKind = "title" }: { k: ReactNode; v: string; p: number; kw?: number; vw?: number; tone?: Tone; vKind?: "title" | "label" }) {
  return (
    <Row gap={8}>
      <span style={{ width: kw, flexShrink: 0 }}>{typeof k === "string" ? <Text>{k}</Text> : k}</span>
      <Grow>
        <Meter p={p} tone={tone} />
      </Grow>
      <span style={{ width: vw, flexShrink: 0, textAlign: "right" }}>
        <Text kind={vKind} tone={vKind === "title" ? "primary" : "secondary"}>
          {v}
        </Text>
      </span>
    </Row>
  );
}

/** An app row: its icon and name, a meter, a reading (GPU, Memory, Top apps). */
function AppMeter({ app, name, p, v, sub, d = 20 }: { app: string; name: string; p: number; v: string; sub?: string; d?: 20 | 24 }) {
  return (
    <Row gap={8}>
      <Row gap={8} style={{ width: sub ? 130 : 104, flexShrink: 0 }}>
        <AppIcon app={app} d={d} />
        {sub ? (
          <Stack gap={0}>
            <Text tone="primary">{name}</Text>
            <Text kind="caption">{sub}</Text>
          </Stack>
        ) : (
          <Text tone="primary">{name}</Text>
        )}
      </Row>
      <Grow>
        <Meter p={p} h={sub ? 6 : 4} />
      </Grow>
      <span style={{ width: 44, flexShrink: 0, textAlign: "right" }}>
        <Text>{v}</Text>
      </span>
    </Row>
  );
}

/** A small icon in a 32 px rounded tile (a device, a file). */
function IconTile({ icon: I, accent }: { icon: Icon; accent?: boolean }) {
  return (
    <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 32, height: 32, borderRadius: 8, background: accent ? "var(--wf-soft)" : "var(--wf-well-strong)" }} aria-hidden>
      <I className="wf-check" style={accent ? { color: "var(--wf-accent-text)" } : undefined} />
    </span>
  );
}

/** Parts of a whole with 4 px between them (Memory: in use, cached, free). */
function Segments({ parts, h }: { parts: [number, string][]; h: number }) {
  return (
    <Row gap={4}>
      {parts.map(([p, c], i) => (
        <span key={i} style={{ flex: `${p} 1 0`, minWidth: 0, height: h, borderRadius: 999, background: c }} aria-hidden />
      ))}
    </Row>
  );
}

const MEM: [number, string][] = [
  [0.61, "var(--wf-mark)"],
  [0.2, "var(--wf-well-strong)"],
  [0.19, "var(--wf-track)"],
];

function MemLegend() {
  return (
    <Row gap={12}>
      {(
        [
          ["In use 9.8", "var(--wf-mark)"],
          ["Cached 3.2", "var(--wf-well-strong)"],
          ["Free 3.0", "var(--wf-track)"],
        ] as const
      ).map(([k, c]) => (
        <Row key={k} gap={4}>
          <Dot d={8} color={c} />
          <Text kind="caption">{k}</Text>
        </Row>
      ))}
    </Row>
  );
}

/* ---------- CPU (Hero set, 64:1359) ---------- */

/** One core's load: a 10 x 36 track filling from the bottom, its number under it. */
function Core({ n, p, hi }: { n: number; p: number; hi?: boolean }) {
  return (
    <Stack gap={4} align="center">
      <span style={{ position: "relative", display: "block", width: 10, height: 36, borderRadius: 999, background: "var(--wf-track)", overflow: "hidden" }} aria-hidden>
        <span style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: `${p * 100}%`, borderRadius: 999, background: "var(--wf-mark)" }} />
      </span>
      <Text kind="caption" tone={hi ? "primary" : "secondary"}>
        {n}
      </Text>
    </Stack>
  );
}

function Cpu({ size }: V) {
  const icon = <DeveloperBoard16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="CPU" chip={<Text>3.6 GHz</Text>}>
        <Hero>24%</Hero>
        <Area pts={CPU_PTS} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="CPU">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} style={{ width: 136 }}>
            <Hero>24%</Hero>
            <Area pts={CPU_PTS} />
          </Stack>
          <Stack gap={8} grow>
            <MeterStat k="Memory" v="9.8 of 16 GB" p={0.61} />
            <MeterStat k="GPU" v="33%" p={0.33} />
            <MeterStat k="CPU temp" v="52°C" p={0.52} />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="CPU" chip={<Text>8 cores, 3.6 GHz</Text>} footer={<Grow><MeterStat k="GPU" v="33%" p={0.33} /></Grow>}>
      <Row between>
        <Hero>24%</Hero>
        <Chip>52°C</Chip>
      </Row>
      <Area pts={CPU_PTS} h={52} />
      <Stack gap={4}>
        <Row between>
          <Text>Per core</Text>
          <Text>Peak 66%, core 4</Text>
        </Row>
        <Row between>
          {[0.42, 0.17, 0.3, 0.66, 0.22, 0.11, 0.28, 0.2].map((p, i) => (
            <Core key={i} n={i + 1} p={p} hi={i === 3} />
          ))}
        </Row>
      </Stack>
      <MeterStat k="Memory" v="9.8 of 16 GB" p={0.61} />
    </WidgetFrame>
  );
}

/* ---------- Battery (Hero set, 64:1846) ---------- */
// The liquid tank is the battery tile's Liquid style (round 17), drawn still: the
// accent liquid at 50% under a glass wall, no slosh in a catalogue card.

function Tank({ w, h, p }: { w: number; h: number; p: number }) {
  const id = useId().replace(/:/g, "");
  const top = h * (1 - p);
  const wave = `M0 ${top + 3} C ${w * 0.25} ${top - 3}, ${w * 0.5} ${top + 6}, ${w * 0.75} ${top} S ${w} ${top + 2}, ${w} ${top + 2} V ${h} H 0 Z`;
  const r = Math.min(12, w / 3);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block", flexShrink: 0 }} aria-hidden>
      <defs>
        <clipPath id={`${id}c`}>
          <rect width={w} height={h} rx={r} />
        </clipPath>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fbfaf7" stopOpacity="0.28" />
          <stop offset="0.35" stopColor="#fbfaf7" stopOpacity="0" />
          <stop offset="1" stopColor="#fbfaf7" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width={w} height={h} fill="var(--wf-well-strong)" />
        <path d={wave} fill="var(--wf-mark)" opacity="0.5" />
        <rect width={w} height={h} fill={`url(#${id}g)`} />
      </g>
      <rect x="0.5" y="0.5" width={w - 1} height={h - 1} rx={r - 0.5} fill="none" stroke="var(--wf-line)" />
    </svg>
  );
}

const BATTERY_PTS = [0.55, 0.48, 0.42, 0.36, 0.3, 0.26, 0.24, 0.3, 0.55, 0.78, 0.86, 0.86, 0.84, 0.8, 0.76, 0.74, 0.72];

function Battery({ size }: V) {
  const icon = <Flash16Regular />;
  const chip = (
    <Chip dot={false} icon={<Battery1016Regular />}>
      On battery
    </Chip>
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Battery">
        <Row gap={12}>
          <Stack gap={4} grow>
            <Hero>82%</Hero>
            <Text tone="primary">5h 10m left</Text>
          </Stack>
          <Tank w={36} h={96} p={0.82} />
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Battery" chip={chip}>
        <Row between>
          <Stack gap={8}>
            <Hero>82%</Hero>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                5h 10m left
              </Text>
              <Text>Balanced</Text>
            </Stack>
          </Stack>
          <Tank w={112} h={96} p={0.82} />
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Battery" chip={chip}>
      <Row between>
        <Hero>82%</Hero>
        <Stack gap={0} align="end">
          <Text kind="title" tone="primary">
            4h 10m left
          </Text>
          <Text>Unplugged at 17:05</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        <Area pts={BATTERY_PTS} h={64} />
        <Row between>
          {["00:00", "06:00", "12:00", "18:00", "Now"].map((t) => (
            <Text key={t} kind="caption">
              {t}
            </Text>
          ))}
        </Row>
      </Stack>
      <Well pad={12} gap={8}>
        <Row between>
          <Text kind="title" tone="primary">
            Battery saver
          </Text>
          <Toggle on={false} />
        </Row>
        <Row between>
          <Text>Health</Text>
          <Text tone="primary">91%, 214 cycles</Text>
        </Row>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- GPU (210:635) ---------- */

const GPU_PTS = [0.3, 0.38, 0.34, 0.5, 0.44, 0.62, 0.48, 0.4, 0.66, 0.52, 0.44, 0.38];

function Gpu({ size }: V) {
  const icon = <DeveloperBoard16Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="GPU"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.39} />
            <Text>VRAM 3.1 of 8 GB</Text>
          </Stack>
        }
      >
        <Row gap={4} align="baseline">
          <Hero>33%</Hero>
          <Text kind="title">61°C</Text>
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="GPU">
        <Row gap={16}>
          <Ring p={0.33} d={88} stroke={7}>
            <RingValue>33%</RingValue>
            <Text kind="caption">load</Text>
          </Ring>
          <Stack gap={8} grow>
            <Text>GPU 0, 8 GB</Text>
            {(
              [
                ["Temperature", "61°C"],
                ["VRAM", "3.1 of 8 GB"],
                ["Clock", "1.9 GHz"],
              ] as const
            ).map(([k, v]) => (
              <Row key={k} between>
                <Text>{k}</Text>
                <Text tone="primary">{v}</Text>
              </Row>
            ))}
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="GPU 0, 8 GB" chip={<Chip tone="success">Normal</Chip>}>
      <Row gap={12} align="baseline">
        <Hero>33%</Hero>
        <Text>load, last minute</Text>
      </Row>
      <Area pts={GPU_PTS} h={48} />
      <Row gap={8}>
        {(
          [
            ["Temp", "61°C"],
            ["VRAM", "3.1 GB"],
            ["Power", "74 W"],
          ] as const
        ).map(([k, v]) => (
          <Well key={k} pad={12} gap={4} grow>
            <Text>{k}</Text>
            <Small>{v}</Small>
          </Well>
        ))}
      </Row>
      <Stack gap={4}>
        <AppMeter app="chrome" name="Chrome" p={0.36} v="12%" />
        <AppMeter app="figma" name="Figma" p={0.27} v="9%" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Memory (210:1432) ---------- */

function Memory({ size }: V) {
  const icon = <Ram16Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Memory"
        footer={
          <Stack gap={4} grow>
            <Segments parts={MEM} h={6} />
            <Text>61% of 16 GB in use</Text>
          </Stack>
        }
      >
        <Hero unit="GB">9.8</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Memory"
        chip={<Text>16 GB</Text>}
        footer={
          <Stack gap={8} grow>
            <Segments parts={MEM} h={8} />
            <MemLegend />
          </Stack>
        }
      >
        <Row gap={8} align="baseline">
          <Hero>61%</Hero>
          <Text kind="title">9.8 GB in use</Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Memory, 16 GB" chip={<Chip tone="success">Plenty free</Chip>}>
      <Row gap={8} align="baseline">
        <Hero>61%</Hero>
        <Text kind="title">9.8 GB in use</Text>
      </Row>
      <Stack gap={8}>
        <Segments parts={MEM} h={12} />
        <MemLegend />
      </Stack>
      <Stack gap={8}>
        <Text>Using the most</Text>
        <AppMeter app="chrome" name="Chrome" p={0.24} v="2.4 GB" />
        <AppMeter app="figma" name="Figma" p={0.16} v="1.6 GB" />
        <AppMeter app="vscode" name="VS Code" p={0.11} v="1.1 GB" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Temperatures (210:2016) ---------- */

const TEMPS: [string, string, number][] = [
  ["CPU", "52°C", 0.52],
  ["GPU", "61°C", 0.61],
  ["SSD", "41°C", 0.41],
];

function Temperatures({ size }: V) {
  const icon = <Temperature16Regular />;
  const rows = TEMPS.map(([k, v, p]) => <MeterRow key={k} k={k} v={v} p={p} tone="up" />);
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Temperatures"
        footer={
          <Row between grow>
            <Text tone="primary">GPU 61°C</Text>
            <Text tone="primary">SSD 41°C</Text>
          </Row>
        }
      >
        <Stack gap={4}>
          <Hero>52°C</Hero>
          <Text>CPU</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Temperatures" chip={<Chip tone="success">All normal</Chip>}>
        {rows}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Temperatures" chip={<Chip tone="success">All normal</Chip>} footer={<Text>Warns you above 85°C</Text>}>
      <Row gap={8} align="baseline">
        <Hero>52°C</Hero>
        <Text>CPU, last 10 min</Text>
      </Row>
      <Area pts={[0.3, 0.34, 0.42, 0.6, 0.72, 0.58, 0.5, 0.44, 0.4, 0.48, 0.44]} h={44} />
      <Stack gap={8}>{rows}</Stack>
    </WidgetFrame>
  );
}

/* ---------- Wi-Fi (210:2811) ---------- */
// L: Figma's network rows are 50 (9 px padding); on the gap scale they are 48.

const NETWORKS: [string, string, number, boolean][] = [
  ["Studio 5G", "Connected, secured", 3, true],
  ["Studio 2.4G", "Secured", 3, true],
  ["Guest", "Open", 2, false],
  ["Phone hotspot", "Secured", 1, true],
];

function WiFi({ size }: V) {
  const icon = <Wifi120Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Wi-Fi"
        chip={<Toggle />}
        footer={
          <Row gap={8}>
            <Signal n={3} />
            <Text tone="primary">Signal 82%</Text>
          </Row>
        }
      >
        <Stack gap={4}>
          <Small>Studio 5G</Small>
          <Text>Connected</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Wi-Fi" chip={<Toggle />}>
        <Row gap={8}>
          <Signal n={3} d={22} />
          <Stack gap={4}>
            <Small>Studio 5G</Small>
            <Text>Connected, secured</Text>
          </Stack>
        </Row>
        <Row gap={8}>
          {(
            [
              ["Down", "84.2 Mb/s"],
              ["Ping", "18 ms"],
              ["Signal", "82%"],
            ] as const
          ).map(([k, v]) => (
            <Well key={k} pad={8} gap={0} grow>
              <Text>{k}</Text>
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Wi-Fi" chip={<Toggle />} gap={4} footer={<Text>84.2 Mb/s down, 18 ms ping</Text>}>
      {NETWORKS.map(([n, m, lit, lock], i) => (
        <Well key={n} row pad={12} padY={8} gap={12} strong={i === 0}>
          <Signal n={lit} tone={i === 0 ? "accent" : "ink"} />
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption">{m}</Text>
          </Stack>
          {i === 0 ? <Chip tone="accent">Connected</Chip> : lock ? <LockClosed16Regular className="wf-check" /> : null}
        </Well>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Bluetooth (210:3430) ---------- */

const DEVICES: [Icon, string, string, boolean][] = [
  [Headphones16Regular, "Aura Buds Pro", "Connected, 66%", true],
  [Keyboard16Regular, "Desk keyboard", "Connected, 80%", true],
  [Speaker216Regular, "Travel speaker", "Paired", false],
];

function BluetoothFace({ size }: V) {
  const icon = <Bluetooth16Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Bluetooth"
        chip={<Toggle />}
        footer={
          <Row gap={4}>
            <Battery1016Regular className="wf-check" />
            <Text kind="caption">Buds 66%, keys 80%</Text>
          </Row>
        }
      >
        <Stack gap={4}>
          <Small>2 connected</Small>
          <Text>Buds and keyboard</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Bluetooth" chip={<Toggle />}>
        {DEVICES.map(([I, n, m, on]) => (
          <Row key={n} gap={8}>
            <I className="wf-check" />
            <Row gap={4} align="baseline" grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{m}</Text>
            </Row>
            <Dot d={8} tone={on ? "up" : "track"} />
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Bluetooth" chip={<Toggle />} footer={<Button full icon={<Add16Regular />}>Add a device</Button>}>
      <Stack gap={4}>
        {DEVICES.map(([I, n, m, on]) => (
          <Well key={n} row pad={12} padY={8} gap={12}>
            <IconTile icon={I} accent={on} />
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{m}</Text>
            </Stack>
            <Button>{on ? "Disconnect" : "Connect"}</Button>
          </Well>
        ))}
      </Stack>
      <Text kind="caption">Travel speaker last connected Thu</Text>
    </WidgetFrame>
  );
}

/* ---------- Brightness (211:1365) ---------- */

function Brightness({ size }: V) {
  const icon = <BrightnessHigh16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Brightness" footer={<Slider p={0.7} />}>
        <Hero>70%</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Brightness"
        chip={<Text>Built-in display</Text>}
        footer={
          <Row gap={12} grow>
            <WeatherSunnyLow20Regular className="wf-check" />
            <Slider p={0.7} />
            <BrightnessHigh16Regular className="wf-check" />
          </Row>
        }
      >
        <Hero>70%</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Brightness"
      chip={
        <Chip dot={false} icon={<Desktop16Regular />}>
          2 displays
        </Chip>
      }
      footer={
        <Row between grow>
          <Text kind="title" tone="primary">
            Change with the light in the room
          </Text>
          <Toggle on={false} />
        </Row>
      }
    >
      <Stack gap={8}>
        {(
          [
            [Laptop16Regular, "Built-in display", 0.7],
            [Desktop16Regular, "Monitor, HDMI", 0.55],
          ] as const
        ).map(([I, n, p]) => (
          <Well key={n} pad={12} gap={8}>
            <Row between>
              <Row gap={4}>
                <I className="wf-check" />
                <Text tone="primary">{n}</Text>
              </Row>
              <Small>{Math.round(p * 100)}%</Small>
            </Row>
            <Slider p={p} />
          </Well>
        ))}
      </Stack>
      <Row gap={4}>
        <WeatherMoon16Regular className="wf-check" />
        <Text kind="caption">Night light on until 07:00</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Night light (211:1890) ---------- */

/** The warmth slider: a cool-to-warm gradient track, 8 tall, with the knob at the strength. */
function Warmth({ p }: { p: number }) {
  return (
    <span style={{ position: "relative", display: "block", width: "100%", height: 16, flexShrink: 0 }} aria-hidden>
      <span style={{ position: "absolute", left: 0, right: 0, top: 4, height: 8, borderRadius: 999, background: "linear-gradient(90deg, #f4ece0, #f3c98e 50%, #ee9a3d)" }} />
      <span style={{ position: "absolute", top: 0, left: `calc(${p * 100}% - 8px)`, width: 16, height: 16, borderRadius: 999, background: "#fbfaf7", boxShadow: "0 1px 3px rgb(22 24 27 / 0.25)" }} />
    </span>
  );
}

function NightLight({ size }: V) {
  const icon = <WeatherMoon16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Night light" chip={<Toggle />} footer={<Warmth p={0.27} />}>
        <Stack gap={4}>
          <Hero>On</Hero>
          <Text>Until 07:00</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Night light"
        chip={<Toggle />}
        footer={
          <Stack gap={4} grow>
            <Warmth p={0.4} />
            <Row between>
              <Text kind="caption">Strength 40%</Text>
              <Text kind="caption">21:00 to 07:00</Text>
            </Row>
          </Stack>
        }
      >
        <Row gap={8} align="baseline">
          <Hero>On</Hero>
          <Text kind="title">Warmer screen until 07:00</Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Night light" chip={<Toggle />}>
      <Stack gap={4}>
        <Hero>On</Hero>
        <Text kind="title">Warmer screen until 07:00</Text>
      </Stack>
      <Stack gap={4}>
        <Warmth p={0.4} />
        <Row between>
          <Text kind="caption">Strength</Text>
          <Text kind="caption" tone="primary">
            40%
          </Text>
        </Row>
      </Stack>
      <Stack gap={8}>
        <Segmented items={["Set hours", "Sunset to sunrise"]} full />
        <Row gap={8}>
          {(
            [
              ["Turn on", "21:00"],
              ["Turn off", "07:00"],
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
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Recycle Bin (211:2409) ---------- */

function BinButtons() {
  return (
    <Row gap={8} grow>
      <Grow>
        <Button full>Open</Button>
      </Grow>
      <Grow>
        <Button full icon={<Delete16Regular />}>
          Empty bin
        </Button>
      </Grow>
    </Row>
  );
}

function RecycleBin({ size }: V) {
  const icon = <Delete16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Recycle Bin" footer={<Text>38 items</Text>}>
        <Hero unit="GB">4.2</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Recycle Bin" chip={<Text>Oldest 21 days ago</Text>} footer={<BinButtons />}>
        <Row gap={8} align="baseline">
          <Hero>4.2 GB</Hero>
          <Text kind="title">38 items</Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Recycle Bin" chip={<Chip>38 items</Chip>} footer={<BinButtons />}>
      <Row gap={8} align="baseline">
        <Hero>4.2 GB</Hero>
        <Text>oldest 21 days ago</Text>
      </Row>
      <Stack gap={4}>
        {(
          [
            [Document16Regular, "old-export.zip", "1.8 GB", "Today"],
            [Video16Regular, "Screen recording 2.mp4", "960 MB", "Yesterday"],
            [Image16Regular, "Moodboard v1.png", "12 MB", "3 Dec"],
          ] as const
        ).map(([I, n, s, d]) => (
          <Well key={n} row pad={12} padY={8} gap={8}>
            <I className="wf-check" />
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{s}</Text>
            </Stack>
            <Text>{d}</Text>
          </Well>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Uptime (211:2929) ---------- */
// M: Figma sets "3d 6h 15m" at Display/S 18; the M hero is Display/L 36 (one hero style per size).

function KV({ k, v }: { k: string; v: string }) {
  return (
    <Row between>
      <Text>{k}</Text>
      <Text tone="primary">{v}</Text>
    </Row>
  );
}

function Uptime({ size }: V) {
  const icon = <History16Regular />;
  const chip = (
    <Chip dot={false} icon={<ArrowSyncCircle16Regular />}>
      Restart pending
    </Chip>
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Uptime" footer={<Text>Since Wed 15:12</Text>}>
        <Hero>3d 6h</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Uptime"
        chip={chip}
        footer={
          <Stack gap={4} grow>
            <KV k="Last restart" v="Wed 3 Dec, 15:12" />
            <KV k="Sleeps since" v="4" />
          </Stack>
        }
      >
        <Hero>3d 6h 15m</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Uptime"
      chip={chip}
      footer={
        <Stack gap={4} grow>
          <KV k="Sleeps since restart" v="4" />
          <KV k="Longest day" v="Thursday, 13h" />
        </Stack>
      }
    >
      <Stack gap={4}>
        <Hero>3d 6h</Hero>
        <Text>Since Wednesday 3 December, 15:12</Text>
      </Stack>
      <Stack gap={4}>
        <Text>Hours on, last 7 days</Text>
        <Bars v={[26, 39, 47, 43, 56, 52, 39].map((x) => x / 56)} h={56} labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Fan speed (211:3117) ---------- */

const FANS: [string, string, number][] = [
  ["CPU fan", "1,240 rpm", 0.52],
  ["GPU fan", "1,050 rpm", 0.44],
  ["Case fan", "860 rpm", 0.36],
];

function FanSpeed({ size }: V) {
  const icon = <TopSpeed16Regular />;
  const rows = FANS.map(([k, v, p]) => <MeterRow key={k} k={k} v={v} p={p} kw={64} vw={64} vKind="label" />);
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Fans"
        footer={
          <Row gap={4}>
            <Temperature16Regular className="wf-check" />
            <Text kind="caption">CPU 52°C, GPU 61°C</Text>
          </Row>
        }
      >
        <Stack gap={8}>
          <Hero unit="rpm">1,240</Hero>
          <Text>CPU fan, Quiet mode</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Fans" chip={<Chip>Quiet</Chip>}>
        {rows}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Fans" chip={<Chip tone="success">Cool and quiet</Chip>} footer={<Text>Quiet keeps fans low until 70°C</Text>}>
      <Segmented items={["Quiet", "Balanced", "Max"]} full />
      <Hero unit="rpm, CPU fan">1,240</Hero>
      <Stack gap={8}>{rows}</Stack>
    </WidgetFrame>
  );
}

/* ---------- Windows updates (211:3272) ---------- */

function UpdateButtons() {
  return (
    <Row gap={8}>
      <Button accent>Restart now</Button>
      <Button>Tonight 23:30</Button>
    </Row>
  );
}

function WindowsUpdates({ size }: V) {
  const icon = <ArrowSyncCircle16Regular />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Updates"
        footer={
          <Chip tone="accent" icon={<Timer12Regular />}>
            Tonight 23:30
          </Chip>
        }
      >
        <Stack gap={4}>
          <HeroPhrase>Restart to finish</HeroPhrase>
          <Text>About 5 min</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Windows Update" chip={<Chip tone="accent">1 ready</Chip>} footer={<UpdateButtons />}>
        <Stack gap={4}>
          <HeroPhrase>December security update</HeroPhrase>
          <Text>Restart to finish, about 5 min</Text>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Windows Update"
      chip={
        <Chip dot={false} icon={<ArrowSyncCircle16Regular />}>
          Checked 2 h ago
        </Chip>
      }
      footer={<Text>Restarts only outside active hours, 08:00 to 23:00</Text>}
    >
      <Stack gap={4}>
        {(
          [
            [ShieldTask16Regular, "December security update", "Ready, restart to finish"],
            [ShieldCheckmark16Regular, "Defender protection update", "Installed today"],
            [Desktop16Regular, "Optional display driver", "Available"],
          ] as const
        ).map(([I, n, m]) => (
          <Well key={n} row pad={12} padY={8} gap={8}>
            <I className="wf-check" />
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{m}</Text>
            </Stack>
          </Well>
        ))}
      </Stack>
      <UpdateButtons />
    </WidgetFrame>
  );
}

/* ---------- Top apps (322:33833) ---------- */
// Figma's M and L put the CPU/Memory tabs on the header row; on the frame they are the
// header's one control, so the body starts 12 (M) or 16 (L) under them.

const TOP: [string, string, number, string, string][] = [
  ["chrome", "Chrome", 0.9, "9%", "2.4 GB memory"],
  ["obs", "OBS", 0.6, "6%", "0.7 GB memory"],
  ["vscode", "VS Code", 0.4, "4%", "1.1 GB memory"],
  ["discord", "Discord", 0.2, "2%", "0.5 GB memory"],
  ["figma", "Figma", 0.2, "2%", "1.6 GB memory"],
];

function TopApps({ size }: V) {
  const icon = <DataBarVertical16Regular />;
  const tabs = <Segmented items={["CPU", "Memory"]} />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Top app">
        <Row gap={8}>
          <AppIcon app="chrome" d={28} />
          <Stack gap={0}>
            <Text kind="title" tone="primary">
              Chrome
            </Text>
            <Text kind="caption">2.4 GB memory</Text>
          </Stack>
        </Row>
        <Hero unit="of CPU">9%</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Top apps" chip={tabs}>
        {TOP.slice(0, 3).map(([a, n, p, v]) => (
          <AppMeter key={a} app={a} name={n} p={p} v={v} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Top apps" chip={tabs} footer={<Text kind="caption">Whole PC: CPU 24%, memory 9.8 of 16 GB</Text>}>
      {TOP.map(([a, n, p, v, sub]) => (
        <AppMeter key={a} app={a} name={n} p={p} v={v} sub={sub} d={24} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Quick settings (322:34191) ---------- */
// Figma's M has no header; on the frame it keeps one, and the tiles are 42 tall (Figma 62).

const QUICK: [Icon, string, string, boolean][] = [
  [Wifi120Regular, "Wi-Fi", "Studio 5G", true],
  [Bluetooth16Regular, "Bluetooth", "2 connected", true],
  [WeatherMoon16Regular, "Night light", "Until 07:00", true],
  [AlertOff16Regular, "Do not disturb", "Until 22:00", true],
  [Airplane16Regular, "Airplane mode", "Off", false],
  [BatterySaver20Regular, "Battery saver", "Off", false],
];

function QuickTile({ icon: I, name, state, on, pad }: { icon: Icon; name: string; state?: string; on: boolean; pad: 4 | 8 }) {
  const ink = on ? { color: "var(--wf-on-mark)" } : undefined;
  return (
    <Well pad={8} padY={pad} gap={4} radius={12} grow style={on ? { background: "var(--wf-mark)" } : undefined}>
      <I className="wf-check" style={ink} />
      <Stack gap={0}>
        <span className="wf-caption wf-text wf-nowrap" data-tone={on ? undefined : "primary"} style={ink}>
          {name}
        </span>
        {state && (
          <span className="wf-caption wf-text wf-nowrap" data-tone={on ? undefined : "secondary"} style={ink}>
            {state}
          </span>
        )}
      </Stack>
    </Well>
  );
}

function QuickSettings({ size }: V) {
  const icon = <ToggleMultiple16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Toggles">
        {[0, 2].map((r) => (
          <Row key={r} gap={8}>
            {[QUICK[r], QUICK[r === 0 ? 1 : 4]].map(([I, n, , on]) => (
              <span key={n} style={{ display: "grid", placeItems: "center", flex: "1 1 0", height: 44, borderRadius: 12, background: on ? "var(--wf-mark)" : "var(--wf-well)" }} aria-label={n}>
                <I className="wf-check" style={{ width: 20, height: 20, color: on ? "var(--wf-on-mark)" : "var(--wf-ink)" }} />
              </span>
            ))}
          </Row>
        ))}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Quick settings">
        {[0, 3].map((r) => (
          <Row key={r} gap={8}>
            {QUICK.slice(r, r + 3).map(([I, n, , on]) => (
              <QuickTile key={n} icon={I} name={n} on={on} pad={4} />
            ))}
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Quick settings" chip={<Chip dot={false}>On battery, 82%</Chip>}>
      <Stack gap={8}>
        {[0, 3].map((r) => (
          <Row key={r} gap={8}>
            {QUICK.slice(r, r + 3).map(([I, n, s, on]) => (
              <QuickTile key={n} icon={I} name={n} state={s} on={on} pad={8} />
            ))}
          </Row>
        ))}
      </Stack>
      <Stack gap={12}>
        {(
          [
            [Speaker216Regular, "Aura Buds Pro", 0.64],
            [BrightnessHigh16Regular, "Built-in display", 0.7],
          ] as const
        ).map(([I, n, p]) => (
          <Row key={n} gap={8}>
            <I className="wf-check" />
            <Stack gap={4} grow>
              <Row between>
                <Text tone="primary">{n}</Text>
                <Text>{Math.round(p * 100)}%</Text>
              </Row>
              <Meter p={p} />
            </Stack>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Microphone (322:34415) ---------- */

function MutedButton() {
  return (
    <IconButton size={40} accent>
      <MicOff20Regular />
    </IconButton>
  );
}

function Microphone({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<MicOff16Regular />} title="Mic" footer={<Text kind="caption">No app can hear you</Text>}>
        <Row gap={8}>
          <MutedButton />
          <Small>Muted</Small>
        </Row>
      </WidgetFrame>
    );
  const head = (sub: string) => (
    <Row gap={12}>
      <MutedButton />
      <Stack gap={0}>
        <Text kind="title" tone="primary">
          Muted everywhere
        </Text>
        <Text kind="caption">{sub}</Text>
      </Stack>
    </Row>
  );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={<Mic16Regular />}
        title="Microphone"
        chip={<Chip tone="down">Muted</Chip>}
        footer={
          <Row gap={4}>
            <Text kind="caption">In use by</Text>
            <AppIcon app="discord" d={16} />
            <AppIcon app="obs" d={16} />
          </Row>
        }
      >
        {head("Studio USB mic")}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<Mic16Regular />}
      title="Microphone"
      chip={<Chip tone="down">Muted</Chip>}
      footer={
        <Row gap={4}>
          <Text kind="caption">In use by</Text>
          <AppIcon app="discord" d={16} />
          <Text tone="primary">Discord</Text>
          <AppIcon app="obs" d={16} />
          <Text tone="primary">OBS</Text>
        </Row>
      }
    >
      {head("Click to talk again")}
      <Stack gap={4}>
        <Text kind="caption">Input</Text>
        {(
          [
            ["Studio USB mic", "USB", true],
            ["Webcam mic", "USB", false],
            ["Aura Buds Pro", "Bluetooth", false],
          ] as const
        ).map(([n, m, on]) => {
          const inner = (
            <>
              <Stack gap={0} grow>
                <Text tone="primary">{n}</Text>
                <Text kind="caption">{m}</Text>
              </Stack>
              {on && <Checkmark16Regular className="wf-check is-on" />}
            </>
          );
          return on ? (
            <Well key={n} row pad={8} padY={4} gap={8} radius={8}>
              {inner}
            </Well>
          ) : (
            <Row key={n} gap={8} padX={8} padY={4}>
              {inner}
            </Row>
          );
        })}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Device batteries (322:34745) ---------- */

const BATTS: [Icon, string, string, number, string][] = [
  [Laptop16Regular, "Laptop", "Laptop", 0.82, "This PC, on battery"],
  [Headphones16Regular, "Aura Buds Pro", "Buds", 0.66, "Bluetooth"],
  [Keyboard16Regular, "Desk keyboard", "Keyboard", 0.8, "Bluetooth"],
  [XboxController16Regular, "Wireless controller", "Controller", 0.72, "Bluetooth"],
  [XboxController16Regular, "Racing wheel", "Wheel", 0.34, "USB receiver"],
];

function DeviceBatteries({ size }: V) {
  const icon = <PhoneLaptop16Regular />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Batteries" footer={<Text kind="caption">Lowest: buds, 66%</Text>}>
        <Row between gap={4}>
          {BATTS.slice(0, 3).map(([I, n, , p]) => (
            <Ring key={n} p={p} d={40} stroke={4}>
              <I className="wf-check" />
            </Ring>
          ))}
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Batteries" chip={<Chip dot={false}>4 devices</Chip>}>
        <Row between padX={8}>
          {BATTS.slice(0, 4).map(([I, n, short, p]) => (
            <Stack key={n} gap={4} align="center">
              <Ring p={p} d={52} stroke={5}>
                <I className="wf-check" />
              </Ring>
              <Stack gap={0} align="center">
                <Text tone="primary">{Math.round(p * 100)}%</Text>
                <Text kind="caption">{short}</Text>
              </Stack>
            </Stack>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Batteries" chip={<Chip tone="warning">1 low</Chip>} gap={8}>
      {BATTS.map(([I, n, , p, m]) => {
        const low = p < 0.4;
        return (
          <Row key={n} gap={8} align="start">
            <IconTile icon={I} />
            <Stack gap={4} grow>
              <Row between>
                <Text tone="primary">{n}</Text>
                <Text tone={low ? "warn" : "primary"}>{Math.round(p * 100)}%</Text>
              </Row>
              <Meter p={p} h={5} tone={low ? "warn" : "accent"} />
              <Text kind="caption">{m}</Text>
            </Stack>
          </Row>
        );
      })}
    </WidgetFrame>
  );
}

/* ---------- Disk activity (323:34137) ---------- */

const READ = [0.3, 0.5, 0.42, 0.6, 0.55, 0.7, 0.62, 0.75, 0.68];
const WRITE = [0.2, 0.35, 0.3, 0.42, 0.36, 0.5, 0.4, 0.55, 0.45];

function DiskRates() {
  return (
    <Stack gap={8}>
      {(
        [
          ["Read", "62 MB/s", READ],
          ["Write", "22 MB/s", WRITE],
        ] as const
      ).map(([k, v, pts]) => (
        <Row key={k} gap={12} align="end">
          <Stack gap={4} style={{ width: 84, flexShrink: 0 }}>
            <Text kind="caption">{k}</Text>
            <Small>{v}</Small>
          </Stack>
          <Grow>
            <Area pts={[...pts]} h={34} />
          </Grow>
        </Row>
      ))}
    </Stack>
  );
}

function DiskActivity({ size }: V) {
  const icon = <HardDrive16Regular />;
  const chip = <Chip dot={false}>C:, 37% busy</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Disk" footer={<Text kind="caption">Read 62, write 22</Text>}>
        <Hero unit="MB/s">84</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Disk activity" chip={chip}>
        <DiskRates />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Disk activity"
      chip={chip}
      footer={
        <Row gap={4}>
          <HardDrive16Regular className="wf-check" />
          <Text kind="caption">C: 79% full, 212 GB free</Text>
        </Row>
      }
    >
      <DiskRates />
      <Stack gap={8}>
        <Text kind="caption">Busiest now</Text>
        {(
          [
            ["steam", "Steam", "Read 41, write 18 MB/s"],
            ["chrome", "Chrome", "Read 12 MB/s"],
            ["obs", "OBS", "Write 4 MB/s"],
          ] as const
        ).map(([a, n, v]) => (
          <Row key={a} between>
            <Row gap={8}>
              <AppIcon app={a} />
              <Text tone="primary">{n}</Text>
            </Row>
            <Text>{v}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Power mode (323:34317) ---------- */

function PowerMode({ size }: V) {
  const icon = <Flash16Regular />;
  const chip = <Chip dot={false}>On battery, 82%</Chip>;
  const tabs = <Segmented items={["Efficiency", "Balanced", "Performance"]} on={1} full />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Power" footer={<Text kind="caption">On battery, 4h 10m left</Text>}>
        <Small>Balanced</Small>
        <Meter p={0.82} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Power mode" chip={chip} footer={<Text kind="caption">About 4h 10m left at this setting</Text>}>
        {tabs}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Power mode" chip={chip} footer={<Text kind="caption">The same choice as Settings, Power and battery</Text>}>
      {tabs}
      <Well pad={12} gap={8}>
        <KV k="Battery left" v="About 4h 10m" />
        <KV k="Screen off after" v="5 min" />
        <KV k="Sleep after" v="15 min" />
        <KV k="Closing the lid" v="Sleep" />
        <KV k="Plugged in" v="Best performance" />
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Keyboard layout (323:34528) ---------- */

function Layouts() {
  return (
    <Stack gap={4}>
      {(
        [
          ["ENG", "English (US)", true],
          ["FRA", "French (AZERTY)", false],
          ["ESP", "Spanish", false],
        ] as const
      ).map(([c, n, on]) => {
        const inner = (
          <>
            <KeyCap>{c}</KeyCap>
            <Grow>
              <Text tone="primary">{n}</Text>
            </Grow>
            {on && <Checkmark16Regular className="wf-check is-on" />}
          </>
        );
        return on ? (
          <Well key={c} row pad={8} padY={4} gap={8} radius={8}>
            {inner}
          </Well>
        ) : (
          <Row key={c} gap={8} padX={8} padY={4}>
            {inner}
          </Row>
        );
      })}
    </Stack>
  );
}

function KeyboardLayout({ size }: V) {
  const chip = <Chip dot={false}>Win + Space</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<Keyboard16Regular />} title="Keyboard" footer={<Text kind="caption">Win + Space to switch</Text>}>
        <Hero unit="US">ENG</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<LocalLanguage16Regular />} title="Keyboard layout" chip={chip}>
        <Layouts />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<LocalLanguage16Regular />}
      title="Keyboard layout"
      chip={chip}
      footer={
        <Row gap={8}>
          <Chip>Caps lock off</Chip>
          <Chip tone="success">Num lock on</Chip>
        </Row>
      }
    >
      <Hero unit="English (US)">ENG</Hero>
      <Layouts />
      <Row gap={4}>
        <History16Regular className="wf-check" />
        <Text kind="caption">Last switched at 20:14</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Camera and mic (323:34810) ---------- */

function CamMicWells() {
  return (
    <Row gap={8}>
      <Well pad={12} padY={8} gap={4} grow>
        <Row gap={4}>
          <CameraOff16Regular className="wf-check" />
          <Text>Camera</Text>
        </Row>
        <Small>Off</Small>
        <Text kind="caption">Last used 18:40</Text>
      </Well>
      <Well pad={12} padY={8} gap={4} grow>
        <Row gap={4}>
          <Mic16Regular className="wf-check" />
          <Text>Microphone</Text>
        </Row>
        <Small tone="warn">Open</Small>
        <Row gap={4}>
          <AppIcon app="discord" d={16} />
          <AppIcon app="obs" d={16} />
          <Text kind="caption">Muted</Text>
        </Row>
      </Well>
    </Row>
  );
}

function CameraAndMic({ size }: V) {
  const icon = <Video16Regular />;
  const chip = <Chip tone="warning">Mic open</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Camera" footer={<Text kind="caption">Used by Discord and OBS</Text>}>
        <Stack gap={4}>
          <Row gap={8}>
            <CameraOff16Regular className="wf-check" />
            <Text kind="title" tone="primary">
              Camera off
            </Text>
          </Row>
          <Row gap={8}>
            <Mic16Regular className="wf-check" style={{ color: "var(--wf-warn)" }} />
            <Text kind="title" tone="warn">
              Mic open
            </Text>
          </Row>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Camera, mic" chip={chip}>
        <CamMicWells />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Camera, mic"
      chip={chip}
      footer={
        <Row gap={4}>
          <ShieldCheckmark16Regular className="wf-check" />
          <Text kind="caption">6 apps may use the camera, 9 the mic</Text>
        </Row>
      }
    >
      <CamMicWells />
      <Stack gap={8}>
        <Text kind="caption">Today</Text>
        {(
          [
            ["discord", "Discord", "Mic", "Now"],
            ["obs", "OBS", "Mic", "Now"],
            ["discord", "Discord", "Camera", "18:02 to 18:40"],
            ["chrome", "Chrome", "Camera", "14:15 to 14:50"],
          ] as const
        ).map(([a, n, what, when], i) => (
          <Row key={i} between>
            <Row gap={8}>
              <AppIcon app={a} />
              <Text tone="primary">{n}</Text>
              <Text kind="caption">{what}</Text>
            </Row>
            <Text tone={when === "Now" ? "warn" : "secondary"}>{when}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const SYSTEM: Record<string, Face> = {
  CPU: { icon: DeveloperBoard16Regular, View: Cpu },
  Battery: { icon: Flash16Regular, View: Battery },
  GPU: { icon: DeveloperBoard16Regular, View: Gpu },
  Memory: { icon: Ram16Regular, View: Memory },
  Temperatures: { icon: Temperature16Regular, View: Temperatures },
  "Wi-Fi": { icon: Wifi120Regular, View: WiFi },
  Bluetooth: { icon: Bluetooth16Regular, View: BluetoothFace },
  Brightness: { icon: BrightnessHigh16Regular, View: Brightness },
  "Night light": { icon: WeatherMoon16Regular, View: NightLight },
  "Recycle Bin": { icon: Delete16Regular, View: RecycleBin },
  Uptime: { icon: History16Regular, View: Uptime },
  "Fan speed": { icon: TopSpeed16Regular, View: FanSpeed },
  "Windows updates": { icon: ArrowSyncCircle16Regular, View: WindowsUpdates },
  "Top apps": { icon: DataBarVertical16Regular, View: TopApps },
  "Quick settings": { icon: ToggleMultiple16Regular, View: QuickSettings },
  Microphone: { icon: Mic16Regular, View: Microphone },
  "Device batteries": { icon: PhoneLaptop16Regular, View: DeviceBatteries },
  "Disk activity": { icon: HardDrive16Regular, View: DiskActivity },
  "Power mode": { icon: Flash16Regular, View: PowerMode },
  "Keyboard layout": { icon: Keyboard16Regular, View: KeyboardLayout },
  "Camera and mic": { icon: Video16Regular, View: CameraAndMic },
};

