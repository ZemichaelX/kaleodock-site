"use client";

/**
 * The Scene desks' widgets (Figma "Scenes desk" 142:5808) and Before and after's.
 *
 * Round 25 (widget sizing): Figma's Scene desks place instances of the Widgets page
 * components (Network speed S, Clock M, CPU L...), so each card here is that widget's
 * catalogue face on the shared WidgetFrame (src/components/widgets/frame, FrameFace):
 * the 16 inset, the header, the gaps and the type of widget-layout-rules.md. Until
 * round 25 the desks drew their own copies (md-* type, padding 12 on S, the S value at
 * Display/XL 48), so "84.2" and the other S values sat 1.33x the component's size.
 *
 * The card is the host: S 164 x 164 (radius 24), M 344 x 164 and L 344 x 344 (28),
 * in the desks' CSS glass (md-glass; the WebGL engine draws the hero only). The
 * frame's ink follows --ink, which the desk's md-tone-light / md-tone-dark sets.
 *
 * Sample data is the sample moment (Sat 5 Dec, 21:27, New York). The clock, the focus
 * timer and the song are live and shared with the hero, so the Island, the dock and
 * the widgets agree: their cards swap the face's sample strings for the live ones
 * (SampleText), and the face keeps its sizes.
 */

import type { ReactNode } from "react";
import { fmt, useMusic, usePomodoro } from "@/components/hero/widgets";
import { SysGlyph } from "@/components/SysGlyph";
import { SampleText } from "@/components/widgets/detail/context";
import { FrameFace } from "@/components/widgets/frame/FrameFace";
import { TILE, type WidgetSize } from "@/components/widgets/frame/WidgetFrame";
import { clockParts, useMinuteLive } from "@/lib/state";

/** The card: the widget's glass tile with the catalogue face inside (the frame owns the inset). */
function Card({ size, name, label = name, text }: { size: WidgetSize; name: string; label?: string; text?: Record<string, string> }) {
  const face = <FrameFace name={name} size={size} live />;
  return (
    <section role="group" aria-label={label} className="md-glass md-w relative block shrink-0 overflow-hidden" style={{ width: TILE[size].w, height: TILE[size].h, borderRadius: size === "S" ? 24 : 28 }}>
      {text ? <SampleText.Provider value={text}>{face}</SampleText.Provider> : face}
    </section>
  );
}

const two = (n: number) => String(n).padStart(2, "0");
const hhmm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
/** A track time as the faces write it: 1:11, not 01:11. */
const mss = (s: number) => fmt(s).replace(/^0/, "");

/* ---------- Live: the sample clock, the shared focus timer and song ---------- */

/** The clock's sample strings, live. */
function useClockText() {
  const t = clockParts(useMinuteLive());
  // Time since sunset (16:29), as the hero's Clock M says it.
  const since = (t.mins < 7 * 60 + 5 ? t.mins + 24 * 60 : t.mins) - (16 * 60 + 29);
  const s = Math.max(0, since);
  return { "21:27": t.time, "Saturday 5 December": t.date, "Sat 5 Dec": t.short, "4h 58m since sunset": `${Math.floor(s / 60)}h ${s % 60}m since sunset` };
}

/** Clock M (Stream, Night): the date and alarm, the time, the day's light. */
export function ClockM() {
  return <Card size="M" name="Clock" text={useClockText()} />;
}

/** Clock S (Before and after, phones): the short date, the time, the city, the alarm. */
export function ClockS() {
  return <Card size="S" name="Clock" text={useClockText()} />;
}

/** The focus timer's sample strings, live (the hero's pomodoro). */
function useFocusText() {
  const p = usePomodoro();
  const now = useMinuteLive();
  const round = Math.min(4, Math.max(1, p.session));
  return {
    "18:24": p.label,
    "Round 2 of 4": p.running ? `Round ${round} of 4` : "Paused",
    "Break at 21:45": `Break at ${now ? hhmm(new Date(now.getTime() + p.left * 1000)) : "21:45"}`,
  };
}

/** Focus timer M (Focus): the ring with the time left, the round, Pause. */
export function FocusM() {
  return <Card size="M" name="Focus timer" text={useFocusText()} />;
}

/** Focus timer S (Create). */
export function FocusS() {
  return <Card size="S" name="Focus timer" text={useFocusText()} />;
}

/** The song's sample strings, live (the hero's player). */
function useSongText() {
  const m = useMusic();
  return { "Low Tide Study": m.track.title, "Mara Ilse": m.track.artist, "1:11": mss(m.pos), "3:34": mss(m.track.length) };
}

/** Now playing M (Game, Create). */
export function NowPlayingM() {
  return <Card size="M" name="Now playing" text={useSongText()} />;
}

/** Now playing L (Chill). */
export function NowPlayingL() {
  return <Card size="L" name="Now playing" text={useSongText()} />;
}

/* ---------- Sample readings: the catalogue faces as they are ---------- */

export const TimerS = () => <Card size="S" name="Timer" />;
export const KeepAwakeS = () => <Card size="S" name="Keep awake" />;
export const TodosS = () => <Card size="S" name="To-dos" />;
export const NoteS = () => <Card size="S" name="Quick note" />;
export const BatteryS = () => <Card size="S" name="Battery" />;
export const HeadphonesS = () => <Card size="S" name="Headphone battery" />;
export const ScreenTimeS = () => <Card size="S" name="Screen time" />;
export const NetworkS = () => <Card size="S" name="Network speed" />;
export const ColourS = () => <Card size="S" name="Colour picker" />;
export const WeatherM = () => <Card size="M" name="Weather" />;
export const WeatherL = () => <Card size="L" name="Weather" />;
export const CpuM = () => <Card size="M" name="CPU" />;
export const CpuL = () => <Card size="L" name="CPU" />;
export const CalendarM = () => <Card size="M" name="Calendar - Today" label="Calendar, today" />;
export const CalendarL = () => <Card size="L" name="Calendar - Today" label="Calendar, today" />;
export const PullRequestsM = () => <Card size="M" name="GitHub PRs" label="GitHub pull requests" />;
export const DevServersS = () => <Card size="S" name="Dev servers" />;
export const CiS = () => <Card size="S" name="GitHub CI" />;
export const ClipboardL = () => <Card size="L" name="Clipboard history" />;

/** The pill on the left of a desk: alerts held by the Scene. */
export function AlertPill({ children, accent }: { children: ReactNode; accent: string }) {
  return (
    <span className="md-glass md-tone-dark flex items-center gap-2 rounded-[14px] py-2 pl-2.5 pr-3.5">
      <SysGlyph set="reg16" name="bell-default" className="shrink-0" style={{ color: accent }} />
      <span className="md-title md-ink whitespace-nowrap">{children}</span>
    </span>
  );
}
