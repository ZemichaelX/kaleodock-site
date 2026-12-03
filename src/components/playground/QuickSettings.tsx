"use client";

import { Airplane20Regular, Battery820Regular, WeatherMoon16Filled, WifiOff20Regular } from "@fluentui/react-icons";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent } from "react";
import { BatterySaverGlyph, IconSwap, WifiGlyph } from "@/components/motion";
import { Panel, volumeGlyph, volumePreset } from "@/components/sections/control/Panel";
import { INITIAL, dimness, reduce, summary, warmth, type CCAction, type CCState } from "@/components/sections/control/model";
import { useEditing } from "@/lib/editMode";
import { useScene } from "@/lib/state";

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

/** The button's length along the dock: 8px padding, three 18px glyphs, 6px apart. */
export const QS_LEN = 82;

/* ---------- State, shared by the button, the panel and the overlays ---------- */

let state: CCState = INITIAL;
const listeners = new Set<() => void>();
function dispatch(a: CCAction) {
  state = reduce(state, a);
  listeners.forEach((fn) => fn());
}
function useQuickSettings(): CCState {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => INITIAL,
  );
}

const GLYPH = { width: 18, height: 18 };

/**
 * Night light warms the hero desktop and lowering the brightness darkens it,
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

export function QuickSettings({ vertical, edge, marginBottom, lift }: { vertical: boolean; edge: "bottom" | "left" | "right"; marginBottom: number; lift: number }) {
  const s = useQuickSettings();
  const { style } = useScene();
  const editing = useEditing();
  const panelId = useId();
  const wrap = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const firstRef = useRef<HTMLButtonElement>(null);
  // The panel mounts on the first open (nothing extra in the hero at load), then stays.
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const focusOnOpen = useRef(false);

  // Edit mode takes the dock over: the panel closes.
  const [wasEditing, setWasEditing] = useState(editing);
  if (editing !== wasEditing) {
    setWasEditing(editing);
    if (editing && open) setOpen(false);
  }

  const show = () => {
    if (mounted) return setOpen(true);
    setMounted(true);
    // One frame closed first, so the panel's CSS transition runs on the first open too.
    requestAnimationFrame(() => requestAnimationFrame(() => setOpen(true)));
  };
  const close = (refocus: boolean) => {
    setOpen(false);
    if (refocus) btn.current?.focus();
  };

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
  // Clear of the dock's top edge (bottom dock), or of its side (side docks), by 12px.
  const place: CSSProperties = vertical
    ? {
        bottom: 0,
        marginLeft: 0,
        left: edge === "left" ? `calc(100% + ${lift + 12}px)` : "auto",
        right: edge === "right" ? `calc(100% + ${lift + 12}px)` : "auto",
        transformOrigin: edge === "left" ? "0% 100%" : "100% 100%",
      }
    : { bottom: `calc(100% + ${lift + 12}px)` };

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
        className={`edit-btn qs-btn relative flex items-center justify-center rounded-[12px] ${vertical ? "w-10 flex-col gap-1.5 py-2" : "h-10 gap-1.5 px-2"} ${open ? "is-on" : ""}`}
        style={vertical ? { height: QS_LEN } : { width: QS_LEN }}
      >
        <span className="grid h-[18px] w-[18px] place-items-center" aria-hidden>
          <IconSwap k={s.airplane ? "air" : s.wifi ? "on" : "off"} preset={s.airplane ? "glide" : "fade"} size={18}>
            {s.airplane ? <Airplane20Regular style={GLYPH} /> : s.wifi ? <WifiGlyph on variant="regular" size={18} appear /> : <WifiOff20Regular style={GLYPH} />}
          </IconSwap>
        </span>
        <span className="grid h-[18px] w-[18px] place-items-center" aria-hidden>
          <IconSwap k={vol.key} preset={volumePreset(vol.key)} size={18}>
            <vol.Icon style={GLYPH} />
          </IconSwap>
        </span>
        <span className="relative grid h-[18px] w-[18px] place-items-center" aria-hidden>
          <IconSwap k={s.saver ? "saver" : "bat"} size={18}>
            {s.saver ? <BatterySaverGlyph on variant="regular" size={18} appear /> : <Battery820Regular style={GLYPH} />}
          </IconSwap>
        </span>
        {/* Do not disturb: a small moon on the button's corner, so the button never changes size. */}
        <span className={`qs-dnd absolute grid h-4 w-4 place-items-center rounded-full ${s.dnd ? "is-on" : ""}`} aria-hidden>
          <WeatherMoon16Filled style={{ width: 10, height: 10 }} />
        </span>
      </button>

      {mounted && (
        <div
          ref={panel}
          id={panelId}
          role="dialog"
          aria-label="Control Center"
          inert={!open}
          data-open={open ? "" : undefined}
          className={`cc-panel qs-panel demo-glass ${glass} absolute text-left`}
          style={{ borderRadius: 16, ...place }}
        >
          <Panel s={s} dispatch={dispatch} firstRef={firstRef} />
        </div>
      )}
    </span>
  );
}
