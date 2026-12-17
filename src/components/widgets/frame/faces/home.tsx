"use client";

/**
 * Home on the WidgetFrame (round 16). Figma Widgets page, section Home
 * (286:29788), the "X - variants" frames, Size S, M, L in Clear Light and Dark.
 *
 * Spec over Figma: Room temperature M sets each room's reading at the M hero
 * size (Figma 26 in the wells; the spec allows one hero style per size and no
 * other text over 18); stat labels sit right on their values (0, Figma 6).
 * The doorbell picture is drawn here as a small illustration after Figma's.
 * Sample moment: Sat 5 Dec 2026, 21:27.
 */

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitBulb16 } from "@/components/icons/kitset/KitBulb16";
import { KitBulb20 } from "@/components/icons/kitset/KitBulb20";
import { KitCheck16 } from "@/components/icons/kitset/KitCheck16";
import { KitCheckCircle16 } from "@/components/icons/kitset/KitCheckCircle16";
import { KitDoor16 } from "@/components/icons/kitset/KitDoor16";
import { KitDoor20 } from "@/components/icons/kitset/KitDoor20";
import { KitFire16 } from "@/components/icons/kitset/KitFire16";
import { KitHome16 } from "@/components/icons/kitset/KitHome16";
import { KitHome20 } from "@/components/icons/kitset/KitHome20";
import { KitLightning16 } from "@/components/icons/kitset/KitLightning16";
import { KitMicrophone16 } from "@/components/icons/kitset/KitMicrophone16";
import { KitMinus16 } from "@/components/icons/kitset/KitMinus16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitPlay16 } from "@/components/icons/kitset/KitPlay16";
import { KitPlugConnect16 } from "@/components/icons/kitset/KitPlugConnect16";
import { KitPlugConnect20 } from "@/components/icons/kitset/KitPlugConnect20";
import { KitTemperature16 } from "@/components/icons/kitset/KitTemperature16";
import { KitTemperature20 } from "@/components/icons/kitset/KitTemperature20";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import { useId, type ReactNode } from "react";
import { Area, Button, Chip, IconButton, Meter, Ring, Toggle, Well } from "../parts";
import { Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";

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

function TwoButtons({ a, b, accent }: { a: [ReactNode, string]; b: [ReactNode, string]; accent?: boolean }) {
  return (
    <Row gap={8} grow>
      <Grow>
        <Button full accent={accent} icon={a[0]}>
          {a[1]}
        </Button>
      </Grow>
      <Grow>
        <Button full icon={b[0]}>
          {b[1]}
        </Button>
      </Grow>
    </Row>
  );
}

const accentIcon = (I: typeof KitBulb16) => <I className="wf-check" style={{ color: "var(--wf-accent-text)" }} />;

/* ---------- Lights (287:29858) ---------- */

const LIGHTS: [string, number][] = [
  ["Living room", 0.6],
  ["Kitchen", 1],
  ["Desk lamp", 0.8],
  ["Bedroom", 0],
  ["Hallway", 0],
  ["Porch", 0],
];

function Lights({ size }: V) {
  const icon = <KitBulb16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Lights" footer={<Text tone="primary">Living room at 60%</Text>}>
        <Hero unit="of 6 on">3</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Lights" chip={<Chip>3 of 6 on</Chip>}>
        <Row gap={8} align="stretch">
          {LIGHTS.slice(0, 3).map(([n, p]) => (
            <Well key={n} pad={8} padY={12} gap={8} grow strong>
              {accentIcon(KitBulb16)}
              <Stack gap={0}>
                <Text kind="title" tone="primary">
                  {n}
                </Text>
                <Text kind="caption" tone="primary">
                  {Math.round(p * 100)}%
                </Text>
              </Stack>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Lights, 3 of 6 on"
      chip={<Button icon={<KitBulb16 />}>All off</Button>}
      gap={8}
      footer={
        <Row gap={4}>
          <KitHome16 className="wf-check" />
          <Text kind="caption" tone="primary">
            Evening scene since 19:30
          </Text>
        </Row>
      }
    >
      {LIGHTS.map(([n, p]) => (
        <Row key={n} between>
          <Stack gap={4} style={{ width: 200 }}>
            <Text kind="title" tone={p ? "primary" : "secondary"}>
              {n}
            </Text>
            <Meter p={p} h={4} />
          </Stack>
          <Toggle on={p > 0} />
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Thermostat (287:30044) ---------- */

function Thermostat({ size }: V) {
  const icon = <KitTemperature16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Thermostat" footer={<Chip tone="error" icon={<KitFire16 />}>Heating to 68°</Chip>}>
        <Hero>67°</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Thermostat">
        <Row gap={16}>
          <Ring p={0.7} d={88} stroke={8}>
            <RingValue>67°</RingValue>
            <Text kind="caption" tone="primary">
              inside
            </Text>
          </Ring>
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                Heating to 68°
              </Text>
              <Text tone="primary">Eco 64° at 23:30</Text>
            </Stack>
            <Row gap={8}>
              <IconButton>
                <KitMinus16 />
              </IconButton>
              <IconButton>
                <KitAdd16 />
              </IconButton>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Thermostat"
      chip={<Chip tone="error" icon={<KitFire16 />}>Heating</Chip>}
      footer={<TwoButtons a={[<KitMinus16 key="a" />, "Cooler"]} b={[<KitAdd16 key="b" />, "Warmer"]} />}
    >
      <Row gap={24}>
        <Ring p={0.7} d={120} stroke={10}>
          <RingValue>67°</RingValue>
          <Text kind="caption" tone="primary">
            set to 68°
          </Text>
        </Ring>
        <Stats
          rows={[
            ["Outside", "64°"],
            ["Humidity", "41%"],
            ["Next", "Eco 64° at 23:30"],
          ]}
        />
      </Row>
      <Row gap={4}>
        <KitFire16 className="wf-check" />
        <Text tone="primary">Heating ran 2h 10m today</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Doorbell (287:30196) ---------- */

/** The front door, drawn after Figma's picture: a wall, a teal door, a lamp, a plant and the step. */
function DoorArt({ grow, square }: { grow?: boolean; square?: boolean }) {
  const glow = `wf-door-${useId().replace(/:/g, "")}`;
  return (
    <span className={`wf-thumb ${grow ? "wf-grow" : ""}`} style={{ ...(square ? { height: "100%", aspectRatio: "1" } : { width: "100%" }), borderRadius: 12, background: "#EFE8DC" }} aria-hidden>
      <svg width="100%" height="100%" viewBox="0 0 120 80" preserveAspectRatio="xMidYMax slice">
        <defs>
          <radialGradient id={glow} cx="0.5" cy="0.5" r="0.5">
            <stop offset="0" stopColor="#F2C46D" stopOpacity="0.7" />
            <stop offset="1" stopColor="#F2C46D" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g stroke="#E2D8C8" strokeWidth="0.6">
          {[14, 26, 38, 50, 62].map((y) => (
            <line key={y} x1="0" x2="120" y1={y} y2={y} />
          ))}
        </g>
        <circle cx="76" cy="26" r="14" fill={`url(#${glow})`} />
        <rect x="47" y="14" width="26" height="54" rx="3" fill="#F4EFE6" />
        <rect x="50" y="17" width="20" height="51" rx="2" fill="#2F6B73" />
        <rect x="53" y="22" width="14" height="18" rx="1" fill="#285E66" />
        <rect x="53" y="44" width="14" height="18" rx="1" fill="#285E66" />
        <circle cx="66" cy="44" r="1.2" fill="#E3B65C" />
        <rect x="75" y="20" width="3" height="7" rx="1" fill="#3A3F45" />
        <rect x="40" y="68" width="40" height="5" fill="#B4A899" />
        <rect x="0" y="73" width="120" height="7" fill="#9E9384" />
        <circle cx="30" cy="62" r="5" fill="#6E8F5E" />
        <rect x="27" y="64" width="6" height="9" rx="1" fill="#B0643E" />
      </svg>
    </span>
  );
}

function Doorbell({ size }: V) {
  const icon = <KitDoor16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Doorbell" footer={<Text tone="primary">Last ring 19:42</Text>}>
        <DoorArt grow />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Front door">
        <Row gap={12} align="stretch" grow>
          <DoorArt square />
          <Stack gap={8} align="start" grow>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                Last ring 19:42
              </Text>
              <Text tone="primary">Motion at 20:58</Text>
            </Stack>
            <Chip tone="success">Camera on</Chip>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Front door"
      chip={<Chip tone="success">Live</Chip>}
      footer={<TwoButtons accent a={[<KitMicrophone16 key="a" />, "Talk"]} b={[<KitVideo16 key="b" />, "Open camera"]} />}
    >
      <DoorArt grow />
      <Text tone="primary">Last ring 19:42, motion 20:58</Text>
    </WidgetFrame>
  );
}

/* ---------- Room temperature (287:30369) ---------- */

const DAY_TEMP = [0.3, 0.2, 0.12, 0.3, 0.55, 0.7, 0.76, 0.82, 0.76, 0.7, 0.76, 0.76];

function RoomTemperature({ size }: V) {
  const icon = <KitHome16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Office" footer={<Text tone="primary">Humidity 41%</Text>}>
        <Hero>69°</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Rooms" chip={<Chip icon={<KitTemperature16 />}>3 sensors</Chip>}>
        <Row gap={8} align="stretch">
          {[
            ["Office", "69°", "41% humidity"],
            ["Living room", "68°", "44% humidity"],
            ["Bedroom", "66°", "47% humidity"],
          ].map(([k, v, h]) => (
            <Well key={k} pad={8} padY={12} gap={4} grow strong>
              <Text tone="primary">{k}</Text>
              <Hero>{v}</Hero>
              <Text kind="caption" tone="primary">
                {h}
              </Text>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Office"
      chip={<Chip icon={<KitCalendar16 />}>Today</Chip>}
      footer={
        <Stack gap={4} grow>
          {[
            ["Living room", "68°, 44%"],
            ["Bedroom", "66°, 47%"],
          ].map(([k, v]) => (
            <Row key={k} between>
              <Text tone="primary">{k}</Text>
              <Text tone="primary">{v}</Text>
            </Row>
          ))}
        </Stack>
      }
    >
      <Hero unit="humidity 41%">69°</Hero>
      <Stack gap={4}>
        <Area pts={DAY_TEMP} h={64} />
        <Row between>
          <Text kind="caption" tone="primary">
            06:00
          </Text>
          <Text kind="caption" tone="primary">
            14:00
          </Text>
          <Text kind="caption" tone="primary">
            21:00
          </Text>
        </Row>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Plugs (287:30568) ---------- */

const PLUGS: [string, string, boolean][] = [
  ["Desk setup", "77 W", true],
  ["Speaker", "9 W", true],
  ["Space heater", "Off", false],
  ["Kettle", "Off", false],
];

function Plugs({ size }: V) {
  const icon = <KitPlugConnect16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Plugs" footer={<Text tone="primary">2 of 4 on</Text>}>
        <Hero unit="W">86</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Plugs, 86 W now" chip={<Chip>2 of 4 on</Chip>}>
        {PLUGS.slice(0, 3).map(([n, w, on]) => (
          <Row key={n} gap={8}>
            <Text kind="title" tone={on ? "primary" : "secondary"}>
              {n}
            </Text>
            <Grow>
              <Text tone="primary">{w}</Text>
            </Grow>
            <Toggle on={on} />
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Plugs" chip={<Chip icon={<KitLightning16 />}>1.2 kWh today</Chip>} footer={<Text kind="caption" tone="primary">Desk setup used the most today, 0.9 kWh</Text>}>
      <Hero unit="W now">86</Hero>
      <Stack gap={12}>
        {PLUGS.map(([n, w, on]) => (
          <Row key={n} gap={8}>
            <Stack gap={0} grow>
              <Text kind="title" tone={on ? "primary" : "secondary"}>
                {n}
              </Text>
              <Text kind="caption" tone="primary">
                {w}
              </Text>
            </Stack>
            <Toggle on={on} />
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Scenes at home (287:30752) ---------- */

const SCENES: [string, string][] = [
  ["Evening", "Lights warm, 60%"],
  ["Movie night", "Lights 10%, heater on"],
  ["Good night", "At 23:30, all off"],
  ["Away", "Plugs off, eco 60°"],
];
const ON = { background: "var(--wf-soft)" };

function ScenesAtHome({ size }: V) {
  const icon = <KitHome16 />;
  const chip = <Chip tone="accent">Evening</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Home scene"
        footer={
          <Text tone="primary" wrap>
            Since 19:30. Good night at 23:30
          </Text>
        }
      >
        <Small>Evening</Small>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Scenes at home"
        chip={chip}
        footer={
          <Row gap={4}>
            <KitMoon16 className="wf-check" />
            <Text tone="primary">Good night runs at 23:30</Text>
          </Row>
        }
      >
        <Row gap={8} align="stretch">
          {SCENES.slice(0, 3).map(([n], i) => (
            <Well key={n} pad={8} padY={12} gap={8} grow strong style={i === 0 ? ON : undefined}>
              {i === 0 ? accentIcon(KitCheckCircle16) : <KitPlay16 className="wf-check" />}
              <Text kind="title" tone="primary">
                {n}
              </Text>
            </Well>
          ))}
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Scenes at home" chip={chip}>
      {SCENES.map(([n, d], i) => (
        <Well key={n} row pad={12} padY={8} gap={8} strong style={i === 0 ? ON : undefined}>
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption" tone="primary">
              {d}
            </Text>
          </Stack>
          {i === 0 ? (
            <Chip tone="accent" icon={<KitCheck16 />}>
              On
            </Chip>
          ) : (
            <IconButton>
              <KitPlay16 />
            </IconButton>
          )}
        </Well>
      ))}
    </WidgetFrame>
  );
}

export const HOME: Record<string, Face> = {
  Lights: { icon: KitBulb16, icon20: KitBulb20, View: Lights },
  Thermostat: { icon: KitTemperature16, icon20: KitTemperature20, View: Thermostat },
  Doorbell: { icon: KitDoor16, icon20: KitDoor20, View: Doorbell },
  "Room temperature": { icon: KitHome16, icon20: KitHome20, View: RoomTemperature },
  Plugs: { icon: KitPlugConnect16, icon20: KitPlugConnect20, View: Plugs },
  "Scenes at home": { icon: KitHome16, icon20: KitHome20, View: ScenesAtHome },
};
