"use client";

/**
 * Utilities on the WidgetFrame: the reference migration (round 16). Figma Widgets
 * page, section Utilities (238:6), "X - variants" frames, Size S, M, L in Clear
 * Light and Dark; Clipboard history and Quick note from the Hero set (66:2326,
 * 66:2680). Screenshots and Commands (round 18) are in ./round18.tsx. File shelf
 * (2026-12-16) is from Figma 930:41220 and its states 933:41421 and 933:42457.
 *
 * Where a Figma variant breaks the strict spec (an M body 8 under a 16 px header,
 * a ring value at 18, a body that would overflow once the L header gap is 16), the
 * spec wins and the face keeps Figma's content; each case is noted at the face.
 * Sample data only: the sample moment is Sat 5 Dec 2026, 21:27.
 */

import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitBatteryFull16 } from "@/components/icons/kitset/KitBatteryFull16";
import { KitBatteryFull20 } from "@/components/icons/kitset/KitBatteryFull20";
import { KitBluetooth16 } from "@/components/icons/kitset/KitBluetooth16";
import { KitCalculator16 } from "@/components/icons/kitset/KitCalculator16";
import { KitCalculator20 } from "@/components/icons/kitset/KitCalculator20";
import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCheck12 } from "@/components/icons/kitset/KitCheck12";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCheckbox16 } from "@/components/icons/kitset/KitCheckbox16";
import { KitCheckbox20 } from "@/components/icons/kitset/KitCheckbox20";
import { KitChevronLeft16 } from "@/components/icons/kitset/KitChevronLeft16";
import { KitChevronRight16 } from "@/components/icons/kitset/KitChevronRight16";
import { KitClipboardList16 } from "@/components/icons/kitset/KitClipboardList16";
import { KitClipboardList20 } from "@/components/icons/kitset/KitClipboardList20";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { KitCoffee16 } from "@/components/icons/kitset/KitCoffee16";
import { KitCoffee20 } from "@/components/icons/kitset/KitCoffee20";
import { KitCopy16 } from "@/components/icons/kitset/KitCopy16";
import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import { KitDownload20 } from "@/components/icons/kitset/KitDownload20";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitEdit20 } from "@/components/icons/kitset/KitEdit20";
import { KitExchange16 } from "@/components/icons/kitset/KitExchange16";
import { KitExchange20 } from "@/components/icons/kitset/KitExchange20";
import { KitEyedropper16 } from "@/components/icons/kitset/KitEyedropper16";
import { KitEyedropper20 } from "@/components/icons/kitset/KitEyedropper20";
import { KitFaceSmile16 } from "@/components/icons/kitset/KitFaceSmile16";
import { KitFaceSmile20 } from "@/components/icons/kitset/KitFaceSmile20";
import { KitFile16 } from "@/components/icons/kitset/KitFile16";
import { KitFileText16 } from "@/components/icons/kitset/KitFileText16";
import { KitFileZip16 } from "@/components/icons/kitset/KitFileZip16";
import { KitFlag16 } from "@/components/icons/kitset/KitFlag16";
import { KitFlag20 } from "@/components/icons/kitset/KitFlag20";
import { KitFolderOpen16 } from "@/components/icons/kitset/KitFolderOpen16";
import { KitHardDrive16 } from "@/components/icons/kitset/KitHardDrive16";
import { KitHardDrive20 } from "@/components/icons/kitset/KitHardDrive20";
import { KitHeadphones16 } from "@/components/icons/kitset/KitHeadphones16";
import { KitHeadphones20 } from "@/components/icons/kitset/KitHeadphones20";
import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { KitHourglass20 } from "@/components/icons/kitset/KitHourglass20";
import { KitImage16 } from "@/components/icons/kitset/KitImage16";
import { KitImage20 } from "@/components/icons/kitset/KitImage20";
import { KitImages16 } from "@/components/icons/kitset/KitImages16";
import { KitImages20 } from "@/components/icons/kitset/KitImages20";
import { KitLaptop16 } from "@/components/icons/kitset/KitLaptop16";
import { KitLink20 } from "@/components/icons/kitset/KitLink20";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitMonitor20 } from "@/components/icons/kitset/KitMonitor20";
import { KitPackage16 } from "@/components/icons/kitset/KitPackage16";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitPauseSolid20 } from "@/components/icons/kitset/KitPauseSolid20";
import { KitPin16 } from "@/components/icons/kitset/KitPin16";
import { KitRotateLeft16 } from "@/components/icons/kitset/KitRotateLeft16";
import { KitRotateLeft20 } from "@/components/icons/kitset/KitRotateLeft20";
import { KitScan16 } from "@/components/icons/kitset/KitScan16";
import { KitScan20 } from "@/components/icons/kitset/KitScan20";
import { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitTimer20 } from "@/components/icons/kitset/KitTimer20";
import { KitTrash16 } from "@/components/icons/kitset/KitTrash16";
import { KitTrayAdd16 } from "@/components/icons/kitset/KitTrayAdd16";
import { KitTrayAdd20 } from "@/components/icons/kitset/KitTrayAdd20";
import { KitUpload16 } from "@/components/icons/kitset/KitUpload16";
import { KitWifi16 } from "@/components/icons/kitset/KitWifi16";
import { KitWifi20 } from "@/components/icons/kitset/KitWifi20";
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import { useDetailState } from "../../detail/context";
import { thumbSrc } from "@/lib/wallImages";
import { Emoji, EMOJI_ORDER } from "../emoji";
import { Area, Bars, Button, Check, Chip, Dot, IconButton, Meter, Qr, Ring, Segmented, SplitMeter, Swatch, Thumb, Tile, Toggle, useDetail, Well } from "../parts";
import { CalcResult, Code, Grow, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

type V = { size: WidgetSize };

/* ---------- Screen time (101:736) ---------- */

const APPS: [string, number, string][] = [
  ["Figma", 1, "2h 05m"],
  ["Chrome", 0.8, "1h 40m"],
  ["VS Code", 0.46, "58m"],
  ["Spotify", 0.23, "29m"],
];
function AppRows() {
  return (
    <Stack gap={8}>
      {APPS.map(([n, p, v]) => (
        <Row key={n} gap={8}>
          <span style={{ width: 56 }}>
            <Text kind="label" tone="primary">
              {n}
            </Text>
          </span>
          <Grow>
            <Meter p={p} />
          </Grow>
          <span style={{ width: 56, textAlign: "right" }}>
            <Text kind="title" tone="primary">
              {v}
            </Text>
          </span>
        </Row>
      ))}
    </Stack>
  );
}

function ScreenTime({ size }: V) {
  const icon = <KitMonitor16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Screen time" footer={<Chip>38 m under Fri</Chip>}>
        <Stack gap={4}>
          <Hero proportional>5h 12m</Hero>
          <Text>today</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Today">
        <Row gap={16} align="stretch" grow>
          <Stack gap={8} justify="end" style={{ width: 132 }}>
            <Stack gap={4}>
              <Hero proportional>5h 12m</Hero>
              <Text>on this PC</Text>
            </Stack>
            <Chip>38 m under Fri</Chip>
          </Stack>
          <Grow>
            <AppRows />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Screen time" chip={<Segmented items={["Today", "Week"]} />}>
      <Row between>
        <Hero proportional>5h 12m</Hero>
        <Chip>38 m under Fri</Chip>
      </Row>
      <Stack gap={4}>
        <Bars v={[12, 35, 52, 40, 46, 23, 17, 46, 52, 35, 29, 40, 23, 12].map((x) => x / 52)} h={52} radius={4} />
        <Row between>
          <Text kind="caption">08:00</Text>
          <Text kind="caption">15:00</Text>
          <Text kind="caption">Now</Text>
        </Row>
      </Stack>
      <AppRows />
    </WidgetFrame>
  );
}

/* ---------- Keep awake (101:1217) ---------- */

function KeepAwake({ size }: V) {
  const icon = <KitCoffee16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Keep awake"
        footer={
          <Row between grow>
            <Text tone="primary">Screen on</Text>
            <Toggle />
          </Row>
        }
      >
        <Stack gap={4}>
          <Hero>1:40</Hero>
          <Text>left, until 23:30</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Keep awake" chip={<Toggle />} footer={<Segmented items={["1 h", "2 h", "Until I stop"]} />}>
        <Row between align="baseline">
          <Hero>1h 40m</Hero>
          <Text>Screen stays on until 23:30</Text>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Keep awake" chip={<Toggle />}>
      <Row gap={16}>
        <Ring p={0.83} d={120} stroke={8}>
          <RingValue>1:40</RingValue>
          <Text>left</Text>
        </Ring>
        <Stack gap={4} className="wf-grow">
          <Text kind="title" tone="primary">
            Awake until 23:30
          </Text>
          <Text wrap>Started at 21:30. Normal sleep comes back after.</Text>
        </Stack>
      </Row>
      <Segmented items={["1 h", "2 h", "Until I stop"]} />
      <Stack gap={4}>
        {(
          [
            ["Keep the screen on", true],
            ["Only while plugged in", false],
            ["Stop when I lock the PC", true],
          ] as const
        ).map(([t, on]) => (
          <Row key={t} between padY={4}>
            <Text kind="body" tone="primary">
              {t}
            </Text>
            <Toggle on={on} />
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Timer (101:1803) ---------- */
// Figma: the ring value at the ring style (26 at S and M, 36 at L) in an 88 or 120 ring (round 25).

function Timer({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitHourglass16 />} title="Pasta">
        <Stack align="center">
          <Ring p={0.625} d={96} stroke={6}>
            <RingValue>12:30</RingValue>
            <Text kind="caption">of 20:00</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitTimer16 />} title="Timer">
        <Row gap={16}>
          <Ring p={0.625} d={96} stroke={6}>
            <RingValue>12:30</RingValue>
            <Text kind="caption">of 20:00</Text>
          </Ring>
          <Stack gap={8}>
            <Stack gap={0}>
              <Row gap={4}>
                <KitHourglass16 className="wf-check" />
                <Text>Pasta</Text>
              </Row>
              <Text kind="title" tone="primary">
                Ends at 19:42
              </Text>
            </Stack>
            <Row gap={8}>
              <IconButton size={40} accent>
                <KitPauseSolid20 />
              </IconButton>
              <IconButton size={40}>
                <KitRotateLeft20 />
              </IconButton>
              <Button>+1 min</Button>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<KitHourglass16 />}
      title="Timers"
      chip={<Chip tone="accent">2 running</Chip>}
      footer={
        <Row gap={4}>
          <Text>Quick start</Text>
          {["5 min", "10 min", "25 min"].map((t) => (
            <Chip key={t} icon={<KitTimer16 />}>
              {t}
            </Chip>
          ))}
        </Row>
      }
    >
      <Row gap={16}>
        <Ring p={0.625} d={144} stroke={10}>
          <RingValue>12:30</RingValue>
          <Text>Pasta</Text>
        </Ring>
        <Stack gap={12} align="start">
          <Text kind="title" tone="primary">
            Ends at 19:42
          </Text>
          <Row gap={8}>
            <IconButton size={40} accent>
              <KitPauseSolid20 />
            </IconButton>
            <IconButton size={40}>
              <KitRotateLeft20 />
            </IconButton>
          </Row>
          <Button>+1 min</Button>
        </Stack>
      </Row>
      <Well row pad={12} gap={8}>
        <Row gap={4} grow>
          <KitHourglass16 className="wf-check" />
          <Text kind="title" tone="primary">
            Laundry
          </Text>
        </Row>
        <span style={{ width: 118 }}>
          <Meter p={0.24} />
        </span>
        <Text kind="title" tone="primary">
          38:10
        </Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Stopwatch (101:2349) ---------- */

function Stopwatch({ size }: V) {
  const icon = <KitTimer16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Stopwatch"
        footer={
          <Row gap={8}>
            <IconButton accent>
              <KitPauseSolid16 />
            </IconButton>
            <IconButton>
              <KitFlag16 />
            </IconButton>
          </Row>
        }
      >
        <Stack gap={4}>
          <Hero>03:41.6</Hero>
          <Text>Lap 4</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Stopwatch"
        chip={<Chip tone="accent">Running</Chip>}
        footer={
          <Row between grow>
            <Text>Lap 3</Text>
            <Text kind="title" tone="primary">
              0:58.4
            </Text>
          </Row>
        }
      >
        <Row between>
          <Hero>03:41.6</Hero>
          <Row gap={8}>
            <IconButton size={40}>
              <KitFlag20 />
            </IconButton>
            <IconButton size={40} accent>
              <KitPauseSolid20 />
            </IconButton>
          </Row>
        </Row>
      </WidgetFrame>
    );
  const laps: [string, string, "accent" | "down" | "up" | null, string][] = [
    ["Lap 4", "0:52.1", "accent", "Running"],
    ["Lap 3", "0:58.4", null, ""],
    ["Lap 2", "1:03.9", "down", "Slowest"],
    ["Lap 1", "0:47.2", "up", "Fastest"],
  ];
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Stopwatch"
      chip={<Chip tone="accent">Running</Chip>}
      footer={
        <Row between grow>
          <Row gap={8}>
            <Button icon={<KitFlag16 />}>Lap</Button>
            <Button icon={<KitRotateLeft16 />}>Reset</Button>
          </Row>
          <IconButton size={40} accent>
            <KitPauseSolid20 />
          </IconButton>
        </Row>
      }
    >
      <Hero>03:41.6</Hero>
      <Stack gap={4}>
        {laps.map(([l, v, tone, chip]) => (
          <Row key={l} gap={8} padY={4}>
            <Grow>
              <Text>{l}</Text>
            </Grow>
            {tone && <Chip tone={tone}>{chip}</Chip>}
            <Text kind="title" tone="primary">
              {v}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- To-dos (103:1400) ---------- */
// L: with the spec's 16 under the header, Figma's six 26 px rows overflow by 4, so rows drop their 2 px padding.

const TODOS: [string, boolean, string | null][] = [
  ["Book the dentist for Thursday", false, "Today"],
  ["Send the invoice to Daniel Park", false, "Today"],
  ["Order printer ink", true, null],
  ["Renew the domain", false, "Fri"],
  ["Back up the photo library", true, null],
  ["Water the plants", false, null],
];

function Todos({ size }: V) {
  const icon = <KitCheckbox16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="To-dos"
        footer={
          <Text tone="primary" truncate>
            Next: Book the dentist
          </Text>
        }
      >
        <Stack gap={4}>
          <Hero>4 left</Hero>
          <Text>2 due today</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Today" chip={<Chip>2 of 6 done</Chip>} gap={12}>
        {TODOS.filter(([, done]) => !done)
          .slice(0, 3)
          .map(([t]) => (
            <Row key={t} gap={8}>
              <Check />
              <Text kind="body" tone="primary" truncate>
                {t}
              </Text>
            </Row>
          ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="To-dos" chip={<Segmented items={["Today", "All"]} />}>
      <Stack gap={4}>
        <Row between>
          <Text>2 of 6 done</Text>
          <Text kind="title" tone="primary">
            4 left
          </Text>
        </Row>
        <Meter p={0.33} />
      </Stack>
      <Stack gap={4}>
        {TODOS.map(([t, done, due]) => (
          <Row key={t} gap={8}>
            <Row gap={4} grow>
              <Check on={done} />
              <Text kind="body" tone={done ? "secondary" : "primary"} strike={done} truncate>
                {t}
              </Text>
            </Row>
            {due && (
              <Chip tone={due === "Today" ? "accent" : "neutral"} icon={<KitCalendar16 />}>
                {due}
              </Chip>
            )}
          </Row>
        ))}
      </Stack>
      <Well row pad={12} gap={8}>
        <KitAdd16 className="wf-check" />
        <Text kind="body">Add a to-do</Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Calculator (103:2332): exception "calculator" ---------- */
// L in Figma has no header; on the frame it keeps one, and the keys are 30 tall (Figma 32) so the keypad fits.

function Key({ k, h }: { k: string; h: number }) {
  const op = "÷×−+%C( )Del".includes(k) && !/^\d$/.test(k);
  const eq = k === "=";
  return (
    <Tile h={h} accent={eq}>
      <Text kind="title" tone={eq ? undefined : op ? "accent" : "primary"} className={eq ? "wf-on-mark" : ""}>
        {k}
      </Text>
    </Tile>
  );
}

function Keypad({ rows, h }: { rows: string[][]; h: number }) {
  return (
    <Stack gap={4}>
      {rows.map((r, i) => (
        <Row key={i} gap={4}>
          {r.map((k) => (
            <Key key={k} k={k} h={h} />
          ))}
        </Row>
      ))}
    </Stack>
  );
}

function Calculator({ size }: V) {
  const icon = <KitCalculator16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Calculator"
        exception="calculator"
        footer={
          <Row between grow>
            <Text kind="caption">Copied</Text>
            <KitCopy16 className="wf-check" />
          </Row>
        }
      >
        <Stack gap={8}>
          <Text>1,240 × 15%</Text>
          <CalcResult>186</CalcResult>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Calculator"
        exception="calculator"
        aside={
          <span style={{ width: 182 }}>
            <Keypad
              h={28}
              rows={[
                ["7", "8", "9", "÷"],
                ["4", "5", "6", "×"],
                ["1", "2", "3", "−"],
                ["0", ".", "%", "="],
              ]}
            />
          </span>
        }
      >
        <Stack gap={4}>
          <Text>1,240 × 15%</Text>
          <CalcResult>186</CalcResult>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Calculator" exception="calculator">
      <Well pad={12} gap={4} style={{ alignItems: "flex-end" }}>
        <Stack gap={0} align="end">
          <Text>86.40 + 99.60 = 186</Text>
          <Text>1,240 × 15% =</Text>
        </Stack>
        <CalcResult>186</CalcResult>
      </Well>
      <Keypad
        h={30}
        rows={[
          ["C", "( )", "%", "÷"],
          ["7", "8", "9", "×"],
          ["4", "5", "6", "−"],
          ["1", "2", "3", "+"],
          ["0", ".", "Del", "="],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Unit converter (103:2866) ---------- */
// M: the value wells take 8 above and below (Figma 12) so label, 4, value fit the 64 body.
// L: two recent rows (Figma three): the spec's 16 under the header leaves room for two.

function Unit({ size }: V) {
  const icon = <KitExchange16 />;
  const tabs = <Segmented items={["Length", "Weight", "Temp"]} />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Length" footer={<Text kind="caption">1 foot, or 0.3048 m</Text>}>
        <Stack gap={4}>
          <Text kind="title">12 in</Text>
          <Hero>30.48</Hero>
          <Text>centimetres</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Convert" chip={tabs} footer={<Text kind="caption">12 inches is 1 foot, or 0.3048 metres</Text>}>
        <Row gap={8}>
          <Well pad={12} padY={8} gap={4} grow>
            <Text>Inches</Text>
            <Hero>12</Hero>
          </Well>
          <IconButton>
            <KitExchange16 />
          </IconButton>
          <Well pad={12} padY={8} gap={4} grow>
            <Text>Centimetres</Text>
            <Hero>30.48</Hero>
          </Well>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Convert" chip={tabs}>
      <Stack gap={4}>
        <Well pad={12} padY={8} gap={4}>
          <Text>From, inches</Text>
          <Hero unit="in">12</Hero>
        </Well>
        <Stack align="center">
          <IconButton>
            <KitExchange16 />
          </IconButton>
        </Stack>
        <Well pad={12} padY={8} gap={4}>
          <Text>To, centimetres</Text>
          <Hero unit="cm">30.48</Hero>
        </Well>
      </Stack>
      <Stack gap={4}>
        <Text>Recent</Text>
        {[
          ["70 kg", "154.3 lb"],
          ["180 °C", "356 °F"],
        ].map(([a, b]) => (
          <Row key={a} between>
            <Text kind="body">{a}</Text>
            <Text kind="title" tone="primary">
              {b}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Colour picker (103:3514): code text ---------- */
// S: the code and RGB line sit in the footer so the swatch takes the body (Figma's body is 4 over).

const PICKED = "#E0734A";
const RECENT = ["#1F7A6B", "#F2B45A", "#3F5610", "#8B7CF6", "#E8558B", "#16181B"];

function Picker({ size }: V) {
  const icon = <KitEyedropper16 />;
  const copy = <KitCopy16 className="wf-check" />;
  const line = (k: string, v: string, code?: boolean) => (
    <Row key={k} gap={8}>
      <span style={{ width: 48 }}>
        <Text tone="primary">{k}</Text>
      </span>
      <Grow>
        {code ? (
          <Code size="l">{v}</Code>
        ) : (
          <Text kind="title" tone="primary">
            {v}
          </Text>
        )}
      </Grow>
      {copy}
    </Row>
  );
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Picked"
        code
        footer={
          <Stack gap={0}>
            <Code size="xl">{PICKED}</Code>
            <Text>RGB 224, 115, 74</Text>
          </Stack>
        }
      >
        <span className="wf-swatch wf-grow" style={{ background: PICKED, borderRadius: 12 }} aria-hidden />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Colour picker" code>
        <Row gap={16} align="stretch" grow>
          <span className="wf-swatch" style={{ width: 96, background: PICKED, borderRadius: 12 }} aria-hidden />
          <Stack gap={4} className="wf-grow">
            <Row between>
              <Code size="xl">{PICKED}</Code>
              <IconButton accent>
                <KitEyedropper16 />
              </IconButton>
            </Row>
            <Stack gap={4}>
              {line("RGB", "224, 115, 74")}
              {line("HSL", "16, 71%, 58%")}
            </Stack>
            <Row gap={4}>
              {RECENT.map((c) => (
                <Swatch key={c} c={c} />
              ))}
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Colour picker"
      code
      chip={
        <IconButton accent>
          <KitEyedropper16 />
        </IconButton>
      }
    >
      <Row gap={12}>
        <Swatch c={PICKED} d={72} square />
        <Stack gap={4}>
          <Code size="xl">{PICKED}</Code>
          <Chip tone="warning">2.8:1 on off-white</Chip>
        </Stack>
      </Row>
      <Well pad={12} gap={4}>
        {line("HEX", PICKED, true)}
        {line("RGB", "224, 115, 74")}
        {line("HSL", "16, 71%, 58%")}
        {line("OKLCH", "0.68 0.15 41")}
      </Well>
      <Stack gap={4}>
        <Text>Recent</Text>
        <Row gap={8}>
          {[PICKED, ...RECENT, "#E2DED6"].map((c) => (
            <Swatch key={c} c={c} d={28} />
          ))}
        </Row>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Network speed (106:2097): M is a chart row ---------- */

const NET = [0.3, 0.42, 0.18, 0.7, 0.62, 0.92, 0.78, 0.55, 0.9, 0.66, 0.84, 0.8];
const NET_UP = [0.12, 0.3, 0.1, 0.5, 0.4, 0.62, 0.5, 0.38, 0.7, 0.42, 0.56, 0.5];

function Network({ size }: V) {
  const icon = <KitWifi16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Network"
        footer={
          <Row gap={4}>
            <KitUpload16 className="wf-check" />
            <Text tone="primary">12.6 Mb/s up</Text>
          </Row>
        }
      >
        <Stack gap={8}>
          <Hero unit="Mb/s">84.2</Hero>
          <Text>down</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Studio 5G" exception="chartRow">
        <Row gap={16} align="end" grow>
          <Stack gap={4}>
            <Row gap={4} align="baseline">
              <KitDownload16 className="wf-check" />
              <Hero unit="Mb/s" unitKind="label">
                84.2
              </Hero>
            </Row>
            <Row gap={4} align="baseline">
              <KitUpload16 className="wf-check" />
              <Text kind="title" tone="primary">
                12.6
              </Text>
              <Text>Mb/s</Text>
            </Row>
          </Stack>
          <Stack gap={4} grow style={{ alignSelf: "stretch" }}>
            <Area pts={NET} />
            <Row between>
              <Text kind="caption">1 min ago</Text>
              <Text kind="caption">Now</Text>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  const well = (Icon: typeof KitDownload16, k: string, v: string) => (
    <Well pad={12} gap={4} grow>
      <Row gap={4}>
        <Icon className="wf-check" />
        <Text>{k}</Text>
      </Row>
      <Small>{v}</Small>
    </Well>
  );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Wi-Fi, Studio 5G"
      chip={<Chip tone="success">Good</Chip>}
      footer={
        <Row gap={8} grow>
          {[
            ["Ping", "18 ms"],
            ["Signal", "82%"],
            ["Used today", "3.4 GB"],
          ].map(([k, v]) => (
            <Stack key={k} gap={0} grow>
              <Text>{k}</Text>
              <Text kind="title" tone="primary">
                {v}
              </Text>
            </Stack>
          ))}
        </Row>
      }
    >
      <Row gap={8}>
        {well(KitDownload16, "Down", "84.2 Mb/s")}
        {well(KitUpload16, "Up", "12.6 Mb/s")}
      </Row>
      <Stack gap={4}>
        <Area pts={NET} second={NET_UP} h={72} />
        <Row between>
          <Text kind="caption">1 min ago</Text>
          <Text kind="caption">Now</Text>
        </Row>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Disk space (106:2727) ---------- */

function Disk({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitHardDrive16 />} title="Disk C:" footer={<Meter p={0.79} tone="warn" />}>
        <Stack gap={4}>
          <Hero>212 GB</Hero>
          <Text>free of 1 TB</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitLaptop16 />} title="This PC" chip={<Chip tone="warning">C: 79% full</Chip>} gap={12}>
        {(
          [
            ["C:", "212 GB free of 1 TB", 0.79, "warn"],
            ["D: Data", "1.3 TB free of 2 TB", 0.35, "accent"],
          ] as const
        ).map(([d, f, p, tone]) => (
          <Stack key={d} gap={4}>
            <Row between>
              <Row gap={4}>
                <KitHardDrive16 className="wf-check" />
                <Text kind="title" tone="primary">
                  {d}
                </Text>
              </Row>
              <Text>{f}</Text>
            </Row>
            <Meter p={p} tone={tone} />
          </Stack>
        ))}
      </WidgetFrame>
    );
  const parts: [string, string, number][] = [
    ["Apps and games", "342 GB", 0.34],
    ["Photos and videos", "296 GB", 0.29],
    ["System", "150 GB", 0.15],
    ["Free", "212 GB", 0.22],
  ];
  const tone = ["var(--wf-mark)", "var(--wf-accent-text)", "var(--wf-ink-2)", "var(--wf-track)"];
  return (
    <WidgetFrame
      size="L"
      icon={<KitHardDrive16 />}
      title="Storage, C:"
      chip={<Chip tone="warning">79% full</Chip>}
      footer={
        <Row between grow>
          <Text>Recycle Bin holds 4.2 GB</Text>
          <Button icon={<KitTrash16 />}>Clean up</Button>
        </Row>
      }
    >
      <Hero unit="free of 1 TB" unitKind="label">
        212 GB
      </Hero>
      <SplitMeter parts={parts.slice(0, 3).map(([, , p], i) => [p, tone[i]])} />
      <Stack gap={4}>
        {parts.map(([k, v], i) => (
          <Row key={k} gap={8}>
            <Dot d={8} color={tone[i]} />
            <Grow>
              <Text tone="primary">{k}</Text>
            </Grow>
            <Text kind="title" tone="primary">
              {v}
            </Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Battery health (106:3249) ---------- */

function BatteryHealth({ size }: V) {
  const icon = <KitBatteryFull16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Battery health" footer={<Chip tone="success">Good</Chip>}>
        <Stack gap={4}>
          <Hero>91%</Hero>
          <Text>of design capacity</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Battery health">
        <Row gap={16} align="stretch" grow>
          <Stack gap={4} justify="end" grow>
            <Hero>91%</Hero>
            <Chip tone="success">Good</Chip>
          </Stack>
          <Stack gap={8} justify="center" style={{ width: 162 }}>
            {[
              ["Charge cycles", "214"],
              ["Full charge", "52.6 Wh"],
              ["Design capacity", "57.8 Wh"],
            ].map(([k, v]) => (
              <Row key={k} between>
                <Text>{k}</Text>
                <Text kind="title" tone="primary">
                  {v}
                </Text>
              </Row>
            ))}
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Battery health" chip={<Chip tone="success">Good</Chip>} footer={<Text kind="caption">From the Windows battery report, 5 Dec</Text>}>
      <Hero unit="of design capacity" unitKind="label">
        91%
      </Hero>
      <Stack gap={4}>
        <Area pts={[0.96, 0.94, 0.92, 0.88, 0.85, 0.8, 0.77, 0.72, 0.68, 0.62, 0.55, 0.44]} h={60} />
        <Row between>
          <Text kind="caption">Dec 2025</Text>
          <Text kind="caption">Now</Text>
        </Row>
      </Stack>
      <Row gap={8}>
        {[
          ["Cycles", "214"],
          ["Full", "52.6 Wh"],
          ["Design", "57.8 Wh"],
        ].map(([k, v]) => (
          <Well key={k} pad={12} gap={4} grow>
            <Text>{k}</Text>
            <Small>{v}</Small>
          </Well>
        ))}
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Headphone battery (106:3947) ---------- */
// The three small rings show their value as text, not as the hero (Figma: Title 14 on M, Display/S 18 on L).

const BUDS: [string, number][] = [
  ["Left", 0.68],
  ["Right", 0.64],
  ["Case", 0.4],
];

function Headphones({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitHeadphones16 />} title="Aura Buds Pro" footer={<Text tone="primary">Case 40%</Text>}>
        <Stack gap={4}>
          <Hero>66%</Hero>
          <Text>About 4h left</Text>
        </Stack>
      </WidgetFrame>
    );
  const rings = (d: 64 | 80) => (
    <Row between padX={size === "M" ? 12 : 8}>
      {BUDS.map(([k, p]) => (
        <Stack key={k} gap={4} align="center">
          <Ring p={p} d={d} stroke={d === 64 ? 6 : 7} tone={p < 0.5 ? "warn" : "accent"} several>
            {d === 64 ? (
              <Text kind="title" tone="primary">
                {Math.round(p * 100)}%
              </Text>
            ) : (
              <Small>{Math.round(p * 100)}%</Small>
            )}
          </Ring>
          <Text>{k}</Text>
        </Stack>
      ))}
    </Row>
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitBluetooth16 />} title="Aura Buds Pro" chip={<Chip tone="success">Connected</Chip>}>
        {rings(64)}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<KitBluetooth16 />}
      title="Headphones"
      chip={<Chip tone="success">Connected</Chip>}
      footer={
        <Row between grow>
          <Text kind="body" tone="primary">
            Noise cancelling
          </Text>
          <Toggle />
        </Row>
      }
    >
      <Stack gap={4}>
        <Small>Aura Buds Pro</Small>
        <Text>About 4h of listening left</Text>
      </Stack>
      {rings(80)}
      <Well row pad={12} gap={8}>
        <KitHeadphones16 className="wf-check" />
        <Stack gap={0} grow>
          <Text kind="title" tone="primary">
            Studio headphones
          </Text>
          <Text kind="caption">Last used yesterday</Text>
        </Stack>
        <Text kind="title" tone="primary">
          82%
        </Text>
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Photo frame (325:34884) ---------- */
// Figma's S and L have no header (the photo fills the tile); on the frame every size keeps one.

const PHOTO = "/painted/cities/05.webp";
const PHOTO_SMALL = "/painted/cities/05-thumb.webp";

function Photo({ size }: V) {
  const icon = <KitImages16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Photo frame" footer={<Text kind="caption">Weekends, 12 of 48</Text>}>
        <Thumb src={PHOTO_SMALL} grow />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Photo frame">
        <Row gap={16} align="stretch" grow>
          <Thumb src={PHOTO_SMALL} square />
          <Stack gap={8} justify="center" grow>
            <Stack gap={0}>
              <Text kind="title" tone="primary">
                Weekends
              </Text>
              <Text kind="caption">12 of 48, next in 10 min</Text>
            </Stack>
            <Row gap={4}>
              {[thumbSrc("chill"), "/painted/abstract/02-thumb.webp", "/painted/glass/01-thumb.webp"].map((s) => (
                <Thumb key={s} src={s} w={48} h={48} />
              ))}
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Photo frame"
      footer={
        <Row between grow>
          <Stack gap={0}>
            <Text kind="title" tone="primary">
              Weekends
            </Text>
            <Text kind="caption">12 of 48, from your Pictures folder</Text>
          </Stack>
          <Row gap={8}>
            <IconButton>
              <KitChevronLeft16 />
            </IconButton>
            <IconButton>
              <KitChevronRight16 />
            </IconButton>
          </Row>
        </Row>
      }
    >
      <Thumb src={PHOTO} grow radius={12} />
    </WidgetFrame>
  );
}

/* ---------- Emoji (325:35196) ---------- */

const SYMBOLS = ["→", "←", "✓", "×", "°", "€", "£", "©"];

function EmojiFace({ size }: V) {
  const icon = <KitFaceSmile16 />;
  const tiles = (list: readonly (typeof EMOJI_ORDER)[number][], h: number, e: 18 | 20) =>
    list.map((n) => (
      <Tile key={n} h={h}>
        <Emoji name={n} size={e} />
      </Tile>
    ));
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Emoji" footer={<Text kind="caption">Click one to copy it</Text>} gap={4}>
        <Row gap={4}>{tiles(EMOJI_ORDER.slice(0, 4), 30, 18)}</Row>
        <Row gap={4}>{tiles(EMOJI_ORDER.slice(4, 8), 30, 18)}</Row>
      </WidgetFrame>
    );
  const search = (
    <Well row pad={12} padY={8} gap={8}>
      <KitSearch16 className="wf-check" />
      <Text>Search emoji and symbols</Text>
    </Well>
  );
  const chip = (
    <Chip dot={false} tone="neutral">
      Win + .
    </Chip>
  );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Emoji" chip={chip} footer={<Row gap={4} grow>{tiles(EMOJI_ORDER.slice(0, 8), 33, 20)}</Row>}>
        {search}
      </WidgetFrame>
    );
  const cell = { width: "calc((100% - 28px) / 8)", flex: "none" };
  return (
    <WidgetFrame size="L" icon={icon} title="Emoji" chip={chip}>
      {search}
      <Stack gap={4}>
        <Text kind="caption">Recent</Text>
        <Row gap={4}>{tiles(EMOJI_ORDER.slice(0, 8), 33, 20)}</Row>
        <Row gap={4}>
          {EMOJI_ORDER.slice(8).map((n) => (
            <span key={n} className="wf-box" style={cell}>
              <Tile h={33} grow={false}>
                <Emoji name={n} />
              </Tile>
            </span>
          ))}
        </Row>
      </Stack>
      <Stack gap={4}>
        <Text kind="caption">Symbols</Text>
        <Row gap={4}>
          {SYMBOLS.map((s) => (
            <Tile key={s} h={33}>
              <Text kind="title" tone="primary">
                {s}
              </Text>
            </Tile>
          ))}
        </Row>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Downloads (327:34921): at launch from round 18 ---------- */

function DownloadRow({ name, meta, icon }: { name: string; meta: string; icon: "doc" | "img" | "shot" }) {
  const I = icon === "img" ? KitImage16 : KitFile16;
  return (
    <Row gap={8}>
      <I className="wf-check" />
      <Stack gap={0}>
        <Text tone="primary">{name}</Text>
        <Text kind="caption">{meta}</Text>
      </Stack>
    </Row>
  );
}

export function ProgressWell({ icon, name, right, meter, meta }: { icon: ReactNode; name: string; right: string; meter?: number; meta: string }) {
  return (
    <Well row pad={12} padY={12} gap={8}>
      {icon}
      <Stack gap={4} grow>
        <Row between gap={8}>
          <Text tone="primary" truncate>
            {name}
          </Text>
          <Text>{right}</Text>
        </Row>
        {meter !== undefined && <Meter p={meter} h={5} />}
        <Text kind="caption">{meta}</Text>
      </Stack>
    </Well>
  );
}

export { DownloadRow };

function Downloads({ size }: V) {
  const icon = <KitDownload16 />;
  const chip = <Chip dot={false}>1 in progress</Chip>;
  const well = <ProgressWell icon={<KitPackage16 className="wf-check" />} name="photos-from-saturday.zip" right="64%" meter={0.64} meta="119 of 186 MB, about 38 s left" />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Downloads" footer={<Text kind="caption">64%, about 38 s left</Text>} gap={4}>
        <Text kind="title" tone="primary" truncate>
          photos-from-saturday.zip
        </Text>
        <Meter p={0.64} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Downloads"
        chip={chip}
        footer={
          <Row gap={4}>
            <KitCheck16 className="wf-check" />
            <Text kind="caption">3 finished today, 10.8 MB</Text>
          </Row>
        }
      >
        {well}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Downloads"
      chip={chip}
      footer={
        <Row between grow>
          <Text kind="caption">Downloads folder, 14.2 GB</Text>
          <Button icon={<KitFolderOpen16 />}>Open folder</Button>
        </Row>
      }
    >
      {well}
      <Stack gap={8}>
        <Text kind="caption">Earlier today</Text>
        <DownloadRow name="november-invoice.pdf" meta="2.4 MB, 21:24" icon="doc" />
        <DownloadRow name="tide-chart.png" meta="340 KB, 19:15" icon="img" />
        <DownloadRow name="brand-guide.pdf" meta="8.1 MB, 16:40" icon="doc" />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- QR code (327:35074) ---------- */

function QrFace({ size }: V) {
  const icon = <KitScan16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Wi-Fi QR">
        <Stack align="center">
          <Qr d={96} />
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="QR code">
        <Row gap={16}>
          <Qr d={96} />
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Small>Studio 5G</Small>
              <Text kind="caption">Scan to join this Wi-Fi</Text>
            </Stack>
            <Segmented items={["Link", "Wi-Fi"]} on={1} full />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="QR code" chip={<Chip>Studio 5G</Chip>} footer={<Text kind="caption" wrap>Scan with a phone camera to join. The password stays hidden.</Text>}>
      <Qr d={176} />
      <Segmented items={["Copied link", "Wi-Fi", "Text"]} on={1} full />
    </WidgetFrame>
  );
}

/* ---------- Clipboard history (Hero set, 66:2326) ---------- */
// M: rows use Text/Label (Figma Title) so three 30 px rows fit the 102 px body.
// L: four rows (Figma five) under the 16 px header gap.

type Clip = [kind: "link" | "text" | "colour" | "image", text: string, when: string, pinned?: boolean];
const CLIPS: Clip[] = [
  ["link", "fieldnote.app/pricing", "2 min ago", true],
  ["text", "Ship the search page on Friday", "6 min ago"],
  ["colour", "#1F7A6B", "11 min ago"],
  ["image", "Screenshot 21:14", "13 min ago"],
];

function ClipRow({ c, compact }: { c: Clip; compact?: boolean }) {
  const [kind, text, when, pinned] = c;
  const glyph = kind === "link" ? <KitLink20 /> : kind === "image" ? <KitImage20 /> : kind === "colour" ? <Dot d={8} color="#1F7A6B" /> : <KitClipboardList20 />;
  return (
    <Row gap={12}>
      <Tile h={compact ? 30 : 32} w={compact ? 30 : 32} grow={false} strong>
        {glyph}
      </Tile>
      <Stack gap={0} grow>
        <Text kind={compact ? "label" : "title"} tone="primary" truncate>
          {text}
        </Text>
        <Text kind="caption">{when}</Text>
      </Stack>
      {pinned && <KitPin16 className="wf-check" />}
    </Row>
  );
}

function Clipboard({ size }: V) {
  const icon = <KitClipboardList16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Clipboard"
        footer={
          <Row between grow>
            <Chip>12 clips</Chip>
            <IconButton>
              <KitCopy16 />
            </IconButton>
          </Row>
        }
      >
        <Text kind="body" tone="primary" wrap>
          Ship the search page on Friday, then the docs.
        </Text>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Clipboard" gap={4}>
        {CLIPS.slice(0, 3).map((c) => (
          <ClipRow key={c[1]} c={c} compact />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Clipboard"
      chip={<Segmented items={["All", "Pinned"]} />}
      gap={8}
      footer={
        <Row between grow>
          <Chip>12 clips</Chip>
          <Text kind="caption">Stored on this PC</Text>
        </Row>
      }
    >
      <Well row pad={12} padY={8} gap={8}>
        <KitSearch16 className="wf-check" />
        <Text>Search clips</Text>
      </Well>
      {CLIPS.map((c) => (
        <ClipRow key={c[1]} c={c} />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Quick note (Hero set, 66:2680) ---------- */

const NOTE = "Ask about filters for the 3rd PC";

function RoundCheck({ on }: { on?: boolean }) {
  return (
    <span className={`wf-roundcheck ${on ? "is-on" : ""}`} aria-hidden>
      {on && <KitCheck12 />}
    </span>
  );
}

function QuickNote({ size }: V) {
  const icon = <KitEdit16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title={<Text tone="accent">Note</Text>} footer={<Text kind="caption">Edited 9:40</Text>}>
        <HeroPhrase>{NOTE}</HeroPhrase>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title={<Text tone="accent">Note</Text>}
        chip={<Text kind="caption">Edited 9:40</Text>}
        footer={
          <Row between grow>
            <Text kind="body" truncate>
              Licence covers 3 PCs, check the laptop
            </Text>
            <IconButton>
              <KitAdd16 />
            </IconButton>
          </Row>
        }
      >
        <HeroPhrase>{NOTE}</HeroPhrase>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title={<Text tone="accent">Note</Text>}
      chip={<Text kind="caption">Edited 9:40</Text>}
      footer={
        <Row between grow>
          <Text>3 items, 1 done</Text>
          <Button icon={<KitAdd16 />}>New note</Button>
        </Row>
      }
    >
      <HeroPhrase>{NOTE}</HeroPhrase>
      <Well pad={8} gap={4}>
        {(
          [
            ["Filters: 2 of the 62 mm", true],
            ["Licence covers 3 PCs, check the laptop", false],
            ["Return the HDMI cable", false],
            ["Book the window cleaner for Tuesday", false],
          ] as const
        ).map(([t, on]) => (
          <Row key={t} gap={8} padX={4} padY={4}>
            <RoundCheck on={on} />
            <Text kind="body" tone={on ? "secondary" : "primary"} truncate>
              {t}
            </Text>
          </Row>
        ))}
      </Well>
    </WidgetFrame>
  );
}

/* ---------- File shelf (930:41220): at launch from 2026-12-16 ---------- */
// Drag files onto it from anywhere, drag them out into any app later. It keeps links, never
// copies, on this PC only; a moved or deleted file shows as missing in the app. In the detail
// view it takes real drops: only each dropped file's name, size and type are read, into React
// state (useDetailState), never its contents, and nothing leaves the page. Remove (L) and
// Clear all work there too. The dock tile and the flyout (930:41289, 932:41930) have no place
// on the site yet.

type ShelfKind = "pdf" | "image" | "zip" | "file";
type ShelfFile = { name: string; kind: ShelfKind; type: string; bytes: number; from?: string; thumb?: string };

const SHELF: ShelfFile[] = [
  { name: "Pitch deck v3.pdf", kind: "pdf", type: "PDF", bytes: 4_800_000, from: "Downloads" },
  { name: "hero-shot.png", kind: "image", type: "PNG", bytes: 1_200_000, from: "Desktop", thumb: thumbSrc("create") },
  { name: "Lease draft.pdf", kind: "pdf", type: "PDF", bytes: 312_000, from: "Documents" },
  { name: "Q4 invoices.zip", kind: "zip", type: "ZIP", bytes: 18_600_000, from: "Downloads" },
];
/** The S stack, back to front as Figma draws it: the zip, a PDF, the image. */
const SHELF_STACK = [SHELF[3], SHELF[0], SHELF[1]];
const SHELF_GLYPH = { pdf: KitFileText16, zip: KitFileZip16, image: KitImage16, file: KitFile16 } as const;

/** "312 KB", "4.8 MB": decimal units, as the sample sizes are. */
function shelfSize(n: number) {
  if (n < 1000) return `${n} B`;
  if (n < 999_500) return `${Math.round(n / 1000)} KB`;
  if (n < 999_950_000) return `${(n / 1e6).toFixed(1)} MB`;
  return `${(n / 1e9).toFixed(1)} GB`;
}
const shelfCount = (n: number) => `${n} file${n === 1 ? "" : "s"}`;
const shelfBytes = (list: ShelfFile[]) => list.reduce((t, f) => t + f.bytes, 0);

/** A dropped file as the shelf lists it: its name, size and type, nothing else. */
function shelfFromDrop(f: File): ShelfFile {
  const ext = /\.([a-z0-9]{1,6})$/i.exec(f.name)?.[1]?.toUpperCase();
  const kind: ShelfKind = f.type.startsWith("image/") ? "image" : ext === "PDF" ? "pdf" : ext && ["ZIP", "7Z", "RAR"].includes(ext) ? "zip" : "file";
  return { name: f.name, kind, type: ext ?? "File", bytes: f.size };
}

/** A file's 32 px tile (or, with `card`, one of the S stack's 36 x 50 cards): its glyph, or the image's thumbnail. */
function ShelfTile({ f, card, style }: { f: ShelfFile; card?: boolean; style?: CSSProperties }) {
  const I = SHELF_GLYPH[f.kind];
  return (
    <span className={`wf-file ${card ? "is-card" : ""}`} style={f.thumb ? { backgroundImage: `url(${f.thumb})`, ...style } : style} aria-hidden>
      {!f.thumb && <I />}
    </span>
  );
}

/** Three cards, each 10 right and 7 up from the one behind it. The sample keeps Figma's order; otherwise the newest is in front. */
function ShelfStack({ list }: { list: ShelfFile[] }) {
  const cards = list.length === SHELF.length && list.every((f, i) => f === SHELF[i]) ? SHELF_STACK : list.slice(-3);
  return (
    <span className="wf-files" aria-hidden>
      {cards.map((f, i) => (
        <ShelfTile key={`${i}-${f.name}`} f={f} card style={{ left: i * 10, top: (cards.length - 1 - i) * 7 + (3 - cards.length) * 7 }} />
      ))}
    </span>
  );
}

/** The rest of a long list, as one row: "9 more" over its size. */
function ShelfMore({ n, bytes, words }: { n: number; bytes: number; words: string }) {
  return (
    <Row gap={8}>
      <span className="wf-file is-more wf-label" aria-hidden>
        +{n}
      </span>
      <Stack gap={0} grow>
        <Text kind="title" tone="primary" truncate>
          {words}
        </Text>
        <Text kind="caption">{shelfSize(bytes)}</Text>
      </Stack>
    </Row>
  );
}

const pressKey = (e: KeyboardEvent, go: () => void) => {
  if (e.key === " " || e.key === "Enter") {
    e.preventDefault();
    e.stopPropagation();
    go();
  }
};

/**
 * The shelf's list and drop state. Outside the detail view, the sample. Inside it, the
 * widget is a drop target for files: while files are dragged over it shows how many, and
 * a drop adds their names, sizes and types. A drop that misses the widget is held off, so
 * the browser doesn't open the file in place of the page.
 */
function useShelf() {
  const { on } = useDetail();
  const [list, setList] = useDetailState<ShelfFile[]>("file-shelf", SHELF);
  const [over, setOver] = useState(0);
  const mark = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = mark.current?.closest<HTMLElement>(".wf");
    if (!on || !el) return;
    const hasFiles = (e: DragEvent) => !!e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files");
    const onOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      e.dataTransfer!.dropEffect = "copy";
      setOver(Math.max(1, Array.from(e.dataTransfer!.items).filter((i) => i.kind === "file").length));
    };
    const onLeave = (e: DragEvent) => {
      if (!el.contains(e.relatedTarget as Node | null)) setOver(0);
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      setOver(0);
      const add = Array.from(e.dataTransfer!.files, shelfFromDrop);
      if (add.length) setList((l) => [...l, ...add]);
    };
    const guard = (e: DragEvent) => {
      if (!hasFiles(e) || el.contains(e.target as Node | null)) return;
      e.preventDefault();
      if (e.dataTransfer) e.dataTransfer.dropEffect = "none";
    };
    el.addEventListener("dragenter", onOver);
    el.addEventListener("dragover", onOver);
    el.addEventListener("dragleave", onLeave);
    el.addEventListener("drop", onDrop);
    window.addEventListener("dragover", guard);
    window.addEventListener("drop", guard);
    return () => {
      el.removeEventListener("dragenter", onOver);
      el.removeEventListener("dragover", onOver);
      el.removeEventListener("dragleave", onLeave);
      el.removeEventListener("drop", onDrop);
      window.removeEventListener("dragover", guard);
      window.removeEventListener("drop", guard);
    };
  }, [on, setList]);
  return {
    on,
    list,
    over,
    remove: (i: number) => setList((l) => l.filter((_, j) => j !== i)),
    clear: () => setList([]),
    /** A hidden marker in the body, so the hook finds its frame. Only in the detail view. */
    marker: on ? <span ref={mark} hidden /> : null,
  };
}

function ShelfFace({ size }: V) {
  const icon = <KitTrayAdd16 />;
  const { on, list, over, remove, clear, marker } = useShelf();
  const n = list.length;
  const empty = (
    <span className="wf-dropzone">
      <KitTrayAdd20 aria-hidden />
      <Text>Drop files here</Text>
    </span>
  );
  const dropping = (
    <span className="wf-dropzone is-over">
      <span className="wf-droppill wf-label">{shelfCount(over)}</span>
      <Text kind="title" wrap>
        {`Drop to add ${shelfCount(over)}`}
      </Text>
    </span>
  );
  const state = over ? dropping : n === 0 ? empty : null;

  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="File shelf">
        {marker}
        {state ?? (
          <Row gap={16}>
            <ShelfStack list={list} />
            <Stack gap={4}>
              <Hero>{String(n)}</Hero>
              <Text>{n === 1 ? "file" : "files"}</Text>
            </Stack>
          </Row>
        )}
      </WidgetFrame>
    );

  if (size === "M") {
    const shown = n > 4 ? list.slice(0, 3) : list;
    return (
      <WidgetFrame size="M" icon={icon} title="File shelf" chip={n > 0 ? <Chip dot={false}>{shelfCount(n)}</Chip> : undefined}>
        {marker}
        {state ?? (
          <span className="wf-shelf-grid">
            {shown.map((f, i) => (
              <Row key={`${i}-${f.name}`} gap={8}>
                <ShelfTile f={f} />
                <Stack gap={0} grow>
                  <Text kind="title" tone="primary" truncate>
                    {f.name}
                  </Text>
                  <Text kind="caption">{shelfSize(f.bytes)}</Text>
                </Stack>
              </Row>
            ))}
            {n > 4 && <ShelfMore n={n - 3} bytes={shelfBytes(list.slice(3))} words={`${n - 3} more`} />}
          </span>
        )}
      </WidgetFrame>
    );
  }

  const shown = n > 4 ? list.slice(0, 4) : list;
  const clearAll = on ? (
    <span className="wf-btn wf-title wdv-ctl wdv-press" role="button" tabIndex={0} onClick={clear} onKeyDown={(e) => pressKey(e, clear)}>
      Clear all
    </span>
  ) : (
    <Button>Clear all</Button>
  );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="File shelf"
      footer={
        n > 0 ? (
          <Row between grow>
            <Text>{`${shelfSize(shelfBytes(list))} in ${shelfCount(n)}`}</Text>
            {clearAll}
          </Row>
        ) : undefined
      }
    >
      {marker}
      {state ?? (
        <>
          {shown.map((f, i) => (
            <Row key={`${i}-${f.name}`} gap={8} className={on ? "wdv-shelf-row" : ""}>
              <ShelfTile f={f} />
              <Stack gap={0} grow>
                <Text kind="title" tone="primary" truncate>
                  {f.name}
                </Text>
                <Text kind="caption" truncate>
                  {[f.type, shelfSize(f.bytes), f.from].filter(Boolean).join(", ")}
                </Text>
              </Stack>
              {on && (
                <span className="wdv-shelf-x wdv-ctl" role="button" tabIndex={0} aria-label={`Remove ${f.name}`} onClick={() => remove(i)} onKeyDown={(e) => pressKey(e, () => remove(i))}>
                  <KitClose16 aria-hidden />
                </span>
              )}
            </Row>
          ))}
          {n > 4 ? (
            <ShelfMore n={n - 4} bytes={shelfBytes(list.slice(4))} words={`${n - 4} more files`} />
          ) : (
            <span className="wf-dropzone is-row">
              <KitTrayAdd20 aria-hidden />
              <Text>Drop more files here</Text>
            </span>
          )}
        </>
      )}
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const UTILITIES: Record<string, Face> = {
  "Clipboard history": { icon: KitClipboardList16, icon20: KitClipboardList20, View: Clipboard },
  "Screen time": { icon: KitMonitor16, icon20: KitMonitor20, View: ScreenTime },
  "Keep awake": { icon: KitCoffee16, icon20: KitCoffee20, View: KeepAwake },
  Timer: { icon: KitHourglass16, icon20: KitHourglass20, View: Timer },
  Stopwatch: { icon: KitTimer16, icon20: KitTimer20, View: Stopwatch },
  "To-dos": { icon: KitCheckbox16, icon20: KitCheckbox20, View: Todos },
  "Quick note": { icon: KitEdit16, icon20: KitEdit20, View: QuickNote },
  Calculator: { icon: KitCalculator16, icon20: KitCalculator20, View: Calculator },
  "Unit converter": { icon: KitExchange16, icon20: KitExchange20, View: Unit },
  "Disk space": { icon: KitHardDrive16, icon20: KitHardDrive20, View: Disk },
  "Colour picker": { icon: KitEyedropper16, icon20: KitEyedropper20, View: Picker },
  "Battery health": { icon: KitBatteryFull16, icon20: KitBatteryFull20, View: BatteryHealth },
  "Network speed": { icon: KitWifi16, icon20: KitWifi20, View: Network },
  "Headphone battery": { icon: KitHeadphones16, icon20: KitHeadphones20, View: Headphones },
  "Photo frame": { icon: KitImages16, icon20: KitImages20, View: Photo },
  Downloads: { icon: KitDownload16, icon20: KitDownload20, View: Downloads },
  "File shelf": { icon: KitTrayAdd16, icon20: KitTrayAdd20, View: ShelfFace },
  Emoji: { icon: KitFaceSmile16, icon20: KitFaceSmile20, View: EmojiFace },
  "QR code": { icon: KitScan16, icon20: KitScan20, View: QrFace },
};

