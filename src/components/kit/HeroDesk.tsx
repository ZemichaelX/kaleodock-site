"use client";

import { KitAlarm16 } from "@/components/icons/kitset/KitAlarm16";
import { KitClock16 } from "@/components/icons/kitset/KitClock16";
import { KitCloudMoon16 } from "@/components/icons/kitset/KitCloudMoon16";
import { KitTarget16 } from "@/components/icons/kitset/KitTarget16";
import dynamic from "next/dynamic";
import { memo, useRef, type ReactNode } from "react";
import type { SceneId } from "@/lib/scenes";
import { useGlass } from "@/components/glass";
import { usePomodoro, useWeatherReading } from "@/components/hero/widgets";
import { Chip, Ring } from "@/components/widgets/frame/parts";
import { ClockHero, Hero, HostProvider, RingValue, Row, Stack, TILE, Text, WidgetFrame } from "@/components/widgets/frame/WidgetFrame";
import { engine } from "@/lib/glass/engine";
import { clockParts, useLaggedScene, useMinuteLive } from "@/lib/state";
import { temp, useTempUnit } from "@/lib/weather";

/**
 * The hero's desk widgets (Figma Home 1440 122:38): Clock M over Weather S and
 * Focus timer S on the right of the desktop, Clock S on phones (Home 390 127:1080).
 *
 * Round 16 (owner: "Hero desk cards: yes, move them onto the shared WidgetFrame"):
 * each card is drawn on the WidgetFrame (src/components/widgets/frame) with
 * surface="host". The card (this file) is the host: the 164 x 164 or 344 x 164
 * tile, its clear glass (the WebGL engine refracts the wallpaper under it; CSS
 * glass otherwise), the hover layers and the hero legibility hook (.kit-w gets
 * its tone, data-tone / data-tone-mix, from heroLegibility.ts through lib/tone.ts; tone.css sets --ink; the
 * frame's --wf-* ink tokens are computed from that --ink, so they follow it). The
 * frame owns everything inside: the 16 inset, the header, the body and the
 * footer, the gaps (0, 4, 8, 12, 16, 24, 32 only) and the type. Nothing in here
 * sets a spacing of its own.
 *
 * Where the hero frames in Figma and the widget spec (docs/claude/widget-layout-rules.md)
 * disagree, the spec wins, as in the catalogue faces (faces/hero.tsx):
 * - Every card has the frame's header, a 16 px icon and a Text/Label title. Clock M
 *   gets a clock glyph before its date (Figma: the date alone); Weather's glyph is
 *   drawn at 16 (Figma 20); Clock S's date is the header title in secondary ink
 *   (Figma: the date in the accent, no icon).
 * - Header to body is 12 (Figma 8 on Clock M).
 * - Clock M: "New York" sits on the time's foot (Row align end), not raised 10.
 * - Clock S: the time is the S value hero, Display/L 36 (Figma 48, off the scale;
 *   64 would not fit the 132 px column).
 * - Focus timer (round 25, as Figma): the time in the ring is Display/S 18 and the
 *   ring 88 with an 8 stroke (it was the ring style 26 in a 96 ring, too big in the tile).
 * - The content inset is 16 from the card's edge (Figma: a 1 px rim plus 16).
 *
 * Hover (motion spec 392:21289, Widget hover): 160ms cubic-bezier(0.2, 0.8,
 * 0.2, 1), a 2px lift, a rim-highlight layer fading in and the shadow layer
 * going from 0.6 to 1. Reduced motion: the rim highlight only, 120ms, no lift.
 * Layers, not box-shadow transitions (globals.css: .kit-hover, .kit-rim, .kit-shadow).
 *
 * Every reading is the site's sample moment in New York (Sat 5 Dec, 21:27, the
 * Figma frames), from the shared sample clock in state.tsx, ticking from load.
 */

export const KIT_S = TILE.S.w;
export const KIT_M = TILE.M.w;
export const KIT_GAP = 16;

/** Sunrise and sunset in New York on the sample day (the Figma frames). */
const SUN = { rise: "07:05", set: "16:29" };

const toMins = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const DAY = 24 * 60;

/** Data attributes for a host page (the audit sheet's data-audit-tile and friends, a fixed data-tone). */
export type TileAttrs = Record<`data-${string}`, string | undefined>;

/**
 * The card: the glass tile the frame sits in. `name` is the widget's name (the
 * frame's data-widget and the section's label).
 */
export function Card({ size, name, tile, children }: { size: "S" | "M"; name: string; tile?: TileAttrs; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useGlass(ref, "desktop", { shadow: 0 });
  // The lift moves the card 2px: keep the WebGL glass drawing while it eases.
  const kick = () => engine.kick(260);
  return (
    <section
      ref={ref}
      role="group"
      aria-label={name}
      onPointerEnter={kick}
      onPointerLeave={kick}
      className="glass kit-w kit-hover block"
      style={{ width: TILE[size].w, height: TILE[size].h, borderRadius: size === "S" ? 24 : 28 }}
      {...tile}
    >
      <span className="kit-shadow" aria-hidden />
      <span className="kit-rim" aria-hidden />
      <HostProvider value={{ name, soon: false, live: true }}>{children}</HostProvider>
    </section>
  );
}

/**
 * The day's light on Clock M (Figma 122:104, the bar): a 6 px track from sunrise to
 * midnight, daylight in the accent up to the sunset mark, the night so far in
 * secondary ink at 28% up to the "now" mark. The box is the now mark's 14, the
 * track centred in it, so every mark stays inside the footer and the caption sits
 * 4 under the track, as in Figma. From the shared sample clock.
 */
function Daylight({ mins }: { mins: number }) {
  const rise = toMins(SUN.rise);
  const set = toMins(SUN.set);
  const span = DAY - rise;
  // After midnight the sample day is over: hold "now" at the bar's end.
  const now = mins < rise ? DAY : mins;
  const pos = (m: number) => Math.min(1, Math.max(0, (m - rise) / span));
  const setAt = pos(set);
  const nowAt = pos(now);
  const since = (mins < rise ? mins + DAY : mins) - set;
  const h = Math.floor(Math.max(0, since) / 60);
  const m = Math.max(0, since) % 60;
  return (
    <Stack gap={0} grow>
      <span className="hd-day" role="img" aria-label={`Daylight from ${SUN.rise} to ${SUN.set}, ${h} hours ${m} minutes since sunset`}>
        <span className="hd-day-track">
          <span className="hd-day-light" style={{ width: `${setAt * 100}%` }} />
          {since > 0 && <span className="hd-day-night" style={{ left: `${setAt * 100}%`, width: `${Math.max(0, nowAt - setAt) * 100}%` }} />}
        </span>
        <span className="hd-day-set" style={{ left: `calc((100% - 2px) * ${setAt})` }} />
        <span className="hd-day-now" style={{ left: `calc((100% - 3px) * ${nowAt})` }} />
      </span>
      <Row between>
        <Text kind="caption">
          Sunrise {SUN.rise}, sunset {SUN.set}
        </Text>
        <Text kind="caption">
          {h}h {m}m since sunset
        </Text>
      </Row>
    </Stack>
  );
}

/**
 * Clock. M (the desk, Figma 122:104): the date and the next alarm in the header, the
 * time (the clock exception, Display/Hero 64) and the city, the day's light in the
 * footer. S (phones): the short date in the header, the time and the city, the
 * alarm in the footer.
 */
function ClockCard({ size, tile }: { size: "S" | "M"; tile?: TileAttrs }) {
  const now = useMinuteLive();
  const t = clockParts(now);
  if (size === "S")
    return (
      <Card size="S" name="Clock" tile={tile}>
        <WidgetFrame
          size="S"
          icon={<KitClock16 />}
          title={t.short}
          footer={
            <Row gap={4} align="start">
              <KitAlarm16 className="wf-check" aria-hidden />
              <Text kind="caption" wrap>
                Alarm 07:00 tomorrow
              </Text>
            </Row>
          }
        >
          <Stack gap={4}>
            <Hero>{t.time}</Hero>
            <Text>New York</Text>
          </Stack>
        </WidgetFrame>
      </Card>
    );
  return (
    <Card size="M" name="Clock" tile={tile}>
      <WidgetFrame
        size="M"
        icon={<KitClock16 />}
        title={t.date}
        chip={<Chip icon={<KitAlarm16 />}>Alarm 07:00</Chip>}
        exception="clock"
        footer={<Daylight mins={t.mins} />}
      >
        <Row gap={8} align="end">
          <ClockHero>{t.time}</ClockHero>
          <Text>New York</Text>
        </Row>
      </WidgetFrame>
    </Card>
  );
}

/** Weather S (Figma 62:66): the city in the header; the temperature, the sky, today's high and low. Follows the site's °F/°C. */
function WeatherCard({ tile }: { tile?: TileAttrs }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  return (
    <Card size="S" name="Weather" tile={tile}>
      <WidgetFrame size="S" icon={<KitCloudMoon16 />} title="New York">
        <Stack gap={4}>
          <Hero>{w ? temp(w.temp, u) : "64"}°</Hero>
          <Text tone="primary">{w ? w.label : "Partly cloudy"}</Text>
          {/* Two spaces between high and low, as in Figma (a no-break space keeps them in a nowrap line). */}
          <Text>{`H ${w ? temp(w.data.high, u) : 68}°  L ${w ? temp(w.data.low, u) : 55}°`}</Text>
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/** Focus timer S (Figma 122:133): "Focus" in the header, a ring for the block so far, the time left over "of 25 min". Shares the dock's pomodoro. */
function FocusCard({ tile }: { tile?: TileAttrs }) {
  const p = usePomodoro();
  const done = Math.min(1, Math.max(0, p.progress));
  return (
    <Card size="S" name="Focus timer" tile={tile}>
      <WidgetFrame size="S" icon={<KitTarget16 />} title="Focus">
        <Stack align="center">
          <span role="img" aria-label={`Focus timer, ${p.label} left of 25 minutes`}>
            <Ring p={done} d={88} stroke={8}>
              <RingValue time>{p.label}</RingValue>
              <Text kind="caption">of 25 min</Text>
            </Ring>
          </span>
        </Stack>
      </WidgetFrame>
    </Card>
  );
}

/*
 * Owner, round 16 (performance): the cards take nothing from the Scene but CSS tokens
 * (accent, ink, glass), so they are memoised and a Scene switch never re-renders them;
 * only their own clocks (useMinuteLive, usePomodoro) and the °F/°C unit do.
 */
export const ClockWidget = memo(ClockCard);
export const WeatherWidget = memo(WeatherCard);
export const FocusWidget = memo(FocusCard);

/**
 * Launch check (owner: Scene lines match their desktops): the Scenes whose line names a widget on
 * the desk show it in the two S places under the clock. Code: "PRs and CI on the desk" (GitHub PRs,
 * GitHub CI); Create: "a colour picker on the desk" (Colour picker, with the Focus timer the Island
 * shares). Their faces are the catalogue's, loaded when one of these Scenes is first picked.
 */
const SCENE_DESK: Partial<Record<SceneId, string[]>> = { code: ["GitHub PRs", "GitHub CI"], create: ["Colour picker"] };
const SceneCards = dynamic(() => import("./HeroSceneCards"), { ssr: false });

/** The desk at 1440: Clock M over two S (Weather and Focus, or the Scene's own), right-aligned, 16 apart. */
export const HeroDeskWidgets = memo(function HeroDeskWidgets() {
  const scene = useLaggedScene(2);
  const own = SCENE_DESK[scene.id];
  return (
    <div className="grid gap-4" style={{ gridTemplateColumns: `${KIT_S}px ${KIT_S}px` }}>
      <div className="col-span-2">
        <ClockWidget size="M" />
      </div>
      {own ? <SceneCards names={own} /> : <WeatherWidget />}
      {(!own || own.length < 2) && <FocusWidget />}
    </div>
  );
});
