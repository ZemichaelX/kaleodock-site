"use client";

import { Checkmark16Regular, Headphones20Regular, SpeakerMute20Regular, WifiOff20Regular } from "@fluentui/react-icons";
import { useContext, useEffect, useRef, useState, type KeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Panel } from "@/components/sections/control/Panel";
import { BATTERY, batteryLeft } from "@/components/sections/control/model";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { clockParts, sampleInstant, useMinuteLive } from "@/lib/state";
import { useMusic } from "@/components/hero/widgets";
import type { BatteryStyle, Edge } from "@/lib/dockSetup";
import { BatteryTile, levelTone } from "./BatteryTile";
import { Flyout, openFlyout, toggleFlyout } from "./Flyout";
import { NEXT_EVENT, WIFI_NETWORKS, WORLD_CLOCKS } from "./sample";
import { CalendarBody } from "./TrayParts";
import { DockPicture, flyouts, useBatteryFlags, useFlyoutOpen, useTileFlags } from "./store";

/**
 * Round 16: the dock's system tiles (Figma "Dock - system tiles", 423:59734):
 * Battery, Wi-Fi, Sound and Clock, in the same Glass Clear as the dock, 40 tall,
 * radius 20, 16px side insets. Full layout, or the icon-only layout they
 * collapse to (Clock never collapses; Compact on phones and side docks).
 * Hover (or keyboard focus) shows a small card 8px above the tile, in the same
 * glass (Figma 431:24357). Values: the hero desk's one battery (82%, about
 * 5h 10m left, as the Control Center), the Control Center's Wi-Fi and volume.
 * Motion rows from 392:21289, each with its reduced-motion version (CSS, the
 * Round 16 block in globals.css).
 */

export type TileLayout = "full" | "icon";

/** Widths along the dock (for the collapse rules in Dock.tsx). Full widths from Figma; the Wi-Fi name and Sound are fixed. */
export const TILE_W = {
  battery: { full: 100, icon: 40 },
  batteryRing: { full: 92, icon: 40 },
  batteryDots: { full: 108, icon: 40 },
  wifi: { full: 134, icon: 40 },
  sound: { full: 140, icon: 40 },
  clock: { full: 138, icon: 82 },
} as const;

/** A tile's hover card: above the tile on a bottom dock, below on a top one, beside on a side one. */
function Card({ edge, children, wide }: { edge: Edge; children: React.ReactNode; wide?: boolean }) {
  // Round 24b (C): a dock drawn as a picture (DockFace) never shows its hover cards, so it doesn't carry them.
  const picture = useContext(DockPicture);
  if (picture) return null;
  return (
    <span role="tooltip" className={`td-card gc-surface gc-raised is-${edge} ${wide ? "is-wide" : ""}`}>
      {children}
    </span>
  );
}

/* ---------- Battery ---------- */

export function BatteryTileGroup({ layout, edge, style, reduced, still, onMenu }: { layout: TileLayout; edge: Edge; style: BatteryStyle; reduced: boolean; still: boolean; onMenu?: () => void }) {
  const f = useBatteryFlags();
  const cc = useCCState();
  const level = f.charging || f.battery !== 82 ? f.battery : BATTERY;
  const charging = f.charging;
  const btn = useRef<HTMLButtonElement>(null);
  const ccOpen = useFlyoutOpen("cc");
  const menuOpen = useFlyoutOpen("tray-menu");
  const open = onMenu ? menuOpen : ccOpen;
  const tone = levelTone(level);
  const left = charging ? (level >= 100 ? "Fully charged" : "Full at 23:10") : batteryLeft(cc);
  const mode = cc.saver ? "Battery saver" : "Balanced";
  return (
    <span className="td-hov relative flex shrink-0" data-open={open ? "" : undefined}>
      <BatteryTile
        ref={btn}
        look={{ level, charging, style, layout, reduced }}
        label={`Battery ${level}%, ${charging ? "charging" : left.toLowerCase()}. ${onMenu ? "Opens the tray menu." : "Opens quick settings."}`}
        expanded={onMenu ? undefined : open}
        controls={open ? "fly-cc" : undefined}
        still={still}
        onActivate={(e) => (onMenu ? onMenu() : toggleFlyout("cc", e))}
      />
      <Card edge={edge}>
        <span className="td-card-title">{charging ? left : left.replace(" h ", "h ").replace(" min ", "m ")}</span>
        <span className="td-card-sub">
          {level}%, {charging ? "charging" : mode}
          {tone === "crit" && !charging ? ", plug in soon" : ""}
        </span>
      </Card>
      {!onMenu && (
        <Flyout id="cc" anchor={btn} edge={edge} align="dock-end" label="Control Center" reduced={reduced} width={344} className="rounded-[16px]">
          <Panel s={cc} dispatch={dispatchCC} firstRef={null} />
        </Flyout>
      )}
    </span>
  );
}

/* ---------- Wi-Fi ---------- */

type WifiState = "strong" | "weak" | "connecting" | "off";

/** Figma Dock tile/Wi-Fi Signal: three arcs and the dot at 20, 1.875 stroke; weak dims the outer arcs. */
function Signal({ state }: { state: WifiState }) {
  if (state === "off") return <WifiOff20Regular style={{ width: 20, height: 20 }} aria-hidden />;
  const dim = (i: number) => (state === "weak" && i < 2 ? 0.3 : 1);
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className={`td-signal ${state === "connecting" ? "is-sweep" : ""}`} data-loop={state === "connecting" ? "" : undefined} aria-hidden>
      <path className="td-arc a3" opacity={dim(0)} d="M1.5 7C2.61 5.88 3.94 4.99 5.4 4.39C6.86 3.78 8.42 3.47 10 3.47C11.58 3.47 13.14 3.78 14.6 4.39C16.06 4.99 17.39 5.88 18.5 7" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" />
      <path className="td-arc a2" opacity={dim(1)} d="M4.25 9.88C5 9.12 5.9 8.52 6.89 8.11C7.87 7.7 8.93 7.49 10 7.49C11.07 7.49 12.13 7.7 13.11 8.11C14.1 8.52 15 9.12 15.75 9.88" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" />
      <path className="td-arc a1" d="M7 12.75C7.8 11.96 8.88 11.51 10 11.51C11.12 11.51 12.2 11.96 13 12.75" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" />
      <circle className="td-arc a0" cx="10" cy="15.75" r="1.44" fill="currentColor" />
    </svg>
  );
}

/** The throughput line (Figma: down in the accent, up in ink/tertiary). Still: traffic is under 50 kB/s in the sample. */
function Throughput() {
  return (
    <svg width="28" height="16" viewBox="0 0 29.5 16" fill="none" aria-hidden className="shrink-0">
      <path d="M0.75 14L5.42 13L10.08 14L14.75 12L19.42 13H24.08L28.75 12" stroke="var(--ink-3)" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M0.75 11L5.42 7L10.08 9L14.75 3L19.42 6L24.08 2L28.75 5" stroke="var(--td-accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function useWifiState(): WifiState {
  const s = useCCState();
  const f = useTileFlags();
  if (f.wifi) return f.wifi;
  return s.airplane || !s.wifi ? "off" : "strong";
}

export function WifiTile({ layout, edge, reduced }: { layout: TileLayout; edge: Edge; reduced: boolean }) {
  const state = useWifiState();
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("wifi");
  const name = state === "off" ? "Off" : state === "connecting" ? "Connecting" : "Home";
  return (
    <span className="td-hov relative flex shrink-0" data-open={open ? "" : undefined}>
      <button
        ref={btn}
        type="button"
        data-tile="wifi"
        aria-label={`Wi-Fi, ${state === "off" ? "off" : state === "connecting" ? "connecting" : `connected to Home${state === "weak" ? ", weak signal" : ""}`}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => toggleFlyout("wifi", e)}
        className={`td-tile gc-surface flex h-10 shrink-0 items-center justify-center rounded-[20px] ${layout === "full" ? "gap-2 px-4" : "w-10"}`}
      >
        <Signal state={state} />
        {layout === "full" && (
          <>
            <span className="td-label">{name}</span>
            {(state === "strong" || state === "weak") && <Throughput />}
          </>
        )}
      </button>
      {layout === "icon" && (
        <Card edge={edge}>
          <span className="td-card-title">{state === "off" ? "Wi-Fi is off" : name}</span>
          <span className="td-card-sub">{state === "off" ? "Click to turn it on" : state === "connecting" ? "Finding Home" : "Connected, secured"}</span>
        </Card>
      )}
      <Flyout id="wifi" anchor={btn} edge={edge} align="center" label="Wi-Fi" reduced={reduced} width={260} className="td-wifi rounded-[20px] p-4">
        <WifiPanel />
      </Flyout>
    </span>
  );
}

function WifiPanel() {
  const s = useCCState();
  const on = s.wifi && !s.airplane;
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between pb-2">
        <span className="t-title text-[var(--ink)]">Wi-Fi</span>
        <button type="button" role="switch" aria-checked={on} aria-label="Wi-Fi" data-fly-first onClick={() => dispatchCC({ type: "toggle", key: s.airplane ? "airplane" : "wifi" })} className={`td-switch ${on ? "is-on" : ""}`}>
          <span className="td-switch-knob" aria-hidden />
        </button>
      </div>
      {on &&
        WIFI_NETWORKS.map((n, i) => (
          <button key={n.id} type="button" className={`td-row flex items-center gap-3 rounded-[10px] px-2 py-2 text-left ${i === 0 ? "is-on" : ""}`} aria-current={i === 0 ? "true" : undefined}>
            <span className="grid h-5 w-5 place-items-center text-[var(--ink)]" style={{ opacity: n.bars < 3 ? 0.55 : 1 }}>
              <Signal state={n.bars < 3 ? "weak" : "strong"} />
            </span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[13px] font-semibold leading-4 text-[var(--ink)]">{n.name}</span>
              <span className="t-caption text-[var(--ink-2)]">{n.note}</span>
            </span>
            {i === 0 && <Checkmark16Regular aria-hidden style={{ width: 16, height: 16 }} />}
          </button>
        ))}
      {!on && <p className="t-caption py-2 text-[var(--ink-2)]">Wi-Fi is off. Turn it on to see networks.</p>}
      <div className="td-line mt-1" aria-hidden />
      <button type="button" className="td-link self-start px-1 pt-2" onClick={() => openFlyout("cc", true)}>
        Wi-Fi settings
      </button>
    </div>
  );
}

/* ---------- Sound ---------- */

function OutputGlyph({ muted, phones }: { muted: boolean; phones: boolean }) {
  if (muted) return <SpeakerMute20Regular style={{ width: 20, height: 20 }} aria-hidden />;
  if (phones) return <Headphones20Regular style={{ width: 20, height: 20 }} aria-hidden />;
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden>
      <path d="M2.81 7.63H5.44L9.38 4.38C9.79 4.04 10.31 4.33 10.31 4.86V15.14C10.31 15.68 9.79 15.96 9.38 15.63L5.44 12.38H2.81C2.4 12.38 2.06 12.04 2.06 11.63V8.38C2.06 7.96 2.4 7.63 2.81 7.63Z" stroke="currentColor" strokeWidth="1.875" strokeLinejoin="round" />
      <path d="M13.25 7.38C13.94 8.08 14.32 9.02 14.32 10C14.32 10.98 13.94 11.92 13.25 12.63" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" />
      <path d="M15.75 4.88C17.11 6.23 17.87 8.08 17.87 10C17.87 11.92 17.11 13.77 15.75 15.13" stroke="currentColor" strokeWidth="1.875" strokeLinecap="round" />
    </svg>
  );
}

function useSound() {
  const s = useCCState();
  const m = useMusic();
  const f = useTileFlags();
  const muted = f.sound === "muted" || s.muted || s.volume === 0;
  const playing = f.sound ? f.sound === "playing" : !muted && m.playing;
  const phones = (f.output ?? s.output) === "headphones";
  return { s, muted, playing, phones, device: phones ? "Aura Buds Pro" : "Speakers", sub: phones ? "Bluetooth" : "Realtek audio" };
}

/** The volume slider (Figma 56 x 4 track, 12px knob): drag the knob, arrow keys, or the wheel over the tile in 2% steps. */
function VolumeSlider({ width = 56, onBubble }: { width?: number; onBubble?: () => void }) {
  const { s, muted } = useSound();
  const track = useRef<HTMLSpanElement>(null);
  const v = s.volume;
  const set = (n: number) => {
    dispatchCC({ type: "volume", value: Math.max(0, Math.min(100, Math.round(n / 2) * 2)) });
    onBubble?.();
  };
  const onDown = (e: ReactPointerEvent) => {
    const el = track.current;
    if (!el || e.button !== 0) return;
    e.stopPropagation();
    const r = el.getBoundingClientRect();
    const at = (x: number) => set(((x - r.left) / r.width) * 100);
    at(e.clientX);
    const move = (ev: PointerEvent) => at(ev.clientX);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  };
  const onKey = (e: KeyboardEvent) => {
    const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 2 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -2 : e.key === "PageUp" ? 10 : e.key === "PageDown" ? -10 : 0;
    if (e.key === "Home") set(0);
    else if (e.key === "End") set(100);
    else if (!d) return;
    else set(v + d);
    e.preventDefault();
    e.stopPropagation();
  };
  return (
    <span
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label="Volume"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={v}
      aria-valuetext={muted ? `${v}%, muted` : `${v}%`}
      onPointerDown={onDown}
      onKeyDown={onKey}
      className={`td-slider relative block h-4 shrink-0 cursor-pointer touch-none ${muted ? "is-muted" : ""}`}
      style={{ width }}
    >
      <span className="td-slider-track absolute inset-x-0 top-1.5 block h-1 rounded-full" aria-hidden />
      <span className="td-slider-fill absolute left-0 top-1.5 block h-1 w-full origin-left rounded-full" style={{ transform: `scaleX(${v / 100})` }} aria-hidden />
      <span className="td-slider-knob absolute top-0.5 block h-3 w-3 rounded-full" style={{ transform: `translateX(${(v / 100) * width - 6}px)` }} aria-hidden />
    </span>
  );
}

function Meter({ playing }: { playing: boolean }) {
  if (!playing)
    return (
      <span className="flex h-4 w-[10px] shrink-0 items-center justify-between" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className="block h-[2px] w-[2px] rounded-full bg-[var(--ink-2)]" />
        ))}
      </span>
    );
  return (
    <span className="td-meter relative block h-4 w-[10px] shrink-0" data-loop="" aria-hidden>
      <span className="b1" />
      <span className="b2" />
      <span className="b3" />
    </span>
  );
}

export function SoundTile({ layout, edge, reduced }: { layout: TileLayout; edge: Edge; reduced: boolean }) {
  const { s, muted, playing, phones, device, sub } = useSound();
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("sound");
  const [bubble, setBubble] = useState(0);
  const timer = useRef(0);
  const showBubble = () => {
    setBubble((b) => b + 1);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setBubble(0), 1200);
  };
  useEffect(() => () => window.clearTimeout(timer.current), []);
  // The wheel over the tile: 2% steps (Figma: the number shows in a bubble for 1.2 s).
  const wrap = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      e.stopPropagation();
      const cur = (document.querySelector("[data-tile=sound] [role=slider]")?.getAttribute("aria-valuenow") ?? "64") as string;
      dispatchCC({ type: "volume", value: Math.max(0, Math.min(100, Number(cur) + (e.deltaY < 0 ? 2 : -2))) });
      showBubble();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);
  const label = `${device}, ${muted ? "muted" : `volume ${s.volume}%`}`;
  return (
    <span ref={wrap} className="td-hov relative flex shrink-0" data-open={open ? "" : undefined}>
      {layout === "full" ? (
        <span data-tile="sound" className={`td-tile gc-surface flex h-10 shrink-0 items-center gap-2.5 rounded-[20px] pl-3 pr-4 ${muted ? "is-muted" : ""}`}>
          <button ref={btn} type="button" aria-label={`${muted ? "Unmute" : "Mute"}. ${label}`} aria-pressed={muted} onClick={() => dispatchCC({ type: "mute" })} className="td-glyph-btn grid h-7 w-7 place-items-center rounded-full">
            <span className="td-swap" key={muted ? "m" : phones ? "h" : "s"}>
              <OutputGlyph muted={muted} phones={phones} />
            </span>
          </button>
          <VolumeSlider onBubble={showBubble} />
          {!muted && <Meter playing={playing} />}
        </span>
      ) : (
        <button
          ref={btn}
          type="button"
          data-tile="sound"
          aria-label={label}
          aria-haspopup="dialog"
          aria-expanded={open}
          onClick={(e) => toggleFlyout("sound", e)}
          className="td-tile gc-surface grid h-10 w-10 shrink-0 place-items-center rounded-[20px]"
        >
          <OutputGlyph muted={muted} phones={phones} />
        </button>
      )}
      {bubble > 0 && (
        <span className={`td-bubble gc-surface gc-raised is-${edge}`} key={bubble} aria-hidden>
          {s.volume}%
        </span>
      )}
      {!bubble && (
        <Card edge={edge}>
          <span className="td-card-title">{device}</span>
          <span className="td-card-sub">{muted ? "Muted" : sub}</span>
        </Card>
      )}
      {layout === "icon" && (
        <Flyout id="sound" anchor={btn} edge={edge} align="center" label="Sound" reduced={reduced} width={240} className="rounded-[20px] p-4">
          <div className="flex flex-col gap-3">
            <div className="flex items-baseline justify-between">
              <span className="t-title text-[var(--ink)]">{device}</span>
              <span className="t-caption text-[var(--ink-2)]">{sub}</span>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" aria-label={muted ? "Unmute" : "Mute"} aria-pressed={muted} data-fly-first onClick={() => dispatchCC({ type: "mute" })} className="td-glyph-btn grid h-8 w-8 place-items-center rounded-full">
                <OutputGlyph muted={muted} phones={phones} />
              </button>
              <VolumeSlider width={140} />
              <span className="t-caption w-8 text-right tabular-nums text-[var(--ink-2)]">{s.volume}%</span>
            </div>
          </div>
        </Flyout>
      )}
    </span>
  );
}

/* ---------- Clock ---------- */

/** The day line (Figma 427:60805): a bar from sunrise to midnight; daylight in the accent, the night so far in ink, a marker for now. */
const SUNRISE = 7 * 60 + 5;
const SUNSET = 16 * 60 + 29;
function DayLine({ mins }: { mins: number }) {
  const span = 24 * 60 - SUNRISE;
  const sun = ((SUNSET - SUNRISE) / span) * 48;
  const now = Math.max(0, Math.min(1, (mins - SUNRISE) / span)) * 48;
  return (
    <span className="relative block h-1.5 w-12" aria-hidden>
      <span className="absolute left-0 top-[1.5px] block h-[3px] w-12 rounded-[1.5px] bg-[var(--td-track)]" />
      <span className="absolute left-0 top-[1.5px] block h-[3px] rounded-l-[1.5px] bg-[var(--td-accent)]" style={{ width: sun }} />
      <span className="td-night absolute left-0 top-[1.5px] block h-[3px] w-12 origin-left rounded-[1.5px] bg-[var(--ink-3)]" style={{ transform: `translateX(${sun}px) scaleX(${Math.max(0, now - sun) / 48})` }} />
      <span className="td-now absolute left-0 top-0 block h-1.5 w-0.5 rounded-[1px] bg-[var(--ink)]" style={{ transform: `translateX(${now - 1}px)` }} />
    </span>
  );
}

export function ClockTile({ layout, edge, reduced, vertical }: { layout: "full" | "compact"; edge: Edge; reduced: boolean; vertical?: boolean }) {
  const now = useMinuteLive();
  const p = clockParts(now);
  const btn = useRef<HTMLButtonElement>(null);
  const open = useFlyoutOpen("calendar");
  const fmt = (tz: string) => {
    const t = sampleInstant(now ?? new Date(2026, 11, 5, 21, 27));
    return `${t.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: tz })}, ${t.toLocaleDateString("en-GB", { weekday: "short", timeZone: tz })}`;
  };
  const [hh, mm] = p.time.split(":");
  return (
    <span className="td-hov relative flex shrink-0" data-open={open ? "" : undefined}>
      <button
        ref={btn}
        type="button"
        data-tile="clock"
        aria-label={`${p.time}, ${p.date}. Opens the calendar.`}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={(e) => toggleFlyout("calendar", e)}
        className={`td-tile gc-surface flex shrink-0 items-center rounded-[20px] ${
          vertical ? "h-11 w-11 flex-col justify-center gap-0.5 rounded-[14px]" : layout === "full" ? "h-10 gap-2.5 px-4" : "h-10 flex-col justify-center px-4"
        }`}
      >
        <span className={`td-time tabular-nums ${vertical ? "is-small" : ""}`}>
          {hh}:
          <span className="td-mm" key={mm} data-reduced={reduced ? "" : undefined}>
            {mm}
          </span>
        </span>
        {layout === "full" && !vertical ? (
          <span className="flex flex-col gap-[5px]">
            <span className="t-caption whitespace-nowrap text-[var(--ink-2)]">{p.short}</span>
            <DayLine mins={p.mins} />
          </span>
        ) : (
          <span className={`whitespace-nowrap text-[var(--ink-2)] ${vertical ? "text-[10px] leading-3" : "t-caption"}`}>{vertical ? p.short.split(" ").slice(0, 2).join(" ") : p.short}</span>
        )}
      </button>
      <Card edge={edge} wide>
        <span className="t-caption text-[var(--ink-2)]">Next</span>
        <span className="td-next mt-1.5 flex flex-col pl-2">
          <span className="text-[12px] font-semibold leading-4 text-[var(--ink)]">{NEXT_EVENT.title}</span>
          <span className="t-caption text-[var(--ink-2)]">{NEXT_EVENT.when}</span>
        </span>
        <span className="td-line my-2 block" aria-hidden />
        {WORLD_CLOCKS.map((c) => (
          <span key={c.city} className="flex justify-between gap-6 py-0.5 text-[12px] font-medium leading-4 text-[var(--ink)]">
            <span>{c.city}</span>
            <span className="tabular-nums">{fmt(c.tz)}</span>
          </span>
        ))}
      </Card>
      <Flyout id="calendar" anchor={btn} edge={edge} label="Calendar" reduced={reduced} width={320} className="rounded-[24px] p-4">
        <CalendarBody />
      </Flyout>
    </span>
  );
}

export { flyouts };
