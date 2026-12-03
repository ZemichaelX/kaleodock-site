"use client";

import {
  Airplane20Filled,
  Airplane20Regular,
  Battery820Regular,
  BatterySaver20Filled,
  BatterySaver20Regular,
  Bluetooth20Filled,
  BluetoothDisabled20Regular,
  BrightnessHigh16Regular,
  BrightnessLow16Regular,
  Headphones16Regular,
  Headphones20Regular,
  Mic16Regular,
  MicOff16Regular,
  Speaker016Regular,
  Speaker020Regular,
  Speaker116Regular,
  Speaker120Regular,
  Speaker216Regular,
  Speaker220Regular,
  SpeakerMute16Regular,
  SpeakerMute20Regular,
  WeatherMoon20Filled,
  WeatherMoon20Regular,
  WeatherSunnyLow20Filled,
  WeatherSunnyLow20Regular,
  Wifi120Filled,
  WifiOff20Regular,
} from "@fluentui/react-icons";
import type { ComponentType, CSSProperties, Dispatch, ReactNode, Ref } from "react";
import { GLYPH, IconButton, SegmentedControl, T, useAAAccent } from "@/components/widgets/ui";
import { BATTERY, MIN_BRIGHTNESS, batteryLeft, type CCAction, type CCState, type Output, type ToggleKey } from "./model";

type Glyph = ComponentType<{ style?: CSSProperties; className?: string }>;

/** Tile glyphs are 20px; every control glyph (icon buttons, the output switch) is 16px. */
const TILE_GLYPH = { width: 20, height: 20 };

const TILES: { key: ToggleKey; label: string; on: Glyph; off: Glyph; sub?: string }[] = [
  { key: "wifi", label: "Wi-Fi", on: Wifi120Filled, off: WifiOff20Regular, sub: "Home" },
  { key: "bt", label: "Bluetooth", on: Bluetooth20Filled, off: BluetoothDisabled20Regular },
  { key: "airplane", label: "Airplane mode", on: Airplane20Filled, off: Airplane20Regular },
  { key: "dnd", label: "Do not disturb", on: WeatherMoon20Filled, off: WeatherMoon20Regular },
  { key: "night", label: "Night light", on: WeatherSunnyLow20Filled, off: WeatherSunnyLow20Regular },
  { key: "saver", label: "Battery saver", on: BatterySaver20Filled, off: BatterySaver20Regular },
];

type Level = "mute" | "phones" | "v0" | "v1" | "v2";
const level = (s: CCState): Level =>
  s.muted || s.volume === 0 ? "mute" : s.output === "headphones" ? "phones" : s.volume < 34 ? "v0" : s.volume < 67 ? "v1" : "v2";

const DOCK_GLYPH: Record<Level, Glyph> = { mute: SpeakerMute20Regular, phones: Headphones20Regular, v0: Speaker020Regular, v1: Speaker120Regular, v2: Speaker220Regular };
const PANEL_GLYPH: Record<Level, Glyph> = { mute: SpeakerMute16Regular, phones: Headphones16Regular, v0: Speaker016Regular, v1: Speaker116Regular, v2: Speaker216Regular };

/** The speaker glyph for a volume, mute and output, shared by the panel and the dock. */
export function volumeGlyph(s: CCState): { key: string; Icon: Glyph } {
  const k = level(s);
  return { key: k, Icon: DOCK_GLYPH[k] };
}

/**
 * A quick-setting tile: one face, and an accent layer under it that fades
 * and settles in when the setting turns on (opacity and transform only).
 */
function Tile({ t, on, onToggle, tileRef }: { t: (typeof TILES)[number]; on: boolean; onToggle: () => void; tileRef?: Ref<HTMLButtonElement> }) {
  const Icon = on ? t.on : t.off;
  return (
    <button
      ref={tileRef}
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      data-on={on ? "" : undefined}
      className="cc-tile relative isolate flex h-[52px] min-w-0 items-center gap-2.5 rounded-[12px] px-3 text-left"
    >
      <span className="cc-tile-on absolute inset-0 -z-[1] rounded-[12px]" aria-hidden />
      <Icon style={TILE_GLYPH} className="shrink-0" aria-hidden />
      <span className="min-w-0">
        <span className={`block truncate ${T.label} font-semibold`}>{t.label}</span>
        <span className={`cc-tile-sub block truncate ${T.cap}`}>{on ? (t.sub ?? "On") : "Off"}</span>
      </span>
    </button>
  );
}

/** A styled native range: the fill is a scaled bar behind it, the thumb is the input's own. */
function Slider({ label, value, min = 0, faded = false, onChange }: { label: string; value: number; min?: number; faded?: boolean; onChange: (v: number) => void }) {
  const p = (value - min) / (100 - min);
  return (
    <span className="relative block h-8 min-w-0 flex-1">
      {/* The track runs between the thumb's centres at either end, so the fill meets the thumb. */}
      <span className="absolute inset-x-[8px] top-[14px] block h-[4px] rounded-[2px] bg-[var(--ink-4)]" aria-hidden />
      <span
        className="cc-fill absolute inset-x-[8px] top-[14px] block h-[4px] origin-left rounded-[2px] bg-[var(--accent)]"
        style={{ transform: `scaleX(${p})`, opacity: faded ? 0.4 : 1 }}
        aria-hidden
      />
      <input
        type="range"
        min={min}
        max={100}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={`${value}%`}
        className="cc-range absolute inset-0 h-full w-full"
      />
    </span>
  );
}

const pct = `w-[36px] shrink-0 text-right ${T.label} font-semibold ${T.num} text-[var(--ink-2)]`;

const OUTPUTS: { value: Output; label: string; icon: ReactNode }[] = [
  { value: "speakers", label: "Speakers", icon: <Speaker216Regular style={GLYPH} /> },
  { value: "headphones", label: "Headphones", icon: <Headphones16Regular style={GLYPH} /> },
];

/**
 * The panel's contents. Rows share one rhythm: 12px padding, 8px between
 * tiles, 32px controls (icon buttons, sliders and the output switch) on a
 * 4px step, and a hairline over the battery line.
 */
export function Panel({ s, dispatch, firstRef }: { s: CCState; dispatch: Dispatch<CCAction>; firstRef: Ref<HTMLButtonElement> }) {
  const Vol = PANEL_GLYPH[level(s)];
  const quiet = s.muted || s.volume === 0;
  const accent = useAAAccent();
  return (
    <div className="flex flex-col p-3 text-[var(--ink)]" style={accent}>
      <div className="grid grid-cols-2 gap-2">
        {TILES.map((t, n) => (
          <Tile key={t.key} t={t} on={s[t.key]} onToggle={() => dispatch({ type: "toggle", key: t.key })} tileRef={n === 0 ? firstRef : undefined} />
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <IconButton label="Mute" pressed={s.muted} onClick={() => dispatch({ type: "mute" })} stop={false}>
            <Vol style={GLYPH} />
          </IconButton>
          <Slider label="Volume" value={s.volume} faded={quiet} onChange={(v) => dispatch({ type: "volume", value: v })} />
          <span className={pct} aria-hidden>
            {quiet ? "Off" : `${s.volume}%`}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <SegmentedControl
            label="Output"
            options={OUTPUTS}
            value={s.output}
            onChange={(v) => dispatch({ type: "output", value: v })}
            height={32}
            stop={false}
            className="min-w-0 flex-1"
          />
          <IconButton label="Mute microphone" pressed={s.micMuted} onClick={() => dispatch({ type: "mic" })} stop={false}>
            {s.micMuted ? <MicOff16Regular style={GLYPH} /> : <Mic16Regular style={GLYPH} />}
          </IconButton>
        </div>

        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center text-[var(--ink-2)]" aria-hidden>
            {s.brightness < 50 ? <BrightnessLow16Regular style={GLYPH} /> : <BrightnessHigh16Regular style={GLYPH} />}
          </span>
          <Slider label="Brightness" value={s.brightness} min={MIN_BRIGHTNESS} onChange={(v) => dispatch({ type: "brightness", value: v })} />
          <span className={pct} aria-hidden>
            {s.brightness}%
          </span>
        </div>
      </div>

      <div className={`mt-2 flex h-10 items-center gap-2 border-t border-[var(--ink-4)] pt-2 ${T.label}`}>
        <span className="grid h-8 w-8 shrink-0 place-items-center">
          {s.saver ? <BatterySaver20Regular style={TILE_GLYPH} /> : <Battery820Regular style={TILE_GLYPH} />}
        </span>
        <span className={`font-semibold ${T.num}`}>{BATTERY}%</span>
        <span className="truncate text-[var(--ink-2)]">{batteryLeft(s)}</span>
      </div>
    </div>
  );
}
