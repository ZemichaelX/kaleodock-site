/**
 * The system glyphs (tray, Control Center, the Island, flyouts), drawn with Kitset (round 35,
 * assets/kitset/mapping.json "tray_states"). Round 32's own set (Figma 910:3603) is retired;
 * the names stay, so every caller keeps its state logic.
 *
 * - Sets: `tray20` (the dock's tray tiles) and `reg20` at 20 px, `reg16` at 16 px. Kitset has one
 *   weight per box (1.5 at 20, 1.25 at 16), so tray20 and reg20 draw the same.
 * - Live levels (Wi-Fi bars, volume) are twotone, always in ink: the part not reached is the
 *   light layer at 50%. A full level is line (wifi, volume-high).
 * - Battery is line at every level, the bar width the charge. At 20% and 10% the glyph takes
 *   --sg-warn and --sg-crit (the state tokens; the dock's battery tile sets them to its level inks).
 */
import type { CSSProperties, SVGProps } from "react";
import { KitSunset20 } from "@/components/icons/kitset/KitSunset20";
import { KitSunset16 } from "@/components/icons/kitset/KitSunset16";
import { KitBattery20 } from "@/components/icons/kitset/KitBattery20";
import { KitBatteryCharging20 } from "@/components/icons/kitset/KitBatteryCharging20";
import { KitBatteryFull20 } from "@/components/icons/kitset/KitBatteryFull20";
import { KitBatteryHalf20 } from "@/components/icons/kitset/KitBatteryHalf20";
import { KitBatteryHigh20 } from "@/components/icons/kitset/KitBatteryHigh20";
import { KitBatteryLow20 } from "@/components/icons/kitset/KitBatteryLow20";
import { KitBatteryQuarter20 } from "@/components/icons/kitset/KitBatteryQuarter20";
import { KitBatterySaver20 } from "@/components/icons/kitset/KitBatterySaver20";
import { KitBell16 } from "@/components/icons/kitset/KitBell16";
import { KitBell20 } from "@/components/icons/kitset/KitBell20";
import { KitBellDot20 } from "@/components/icons/kitset/KitBellDot20";
import { KitBellOff16 } from "@/components/icons/kitset/KitBellOff16";
import { KitBellOff20 } from "@/components/icons/kitset/KitBellOff20";
import { KitBluetooth16 } from "@/components/icons/kitset/KitBluetooth16";
import { KitBluetooth20 } from "@/components/icons/kitset/KitBluetooth20";
import { KitBluetoothOff16 } from "@/components/icons/kitset/KitBluetoothOff16";
import { KitBluetoothOff20 } from "@/components/icons/kitset/KitBluetoothOff20";
import { KitHeadphones16 } from "@/components/icons/kitset/KitHeadphones16";
import { KitHeadphones20 } from "@/components/icons/kitset/KitHeadphones20";
import { KitMicrophone16 } from "@/components/icons/kitset/KitMicrophone16";
import { KitMicrophone20 } from "@/components/icons/kitset/KitMicrophone20";
import { KitMicrophoneOff16 } from "@/components/icons/kitset/KitMicrophoneOff16";
import { KitMoonStar16 } from "@/components/icons/kitset/KitMoonStar16";
import { KitMoonStar20 } from "@/components/icons/kitset/KitMoonStar20";
import { KitPlane20 } from "@/components/icons/kitset/KitPlane20";
import { KitVolumeHigh16 } from "@/components/icons/kitset/KitVolumeHigh16";
import { KitVolumeHigh20 } from "@/components/icons/kitset/KitVolumeHigh20";
import { KitVolumeLowTwotone16 } from "@/components/icons/kitset/KitVolumeLowTwotone16";
import { KitVolumeLowTwotone20 } from "@/components/icons/kitset/KitVolumeLowTwotone20";
import { KitVolumeMediumTwotone16 } from "@/components/icons/kitset/KitVolumeMediumTwotone16";
import { KitVolumeMediumTwotone20 } from "@/components/icons/kitset/KitVolumeMediumTwotone20";
import { KitVolumeNoneTwotone16 } from "@/components/icons/kitset/KitVolumeNoneTwotone16";
import { KitVolumeNoneTwotone20 } from "@/components/icons/kitset/KitVolumeNoneTwotone20";
import { KitVolumeOff16 } from "@/components/icons/kitset/KitVolumeOff16";
import { KitVolumeOff20 } from "@/components/icons/kitset/KitVolumeOff20";
import { KitWifi16 } from "@/components/icons/kitset/KitWifi16";
import { KitWifi1Twotone20 } from "@/components/icons/kitset/KitWifi1Twotone20";
import { KitWifi20 } from "@/components/icons/kitset/KitWifi20";
import { KitWifi2Twotone20 } from "@/components/icons/kitset/KitWifi2Twotone20";
import { KitWifi3Twotone20 } from "@/components/icons/kitset/KitWifi3Twotone20";
import { KitWifiNoInternetTwotone20 } from "@/components/icons/kitset/KitWifiNoInternetTwotone20";
import { KitWifiOff16 } from "@/components/icons/kitset/KitWifiOff16";
import { KitWifiOff20 } from "@/components/icons/kitset/KitWifiOff20";
import type { KitIcon } from "@/components/icons/kitset/core";

type Entry = KitIcon | [KitIcon, "warn" | "crit"];

const WIFI = {
  "wi-fi-0": KitWifiNoInternetTwotone20,
  "wi-fi-1": KitWifi1Twotone20,
  "wi-fi-2": KitWifi2Twotone20,
  "wi-fi-3": KitWifi3Twotone20,
  "wi-fi-4": KitWifi20,
  "wi-fi-off": KitWifiOff20,
} satisfies Record<string, Entry>;

const SOUND = {
  "speaker-0": KitVolumeNoneTwotone20,
  "speaker-low": KitVolumeLowTwotone20,
  "speaker-1": KitVolumeMediumTwotone20,
  "speaker-2": KitVolumeHigh20,
  "speaker-mute": KitVolumeOff20,
  "headphones-default": KitHeadphones20,
} satisfies Record<string, Entry>;

const SOUND16 = {
  "speaker-0": KitVolumeNoneTwotone16,
  "speaker-low": KitVolumeLowTwotone16,
  "speaker-1": KitVolumeMediumTwotone16,
  "speaker-2": KitVolumeHigh16,
  "speaker-mute": KitVolumeOff16,
  "headphones-default": KitHeadphones16,
} satisfies Record<string, Entry>;

const BELL = { "bell-default": KitBell20, "bell-off": KitBellOff20, "bell-badge-slot": KitBellDot20 } satisfies Record<string, Entry>;

const BATTERY = {
  "battery-0": KitBattery20,
  "battery-10-critical": [KitBatteryLow20, "crit"],
  "battery-20-low": [KitBatteryLow20, "warn"],
  "battery-30": KitBatteryQuarter20,
  "battery-40": KitBatteryHalf20,
  "battery-50": KitBatteryHalf20,
  "battery-60": KitBatteryHigh20,
  "battery-70": KitBatteryHigh20,
  "battery-80": KitBatteryHigh20,
  "battery-90": KitBatteryFull20,
  "battery-100": KitBatteryFull20,
  "battery-charging-0": KitBatteryCharging20,
  "battery-charging-10": KitBatteryCharging20,
  "battery-charging-20": KitBatteryCharging20,
  "battery-charging-30": KitBatteryCharging20,
  "battery-charging-40": KitBatteryCharging20,
  "battery-charging-50": KitBatteryCharging20,
  "battery-charging-60": KitBatteryCharging20,
  "battery-charging-70": KitBatteryCharging20,
  "battery-charging-80": KitBatteryCharging20,
  "battery-charging-90": KitBatteryCharging20,
  "battery-charging-100": KitBatteryCharging20,
  "battery-saver": KitBatterySaver20,
} satisfies Record<string, Entry>;

const SETS = {
  tray20: { ...BATTERY, ...WIFI, ...SOUND, ...BELL, "mic-on": KitMicrophone20 },
  reg20: {
    ...WIFI,
    ...SOUND,
    "bluetooth-on": KitBluetooth20,
    "bluetooth-off": KitBluetoothOff20,
    "airplane-mode-default": KitPlane20,
    // Round 43 (Kitset tray_states.other): Warm screen is sunset; Night light (moon-star) is gone.
    "warm-screen-default": KitSunset20,
    "battery-saver": KitBatterySaver20,
    "battery-80": KitBatteryHigh20,
    "battery-charging-80": KitBatteryCharging20,
    "bell-default": KitBell20,
    "bell-off": KitBellOff20,
  },
  reg16: {
    ...SOUND16,
    "mic-on": KitMicrophone16,
    "mic-off": KitMicrophoneOff16,
    "bell-default": KitBell16,
    "bell-off": KitBellOff16,
    "wi-fi-4": KitWifi16,
    "wi-fi-off": KitWifiOff16,
    "bluetooth-on": KitBluetooth16,
    "bluetooth-off": KitBluetoothOff16,
    "warm-screen-default": KitSunset16,
  },
} satisfies Record<string, Record<string, Entry>>;

type Sets = typeof SETS;
export type SysSet = keyof Sets;
export type SysName<S extends SysSet> = keyof Sets[S] & string;

type Props<S extends SysSet> = Omit<SVGProps<SVGSVGElement>, "name" | "ref"> & { set: S; name: SysName<S>; style?: CSSProperties };

const STATE = { warn: "var(--sg-warn, var(--kd-state-warn, #6A4208))", crit: "var(--sg-crit, var(--kd-state-down, #9A2B18))" };

export function SysGlyph<S extends SysSet>({ set, name, style, ...rest }: Props<S>) {
  const entry = (SETS[set] as Record<string, Entry>)[name];
  const [Icon, state] = Array.isArray(entry) ? entry : [entry, undefined];
  return <Icon style={state ? { ...style, color: STATE[state] } : style} {...rest} />;
}

/* ---------- Picking the state ---------- */

/** Battery: the nearest 10; 20 is low, 10 critical; while charging, charging-<level>; saver wins. */
export function batteryName(level: number, charging: boolean, saver = false): SysName<"tray20"> {
  if (saver) return "battery-saver";
  const step = Math.max(0, Math.min(10, Math.round(level / 10))) * 10;
  if (charging) return `battery-charging-${step}` as SysName<"tray20">;
  return (step === 20 ? "battery-20-low" : step === 10 ? "battery-10-critical" : `battery-${step}`) as SysName<"tray20">;
}

/** Speaker (Kitset tray states): mute, headphones, then none at 0%, low to 33%, medium to 66%, high above. */
export function speakerName(volume: number, muted: boolean, phones: boolean): "speaker-mute" | "headphones-default" | "speaker-0" | "speaker-low" | "speaker-1" | "speaker-2" {
  if (muted) return "speaker-mute";
  if (phones) return "headphones-default";
  return volume <= 0 ? "speaker-0" : volume < 34 ? "speaker-low" : volume <= 66 ? "speaker-1" : "speaker-2";
}

/** Wi-Fi bars from a state: strong full, weak 2, connecting 1, off. */
export function wifiName(state: "strong" | "weak" | "connecting" | "off"): "wi-fi-4" | "wi-fi-2" | "wi-fi-1" | "wi-fi-off" {
  return state === "off" ? "wi-fi-off" : state === "connecting" ? "wi-fi-1" : state === "weak" ? "wi-fi-2" : "wi-fi-4";
}
