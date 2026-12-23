"use client";

/**
 * Streaming on the WidgetFrame (round 16, faces B). Figma Widgets page, section
 * Streaming (245:18453), "X - variants" frames, Size S, M, L in Clear Light and
 * Dark. Twitch and YouTube are integration labels (BrandLogo, public/logos).
 * Where a Figma variant breaks the strict spec, the spec wins and the face keeps
 * Figma's content; each case is noted at the face.
 */

import { KitAdd16 } from "@/components/icons/kitset/KitAdd16";
import { KitAlertTriangle16 } from "@/components/icons/kitset/KitAlertTriangle16";
import { KitAlertTriangle20 } from "@/components/icons/kitset/KitAlertTriangle20";
import { KitArrowUp16 } from "@/components/icons/kitset/KitArrowUp16";
import { KitBroadcast16 } from "@/components/icons/kitset/KitBroadcast16";
import { KitBroadcast20 } from "@/components/icons/kitset/KitBroadcast20";
import { KitPlugConnect16 } from "@/components/icons/kitset/KitPlugConnect16";
import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitCalendar20 } from "@/components/icons/kitset/KitCalendar20";
import { KitChats16 } from "@/components/icons/kitset/KitChats16";
import { KitClose16 } from "@/components/icons/kitset/KitClose16";
import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { KitEye16 } from "@/components/icons/kitset/KitEye16";
import { KitEye20 } from "@/components/icons/kitset/KitEye20";
import { KitHistory16 } from "@/components/icons/kitset/KitHistory16";
import { KitKeyboard16 } from "@/components/icons/kitset/KitKeyboard16";
import { KitMicrophone16 } from "@/components/icons/kitset/KitMicrophone16";
import { KitMicrophone20 } from "@/components/icons/kitset/KitMicrophone20";
import { KitPause16 } from "@/components/icons/kitset/KitPause16";
import { KitRecord16 } from "@/components/icons/kitset/KitRecord16";
import { KitRecord20 } from "@/components/icons/kitset/KitRecord20";
import { KitTarget16 } from "@/components/icons/kitset/KitTarget16";
import { KitTarget20 } from "@/components/icons/kitset/KitTarget20";
import { KitTrendUp16 } from "@/components/icons/kitset/KitTrendUp16";
import { KitUpload16 } from "@/components/icons/kitset/KitUpload16";
import { KitUpload20 } from "@/components/icons/kitset/KitUpload20";
import { KitVideo16 } from "@/components/icons/kitset/KitVideo16";
import { KitVideo20 } from "@/components/icons/kitset/KitVideo20";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { Area, Avatar, Bars, Button, Chip, Dot, IconButton, KeyCap, Meter, Ring, Toggle, Well } from "../parts";
import { Grow, Hero, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize } from "../WidgetFrame";
import { useFaceState } from "../faceState";
import { TwitchIcon } from "./kit-b";

type V = { size: WidgetSize };

const VIEWERS = [0.2, 0.3, 0.36, 0.46, 0.56, 0.7, 0.86, 0.74, 0.7, 0.76, 0.78];
const BITRATE = [0.62, 0.55, 0.86, 0.4, 0.46, 0.66, 0.2, 0.5, 0.44, 0.7, 0.58, 0.5];
/** Live timer L: the bitrate so far, 20 samples (sample data). */
const LIVE_BITRATE = [0.58, 0.62, 0.6, 0.66, 0.64, 0.7, 0.68, 0.52, 0.61, 0.66, 0.63, 0.69, 0.72, 0.67, 0.64, 0.7, 0.66, 0.62, 0.68, 0.65];

/**
 * Stat wells in a row: a label over a Display/S 18 figure (Figma: 98 x 52, 12 px
 * side padding). Side padding 8 here, so "5.8 Mbps" and "1080p 60" fit a third of
 * the 312 px body without being cut.
 */
/**
 * Three stats in wells, equal shares. A well never gets narrower than its text
 * (min-width: max-content), so a longer value ("5.8 Mbps") takes a little share from
 * its neighbours where text renders wider instead of being cut (round 16, text slack).
 */
function Stats({ items, grow }: { items: [string, string][]; grow?: boolean }) {
  return (
    <Row gap={8} align={grow ? "stretch" : "center"} grow={grow}>
      {items.map(([k, v]) => (
        <Well key={k} pad={8} padY={12} gap={4} grow style={{ minWidth: "max-content" }}>
          <Text>{k}</Text>
          <Small>{v}</Small>
        </Well>
      ))}
    </Row>
  );
}

function Between({ a, b }: { a: string; b: string }) {
  return (
    <Row between grow>
      <Text>{a}</Text>
      <Text>{b}</Text>
    </Row>
  );
}

const LIVE = <Chip tone="error">Live</Chip>;

/* ---------- Live timer (251:20099) ---------- */
// 2026-12-22 (owner): the Live timer reads OBS, not Twitch. No Twitch mark or label in any size:
// the header is "Live timer" with the broadcast icon, the line under the timer is OBS's scene
// name, and L's tiles are OBS readings (FPS, Bitrate, Dropped). Twitch's viewer data is coming soon.

const OBS_SCENE = "Scene: Gameplay";

function LiveTimer({ size }: V) {
  const icon = <KitBroadcast16 />;
  // Read before any return (a hook's place may not depend on the size): the State switch below.
  const state = useFaceState("live");
  if (size === "S")
    return (
      // S: "Live timer" and the Live chip don't fit one header line at S; the footer says it's live.
      <WidgetFrame size="S" icon={icon} title="Live timer" footer={<Text>Live since 20:03</Text>}>
        <Hero>1:24:08</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Live timer" chip={LIVE} footer={<Between a={OBS_SCENE} b="Since 20:03" />}>
        <Hero>1:24:08</Hero>
      </WidgetFrame>
    );
  // L Set up (design-handoff round 51, 1060:57123): the 40 px broadcast tile above "Set up OBS",
  // cloned from GitHub's setup tile; the button takes the desk's accent. Shown by the detail
  // view's State switch (../faceState.tsx).
  if (state === "setup")
    return (
      <WidgetFrame
        size="L"
        icon={icon}
        title="Live timer"
        footer={
          <Button accent icon={<KitPlugConnect16 />}>
            Set up OBS
          </Button>
        }
      >
        <Stack gap={12} justify="center" grow>
          <Well pad={8} radius={12} center className="self-start" style={{ width: 40, height: 40 }}>
            <KitBroadcast20 className="wf-check" style={{ width: 20, height: 20 }} />
          </Well>
          <Stack gap={8}>
            <Text kind="title" tone="primary">
              Set up OBS
            </Text>
            <Text kind="body" tone="primary" wrap>
              In OBS, open Tools, then WebSocket Server Settings. Turn it on and paste the password here.
            </Text>
          </Stack>
        </Stack>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Live timer" chip={LIVE} footer={<Button full icon={<KitClose16 />}>End stream</Button>}>
      <Stack gap={8}>
        <Hero>1:24:08</Hero>
        <Text>{OBS_SCENE}</Text>
      </Stack>
      <Stats
        items={[
          ["FPS", "60"],
          ["Bitrate", "5.8 Mbps"],
          ["Dropped", "0.01%"],
        ]}
      />
      {/* 2026-12-22 (owner): the bitrate over the stream so far, 20 samples, in the Bitrate widget's chart colour. */}
      <Area pts={LIVE_BITRATE} />
      <Row gap={4}>
        <KitHistory16 className="wf-check" />
        <Text kind="caption">Started 20:03. Longest stream 3h 12m</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- Viewer count (251:20567) ---------- */

function ViewerCount({ size }: V) {
  const icon = <KitEye16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Viewers"
        footer={
          <Row gap={4}>
            <KitArrowUp16 className="wf-check" style={{ color: "var(--wf-up)" }} />
            <Text tone="up">186 in 10 min</Text>
          </Row>
        }
      >
        <Hero>1,204</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Viewers" chip={<Text>Peak 1,262</Text>} footer={<Between a="This stream" b="186 in 10 min" />}>
        <Row gap={16}>
          <Hero>1,204</Hero>
          <Grow>
            <Area pts={VIEWERS} h={48} />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Viewers, this stream"
      chip={<Chip tone="up">186 in 10 min</Chip>}
      footer={
        <Row gap={4}>
          <KitTrendUp16 className="wf-check" />
          <Text kind="caption">Peak 1,262 at 21:05</Text>
        </Row>
      }
    >
      <Hero unit="watching">1,204</Hero>
      <Area pts={VIEWERS} h={72} />
      <Stack gap={8}>
        {(
          [
            // Round 42 (Figma 251:20182): Twitch only.
            ["Twitch", "1,204"],
          ] as const
        ).map(([b, v]) => (
          <Row key={b} between>
            <Row gap={8}>
              <BrandLogo brand={b} className="h-4 w-4" />
              <Text tone="primary">{b}</Text>
            </Row>
            <Text>{v}</Text>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Bitrate (251:21055) ---------- */

function Bitrate({ size }: V) {
  const icon = <KitUpload16 />;
  const chip = <Chip tone="success">Stable</Chip>;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Bitrate"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.97} />
            <Text>Target 6.0</Text>
          </Stack>
        }
      >
        <Hero unit="Mbps">5.8</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Bitrate" chip={chip} footer={<Between a="Target 6,000 kbps" b="Upload 48 Mbps" />}>
        <Row gap={16}>
          <Hero unit="kbps">5,820</Hero>
          <Grow>
            <Area pts={BITRATE} h={40} />
          </Grow>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Bitrate, last 10 minutes" chip={chip}>
      <Hero unit="kbps">5,820</Hero>
      <Area pts={BITRATE} h={72} />
      <Stats
        items={[
          ["Target", "6,000"],
          ["Encoder", "NVENC"],
          ["Output", "1080p 60"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Dropped frames (251:21775) ---------- */

const DROPS = [3, 3, 8, 3, 3, 3, 26, 3, 3, 3, 3, 3, 56, 14, 3, 3, 3, 3, 3, 3, 8, 3, 3, 3, 3, 3, 3, 3, 3, 3];

function DroppedFrames({ size }: V) {
  const icon = <KitAlertTriangle16 />;
  const chip = <Chip tone="success">Healthy</Chip>;
  const stats = (
    <Stats
      items={[
        ["Network", "38"],
        ["Encoder", "0"],
        ["Render", "0"],
      ]}
    />
  );
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Dropped" footer={<Text>38 of 302,880 frames</Text>}>
        <Hero unit="%">0.01</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Dropped frames"
        chip={chip}
        footer={
          <Row gap={4}>
            <KitBroadcast16 className="wf-check" />
            <Text kind="caption">0.01% dropped at 5,820 kbps</Text>
          </Row>
        }
      >
        {stats}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Dropped frames" chip={chip}>
      <Stack gap={4}>
        <Hero unit="%">0.01</Hero>
        <Text>38 of 302,880 frames this stream</Text>
      </Stack>
      <Stack gap={4}>
        <Text>Drops per minute, last 30</Text>
        <Bars v={DROPS.map((x) => x / 56)} h={56} hi={null} radius={2} tones={(i) => (i === 12 ? "var(--wf-warn)" : undefined)} />
      </Stack>
      {stats}
    </WidgetFrame>
  );
}

/* ---------- Mic level (251:24550) ---------- */
// Figma draws the level as 6 px segments; at these widths they read as one bar, so the
// face uses the frame's 12 px meter.

function Level({ k, v, p }: { k: string; v?: string; p: number }) {
  return (
    <Stack gap={4}>
      {v ? (
        <Row between>
          <Text tone="primary">{k}</Text>
          <Text>{v}</Text>
        </Row>
      ) : (
        <Text>{k}</Text>
      )}
      <Meter p={p} h={12} />
    </Stack>
  );
}

function MicLevel({ size }: V) {
  const icon = <KitMicrophone16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Mic" footer={<Grow><Meter p={0.66} h={12} /></Grow>}>
        <Hero unit="dB">-12</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Studio mic" chip={<Toggle />}>
        <Level k="Mic" p={0.62} />
        <Level k="Desktop audio" p={0.46} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Audio mixer" chip={<Chip tone="success">No clipping</Chip>} footer={<Grow><Level k="Music" v="-28 dB" p={0.28} /></Grow>}>
      <Hero unit="dB">-12</Hero>
      <Level k="Studio mic" v="-12 dB" p={0.66} />
      <Level k="Desktop audio" v="-20 dB" p={0.46} />
    </WidgetFrame>
  );
}

/* ---------- Stream schedule (251:25078) ---------- */
// M: "Next 7 days" joins the title so the two streams keep Figma's 8 between them.
// L: Figma's Edit button in the header is an icon button on the frame.

const STREAMS: [string, string, string][] = [
  ["Sun 6 Dec", "Sunday chill stream", "18:00"],
  ["Tue 8 Dec", "Building a synth, live", "20:00"],
  ["Thu 10 Dec", "Skyward Drift, part 2", "20:00"],
];

function StreamRow({ day, name, at }: { day: string; name: string; at: string }) {
  return (
    <Row gap={12}>
      <span style={{ width: 72, flexShrink: 0 }}>
        <Text tone="accent">{day}</Text>
      </span>
      <Stack gap={0}>
        <Text kind="title" tone="primary">
          {name}
        </Text>
        <Text kind="caption">{at}</Text>
      </Stack>
    </Row>
  );
}

function StreamSchedule({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={<KitCalendar16 />}
        title="Next stream"
        footer={
          <Row gap={4}>
            <KitCalendar16 className="wf-check" />
            <Text kind="caption">In 20h 33m</Text>
          </Row>
        }
      >
        <Stack gap={8}>
          <Hero unit="18:00">Sun</Hero>
          <Text>Sunday chill stream</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitCalendar16 />} title="Schedule, next 7 days" footer={<Text>Then Thu 10 Dec, Skyward Drift, part 2</Text>}>
        {STREAMS.slice(0, 2).map(([d, n, a]) => (
          <StreamRow key={d} day={d} name={n} at={a} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<TwitchIcon />}
      title="Stream schedule"
      chip={
        <IconButton>
          <KitEdit16 />
        </IconButton>
      }
      footer={
        <Row gap={4}>
          <KitCalendar16 className="wf-check" />
          <Text kind="caption">3 streams in the next 7 days</Text>
        </Row>
      }
    >
      <Well row pad={12} padY={8} gap={8}>
        {LIVE}
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Skyward Drift, first run
          </Text>
          <Text kind="caption">Today 20:03, live now</Text>
        </Stack>
      </Well>
      <Stack gap={12}>
        {STREAMS.map(([d, n, a]) => (
          <StreamRow key={d} day={d} name={n} at={a} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Recording (251:25543) ---------- */

function Recording({ size }: V) {
  const icon = <KitRecord16 />;
  const chip = <Chip tone="error">Rec</Chip>;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Recording" chip={<Dot d={8} tone="down" />} footer={<Text>9.6 GB so far</Text>}>
        <Hero>1:18:52</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Recording" chip={chip} footer={<Between a="9.6 GB, 1080p 60" b="212 GB free" />}>
        <Hero>1:18:52</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Recording"
      chip={chip}
      footer={
        <Row gap={8} grow>
          <Grow>
            <Button full icon={<KitPause16 />}>
              Pause
            </Button>
          </Grow>
          <Grow>
            <Button accent full icon={<KitRecord16 />}>
              Stop
            </Button>
          </Grow>
        </Row>
      }
    >
      <Hero>1:18:52</Hero>
      <Stack gap={4}>
        <Text>Disk C, 212 GB free, about 22h left</Text>
        <Meter p={0.79} />
      </Stack>
      <Stats
        items={[
          ["Size", "9.6 GB"],
          ["Format", "MKV"],
          ["Video", "1080p 60"],
        ]}
      />
    </WidgetFrame>
  );
}

/* ---------- Chat (251:25726) ---------- */

const CHAT: [string, string, string][] = [
  ["SC", "Sarah Chen", "that jump was clean"],
  ["DP", "Daniel Park", "what settings for the glass?"],
  ["AM", "Alex Morgan", "first time here, love the setup"],
  ["NO", "Noor Okafor", "gg"],
  ["NO", "Noor Okafor", "first time catching this live"],
];

function Chat({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitChats16 />} title="Chat" footer={<Text wrap>Daniel Park: what settings for the glass?</Text>}>
        <Hero unit="/min">42</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<TwitchIcon />} title="Chat" chip={<Text>42 a minute</Text>}>
        {CHAT.slice(0, 3).map(([i, n, m]) => (
          <Row key={i} gap={8}>
            <Avatar i={i} d={20} />
            <Row gap={4} grow>
              <Text tone="accent">{n}</Text>
              <Text tone="primary" truncate>
                {m}
              </Text>
            </Row>
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<TwitchIcon />}
      title="Chat"
      chip={
        <Chip dot={false} icon={<KitChats16 />}>
          42 a minute
        </Chip>
      }
      footer={
        <Well row pad={12} padY={8} gap={8} grow>
          <Text>Send a message</Text>
        </Well>
      }
    >
      {CHAT.map(([i, n, m], k) => (
        <Row key={k} gap={8} align="start">
          <Avatar i={i} d={20} />
          <Stack gap={0}>
            <Text tone="accent">{n}</Text>
            <Text tone="primary">{m}</Text>
          </Stack>
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Scene switcher (251:25855) ---------- */

const SCENES = ["Starting soon", "Gameplay", "Just chatting", "Be right back"];

function SceneSwitcher({ size }: V) {
  const icon = <KitVideo16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Scene"
        footer={
          <Row gap={4}>
            <KeyCap>F2</KeyCap>
            <Text kind="caption">next scene</Text>
          </Row>
        }
      >
        <Stack gap={4}>
          <Small>Gameplay</Small>
          <Text>in OBS</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="OBS scenes">
        {[0, 2].map((r) => (
          <Row key={r} gap={8}>
            {SCENES.slice(r, r + 2).map((s) => {
              const on = s === "Gameplay";
              return (
                <Well key={s} pad={12} padY={8} center grow radius={8} style={on ? { background: "var(--wf-chip)" } : undefined}>
                  {on ? <span className="wf-label wf-text wf-nowrap wf-on-chip">{s}</span> : <Text tone="primary">{s}</Text>}
                </Well>
              );
            })}
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="OBS scenes"
      chip={
        <Chip tone="accent" icon={<KitVideo16 />}>
          Gameplay live
        </Chip>
      }
      footer={
        <Row gap={4}>
          <KitKeyboard16 className="wf-check" />
          <Text kind="caption">F1 to F4 switch scenes</Text>
        </Row>
      }
    >
      {[0, 2].map((r) => (
        <Row key={r} gap={8}>
          {SCENES.slice(r, r + 2).map((s) => {
            const on = s === "Gameplay";
            return (
              <Well key={s} pad={8} gap={4} grow style={on ? { background: "var(--wf-soft)" } : undefined}>
                <span style={{ display: "block", height: 64, borderRadius: 8, background: on ? "var(--wf-mark)" : "var(--wf-well-strong)" }} aria-hidden />
                <Text tone="primary">{s}</Text>
              </Well>
            );
          })}
        </Row>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Goal tracker (251:25990) ---------- */

function Goal({ name, v, p, sub }: { name: string; v: string; p: number; sub: string }) {
  return (
    <Stack gap={8}>
      <Row between>
        <Text kind="title" tone="primary">
          {name}
        </Text>
        <Text>{v}</Text>
      </Row>
      <Meter p={p} h={8} />
      <Text kind="caption">{sub}</Text>
    </Stack>
  );
}

function GoalTracker({ size }: V) {
  const icon = <KitTarget16 />;
  if (size === "S")
    return (
      <WidgetFrame
        size="S"
        icon={icon}
        title="Goal"
        footer={
          <Stack gap={4} grow>
            <Meter p={0.76} />
            <Text>New followers today</Text>
          </Stack>
        }
      >
        <Hero unit="of 50">38</Hero>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Goal">
        <Row gap={16}>
          <Ring p={0.76} d={88} stroke={7}>
            <RingValue>38</RingValue>
            <Text kind="caption">of 50</Text>
          </Ring>
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                New followers
              </Text>
              <Text>12 to go this stream</Text>
            </Stack>
            <Chip tone="up">9 in the last hour</Chip>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Goals, this stream" chip={<Chip>2 goals</Chip>} footer={<Button full icon={<KitAdd16 />}>New goal</Button>}>
      <Goal name="New followers" v="38 of 50" p={0.76} sub="12 to go" />
      <Goal name="Watch time" v="1:24 of 3:00" p={0.47} sub="Ends 23:03" />
      <Row gap={4}>
        <KitHistory16 className="wf-check" />
        <Text kind="caption">Last stream: 41 new followers</Text>
      </Row>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const STREAMING: Record<string, Face> = {
  "Live timer": { icon: KitBroadcast16, icon20: KitBroadcast20, View: LiveTimer },
  "Viewer count": { icon: KitEye16, icon20: KitEye20, View: ViewerCount },
  Bitrate: { icon: KitUpload16, icon20: KitUpload20, View: Bitrate },
  "Dropped frames": { icon: KitAlertTriangle16, icon20: KitAlertTriangle20, View: DroppedFrames },
  "Mic level": { icon: KitMicrophone16, icon20: KitMicrophone20, View: MicLevel },
  "Stream schedule": { icon: KitCalendar16, icon20: KitCalendar20, View: StreamSchedule },
  Recording: { icon: KitRecord16, icon20: KitRecord20, View: Recording },
  Chat: { icon: TwitchIcon, View: Chat },
  "Scene switcher": { icon: KitVideo16, icon20: KitVideo20, View: SceneSwitcher },
  "Goal tracker": { icon: KitTarget16, icon20: KitTarget20, View: GoalTracker },
};
