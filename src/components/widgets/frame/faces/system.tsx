"use client";

/**
 * System on the WidgetFrame (round 16, faces B). Figma Widgets page, section
 * System (238:9346), "X - variants" frames, Size S, M, L in Clear Light and
 * Dark. CPU and Battery (Hero set) are drawn by faces A in ./hero.tsx. Where a Figma
 * variant breaks the strict spec, the spec wins and the face keeps Figma's
 * content; each case is noted at the face.
 */

import { KitSunset20 } from "@/components/icons/kitset/KitSunset20";
import { KitSunset16 } from "@/components/icons/kitset/KitSunset16";
import { KitExternalLink16 } from "@/components/icons/kitset/KitExternalLink16";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitBatteryFull16 } from "@/components/icons/kitset/KitBatteryFull16";
import { KitBatterySaver16 } from "@/components/icons/kitset/KitBatterySaver16";
import { KitBatterySaver20 } from "@/components/icons/kitset/KitBatterySaver20";
import { KitBellOff16 } from "@/components/icons/kitset/KitBellOff16";
import { KitBellOff20 } from "@/components/icons/kitset/KitBellOff20";
import { KitBluetooth16 } from "@/components/icons/kitset/KitBluetooth16";
import { KitBluetooth20 } from "@/components/icons/kitset/KitBluetooth20";
import { KitCameraOff16 } from "@/components/icons/kitset/KitCameraOff16";
import { KitChartBar16 } from "@/components/icons/kitset/KitChartBar16";
import { KitChartBar20 } from "@/components/icons/kitset/KitChartBar20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCpu16 } from "@/components/icons/kitset/KitCpu16";
import { KitCpu20 } from "@/components/icons/kitset/KitCpu20";
import { KitDevices16 } from "@/components/icons/kitset/KitDevices16";
import { KitDevices20 } from "@/components/icons/kitset/KitDevices20";
import { KitFile16 } from "@/components/icons/kitset/KitFile16";
import { KitGamepad16 } from "@/components/icons/kitset/KitGamepad16";
import { KitGauge16 } from "@/components/icons/kitset/KitGauge16";
import { KitGauge20 } from "@/components/icons/kitset/KitGauge20";
import { KitHardDrive16 } from "@/components/icons/kitset/KitHardDrive16";
import { KitHardDrive20 } from "@/components/icons/kitset/KitHardDrive20";
import { KitHeadphones16 } from "@/components/icons/kitset/KitHeadphones16";
import { KitHistory16 } from "@/components/icons/kitset/KitHistory16";
import { KitHistory20 } from "@/components/icons/kitset/KitHistory20";
import { KitImage16 } from "@/components/icons/kitset/KitImage16";
import { KitKeyboard16 } from "@/components/icons/kitset/KitKeyboard16";
import { KitKeyboard20 } from "@/components/icons/kitset/KitKeyboard20";
import { KitLaptop16 } from "@/components/icons/kitset/KitLaptop16";
import { KitLightning16 } from "@/components/icons/kitset/KitLightning16";
import { KitLightning20 } from "@/components/icons/kitset/KitLightning20";
import { KitLock16 } from "@/components/icons/kitset/KitLock16";
import { KitMemory16 } from "@/components/icons/kitset/KitMemory16";
import { KitMemory20 } from "@/components/icons/kitset/KitMemory20";
import { KitMicrophone16 } from "@/components/icons/kitset/KitMicrophone16";
import { KitMicrophone20 } from "@/components/icons/kitset/KitMicrophone20";
import { KitMicrophoneOff16 } from "@/components/icons/kitset/KitMicrophoneOff16";
import { KitMicrophoneOff20 } from "@/components/icons/kitset/KitMicrophoneOff20";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitPlane16 } from "@/components/icons/kitset/KitPlane16";
import { KitPlane20 } from "@/components/icons/kitset/KitPlane20";
import { KitShieldCheck16 } from "@/components/icons/kitset/KitShieldCheck16";
import { KitSun16 } from "@/components/icons/kitset/KitSun16";
import { KitSun20 } from "@/components/icons/kitset/KitSun20";
import { KitSunLow16 } from "@/components/icons/kitset/KitSunLow16";
import { KitSync16 } from "@/components/icons/kitset/KitSync16";
import { KitSync20 } from "@/components/icons/kitset/KitSync20";
import { KitTemperatureCelsius16 } from "@/components/icons/kitset/KitTemperatureCelsius16";
import { KitTemperatureCelsius20 } from "@/components/icons/kitset/KitTemperatureCelsius20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitToggle16 } from "@/components/icons/kitset/KitToggle16";
import { KitToggle20 } from "@/components/icons/kitset/KitToggle20";
import { KitTranslate16 } from "@/components/icons/kitset/KitTranslate16";
import { KitTrash16 } from "@/components/icons/kitset/KitTrash16";
import { KitTrash20 } from "@/components/icons/kitset/KitTrash20";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import { KitVideo20 } from "@/components/icons/kitset/KitVideo20";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { KitWifi16 } from "@/components/icons/kitset/KitWifi16";
import { KitWifi20 } from "@/components/icons/kitset/KitWifi20";
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { Area, Bars, Button, Chip, Dot, IconButton, KeyCap,  Meter, Ring, Segmented, Slider, Toggle, Well } from "../parts";
import { Grow, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type Tone, type WidgetSize, useHost } from "../WidgetFrame";
import { AppIcon, Signal } from "./kit-b";

type V = { size: WidgetSize };
type Icon = ComponentType<{ className?: string; style?: CSSProperties }>;

/* ---------- Shared pieces ---------- */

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

/* ---------- GPU (210:635) ---------- */

const GPU_PTS = [0.3, 0.38, 0.34, 0.5, 0.44, 0.62, 0.48, 0.4, 0.66, 0.52, 0.44, 0.38];

function Gpu({ size }: V) {
  const icon = <KitCpu16 />;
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
  const icon = <KitMemory16 />;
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
  const icon = <KitTemperatureCelsius16 />;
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
  const icon = <KitWifi16 />;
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
          {i === 0 ? <Chip tone="accent">Connected</Chip> : lock ? <KitLock16 className="wf-check" /> : null}
        </Well>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Bluetooth (210:3430) ---------- */

const DEVICES: [Icon, string, string, boolean][] = [
  [KitHeadphones16, "Aura Buds Pro", "Connected, 66%", true],
  [KitKeyboard16, "Desk keyboard", "Connected, 80%", true],
  [KitVolumeHigh16, "Travel speaker", "Paired", false],
];

function BluetoothFace({ size }: V) {
  const icon = <KitBluetooth16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Bluetooth"
        chip={<Toggle />}
        footer={
          <Row gap={4}>
            <KitBatteryFull16 className="wf-check" />
            <Text kind="caption">Buds at 66%</Text>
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
    <WidgetFrame size="L" icon={icon} title="Bluetooth" chip={<Toggle />} footer={<Button full icon={<KitAdd16 />}>Add a device</Button>}>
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
  const icon = <KitSun16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Brightness" footer={<Slider p={0.7} label="Brightness" />}>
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
            <KitSunLow16 className="wf-check" />
            <Grow>
              <Slider p={0.7} label="Brightness" />
            </Grow>
            <KitSun16 className="wf-check" />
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
        <Chip dot={false} icon={<KitMonitor16 />}>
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
            [KitLaptop16, "Built-in display", 0.7],
            [KitMonitor16, "Monitor, HDMI", 0.55],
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
            <Slider p={p} label={`${n} brightness`} />
          </Well>
        ))}
      </Stack>
      <Row gap={4}>
        <KitSunset16 className="wf-check" />
        <Text kind="caption">Warm screen on until 07:00</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Warm screen (211:1890) ---------- */
// 2026-12-17 (owner): Kaleo can't switch Windows' Night light. Its own feature is a warm tint over
// the screen, "Warm screen"; M and L carry a small link to Windows' own Night light settings.

/** The link to Windows' Night light settings: the small secondary text, underlined (a picture, not a real link). */
function NightLightSettingsLink() {
  // Figma 211:1435: caption text and the open-in-settings glyph, 4 apart.
  return (
    <Row gap={4}>
      <Text kind="caption">Windows Night light settings</Text>
      <KitExternalLink16 className="wf-check" aria-label="Opens Windows settings" />
    </Row>
  );
}

/** The warmth slider: a cool-to-warm gradient track, 8 tall, with the knob at the strength. */
function Warmth({ p }: { p: number }) {
  return (
    <span style={{ position: "relative", display: "block", width: "100%", height: 16, flexShrink: 0 }} aria-hidden>
      <span style={{ position: "absolute", left: 0, right: 0, top: 4, height: 8, borderRadius: 999, background: "linear-gradient(90deg, #f4ece0, #f3c98e 50%, #ee9a3d)" }} />
      <span style={{ position: "absolute", top: 0, left: `calc(${p * 100}% - 8px)`, width: 16, height: 16, borderRadius: 999, background: "#fbfaf7", boxShadow: "0 1px 3px rgb(22 24 27 / 0.25)" }} />
    </span>
  );
}

function WarmScreen({ size }: V) {
  const icon = <KitSunset16 />;
  if (size === "S")
    return (
      // Figma (Warm screen S): the switch sits beside "On", so the S title keeps its room.
      <WidgetFrame size="S" icon={icon} title="Warm screen" footer={<Warmth p={0.27} />}>
        <Row between align="start">
          <Stack gap={4}>
            <Hero>On</Hero>
            <Text>Until 07:00</Text>
          </Stack>
          <Toggle />
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Warm screen"
        chip={<Toggle />}
        footer={
          <Stack gap={4} grow>
            <Stack gap={4}>
              <Warmth p={0.4} />
              <Row between>
                <Text kind="caption">Strength 40%</Text>
                <Text kind="caption">21:00 to 07:00</Text>
              </Row>
            </Stack>
            <NightLightSettingsLink />
          </Stack>
        }
      >
        <Row gap={8} align="baseline">
          <Hero>On</Hero>
          <Text kind="title">Warmer until 07:00</Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Warm screen" chip={<Toggle />} footer={<NightLightSettingsLink />}>
      <Stack gap={4}>
        <Hero>On</Hero>
        <Text kind="title">Warmer until 07:00</Text>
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
        <Button full icon={<KitTrash16 />}>
          Empty bin
        </Button>
      </Grow>
    </Row>
  );
}

function RecycleBin({ size }: V) {
  const icon = <KitTrash16 />;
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
            [KitFile16, "old-export.zip", "1.8 GB", "Today"],
            [KitVideo16, "Screen recording 2.mp4", "960 MB", "Yesterday"],
            [KitImage16, "Moodboard v1.png", "12 MB", "3 Dec"],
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
  const icon = <KitHistory16 />;
  const chip = (
    <Chip dot={false} icon={<KitSync16 />}>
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
  const icon = <KitGauge16 />;
  const rows = FANS.map(([k, v, p]) => <MeterRow key={k} k={k} v={v} p={p} kw={64} vw={64} vKind="label" />);
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Fans"
        footer={
          <Row gap={4}>
            <KitTemperatureCelsius16 className="wf-check" />
            <Text kind="caption">CPU 52°, GPU 61°</Text>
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
  const icon = <KitSync16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Updates"
        footer={
          <Chip tone="accent" icon={<KitTimer16 />}>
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
        <Chip dot={false} icon={<KitSync16 />}>
          Checked 2 h ago
        </Chip>
      }
      footer={<Text>Restarts only outside active hours, 08:00 to 23:00</Text>}
    >
      <Stack gap={4}>
        {(
          [
            [KitShieldCheck16, "December security update", "Ready, restart to finish"],
            [KitShieldCheck16, "Defender protection update", "Installed today"],
            [KitMonitor16, "Optional display driver", "Available"],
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
  const icon = <KitChartBar16 />;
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

// Round 35: each toggle's 16 px drawing (the M and L tiles' 16 px glyph) and its 20 (the S keys).
const QUICK: [Icon, string, string, boolean, Icon][] = [
  [KitWifi16, "Wi-Fi", "Studio 5G", true, KitWifi20],
  [KitBluetooth16, "Bluetooth", "2 connected", true, KitBluetooth20],
  [KitSunset16, "Warm screen", "Until 07:00", true, KitSunset20],
  [KitBellOff16, "Do not disturb", "Until 22:00", true, KitBellOff20],
  [KitPlane16, "Airplane mode", "Off", false, KitPlane20],
  [KitBatterySaver16, "Battery saver", "Off", false, KitBatterySaver20],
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
  const { soon } = useHost();
  const icon = <KitToggle16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Toggles">
        {[0, 2].map((r) => (
          <Row key={r} gap={8}>
            {[QUICK[r], QUICK[r === 0 ? 1 : 4]].map(([, n, , on, I]) => (
              <span key={n} style={{ display: "grid", placeItems: "center", flex: "1 1 0", height: soon ? 30 : 44, borderRadius: 12, background: on ? "var(--wf-mark)" : "var(--wf-well)" }} aria-label={n}>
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
            [KitVolumeHigh16, "Aura Buds Pro", 0.64],
            [KitSun16, "Built-in display", 0.7],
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
      <KitMicrophoneOff20 />
    </IconButton>
  );
}

function Microphone({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitMicrophoneOff16 />} title="Mic" footer={<Text kind="caption">No app can hear you</Text>}>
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
        icon={<KitMicrophone16 />}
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
      icon={<KitMicrophone16 />}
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
              {on && <KitCheck16 className="wf-check is-on" />}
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
  [KitLaptop16, "Laptop", "Laptop", 0.82, "This PC, on battery"],
  [KitHeadphones16, "Aura Buds Pro", "Buds", 0.66, "Bluetooth"],
  [KitKeyboard16, "Desk keyboard", "Keyboard", 0.8, "Bluetooth"],
  [KitGamepad16, "Wireless controller", "Controller", 0.72, "Bluetooth"],
  [KitGamepad16, "Racing wheel", "Wheel", 0.34, "USB receiver"],
];

function DeviceBatteries({ size }: V) {
  const icon = <KitDevices16 />;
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
  const icon = <KitHardDrive16 />;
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
          <KitHardDrive16 className="wf-check" />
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
  const icon = <KitLightning16 />;
  const chip = <Chip dot={false}>On battery, 82%</Chip>;
  const tabs = <Segmented items={["Efficiency", "Balanced", "Performance"]} on={1} full />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Power" footer={<Text kind="caption">About 4h 10m left</Text>}>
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
            {on && <KitCheck16 className="wf-check is-on" />}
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
      <WidgetFrame size="S" icon={<KitKeyboard16 />} title="Keyboard" footer={<Text kind="caption">Win + Space to switch</Text>}>
        <Hero unit="US">ENG</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitTranslate16 />} title="Keyboard layout" chip={chip}>
        <Layouts />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<KitTranslate16 />}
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
        <KitHistory16 className="wf-check" />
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
          <KitCameraOff16 className="wf-check" />
          <Text>Camera</Text>
        </Row>
        <Small>Off</Small>
        <Text kind="caption">Last used 18:40</Text>
      </Well>
      <Well pad={12} padY={8} gap={4} grow>
        <Row gap={4}>
          <KitMicrophone16 className="wf-check" />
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
  const icon = <KitVideo16 />;
  const chip = <Chip tone="warning">Mic open</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Camera" footer={<Text kind="caption">Used by Discord, OBS</Text>}>
        <Stack gap={4}>
          <Row gap={8}>
            <KitCameraOff16 className="wf-check" />
            <Text kind="title" tone="primary">
              Camera off
            </Text>
          </Row>
          <Row gap={8}>
            <KitMicrophone16 className="wf-check" style={{ color: "var(--wf-warn)" }} />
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
          <KitShieldCheck16 className="wf-check" />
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
  GPU: { icon: KitCpu16, icon20: KitCpu20, View: Gpu },
  Memory: { icon: KitMemory16, icon20: KitMemory20, View: Memory },
  Temperatures: { icon: KitTemperatureCelsius16, icon20: KitTemperatureCelsius20, View: Temperatures },
  "Wi-Fi": { icon: KitWifi16, icon20: KitWifi20, View: WiFi },
  Bluetooth: { icon: KitBluetooth16, icon20: KitBluetooth20, View: BluetoothFace },
  Brightness: { icon: KitSun16, icon20: KitSun20, View: Brightness },
  "Warm screen": { icon: KitSunset16, icon20: KitSunset20, View: WarmScreen },
  "Recycle Bin": { icon: KitTrash16, icon20: KitTrash20, View: RecycleBin },
  Uptime: { icon: KitHistory16, icon20: KitHistory20, View: Uptime },
  "Fan speed": { icon: KitGauge16, icon20: KitGauge20, View: FanSpeed },
  "Windows updates": { icon: KitSync16, icon20: KitSync20, View: WindowsUpdates },
  "Top apps": { icon: KitChartBar16, icon20: KitChartBar20, View: TopApps },
  "Quick settings": { icon: KitToggle16, icon20: KitToggle20, View: QuickSettings },
  Microphone: { icon: KitMicrophone16, icon20: KitMicrophone20, View: Microphone },
  "Device batteries": { icon: KitDevices16, icon20: KitDevices20, View: DeviceBatteries },
  "Disk activity": { icon: KitHardDrive16, icon20: KitHardDrive20, View: DiskActivity },
  "Power mode": { icon: KitLightning16, icon20: KitLightning20, View: PowerMode },
  "Keyboard layout": { icon: KitKeyboard16, icon20: KitKeyboard20, View: KeyboardLayout },
  "Camera and mic": { icon: KitVideo16, icon20: KitVideo20, View: CameraAndMic },
};

