/**
 * Round 32: Kaleo's own system glyphs (design/system-glyphs, Figma "System glyph" 910:3603),
 * drawn inline in currentColor from scripts/system-glyphs.mjs.
 *
 * - Tray weight (`set="tray20"`): the dock's tray tiles only, every dock on the site.
 * - Regular weight (`reg20`, `reg16`): Control Center, the Island, flyouts.
 * - Widgets, menus and the Windows 11 taskbar keep Fluent UI System Icons.
 *
 * Layers: ink in currentColor; dim (unused Wi-Fi segments and speaker waves) at 35% of it;
 * warn and crit (battery 20 and 10) in --sg-warn and --sg-crit, which default to the state
 * tokens (the dock's battery tile sets them to its level inks).
 */
import type { CSSProperties, SVGProps } from "react";
import { SYS_GLYPHS, type SysLayer } from "./sysGlyphData";

type Sets = typeof SYS_GLYPHS;
export type SysSet = keyof Sets;
export type SysName<S extends SysSet> = keyof Sets[S] & string;

const FILL: Record<SysLayer, string> = {
  i: "currentColor",
  d: "currentColor",
  w: "var(--sg-warn, var(--kd-state-warn, #6A4208))",
  c: "var(--sg-crit, var(--kd-state-down, #9A2B18))",
};

type Props<S extends SysSet> = Omit<SVGProps<SVGSVGElement>, "name"> & { set: S; name: SysName<S>; style?: CSSProperties };

export function SysGlyph<S extends SysSet>({ set, name, ...rest }: Props<S>) {
  const size = set === "reg16" ? 16 : 20;
  const parts = (SYS_GLYPHS[set] as Record<string, readonly (readonly [SysLayer, string])[]>)[name];
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} fill="none" aria-hidden focusable="false" {...rest}>
      {parts.map(([layer, d], i) => (
        <path key={i} d={d} fill={FILL[layer]} fillOpacity={layer === "d" ? 0.35 : undefined} data-l={layer === "d" ? "dim" : undefined} />
      ))}
    </svg>
  );
}

/* ---------- Picking the state (README "Picking the state at runtime") ---------- */

/** Battery: the nearest 10; 20 is low, 10 critical; while charging, charging-<level>; saver wins. */
export function batteryName(level: number, charging: boolean, saver = false): SysName<"tray20"> {
  if (saver) return "battery-saver";
  const step = Math.max(0, Math.min(10, Math.round(level / 10))) * 10;
  if (charging) return `battery-charging-${step}` as SysName<"tray20">;
  return (step === 20 ? "battery-20-low" : step === 10 ? "battery-10-critical" : `battery-${step}`) as SysName<"tray20">;
}

/** Speaker: mute, headphones, then 0 at 0%, 1 from 1 to 49%, 2 from 50%. */
export function speakerName(volume: number, muted: boolean, phones: boolean): "speaker-mute" | "headphones-default" | "speaker-0" | "speaker-1" | "speaker-2" {
  if (muted) return "speaker-mute";
  if (phones) return "headphones-default";
  return volume <= 0 ? "speaker-0" : volume < 50 ? "speaker-1" : "speaker-2";
}

/** Wi-Fi bars from a state: strong 4, weak 2, connecting 1, off. */
export function wifiName(state: "strong" | "weak" | "connecting" | "off"): "wi-fi-4" | "wi-fi-2" | "wi-fi-1" | "wi-fi-off" {
  return state === "off" ? "wi-fi-off" : state === "connecting" ? "wi-fi-1" : state === "weak" ? "wi-fi-2" : "wi-fi-4";
}
