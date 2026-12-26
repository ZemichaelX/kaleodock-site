"use client";

import { POPOVER_GAP } from "@/lib/trayHeight";
import { measureSoon } from "@/lib/heroLegibility";
import { clockParts, useHour12, useMinuteLive } from "@/lib/state";

import { KitBatteryHigh16 } from "@/components/icons/kitset/KitBatteryHigh16";
import { KitBatterySaver16 } from "@/components/icons/kitset/KitBatterySaver16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitPlane20 } from "@/components/icons/kitset/KitPlane20";
import { KitWifi16 } from "@/components/icons/kitset/KitWifi16";
import { KitWifiOff20 } from "@/components/icons/kitset/KitWifiOff20";
import { useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { IconSwap } from "@/components/motion";
import { Panel, volumeGlyph, volumePreset } from "@/components/sections/control/Panel";
import { INITIAL, dimness, summary, warmth } from "@/components/sections/control/model";
import { dispatchCC, useCCState } from "@/components/sections/control/store";
import { useEditingLate } from "@/lib/editMode";
import { useSceneFlags } from "@/lib/state";

/**
 * Quick settings in the hero dock (owner, round 9, B6): the Control Center
 * button of the app's dock. Three status glyphs (Wi-Fi, volume, battery) that
 * reflect the state, and a moon badge for Do not disturb; a click opens the
 * same Control Center panel as the Control Center section (Panel.tsx and its
 * model), rising from the dock.
 *
 * It sits in the dock's system group, never scrolls and never magnifies. Its
 * size is fixed (QS_LEN), so a setting changing never resizes the dock. The
 * state lives in a small store here: only this button, its panel and the
 * screen overlays re-render when a setting changes, never the dock.
 */

/** The button's length along the dock (round 15, Figma tray): 6px in, three 16px glyphs, 10px apart. */
export const QS_LEN = 80;
/** The clock and date after the status glyphs, from 1024 up: 10px, then 48px. */
export const QS_CLOCK = 58;

/* ---------- State: shared with the Control Center section (control/store.ts) ---------- */

const dispatch = dispatchCC;
const useQuickSettings = useCCState;

const GLYPH = { width: 16, height: 16 };

/**
 * Warm screen warms the hero desktop and lowering the brightness darkens it,
 * as plain overlays (opacity only), as in the Control Center section. The hero
 * shows as it is at the starting brightness: only going below it dims.
 */
export function QuickSettingsOverlay() {
  const s = useQuickSettings();
  const warm = warmth(s);
  const dim = Math.max(0, dimness(s) - dimness(INITIAL));
  return (
    <>
      <span className="cc-overlay pointer-events-none absolute inset-0 block bg-[#FF9440]" style={{ opacity: warm, visibility: warm ? "visible" : "hidden" }} aria-hidden />
      <span className="cc-overlay pointer-events-none absolute inset-0 block bg-[#08090B]" style={{ opacity: dim, visibility: dim > 0.001 ? "visible" : "hidden" }} aria-hidden />
    </>
  );
}

export function QuickSettings({ vertical, edge, marginBottom, lift, clock = false }: { vertical: boolean; edge: "bottom" | "left" | "right"; marginBottom: number; lift: number; clock?: boolean }) {
  const s = useQuickSettings();
  const { style } = useSceneFlags();
  const editing = useEditingLate();
  const panelId = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  // The panel mounts on the first open (nothing extra in the hero at load), then stays.
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  // Hidden (display: none) until its first open, like the edit tray.
  const [opened, setOpened] = useState(false);
  if (open && !opened) setOpened(true);
  const focusOnOpen = useRef(false);

  // Edit mode takes the dock over: the panel closes.
  const [wasEditing, setWasEditing] = useState(editing);
  if (editing !== wasEditing) {
    setWasEditing(editing);
    if (editing && open) setOpen(false);
  }

  const show = () => {
    setMounted(true);
    setOpen(true);
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) btn.current?.focus();
  };

  // Round 15: the panel takes the ink of the wallpaper behind it once it is open.
  useEffect(() => {
    if (open) measureSoon();
  }, [open]);

  // Opened from the keyboard: focus moves to the first tile.
  useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    firstRef.current?.focus();
  }, [open]);

  // A press anywhere else closes it, as on the desktop. Listened for only while open.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [open]);

  // The wheel over the panel belongs to it, not to the dock's app strip.
  useEffect(() => {
    const el = panel.current;
    if (!el) return;
    const stop = (e: WheelEvent) => e.stopPropagation();
    el.addEventListener("wheel", stop, { passive: true });
    return () => el.removeEventListener("wheel", stop);
  }, [mounted]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && open) {
      e.preventDefault();
      e.stopPropagation();
      close(true);
      return;
    }
    // Arrow keys inside the panel stay in it (the dock's toolbar keys don't take them).
    if (open && panel.current?.contains(e.target as Node)) e.stopPropagation();
  };

  const vol = volumeGlyph(s);
  const glass = style === "solid" ? "is-solid" : "is-frost";
  // Clear of the dock's top edge (bottom dock), or of its side (side docks), by POPOVER_GAP.
  const place: CSSProperties = vertical
    ? {
        bottom: 0,
        marginLeft: 0,
        left: edge === "left" ? `calc(100% + ${lift + POPOVER_GAP}px)` : "auto",
        right: edge === "right" ? `calc(100% + ${lift + POPOVER_GAP}px)` : "auto",
        transformOrigin: edge === "left" ? "0% 100%" : "100% 100%",
      }
    : { bottom: `calc(100% + ${lift + POPOVER_GAP}px)` };

  return (
    <span ref={wrap} className={`relative shrink-0 ${vertical ? "self-center" : "self-end"}`} style={vertical ? undefined : { marginBottom }} onKeyDown={onKey}>
      <button
        ref={btn}
        type="button"
        data-cc-status
        onClick={(e) => {
          if (editing) return;
          if (open) return close(false);
          focusOnOpen.current = e.detail === 0;
          show();
        }}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={mounted ? panelId : undefined}
        aria-disabled={editing || undefined}
        aria-label={summary(s)}
        title="Quick settings"
        className={`edit-btn qs-btn relative flex items-center rounded-[12px] ${vertical ? "w-10 flex-col justify-center gap-1.5 py-2" : "h-8 justify-start gap-2.5 px-1.5"} ${open ? "is-on" : ""}`}
        style={vertical ? { height: QS_LEN } : { width: QS_LEN + (clock ? QS_CLOCK : 0) }}
      >
        {/* Round 35: Kitset's tray states (assets/kitset/mapping.json): Wi-Fi, Off, Airplane mode, battery, Saver. */}
        <span className="grid h-4 w-4 place-items-center" aria-hidden>
          <IconSwap k={s.airplane ? "air" : s.wifi ? "on" : "off"} preset={s.airplane ? "glide" : "fade"} size={16}>
            {s.airplane ? <KitPlane20 style={GLYPH} /> : s.wifi ? <KitWifi16 /> : <KitWifiOff20 style={GLYPH} />}
          </IconSwap>
        </span>
        <span className="grid h-4 w-4 place-items-center" aria-hidden>
          <IconSwap k={vol.key} preset={volumePreset(vol.key)} size={16}>
            <vol.Icon />
          </IconSwap>
        </span>
        <span className="relative grid h-4 w-4 place-items-center" aria-hidden>
          <IconSwap k={s.saver ? "saver" : "bat"} size={16}>
            {s.saver ? <KitBatterySaver16 /> : <KitBatteryHigh16 />}
          </IconSwap>
        </span>
        {clock && !vertical && <StatusClock />}
        {/* Do not disturb: a small moon on the button's corner, so the button never changes size. */}
        <span className={`qs-dnd absolute grid h-4 w-4 place-items-center rounded-full ${s.dnd ? "is-on" : ""}`} aria-hidden>
          <KitMoon16 style={{ width: 10, height: 10 }} />
        </span>
      </button>

      {mounted && (
        <div
          ref={panel}
          id={panelId}
          role="dialog"
          aria-label="Control Center"
          hidden={!open && !opened}
          inert={!open}
          data-open={open ? "" : undefined}
          className={`cc-panel qs-panel demo-glass dg-panel ${glass} absolute text-left`}
          style={{ borderRadius: 16, ...place }}
        >
          <Panel s={s} dispatch={dispatch} firstRef={firstRef} />
        </div>
      )}
    </span>
  );
}

/** The taskbar clock in the status cluster (Figma dock): the visitor's own time, the date under it. */
function StatusClock() {
  const now = useMinuteLive();
  // KD-467: the visitor's 12 or 24 hours (the hero's real clock).
  const p = clockParts(now, useHour12());
  return (
    <span className="flex min-w-12 flex-col items-end leading-none" aria-hidden>
      <span className="t-title whitespace-nowrap tabular-nums text-[var(--ink)]">{now ? p.time : "\u00a0"}</span>
      <span className="t-caption mt-0.5 whitespace-nowrap text-[var(--ink-2)]">{now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : "\u00a0"}</span>
    </span>
  );
}
