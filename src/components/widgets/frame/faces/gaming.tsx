"use client";

/**
 * Gaming on the WidgetFrame (round 16, faces B). Figma Widgets page, section
 * Gaming (245:18452), "X - variants" frames, Size S, M, L in Clear Light and
 * Dark. Sample game: Skyward Drift (made up). Where a Figma variant breaks the
 * strict spec, the spec wins and the face keeps Figma's content; each case is
 * noted at the face.
 */

import { KitChartBar16 } from "@/components/icons/kitset/KitChartBar16";
import { KitChartBar20 } from "@/components/icons/kitset/KitChartBar20";
import { KitChartLine16 } from "@/components/icons/kitset/KitChartLine16";
import { KitChartLine20 } from "@/components/icons/kitset/KitChartLine20";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import { KitDownload20 } from "@/components/icons/kitset/KitDownload20";
import { KitFolderOpen16 } from "@/components/icons/kitset/KitFolderOpen16";
import { KitGamepad16 } from "@/components/icons/kitset/KitGamepad16";
import { KitGamepad20 } from "@/components/icons/kitset/KitGamepad20";
import { KitGauge16 } from "@/components/icons/kitset/KitGauge16";
import { KitGlobe16 } from "@/components/icons/kitset/KitGlobe16";
import { KitGlobe20 } from "@/components/icons/kitset/KitGlobe20";
import { KitPause16 } from "@/components/icons/kitset/KitPause16";
import { KitPlaySolid16 } from "@/components/icons/kitset/KitPlaySolid16";
import { KitRecord16 } from "@/components/icons/kitset/KitRecord16";
import { KitScan16 } from "@/components/icons/kitset/KitScan16";
import { KitScan20 } from "@/components/icons/kitset/KitScan20";
import { KitTemperatureCelsius16 } from "@/components/icons/kitset/KitTemperatureCelsius16";
import { KitTemperatureCelsius20 } from "@/components/icons/kitset/KitTemperatureCelsius20";
import { KitFps16 } from "@/components/icons/kitset/KitFps16";
import { KitFps20 } from "@/components/icons/kitset/KitFps20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitTimer20 } from "@/components/icons/kitset/KitTimer20";
import { KitUsers16 } from "@/components/icons/kitset/KitUsers16";
import { KitUsers20 } from "@/components/icons/kitset/KitUsers20";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import { KitVideo20 } from "@/components/icons/kitset/KitVideo20";
import { KitWifi16 } from "@/components/icons/kitset/KitWifi16";
import type { ReactNode } from "react";
import { Area, Avatar, Bars, Button, Chip, Dot, IconButton, KeyCap, Meter, Ring, Well } from "../parts";
import { Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize, useHost } from "../WidgetFrame";
import { AppIcon, SCENE, Scene, Signal } from "./kit-b";

type V = { size: WidgetSize };

const FPS = [0.55, 0.7, 0.78, 0.86, 0.8, 0.9, 0.84, 0.88, 0.7, 0.82, 0.86, 0.84, 0.88, 0.86];
const SPIKES = [0.12, 0.14, 0.12, 0.13, 0.95, 0.12, 0.14, 0.12, 0.13, 0.12, 0.14, 0.13, 0.85, 0.12, 0.13, 0.12];

/** A label on the left, a value on the right. */
function KV({ k, v }: { k: string; v: string }) {
  return (
    <Row between>
      <Text>{k}</Text>
      <Text tone="primary">{v}</Text>
    </Row>
  );
}

/** Stat wells in a row: a label over a Display/S 18 figure (Figma: 98 x 52, 10 px padding). */
function Stats({ items }: { items: [string, string][] }) {
  return (
    <Row gap={8}>
      {items.map(([k, v]) => (
        <Well key={k} pad={12} gap={4} grow>
          <Text>{k}</Text>
          <Small>{v}</Small>
        </Well>
      ))}
    </Row>
  );
}

/** A ring beside a name, a line and a chip (M: GPU temperature, Session, Controller). */
function RingSide({ p, v, sub, children }: { p: number; v: string; sub: string; children: ReactNode }) {
  return (
    <Row gap={16}>
      <Ring p={p} d={88} stroke={7}>
        <RingValue>{v}</RingValue>
        <Text kind="caption">{sub}</Text>
      </Ring>
      <Stack gap={8} grow>
        {children}
      </Stack>
    </Row>
  );
}

/* ---------- FPS counter (247:18889) ---------- */

function FpsCounter({ size }: V) {
  const { soon } = useHost();
  const icon = <KitFps16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="FPS">
        <Hero unit="fps">142</Hero>
        <Stack gap={4}>
          <Area pts={FPS} h={soon ? 12 : 28} />
          <Text>1% low 98</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="FPS">
        <Row gap={16} align="start">
          <Stack gap={4} style={{ width: 96, flexShrink: 0 }}>
            <Hero unit="fps">142</Hero>
            <Text>Skyward Drift</Text>
          </Stack>
          <Stack gap={8} grow>
            <Area pts={FPS} h={50} />
            <KV k="Average" v="138" />
            <KV k="1% low" v="98" />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="FPS, Skyward Drift" chip={<Chip dot={false} icon={<KitGauge16 />}>Capped at 144</Chip>}>
      <Hero unit="fps">142</Hero>
      <Area pts={FPS} h={72} />
      {/* Round 44 (owner): the lows are the 1% lows card's; this one shows peak and resolution. */}
      <Stats
        items={[
          ["Average", "138"],
          ["Peak", "144"],
          ["Resolution", "1440p"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- 1% lows (247:19449) ---------- */

function Lows({ size }: V) {
  const icon = <KitChartBar16 />;
  const chip = <Chip tone="success">Smooth</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="1% lows" footer={<Text>Average 138</Text>}>
        <Hero unit="fps">98</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Lows, last 5 minutes"
        chip={chip}
        footer={
          <Row gap={4}>
            <KitGamepad16 className="wf-check" />
            <Text kind="caption">Skyward Drift, no big drops in 5 min</Text>
          </Row>
        }
      >
        <Stats
          items={[
            ["Average", "138"],
            ["1% low", "98"],
            ["0.1% low", "71"],
          ]}
        />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Lows, Skyward Drift" chip={chip} footer={<Grow><KV k="0.1% low" v="71" /></Grow>}>
      <Hero unit="fps">98</Hero>
      <Stack gap={4}>
        <Text>Frames by rate, last 5 minutes</Text>
        <Bars v={[3, 5, 8, 15, 23, 36, 50, 71, 84, 65, 29, 10].map((x) => x / 84)} h={84} hi={8} />
        <Row between>
          <Text kind="caption">70</Text>
          <Text kind="caption">110</Text>
          <Text kind="caption">144 fps</Text>
        </Row>
      </Stack>
      <KV k="Average" v="138" />
    </WidgetFrame>
  );
}

/* ---------- GPU temperature (247:19991) ---------- */

function GpuTemperature({ size }: V) {
  const icon = <KitTemperatureCelsius16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="GPU"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.82} />
            <Text>Limit 83°C</Text>
          </Stack>
        }
      >
        <Hero unit="°C">68</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="GPU temperature">
        <RingSide p={0.82} v="68°C" sub="of 83°C">
          <KV k="Hot spot" v="74°C" />
          <KV k="Load" v="94%" />
          <KV k="VRAM" v="6.2 of 8 GB" />
        </RingSide>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="GPU temperature" chip={<Chip tone="success">Normal</Chip>}>
      <Hero unit="°C">68</Hero>
      <Stack gap={4}>
        <Area pts={[0.2, 0.42, 0.55, 0.62, 0.66, 0.7, 0.76, 0.74, 0.8, 0.76, 0.78, 0.74, 0.76]} h={64} />
        <Row between>
          <Text kind="caption">10 min ago</Text>
          <Text kind="caption">Now</Text>
        </Row>
      </Stack>
      <Stats
        items={[
          ["Hot spot", "74°C"],
          ["Load", "94%"],
          ["Limit", "83°C"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Frame time graph (247:20415) ---------- */

function FrameTime({ size }: V) {
  const icon = <KitChartLine16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Frame time" footer={<Chip tone="success">Steady</Chip>}>
        <Hero unit="ms">7.0</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Frame time"
        chip={<Text>7.0 ms average</Text>}
        footer={
          <Row between grow>
            <Text kind="caption">60 s ago</Text>
            <Text kind="caption">Now</Text>
          </Row>
        }
      >
        <Area pts={SPIKES} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Frame time, last minute" chip={<Chip tone="warning">2 spikes</Chip>}>
      <Hero unit="ms average">7.0</Hero>
      <Area pts={SPIKES} h={120} />
      <Stats
        items={[
          ["Average", "7.0 ms"],
          ["Worst", "12.4 ms"],
          ["Spikes", "2"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Session timer (247:20878) ---------- */

function SessionTimer({ size }: V) {
  const chip = <Chip icon={<KitTimer16 />}>Break at 22:10</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitTimer16 />} title="Session" footer={<Text wrap>Skyward Drift, since 20:10</Text>}>
        <Hero>1:17</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitGamepad16 />} title="Session">
        <RingSide p={0.64} v="1:17" sub="of 2h">
          <Stack gap={4}>
            <Text kind="title" tone="primary">
              Skyward Drift
            </Text>
            <Text>Playing since 20:10</Text>
          </Stack>
          {chip}
        </RingSide>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitTimer16 />} title="Session" chip={chip}>
      <Stack gap={4}>
        <Hero>1h 17m</Hero>
        <Text>Skyward Drift, since 20:10</Text>
      </Stack>
      <Stats
        items={[
          ["Longest", "2h 05m, Thu"],
          ["Average", "57 min"],
        ]}
      />
      <Stack gap={4}>
        <Text>This week, 6h 40m</Text>
        <Bars v={[32, 3, 52, 72, 44, 58, 62].map((x) => x / 72)} h={72} labels={["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]} />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Latency (247:21407) ---------- */

const PING = [0.4, 0.5, 0.36, 0.44, 0.7, 0.5, 0.3, 0.42, 0.5, 0.38, 0.46, 0.4];

function Latency({ size }: V) {
  const icon = <KitGlobe16 />;
  const chip = <Chip tone="success">Good</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Ping"
        footer={
          <Row gap={4}>
            <Signal n={4} tone="ink" d={18} />
            <Text>US East server</Text>
          </Row>
        }
      >
        <Hero unit="ms">24</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Latency, US East"
        chip={chip}
        footer={
          <Row between grow>
            <Text>Jitter 2 ms</Text>
            <Text>Packet loss 0%</Text>
          </Row>
        }
      >
        <Row gap={16}>
          <Hero unit="ms">24</Hero>
          <Grow>
            <Area pts={PING} h={40} />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Latency, Skyward Drift"
      chip={chip}
      footer={
        <Row gap={4}>
          <KitWifi16 className="wf-check" />
          <Text>Studio 5G</Text>
        </Row>
      }
    >
      <Hero unit="ms">24</Hero>
      <Area pts={PING} h={64} />
      <Stats
        items={[
          ["Jitter", "2 ms"],
          ["Loss", "0%"],
          ["Server", "US East"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Game library (248:19609) ---------- */
// L: Figma's "Open Steam" button sits in the header row; the header's one control on the
// frame is a chip, so it names the launcher (Steam) and the play button stays the action.

const GAMES: [keyof typeof SCENE, string, string][] = [
  ["skyward", "Skyward Drift", "1h 17m today"],
  ["hollow", "Hollow Tide", "2 days ago"],
  ["northbound", "Northbound", "Last week"],
  ["ember", "Ember Run", "Installing"],
];

function GameLibrary({ size }: V) {
  const icon = <KitGamepad16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Continue">
        <Scene pal={SCENE.skyward} h={56} />
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Skyward Drift
          </Text>
          <Text kind="caption">1h 17m today</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Library" chip={<Text>4 recent</Text>}>
        <Row gap={8} align="start">
          {GAMES.map(([k, n]) => (
            <Stack key={k} gap={4} grow>
              <Scene pal={SCENE[k]} h={66} />
              <Text kind="caption" tone="primary" truncate>
                {n}
              </Text>
            </Stack>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Library" chip={<Chip dot={false} icon={<AppIcon app="steam" d={16} />}>Steam</Chip>}>
      <Scene pal={SCENE.skyward} h={96} r={12} />
      <Row between>
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Skyward Drift
          </Text>
          <Text>Playing now, 1h 17m today</Text>
        </Stack>
        <IconButton accent>
          <KitPlaySolid16 />
        </IconButton>
      </Row>
      <Stack gap={8}>
        {GAMES.slice(1).map(([k, n, when]) => (
          <Row key={k} gap={8}>
            <Scene pal={SCENE[k]} h={28} w={28} r={8} />
            <Stack gap={0} grow>
              <Text tone="primary">{n}</Text>
              <Text kind="caption">{when}</Text>
            </Stack>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Controller battery (248:20096) ---------- */

function ControllerBattery({ size }: V) {
  const icon = <KitGamepad16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Controller"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.72} />
            <Text>About 9h left</Text>
          </Stack>
        }
      >
        <Hero unit="%">72</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Controller">
        <RingSide p={0.72} v="72%" sub="about 9h">
          <Stack gap={4}>
            <Text kind="title" tone="primary">
              Wireless controller
            </Text>
            <Text>Bluetooth, connected</Text>
          </Stack>
          <Chip tone="success">Not charging</Chip>
        </RingSide>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Controllers" chip={<Chip dot={false}>2 connected</Chip>} footer={<Text wrap>Racing wheel low soon. Plug it in before your next race.</Text>}>
      <Row gap={16}>
        <Ring p={0.72} d={120} stroke={9}>
          <RingValue>72%</RingValue>
          <Text kind="caption">about 9h</Text>
        </Ring>
        <Stack gap={4}>
          <Text kind="title" tone="primary">
            Wireless controller
          </Text>
          <Text>Bluetooth, player 1</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        {(
          [
            ["Wireless controller", 0.72],
            ["Racing wheel", 0.34],
          ] as const
        ).map(([n, p]) => (
          <Row key={n} gap={8}>
            <span style={{ width: 136, flexShrink: 0 }}>
              <Text tone="primary">{n}</Text>
            </span>
            <Grow>
              <Meter p={p} />
            </Grow>
            <span style={{ width: 32, flexShrink: 0, textAlign: "right" }}>
              <Text>{Math.round(p * 100)}%</Text>
            </span>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Download queue (248:20762) ---------- */

function Job({ art, name, tag, p, meta, d = 44 }: { art: keyof typeof SCENE; name: string; tag: string; p: number; meta: string; d?: 44 | 48 }) {
  return (
    <Row gap={12}>
      <Scene pal={SCENE[art]} h={d} w={d} />
      <Stack gap={8} grow>
        <Row between>
          <Text kind="title" tone="primary">
            {name}
          </Text>
          <Text kind={d === 48 ? "label" : "caption"}>{tag}</Text>
        </Row>
        <Meter p={p} />
        <Text kind="caption">{meta}</Text>
      </Stack>
    </Row>
  );
}

function DownloadQueue({ size }: V) {
  const icon = <KitDownload16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Downloads"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.62} />
            <Text>Northbound, 30s</Text>
          </Stack>
        }
      >
        <Hero unit="%">62</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Downloads" chip={<Text>48 MB/s</Text>} footer={<Text>2 more in the queue</Text>}>
        <Job art="northbound" name="Northbound, update 1.4" tag="62%" p={0.62} meta="2.1 of 3.4 GB, about 30s" d={48} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Download queue"
      chip={
        <Chip dot={false} icon={<KitDownload16 />}>
          48 MB/s
        </Chip>
      }
      gap={16}
      footer={
        <Button full icon={<KitPause16 />}>
          Pause all
        </Button>
      }
    >
      <Job art="northbound" name="Northbound" tag="Update 1.4" p={0.62} meta="2.1 of 3.4 GB" />
      <Job art="ember" name="Ember Run" tag="Install" p={0.18} meta="4.3 of 24 GB" />
      <Job art="hollow" name="Hollow Tide" tag="Patch" p={0} meta="Queued, 820 MB" />
    </WidgetFrame>
  );
}

/* ---------- Screenshot (248:21340) ---------- */

function ScreenshotFace({ size }: V) {
  const icon = <KitScan16 />;
  const keys = <KeyCap>Win + Alt + PrtScn</KeyCap>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Screenshot" footer={keys}>
        <Scene pal={SCENE.shot} h={70} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Screenshots"
        chip={<Text>12 today</Text>}
        footer={
          <Row between grow>
            <Text kind="caption">Saved to Pictures, Screenshots</Text>
            {keys}
          </Row>
        }
      >
        <Row gap={8}>
          {(["shot", "ember", "hollow"] as const).map((k) => (
            <Grow key={k}>
              <Scene pal={SCENE[k]} h={64} />
            </Grow>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Screenshots"
      chip={keys}
      footer={
        <Row gap={8} grow>
          {(["skyward", "hollow", "northbound", "ember"] as const).map((k) => (
            <Grow key={k}>
              <Scene pal={SCENE[k]} h={40} />
            </Grow>
          ))}
        </Row>
      }
    >
      <Scene pal={SCENE.shot} h={120} w={120} r={12} />
      <Row between>
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Northbound, 21:14
          </Text>
          <Text kind="caption">2560 x 1440, 3.2 MB</Text>
        </Stack>
        <Row gap={4}>
          <IconButton>
            <KitCopy16 />
          </IconButton>
          <IconButton>
            <KitFolderOpen16 />
          </IconButton>
        </Row>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Friends online (248:21555) ---------- */
// M: the rows are one line each (avatar 20, name and status side by side; Figma stacks
// them under a 28 avatar) so three fit under the header at the 8 gap.

const FRIENDS: [string, string, string, "up" | "warn"][] = [
  ["AM", "Alex Morgan", "Playing Skyward Drift", "up"],
  ["SC", "Sarah Chen", "Online", "up"],
  ["DP", "Daniel Park", "Away, 20 min", "warn"],
  ["NO", "Noor Okafor", "Playing Northbound", "up"],
  ["TM", "Tomas Meyer", "Online", "up"],
];

function Friend({ i, n, s, tone, compact }: { i: string; n: string; s: string; tone: "up" | "warn"; compact?: boolean }) {
  if (compact)
    return (
      <Row gap={8}>
        <Avatar i={i} d={20} />
        <Row gap={4} align="baseline" grow>
          <Text tone="primary">{n}</Text>
          <Text kind="caption">{s}</Text>
        </Row>
        <Dot d={8} tone={tone} />
      </Row>
    );
  return (
    <Row gap={8}>
      <Avatar i={i} />
      <Stack gap={0} grow>
        <Text tone="primary">{n}</Text>
        <Text kind="caption">{s}</Text>
      </Stack>
      <Dot d={8} tone={tone} />
    </Row>
  );
}

function FriendsOnline({ size }: V) {
  const icon = <KitUsers16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Friends"
        footer={
          <Row gap={0}>
            {FRIENDS.slice(0, 3).map(([i]) => (
              <Avatar key={i} i={i} />
            ))}
          </Row>
        }
      >
        <Hero unit="online">5</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Friends online" chip={<Text>5 of 23</Text>}>
        {FRIENDS.slice(0, 3).map(([i, n, s, t]) => (
          <Friend key={i} i={i} n={n} s={i === "DP" ? "In menus, Ember Run" : s} tone={i === "DP" ? "up" : t} compact />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Friends online"
      chip={<Chip>5 of 23</Chip>}
      footer={
        <Row gap={4}>
          <KitGamepad16 className="wf-check" />
          <Text kind="caption">2 playing now, 18 offline</Text>
        </Row>
      }
    >
      {FRIENDS.map(([i, n, s, t]) => (
        <Friend key={i} i={i} n={n} s={s} tone={t} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Clip recorder (248:21672) ---------- */

function ClipRecorder({ size }: V) {
  const icon = <KitVideo16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Clips" footer={<KeyCap>Win + Alt + G</KeyCap>}>
        <Hero unit="s">30</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Clip recorder">
        <Row gap={16}>
          <Scene pal={SCENE.ember} h={96} w={96} r={12} />
          <Stack gap={8}>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                Last 30 seconds
              </Text>
              <Text>Recording in the background</Text>
            </Stack>
            <Button accent icon={<KitRecord16 />}>
              Save clip
            </Button>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Clips"
      chip={<Chip tone="error">Buffer on</Chip>}
      footer={
        <Button accent full icon={<KitRecord16 />}>
          Save last 30 s
        </Button>
      }
    >
      <Scene pal={SCENE.ember} h={120} w={120} r={12} />
      <Row between>
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Ember Run, 0:30
          </Text>
          <Text kind="caption">Saved 21:02, 1080p 60</Text>
        </Stack>
        <IconButton>
          <KitFolderOpen16 />
        </IconButton>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const GAMING: Record<string, Face> = {
  "FPS counter": { icon: KitFps16, icon20: KitFps20, View: FpsCounter },
  "1% lows": { icon: KitChartBar16, icon20: KitChartBar20, View: Lows },
  "GPU temperature": { icon: KitTemperatureCelsius16, icon20: KitTemperatureCelsius20, View: GpuTemperature },
  "Frame time graph": { icon: KitChartLine16, icon20: KitChartLine20, View: FrameTime },
  "Session timer": { icon: KitTimer16, icon20: KitTimer20, View: SessionTimer },
  Latency: { icon: KitGlobe16, icon20: KitGlobe20, View: Latency },
  "Game library": { icon: KitGamepad16, icon20: KitGamepad20, View: GameLibrary },
  "Controller battery": { icon: KitGamepad16, icon20: KitGamepad20, View: ControllerBattery },
  "Download queue": { icon: KitDownload16, icon20: KitDownload20, View: DownloadQueue },
  Screenshot: { icon: KitScan16, icon20: KitScan20, View: ScreenshotFace },
  "Friends online": { icon: KitUsers16, icon20: KitUsers20, View: FriendsOnline },
  "Clip recorder": { icon: KitVideo16, icon20: KitVideo20, View: ClipRecorder },
};
