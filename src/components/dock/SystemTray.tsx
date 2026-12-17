"use client";

import { KitEdit16 } from "@/components/icons/kitset/KitEdit16";
import { useRef } from "react";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { edit } from "@/lib/editMode";
import type { BatteryStyle, Edge } from "@/lib/dockSetup";
import { BatteryTileGroup, ClockTile, SoundTile, TILE_W, WifiTile, type TileLayout } from "./SystemTiles";
import { Flyout, openFlyout } from "./Flyout";
import { PART_W, TrayBell, TrayLanguage, TrayOverflow, TrayPrivacy } from "./TrayParts";
import { notes, notesStore, useStore } from "./store";

/**
 * Round 16: the dock's tray, in the order of the Figma taskbar (466:27477):
 * privacy dots, the overflow chevron, the keyboard language, the bell, Battery,
 * Wi-Fi, Sound and the Clock. What shows, and how wide, is the dock's call
 * (the collapse rules in Dock.tsx): the plan below.
 */

export type TrayPlan = {
  /** Battery, Wi-Fi and Sound: full tiles, or icon-only (they collapse first). */
  tiles: TileLayout;
  /** The privacy dots and the language tile (they hide before any widget does). */
  extras: boolean;
  /** Privacy dots only show while something is in use. */
  privacy: boolean;
  /** The Clock never drops: full from 1024 up, Compact below. */
  clock: "full" | "compact";
};

const G = 6;

/** The tray's length along a bottom or top dock (fixed widths, so it's never measured). */
export function trayLength(p: TrayPlan, battery: BatteryStyle) {
  const bat = battery === "ring" ? TILE_W.batteryRing : battery === "dots" ? TILE_W.batteryDots : TILE_W.battery;
  const w = [
    p.extras && p.privacy ? PART_W.privacy : 0,
    PART_W.overflow,
    p.extras ? PART_W.language : 0,
    PART_W.bell,
    bat[p.tiles],
    TILE_W.wifi[p.tiles],
    TILE_W.sound[p.tiles],
    p.clock === "full" ? TILE_W.clock.full : TILE_W.clock.icon,
  ].filter(Boolean);
  return w.reduce((a, b) => a + b, 0) + G * (w.length - 1);
}

export function SystemTray({ plan, edge, reduced, still, battery }: { plan: TrayPlan; edge: Edge; reduced: boolean; still: boolean; battery: BatteryStyle }) {
  return (
    <>
      {plan.extras && plan.privacy && <TrayPrivacy edge={edge} reduced={reduced} />}
      <TrayOverflow edge={edge} reduced={reduced} />
      {plan.extras && <TrayLanguage edge={edge} reduced={reduced} />}
      <TrayBell edge={edge} reduced={reduced} />
      <BatteryTileGroup layout={plan.tiles} edge={edge} style={battery} reduced={reduced} still={still} />
      <WifiTile layout={plan.tiles} edge={edge} reduced={reduced} />
      <SoundTile layout={plan.tiles} edge={edge} reduced={reduced} />
      <ClockTile layout={plan.clock} edge={edge} reduced={reduced} />
    </>
  );
}

/** A side dock's tray (Figma 475:28721): the bell, Wi-Fi, Sound and Battery as icons, and the compact clock. */
export function SideTray({ edge, reduced, still, battery }: { edge: Edge; reduced: boolean; still: boolean; battery: BatteryStyle }) {
  return (
    <>
      <TrayBell edge={edge} reduced={reduced} />
      <WifiTile layout="icon" edge={edge} reduced={reduced} />
      <SoundTile layout="icon" edge={edge} reduced={reduced} />
      <BatteryTileGroup layout="icon" edge={edge} style={battery} reduced={reduced} still={still} />
      <ClockTile layout="compact" edge={edge} reduced={reduced} vertical />
    </>
  );
}
/** A side dock's tray length (bell, three icons, the clock, their gaps). */
export const SIDE_TRAY_LEN = 4 * 40 + 44 + 4 * G;

/**
 * The pill dock's end (Figma 475:28875): the Clock and the Battery as an icon.
 * The rest waits in the tray menu, which the battery opens: Wi-Fi, sound, Do not
 * disturb, the notifications, and Edit (where the dock's shape changes back).
 */
export function PillTray({ edge, reduced, still, battery }: { edge: Edge; reduced: boolean; still: boolean; battery: BatteryStyle }) {
  const anchor = useRef<HTMLSpanElement>(null);
  return (
    <>
      <ClockTile layout="full" edge={edge} reduced={reduced} />
      <span ref={anchor} className="flex shrink-0">
        <BatteryTileGroup layout="icon" edge={edge} style={battery} reduced={reduced} still={still} onMenu={() => openFlyout("tray-menu", false)} />
      </span>
      <Flyout id="tray-menu" anchor={anchor} edge={edge} align="dock-end" label="Tray" reduced={reduced} width={300} className="rounded-[20px] p-4">
        <TrayMenu />
      </Flyout>
    </>
  );
}


function TrayMenu() {
  const cc = useCCState();
  const n = useStore(notesStore);
  const row = "td-row flex items-center justify-between gap-3 rounded-[10px] px-2 py-2 text-left";
  return (
    <div className="flex flex-col gap-1">
      <span className="t-title px-2 pb-1 text-[var(--ink)]">Tray</span>
      <button type="button" role="switch" aria-checked={cc.wifi} data-fly-first onClick={() => dispatchCC({ type: "toggle", key: "wifi" })} className={row}>
        <span className="flex flex-col">
          <span className="text-[13px] font-semibold leading-4 text-[var(--ink)]">Wi-Fi</span>
          <span className="t-caption text-[var(--ink-2)]">{cc.wifi ? "Home" : "Off"}</span>
        </span>
        <span className={`td-switch ${cc.wifi ? "is-on" : ""}`} aria-hidden>
          <span className="td-switch-knob" />
        </span>
      </button>
      <button type="button" aria-pressed={cc.muted} onClick={() => dispatchCC({ type: "mute" })} className={row}>
        <span className="flex flex-col">
          <span className="text-[13px] font-semibold leading-4 text-[var(--ink)]">Sound</span>
          <span className="t-caption text-[var(--ink-2)]">{cc.muted ? "Muted" : `Speakers, ${cc.volume}%`}</span>
        </span>
        <span className="t-caption text-[var(--ink-2)]">{cc.muted ? "Unmute" : "Mute"}</span>
      </button>
      <button type="button" role="switch" aria-checked={cc.dnd} onClick={() => dispatchCC({ type: "toggle", key: "dnd" })} className={row}>
        <span className="text-[13px] font-semibold leading-4 text-[var(--ink)]">Do not disturb</span>
        <span className={`td-switch ${cc.dnd ? "is-on" : ""}`} aria-hidden>
          <span className="td-switch-knob" />
        </span>
      </button>
      <button type="button" onClick={notes.seen} className={row}>
        <span className="text-[13px] font-semibold leading-4 text-[var(--ink)]">Notifications</span>
        <span className="t-caption text-[var(--ink-2)]">{n.groups.reduce((a, g) => a + g.items.length, 0)} waiting</span>
      </button>
      <span className="td-line my-1" aria-hidden />
      <button
        type="button"
        onClick={() => {
          edit.start();
        }}
        className={`${row} justify-start`}
      >
        <KitEdit16 aria-hidden style={{ width: 16, height: 16 }} />
        <span className="text-[13px] font-semibold leading-4 text-[var(--ink)]">Edit the dock</span>
      </button>
    </div>
  );
}
