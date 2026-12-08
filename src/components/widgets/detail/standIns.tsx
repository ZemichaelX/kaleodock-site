"use client";

/**
 * Stand-in faces on the WidgetFrame for the three board widgets whose own faces
 * have not been migrated yet: Volume (Figma 192:1668), Now playing (62:1548) and
 * Battery (64:1849), Clear Light S, M and L. They exist so the detail view's
 * interactions (volume drags, play and pause, battery slosh) work today.
 *
 * WidgetFace uses one only while ../frame/faces has no face of that name, so a
 * migrated face replaces it with no merge: delete the entry here when it lands.
 * A migrated face keeps the interactions by using the same parts: Slider (with
 * `bind` and useBound for the number), Progress with the accent IconButton, and
 * Liquid.
 *
 * Where Figma's variant has no header (Now playing S, M and L), the frame keeps one,
 * as the Calculator does. App marks Figma draws for Chrome, Discord and Steam are
 * Fluent glyphs here (no licensed marks in the repo). Sample data only.
 */

import {
  Battery1016Regular,
  Chat16Regular,
  Flash16Regular,
  Games16Regular,
  Globe16Regular,
  Headphones16Regular,
  MusicNote216Regular,
  Next16Filled,
  Pause20Filled,
  Previous16Filled,
  Speaker216Regular,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { Area, Chip, IconButton, Liquid, Progress, Slider, Thumb, Toggle, useBound, Well } from "../frame/parts";
import { Grow, Hero, Row, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../frame/WidgetFrame";

type V = { size: WidgetSize };

const pc = (v: number) => `${Math.round(v * 100)}%`;

/** The Spotify mark, 16 px, from /public/logos (an integration label; the page says not affiliated). */
function SpotifyMark() {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/logos/spotify.svg" alt="" width={16} height={16} className="wf-logo" />;
}

/* ---------- Volume (192:1668) ---------- */

const APPS: [string, ReactNode, number][] = [
  ["Spotify", <SpotifyMark key="s" />, 0.8],
  ["Chrome", <Globe16Regular key="c" className="wf-check" />, 0.45],
  ["Discord", <Chat16Regular key="d" className="wf-check" />, 0.7],
  ["System sounds", <Speaker216Regular key="y" className="wf-check" />, 0.3],
  ["Steam", <Games16Regular key="t" className="wf-check" />, 0.5],
];

function AppRow({ name, icon, p }: { name: string; icon: ReactNode; p: number }) {
  const key = `app:${name}`;
  const v = useBound(key, p);
  return (
    <Well row pad={12} padY={8} gap={8}>
      <span className="wf-box" style={{ width: 16, alignItems: "center" }}>
        {icon}
      </span>
      <span style={{ width: 92 }}>
        <Text kind="body" tone="primary" truncate>
          {name}
        </Text>
      </span>
      <Grow>
        <Slider p={p} bind={key} label={`${name} volume`} />
      </Grow>
      <span style={{ width: 32, textAlign: "right" }}>
        <Text kind="caption" tone="primary">
          {pc(v)}
        </Text>
      </span>
    </Well>
  );
}

function Volume({ size }: V) {
  const v = useBound("master", 0.64);
  const icon = <Speaker216Regular />;
  const slider = <Slider p={0.64} bind="master" label="Volume" />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Volume"
        footer={
          <Stack gap={8} grow>
            {slider}
            <Text>Aura Buds Pro</Text>
          </Stack>
        }
      >
        <Hero>{pc(v)}</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Volume"
        chip={<Text>Aura Buds Pro</Text>}
        footer={
          <Row gap={12} grow>
            <IconButton>
              <Speaker216Regular />
            </IconButton>
            <Grow>{slider}</Grow>
          </Row>
        }
      >
        <Hero>{pc(v)}</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Volume mixer" chip={<Chip icon={<Headphones16Regular />}>Aura Buds Pro</Chip>}>
      <Row gap={16}>
        <Hero>{pc(v)}</Hero>
        <Grow>{slider}</Grow>
      </Row>
      <Stack gap={4}>
        {APPS.map(([n, i, p]) => (
          <AppRow key={n} name={n} icon={i} p={p} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Now playing (62:1548) ---------- */

const ART = "/painted/hero/low-tide-study.webp";

function Transport() {
  return (
    <Row gap={8} style={{ justifyContent: "center" }}>
      <IconButton>
        <Previous16Filled />
      </IconButton>
      <IconButton size={40} accent>
        <Pause20Filled />
      </IconButton>
      <IconButton>
        <Next16Filled />
      </IconButton>
    </Row>
  );
}

function NowPlaying({ size }: V) {
  const icon = <MusicNote216Regular />;
  const bar = <Progress p={71 / 214} label="Low Tide Study, progress" />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Now playing"
        footer={
          <Stack gap={4} grow>
            <Text kind="title" tone="primary" truncate>
              Low Tide Study
            </Text>
            {bar}
          </Stack>
        }
      >
        <Row between align="start">
          <Thumb src={ART} w={56} h={56} radius={8} />
          <IconButton accent>
            <Pause20Filled />
          </IconButton>
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Now playing" chip={<SpotifyMark />}>
        <Row gap={16} align="start">
          <Thumb src={ART} w={88} h={88} radius={12} />
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Small>Low Tide Study</Small>
              <Text>Mara Ilse</Text>
            </Stack>
            <Row gap={8}>
              <Text kind="caption">1:11</Text>
              <Grow>{bar}</Grow>
              <Text kind="caption">3:34</Text>
            </Row>
            <Transport />
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Now playing" chip={<SpotifyMark />}>
      <Row gap={16} align="end">
        <Thumb src={ART} w={120} h={120} radius={12} />
        <Stack gap={4}>
          <Small>Low Tide Study</Small>
          <Text>Mara Ilse</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        {bar}
        <Row between>
          <Text kind="caption">1:11</Text>
          <Text kind="caption">3:34</Text>
        </Row>
      </Stack>
      <Row between>
        <Transport />
        <Well row pad={8} gap={8} radius={12}>
          <Thumb src="/painted/abstract/02-thumb.webp" w={32} h={32} radius={8} />
          <Stack gap={0}>
            <Text kind="caption">Up next</Text>
            <Text kind="label" tone="primary">
              Overpass
            </Text>
          </Stack>
        </Well>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Battery (64:1849) ---------- */

function Battery({ size }: V) {
  const icon = <Flash16Regular />;
  const chip = <Chip icon={<Battery1016Regular />}>On battery</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Battery">
        <Row gap={8} grow align="stretch">
          <Stack gap={4} justify="center" grow>
            <Hero>82%</Hero>
            <Text kind="label" tone="primary">
              5h 10m left
            </Text>
          </Stack>
          <Liquid level={0.82} w={36} h={104} />
        </Row>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Battery" chip={chip}>
        <Row gap={16} grow align="stretch">
          <Stack gap={8} justify="center" grow>
            <Hero>82%</Hero>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                5h 10m left
              </Text>
              <Text>Balanced</Text>
            </Stack>
          </Stack>
          <Liquid level={0.82} w={112} h={104} />
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Battery" chip={chip}>
      <Row between align="start">
        <Hero>82%</Hero>
        <Stack gap={4} align="end">
          <Text kind="title" tone="primary">
            4h 10m left
          </Text>
          <Text>Unplugged at 17:05</Text>
        </Stack>
      </Row>
      <Stack gap={4}>
        <Area pts={[0.42, 0.34, 0.27, 0.22, 0.2, 0.32, 0.55, 0.8, 0.9, 0.9, 0.86, 0.8, 0.76, 0.72, 0.7]} h={72} />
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
          <Toggle on={false} label="Battery saver" />
        </Row>
        <Row between>
          <Text>Health</Text>
          <Text tone="primary">91%, 214 cycles</Text>
        </Row>
      </Well>
    </WidgetFrame>
  );
}

/** Stand-ins by catalogue name, until ../frame/faces has a face of the same name. */
export const STAND_INS: Record<string, Face> = {
  Volume: { icon: Speaker216Regular, View: Volume },
  "Now playing": { icon: MusicNote216Regular, View: NowPlaying },
  Battery: { icon: Flash16Regular, View: Battery },
};
