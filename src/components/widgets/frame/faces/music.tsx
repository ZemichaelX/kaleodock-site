"use client";

/**
 * Music on the WidgetFrame (round 16, faces B). Figma Widgets page, section
 * Music (238:9344), "X - variants" frames, Size S, M, L in Clear Light and Dark.
 * Now playing (Hero set) is drawn by faces A in ./hero.tsx.
 *
 * Where a Figma variant breaks the strict spec, the spec wins and the face keeps
 * Figma's content; each case is noted at the face. The usual ones: Figma's Mini
 * player has no header (the frame always draws one, so the
 * service mark moves up into it), and a body that only fits Figma's 8 px header
 * gap loses a line once the header gap is 12 (S, M) or 16 (L).
 */

import { KitCalendar16 } from "@/components/icons/kitset/KitCalendar16";
import { KitHeadphones16 } from "@/components/icons/kitset/KitHeadphones16";
import { KitHeadphones20 } from "@/components/icons/kitset/KitHeadphones20";
import { KitHourglass16 } from "@/components/icons/kitset/KitHourglass16";
import { KitHourglass20 } from "@/components/icons/kitset/KitHourglass20";
import { KitMonitor16 } from "@/components/icons/kitset/KitMonitor16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitNext16 } from "@/components/icons/kitset/KitNext16";
import { KitNextSolid16 } from "@/components/icons/kitset/KitNextSolid16";
import { KitPalette16 } from "@/components/icons/kitset/KitPalette16";
import { KitPalette20 } from "@/components/icons/kitset/KitPalette20";
import { KitPauseSolid16 } from "@/components/icons/kitset/KitPauseSolid16";
import { KitPauseSolid20 } from "@/components/icons/kitset/KitPauseSolid20";
import { KitPreviousSolid16 } from "@/components/icons/kitset/KitPreviousSolid16";
import { KitRotateLeft16 } from "@/components/icons/kitset/KitRotateLeft16";
import { KitRotateLeft20 } from "@/components/icons/kitset/KitRotateLeft20";
import { KitTimer16 } from "@/components/icons/kitset/KitTimer16";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { KitVolumeHigh20 } from "@/components/icons/kitset/KitVolumeHigh20";
import { Chip, IconButton, Meter, Progress as Track, Ring, Slider, Toggle, useBound, Well } from "../parts";
import { Grow, Hero, HeroPhrase, Row, RingValue, Small, Stack, Text, WidgetFrame, type Face, type WidgetSize, useHost } from "../WidgetFrame";
import { ART, AppIcon, Art, Radio, SpotifyIcon } from "./kit-b";

type V = { size: WidgetSize };
type Pal = readonly [string, string, string];

/** Play controls: previous, pause (the accent), next. `big` makes pause 40 (Figma). */
function Controls({ big = true }: { big?: boolean }) {
  return (
    <Row gap={8}>
      <IconButton>
        <KitPreviousSolid16 />
      </IconButton>
      <IconButton size={big ? 40 : 32} accent>
        {big ? <KitPauseSolid20 /> : <KitPauseSolid16 />}
      </IconButton>
      <IconButton>
        <KitNextSolid16 />
      </IconButton>
    </Row>
  );
}

/**
 * Track progress with elapsed and total under it (Figma: 4 px bar, captions 4 under).
 * The frame's Progress: in the detail view it moves while the track plays and drags
 * to scrub, and "1:11" follows it.
 */
function Progress({ p = 71 / 214, times = true }: { p?: number; times?: boolean }) {
  const bar = <Track p={p} label="Low Tide Study, progress" />;
  if (!times) return bar;
  return (
    <Stack gap={4}>
      {bar}
      <Row between>
        <Text kind="caption">1:11</Text>
        <Text kind="caption">3:34</Text>
      </Row>
    </Stack>
  );
}

/** A queue row: art, title over artist, a time on the right. */
function TrackRow({ art, d = 28, title, artist, right, big }: { art: Pal; d?: 28 | 36; title: string; artist: string; right: string; big?: boolean }) {
  return (
    <Row gap={8}>
      <Art d={d} pal={art} />
      <Stack gap={d === 36 ? 4 : 0} grow>
        <Text kind={big ? "title" : "label"} tone="primary" truncate>
          {title}
        </Text>
        <Text kind="caption">{artist}</Text>
      </Stack>
      <Text tone="secondary">{right}</Text>
    </Row>
  );
}

/* ---------- Up next (192:980) ---------- */
// S: Figma's art is 64 with 8 above and below; with the 12 header gap it is 56.

const QUEUE: [Pal, string, string, string][] = [
  [ART.overpass, "Overpass", "Juno Vale", "3:02"],
  [ART.lanterns, "Paper Lanterns", "Mara Ilse", "4:10"],
  [ART.orbit, "Slow Orbit", "Ezra Quinn", "3:48"],
  [ART.window, "Window Seat", "Theo Marsh", "2:56"],
  [ART.field, "Field Notes", "Juno Vale", "3:21"],
];

/** The playing mark in the L well: four short accent bars (Figma 20 x 16). */
function PlayingBars() {
  return (
    <svg width="20" height="16" viewBox="0 0 20 16" style={{ display: "block", flexShrink: 0 }} aria-hidden>
      {[8, 6, 6, 12].map((h, i) => (
        <rect key={i} x={i * 5} y={(16 - h) / 2} width="4" height={h} rx="2" fill="var(--wf-mark)" />
      ))}
    </svg>
  );
}

function UpNext({ size }: V) {
  const { soon } = useHost();
  const icon = <SpotifyIcon />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Up next">
        {soon ? (
          <Row gap={8}>
            <Art d={40} pal={ART.overpass} />
            <Stack gap={0} grow>
              <Text kind="title" tone="primary">
                Overpass
              </Text>
              <Text wrap>Juno Vale, in 2:23</Text>
            </Stack>
          </Row>
        ) : (
          <>
            <Art d={56} pal={ART.overpass} />
            <Stack gap={0}>
              <Text kind="title" tone="primary">
                Overpass
              </Text>
              <Text>Juno Vale, in 2:23</Text>
            </Stack>
          </>
        )}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Up next from Late focus" chip={<Text>In 2:23</Text>} gap={4}>
        {QUEUE.slice(0, 3).map(([a, t, ar, d]) => (
          <TrackRow key={t} art={a} title={t} artist={ar} right={d} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Up next" chip={<Chip dot={false}>Late focus</Chip>}>
      <Well row pad={8} gap={8}>
        <Art d={36} pal={ART.lowTide2} />
        <Stack gap={4} grow>
          <Text kind="title" tone="primary">
            Low Tide Study
          </Text>
          <Text kind="caption">Mara Ilse</Text>
        </Stack>
        <PlayingBars />
      </Well>
      <Stack gap={8}>
        {QUEUE.map(([a, t, ar, d]) => (
          <TrackRow key={t} art={a} title={t} artist={ar} right={d} big />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Volume (192:1665) ---------- */

const MIXER: [string, string | null, number][] = [
  ["Spotify", "spotify", 0.8],
  ["Chrome", "chrome", 0.45],
  ["Discord", "discord", 0.7],
  ["System sounds", null, 0.3],
  ["Steam", "steam", 0.5],
];

const pc = (v: number) => `${Math.round(v * 100)}%`;

/** A mixer row: the app, its slider (bound by app), its level. */
function MixerRow({ name, app, p }: { name: string; app: string | null; p: number }) {
  const key = `app:${name}`;
  const v = useBound(key, p);
  return (
    <Well row pad={12} padY={8} gap={8}>
      <Row gap={8} style={{ width: 118, flexShrink: 0 }}>
        {app ? <AppIcon app={app} /> : <KitVolumeHigh16 className="wf-check" />}
        <Text tone="primary">{name}</Text>
      </Row>
      <Grow>
        <Slider p={p} bind={key} label={`${name} volume`} />
      </Grow>
      <span style={{ width: 32, flexShrink: 0, textAlign: "right" }}>
        <Text>{pc(v)}</Text>
      </span>
    </Well>
  );
}

function Volume({ size }: V) {
  const icon = <KitVolumeHigh16 />;
  const v = useBound("master", 0.64);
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
              <KitVolumeHigh16 />
            </IconButton>
            <Grow>{slider}</Grow>
          </Row>
        }
      >
        <Hero>{pc(v)}</Hero>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Volume mixer" chip={<Chip icon={<KitHeadphones16 />}>Aura Buds Pro</Chip>}>
      <Row gap={12}>
        <Hero>{pc(v)}</Hero>
        <Grow>{slider}</Grow>
      </Row>
      <Stack gap={8}>
        {MIXER.map(([n, app, p]) => (
          <MixerRow key={n} name={n} app={app} p={p} />
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Audio output (192:2401) ---------- */
// L: Figma's rows are 50 tall (9 px padding); on the gap scale they are 48 (8).

const OUTPUTS: [typeof KitHeadphones16, string, string, string][] = [
  [KitHeadphones16, "Aura Buds Pro", "Bluetooth, 66%", "Bluetooth, 66%"],
  [KitVolumeHigh16, "Speakers", "Built-in", "Built-in"],
  [KitMonitor16, "Monitor", "HDMI", "HDMI"],
  [KitHeadphones16, "Studio headphones", "USB", "USB"],
];

function AudioOutput({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitHeadphones16 />} title="Output" footer={<Chip>4 outputs</Chip>}>
        <Stack gap={4}>
          <HeroPhrase>Aura Buds Pro</HeroPhrase>
          <Text wrap>Bluetooth, 66%</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitHeadphones16 />} title="Sound output" chip={<Text>3 of 4</Text>}>
        {OUTPUTS.slice(0, 3).map(([I, n, m], i) => (
          <Row key={n} gap={8}>
            <I className="wf-check" style={i === 0 ? { color: "var(--wf-mark)" } : undefined} />
            <Row gap={4} align="baseline" grow>
              <Text kind="title" tone="primary">
                {n}
              </Text>
              <Text kind="caption">{m}</Text>
            </Row>
            <Radio on={i === 0} />
          </Row>
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={<KitHeadphones16 />}
      title="Sound output"
      chip={
        <Chip tone="accent" icon={<KitHeadphones16 />}>
          Aura Buds Pro
        </Chip>
      }
      gap={4}
      footer={
        <Row gap={12} grow>
          <KitVolumeHigh16 className="wf-check" />
          <Grow>
            <Slider p={0.64} label="Volume" />
          </Grow>
          <Text>64%</Text>
        </Row>
      }
    >
      {OUTPUTS.map(([I, n, , m], i) => (
        <Well key={n} row pad={12} padY={8} gap={8} strong={i === 0}>
          <I className="wf-check" style={i === 0 ? { color: "var(--wf-mark)" } : undefined} />
          <Stack gap={0} grow>
            <Text kind="title" tone="primary">
              {n}
            </Text>
            <Text kind="caption">{m}</Text>
          </Stack>
          <Radio on={i === 0} />
        </Well>
      ))}
    </WidgetFrame>
  );
}

/* ---------- Recently played (192:3272) ---------- */
// S: art 56 (Figma 64), as Up next. M: the Spotify mark Figma puts on the right of the
// header sits in the chip slot.

const PLAYED: [Pal, string, string, string][] = [
  [ART.glasshouse, "Glasshouse", "Noor Atlas", "20 min ago"],
  [ART.ferry, "Night Ferry", "Ezra Quinn", "45 min ago"],
  [ART.static, "Soft Static", "Juno Vale", "1h ago"],
  [ART.lanterns, "Harbour Lights", "Mara Ilse", "2h ago"],
  [ART.weekend, "Long Weekend", "Theo Marsh", "3h ago"],
];

function RecentlyPlayed({ size }: V) {
  const icon = <KitRotateLeft16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Recently played">
        <Art d={56} pal={ART.glasshouse} />
        <Stack gap={0}>
          <Text kind="title" tone="primary">
            Glasshouse
          </Text>
          <Text kind="caption">Noor Atlas, 20 min ago</Text>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Recently played" chip={<SpotifyIcon />} gap={4}>
        {PLAYED.slice(0, 3).map(([a, t, ar, d]) => (
          <TrackRow key={t} art={a} title={t} artist={ar} right={d} />
        ))}
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Recently played"
      chip={
        <Chip dot={false} icon={<KitCalendar16 />}>
          Today
        </Chip>
      }
      footer={<Text>2h 14m of music today</Text>}
    >
      {PLAYED.map(([a, t, ar, d]) => (
        <TrackRow key={t} art={a} d={36} title={t} artist={ar} right={d} big />
      ))}
    </WidgetFrame>
  );
}

/* ---------- Waveform (193:2763) ---------- */
// Figma's S names the track in the header; M and L do the same on the frame (the art row
// Figma draws there becomes the header: Spotify mark, track, artist on the right).

const WAVE = [21, 16, 14, 11, 34, 45, 31, 14, 34, 48, 45, 19, 26, 25, 13, 11, 16, 23, 34, 38, 17, 38, 51, 41, 23, 15, 30, 28, 11, 14, 23, 35, 31, 16, 24, 48, 53, 29, 21, 30, 26, 20, 14, 11, 24, 36];

/** The track's waveform: accent bars mirrored about the middle, filling the stack. */
function Wave({ n = 46, h }: { n?: number; h?: number }) {
  const v = WAVE.slice(0, n);
  const w = 100 / v.length;
  return (
    <span className={`wf-chart ${h ? "" : "wf-grow"}`} style={h ? { height: h } : undefined} aria-hidden>
      <svg viewBox="0 0 100 60" preserveAspectRatio="none" width="100%" height="100%">
        {v.map((y, i) => (
          <rect key={i} x={i * w + w * 0.12} width={w * 0.76} y={30 - (y / 53) * 30} height={(y / 53) * 60} rx={w * 0.3} fill="var(--wf-mark)" />
        ))}
      </svg>
    </span>
  );
}

function Waveform({ size }: V) {
  const icon = <SpotifyIcon />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Low Tide Study" footer={<Text>Mara Ilse, 1:11</Text>}>
        <Wave n={22} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Low Tide Study"
        chip={<Text>Mara Ilse</Text>}
        footer={
          <Row between grow>
            <Text kind="caption">1:11</Text>
            <Text kind="caption">3:34</Text>
          </Row>
        }
      >
        <Wave />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Low Tide Study"
      chip={<Text>Mara Ilse</Text>}
      footer={
        <Row gap={4}>
          <KitVolumeHigh16 className="wf-check" />
          <Text kind="caption">92 BPM, bass-heavy mix</Text>
        </Row>
      }
    >
      <Wave />
      <Stack gap={8}>
        {(
          [
            ["Bass", 0.72],
            ["Mid", 0.54],
            ["Treble", 0.38],
          ] as const
        ).map(([k, p]) => (
          <Row key={k} gap={8}>
            <span style={{ width: 82 }}>
              <Text>{k}</Text>
            </span>
            <Grow>
              <Meter p={p} />
            </Grow>
            <span style={{ width: 28, textAlign: "right" }}>
              <Text>{Math.round(p * 100)}%</Text>
            </span>
          </Row>
        ))}
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Sleep timer (193:3264) ---------- */
// L: Figma sets "24 min" at Display/S 18 in the ring; a value in a ring takes the ring
// style (36 on L), so the ring shows 24 over "min, until 21:51", and is 128 (Figma 120).

function SleepTimer({ size }: V) {
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={<KitHourglass16 />} title="Sleep timer">
        <Stack align="center">
          <Ring p={0.8} d={88} stroke={7}>
            <RingValue>24</RingValue>
            <Text kind="caption">min</Text>
          </Ring>
        </Stack>
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={<KitMoon16 />} title="Sleep timer">
        <Row gap={16}>
          <Ring p={0.8} d={88} stroke={7}>
            <RingValue>24</RingValue>
            <Text kind="caption">min left</Text>
          </Ring>
          <Stack gap={8} grow>
            <Stack gap={4}>
              <Text kind="title" tone="primary">
                Music pauses at 21:51
              </Text>
              <Text>Fades out over the last minute</Text>
            </Stack>
            <Row gap={4}>
              <Chip tone="accent" icon={<KitTimer16 />}>
                30 min
              </Chip>
              <Chip icon={<KitTimer16 />}>1 h</Chip>
            </Row>
          </Stack>
        </Row>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={<KitHourglass16 />} title="Sleep timer" chip={<Chip tone="accent">On</Chip>}>
      <Stack align="center">
        <Ring p={0.8} d={128} stroke={10}>
          <RingValue>24</RingValue>
          <Text kind="caption">min, until 21:51</Text>
        </Ring>
      </Stack>
      <Row gap={4}>
        <Chip icon={<KitTimer16 />}>15 min</Chip>
        <Chip tone="accent" icon={<KitTimer16 />}>
          30 min
        </Chip>
        <Chip icon={<KitTimer16 />}>1 h</Chip>
        <Chip icon={<KitTimer16 />}>Track end</Chip>
      </Row>
      <Well row pad={12} gap={8}>
        <Grow>
          <Text kind="title" tone="primary">
            Fade out at the end
          </Text>
        </Grow>
        <Toggle />
      </Well>
    </WidgetFrame>
  );
}

/* ---------- Mini player (193:3928) ---------- */
// Figma has no header; on the frame the Spotify mark and the track lead it. S: the
// controls sit in the footer and the artist and time beside the art (Figma: title and
// artist there, controls in the body). M: no time captions under the bar (the 12 header
// gap leaves no room for them).

function MiniPlayer({ size }: V) {
  const icon = <SpotifyIcon />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Low Tide Study" footer={<Controls big={false} />}>
        <Row gap={8}>
          <Art d={44} pal={ART.lowTide2} />
          <Stack gap={0}>
            <Text tone="primary">Mara Ilse</Text>
            <Text kind="caption">1:11 of 3:34</Text>
          </Stack>
        </Row>
        <Progress times={false} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame
        size="M"
        icon={icon}
        title="Spotify"
        footer={
          <Row gap={4}>
            <KitNext16 className="wf-check" />
            <Text kind="caption">Up next: Overpass</Text>
          </Row>
        }
      >
        <Row gap={12}>
          <Art d={56} pal={ART.lowTide2} />
          <Stack gap={4} grow>
            <Text kind="title" tone="primary">
              Low Tide Study
            </Text>
            <Text>Mara Ilse</Text>
          </Stack>
          <Controls />
        </Row>
        <Progress times={false} />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Spotify"
      footer={
        <Row gap={12} grow>
          <KitVolumeHigh16 className="wf-check" />
          <Grow>
            <Slider p={0.64} label="Volume" />
          </Grow>
          <Text>64%</Text>
        </Row>
      }
    >
      <Row gap={8} align="end">
        <Art d={120} pal={ART.lowTide2} r={12} />
        <Stack gap={8} grow>
          <Stack gap={4}>
            <Small>Low Tide Study</Small>
            <Text>Mara Ilse</Text>
          </Stack>
          <Chip dot={false} icon={<KitHeadphones16 />}>
            Late focus
          </Chip>
        </Stack>
      </Row>
      <Progress />
      <Stack align="center">
        <Controls />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Lyrics (193:4059) ---------- */
// L: Figma's art row becomes the first body row; the header names the widget.

function Lyrics({ size }: V) {
  const { soon } = useHost();
  const icon = <SpotifyIcon />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Lyrics">
        <HeroPhrase>I keep the window open wide</HeroPhrase>
        {!soon && <Text wrap>the kettle hums a quiet tune</Text>}
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Low Tide Study, Mara Ilse" chip={<Text kind="caption">1:11</Text>} gap={4}>
        <Text>the tide goes out, the room goes still</Text>
        <HeroPhrase>I keep the window open wide</HeroPhrase>
        <Text>the kettle hums a quiet tune</Text>
        <Text>and let the evening find its way</Text>
      </WidgetFrame>
    );
  return (
    <WidgetFrame size="L" icon={icon} title="Lyrics" footer={<Progress times={false} />}>
      <Row gap={8}>
        <Art d={36} pal={ART.lowTide2} />
        <Stack gap={4}>
          <Text kind="title" tone="primary">
            Low Tide Study
          </Text>
          <Text kind="caption">Mara Ilse</Text>
        </Stack>
      </Row>
      <Stack gap={8}>
        <Text kind="body">The harbour lights are counting slow</Text>
        <Text kind="body">the tide goes out, the room goes still</Text>
        <HeroPhrase>
          I keep the window
          <br />
          open wide
        </HeroPhrase>
        <Text kind="body">the kettle hums a quiet tune</Text>
        <Text kind="body">no need to finish anything</Text>
        <Text kind="body">and let the evening find its way</Text>
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- Equaliser (193:4439) ---------- */

/** Gains per band, -1 to 1 of the range (Figma's Warm preset). */
const EQ = [0.5, 0.38, 0.12, -0.06, -0.12, -0.06, 0.12, 0.26, 0.38, 0.26];
const BANDS = ["31", "62", "125", "250", "500", "1k", "2k", "4k", "8k", "16k"];

/** Ten band sliders about a centre line: the gain in the accent from the line, a knob at the gain. */
function Eq({ knobs = true }: { knobs?: boolean }) {
  return (
    <span className="wf-row wf-grow" style={{ position: "relative" }} aria-hidden>
      <span style={{ position: "absolute", left: 0, right: 0, top: "50%", height: 1, background: "var(--wf-line)" }} />
      {EQ.map((g, i) => {
        const top = g > 0 ? 50 - g * 50 : 50;
        return (
          <span key={i} style={{ position: "relative", flex: "1 1 0", minWidth: 0 }}>
            <span style={{ position: "absolute", left: "calc(50% - 2px)", width: 4, top: 0, bottom: 0, borderRadius: 999, background: "var(--wf-track)" }} />
            <span style={{ position: "absolute", left: "calc(50% - 2px)", width: 4, top: `${top}%`, height: `${Math.abs(g) * 50}%`, borderRadius: 999, background: "var(--wf-mark)" }} />
            {knobs && (
              <span
                style={{
                  position: "absolute",
                  left: "calc(50% - 7px)",
                  top: `calc(${50 - g * 50}% - 7px)`,
                  width: 14,
                  height: 14,
                  borderRadius: 999,
                  background: "#fbfaf7",
                  boxShadow: "inset 0 0 0 2px var(--wf-mark)",
                }}
              />
            )}
          </span>
        );
      })}
    </span>
  );
}

function BandLabels() {
  return (
    <Row gap={0}>
      {BANDS.map((b) => (
        <span key={b} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center" }}>
          <Text kind="caption">{b}</Text>
        </span>
      ))}
    </Row>
  );
}

function Equaliser({ size }: V) {
  const icon = <KitPalette16 />;
  if (size === "S")
    return (
      <WidgetFrame size="S" icon={icon} title="Equaliser">
        <Small>Warm</Small>
        <Eq knobs={false} />
      </WidgetFrame>
    );
  if (size === "M")
    return (
      <WidgetFrame size="M" icon={icon} title="Equaliser" chip={<Chip tone="accent">Warm</Chip>} gap={4}>
        <Eq />
        <BandLabels />
      </WidgetFrame>
    );
  return (
    <WidgetFrame
      size="L"
      icon={icon}
      title="Equaliser"
      chip={<Toggle />}
      footer={
        <Row between grow>
          <Text>Applies to all apps</Text>
          <Text kind="caption">6 dB up or down</Text>
        </Row>
      }
    >
      <Row gap={4}>
        <Chip dot={false} icon={<KitVolumeHigh16 />}>
          Flat
        </Chip>
        <Chip tone="accent">Warm</Chip>
        <Chip dot={false} icon={<KitVolumeHigh16 />}>
          Bass
        </Chip>
        <Chip dot={false} icon={<KitVolumeHigh16 />}>
          Voice
        </Chip>
      </Row>
      <Stack gap={4} grow>
        <Eq />
        <BandLabels />
      </Stack>
    </WidgetFrame>
  );
}

/* ---------- The category ---------- */

export const MUSIC: Record<string, Face> = {
  "Up next": { icon: SpotifyIcon, View: UpNext },
  Volume: { icon: KitVolumeHigh16, icon20: KitVolumeHigh20, View: Volume },
  "Audio output": { icon: KitHeadphones16, icon20: KitHeadphones20, View: AudioOutput },
  "Recently played": { icon: KitRotateLeft16, icon20: KitRotateLeft20, View: RecentlyPlayed },
  Waveform: { icon: SpotifyIcon, View: Waveform },
  "Sleep timer": { icon: KitHourglass16, icon20: KitHourglass20, View: SleepTimer },
  "Mini player": { icon: SpotifyIcon, View: MiniPlayer },
  Lyrics: { icon: SpotifyIcon, View: Lyrics },
  Equaliser: { icon: KitPalette16, icon20: KitPalette20, View: Equaliser },
};
