"use client";

import {
  Airplane20Filled,
  Airplane20Regular,
  Battery820Regular,
  BatterySaver20Regular,
  BluetoothDisabled20Regular,
  BrightnessHigh16Regular,
  BrightnessLow16Regular,
  Headphones16Regular,
  Headphones20Regular,
  Mic16Regular,
  MicOff16Regular,
  SpeakerMute16Regular,
  SpeakerMute20Regular,
  WeatherMoon20Filled,
  WeatherMoon20Regular,
  WeatherSunnyLow20Filled,
  WeatherSunnyLow20Regular,
  WifiOff20Regular,
} from "@fluentui/react-icons";
import { useState, type ComponentType, type CSSProperties, type Dispatch, type ReactNode, type Ref } from "react";
import { BatterySaverGlyph, IconSwap, SwitchMark, PillGroup, Pulse, RollingNumber, StateGlyph, ValueBubble, useValueBubble, type Preset } from "@/components/motion";
import { TrayBluetooth, TrayVolume, TrayWifi } from "@/components/trayIcons";
import { GLYPH, IconButton, T, useAAAccent } from "@/components/widgets/ui";
import { BATTERY, MIN_BRIGHTNESS, batteryLeft, type CCAction, type CCState, type Output, type ToggleKey } from "./model";

type Glyph = ComponentType<{ style?: CSSProperties; className?: string }>;

/** Tile glyphs are 20px; every control glyph (icon buttons, the output switch) is 16px. */
const TILE_GLYPH = { width: 20, height: 20 };

/**
 * Round 15: Wi-Fi, Bluetooth and sound use the dock's tray icons (trayIcons.tsx,
 * Figma Tray icon/*). The Wi-Fi arcs still fill one by one from the dot out:
 * the tray icon takes WifiGlyph's classes (globals.css, .mo-wifi), and its
 * paths, drawn outer arc first, get their order from .tray-wifi.
 */
function TrayWifiGlyph({ on, delay }: { on: boolean; delay: number }) {
  return (
    <TrayWifi
      size={20}
      className="mo-wifi tray-wifi block shrink-0 overflow-visible"
      data-on={on ? "" : undefined}
      style={{ "--mo-d": `${Math.round(delay * 1000)}ms` } as CSSProperties}
    />
  );
}

/**
 * The tray's volume icon at a low volume: one wave (.tray-vol in globals.css).
 * From a third of the way up it has both, as Figma draws it at the sample 64%.
 * Mute and headphones keep their Fluent glyphs.
 */
function TrayVolumeLow({ style, className = "" }: { style?: CSSProperties; className?: string }) {
  return <TrayVolume style={style} className={`tray-vol ${className}`} data-waves={1} />;
}

/** Bluetooth's glyph comes in small and settles, under its pulse ring. */
const BT_IN: Preset = { from: { opacity: 0, scale: 0.7 }, to: { opacity: 0, scale: 0.85 } };

/**
 * What each tile's "on" glyph does as the setting turns on (and back off):
 * Wi-Fi bars fill one by one, Bluetooth pulses, the plane glides in from the
 * left and out to the right, the moon rotates in, the sun turns, the leaf grows.
 */
const ON_GLYPH: Record<ToggleKey, (on: boolean, delay: number) => ReactNode> = {
  wifi: (on, d) => <TrayWifiGlyph on={on} delay={d} />,
  bt: (on, d) => (
    <>
      <StateGlyph on={on} preset={BT_IN} delay={d}>
        <TrayBluetooth style={TILE_GLYPH} />
      </StateGlyph>
      <Pulse on={on} size={30} delay={d} />
    </>
  ),
  airplane: (on, d) => (
    <StateGlyph on={on} preset="glide" delay={d}>
      <Airplane20Filled style={TILE_GLYPH} />
    </StateGlyph>
  ),
  dnd: (on, d) => (
    <StateGlyph on={on} preset="rotate" delay={d}>
      <WeatherMoon20Filled style={TILE_GLYPH} />
    </StateGlyph>
  ),
  night: (on, d) => (
    <StateGlyph on={on} preset="spin" delay={d}>
      <WeatherSunnyLow20Filled style={TILE_GLYPH} />
    </StateGlyph>
  ),
  saver: (on, d) => (
    <StateGlyph on={on} preset="fade" delay={d}>
      <BatterySaverGlyph on={on} delay={d} />
    </StateGlyph>
  ),
};

const TILES: { key: ToggleKey; label: string; off: Glyph; sub?: string }[] = [
  { key: "wifi", label: "Wi-Fi", off: WifiOff20Regular, sub: "Home" },
  { key: "bt", label: "Bluetooth", off: BluetoothDisabled20Regular },
  { key: "airplane", label: "Airplane mode", off: Airplane20Regular },
  { key: "dnd", label: "Do not disturb", off: WeatherMoon20Regular },
  { key: "night", label: "Night light", off: WeatherSunnyLow20Regular },
  { key: "saver", label: "Battery saver", off: BatterySaver20Regular },
];

type Level = "mute" | "phones" | "v0" | "v1" | "v2";
const level = (s: CCState): Level =>
  s.muted || s.volume === 0 ? "mute" : s.output === "headphones" ? "phones" : s.volume < 34 ? "v0" : s.volume < 67 ? "v1" : "v2";

const DOCK_GLYPH: Record<Level, Glyph> = { mute: SpeakerMute20Regular, phones: Headphones20Regular, v0: TrayVolumeLow, v1: TrayVolume, v2: TrayVolume };
const PANEL_GLYPH: Record<Level, Glyph> = { mute: SpeakerMute16Regular, phones: Headphones16Regular, v0: TrayVolumeLow, v1: TrayVolume, v2: TrayVolume };

/** The speaker glyph for a volume, mute and output, shared by the panel and the dock. */
export function volumeGlyph(s: CCState): { key: string; Icon: Glyph } {
  const k = level(s);
  return { key: k, Icon: DOCK_GLYPH[k] };
}

/** Speaker levels crossfade; mute and the output switch pop. */
export const volumePreset = (k: string) => (k === "mute" || k === "phones" ? "pop" : "fade");

/**
 * A quick-setting tile. Two faces share the space: "off" in ink on the chip,
 * "on" in accent ink over an accent layer that fades and settles in. They
 * crossfade (opacity), and the "on" glyph moves its own way. `delay` (ms)
 * runs the tiles Airplane mode turns off one after another.
 */
function Tile({
  t,
  on,
  delay,
  onToggle,
  tileRef,
}: {
  t: (typeof TILES)[number];
  on: boolean;
  delay: number;
  onToggle: () => void;
  tileRef?: Ref<HTMLButtonElement>;
}) {
  const Off = t.off;
  return (
    <button
      ref={tileRef}
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={t.label}
      onClick={onToggle}
      data-on={on ? "" : undefined}
      style={{ "--cc-delay": `${delay}ms` } as CSSProperties}
      className="cc-tile relative isolate flex h-[52px] min-w-0 items-center gap-2.5 rounded-[12px] px-3 text-left"
    >
      <span className="cc-tile-on absolute inset-0 -z-[1] rounded-[12px]" aria-hidden />
      <span className="relative grid h-5 w-5 shrink-0 place-items-center" aria-hidden>
        <span className="cc-face is-off absolute inset-0 grid place-items-center">
          <Off style={TILE_GLYPH} />
        </span>
        <span className="cc-face-glyph absolute inset-0 grid place-items-center">{ON_GLYPH[t.key](on, delay / 1000)}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]" aria-hidden>
        <span className="grid min-w-0">
          <span className={`cc-face is-off block min-w-0 truncate [grid-area:1/1] ${T.label} font-semibold`}>{t.label}</span>
          <span className={`cc-face is-on block min-w-0 truncate [grid-area:1/1] ${T.label} font-semibold`}>{t.label}</span>
        </span>
        {/* One switch per tile, so its knob slides (with the tile's own delay: Airplane
            mode turns Wi-Fi, then Bluetooth, off in sequence) instead of crossfading. */}
        <span className="flex min-w-0 items-center gap-1.5">
          <SwitchMark on={on} className="cc-switch" />
          <span className="grid min-w-0">
            <span className={`cc-face is-off cc-note block min-w-0 truncate [grid-area:1/1] ${T.cap}`}>Off</span>
            <span className={`cc-face is-on cc-note block min-w-0 truncate [grid-area:1/1] ${T.cap}`}>{t.sub ?? "On"}</span>
          </span>
        </span>
      </span>
    </button>
  );
}

/**
 * A styled native range: the fill is a scaled bar behind it, the thumb is the
 * input's own, and a value bubble rides over the thumb while it is dragged.
 * The reading beside it rolls its digits on clicks and keys, and keeps still
 * while dragging.
 */
function SliderRow({
  icon,
  label,
  value,
  min = 0,
  faded = false,
  reading,
  onChange,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  min?: number;
  faded?: boolean;
  reading: string;
  onChange: (v: number) => void;
}) {
  const p = (value - min) / (100 - min);
  const bubble = useValueBubble();
  return (
    <div className="flex items-center gap-2">
      {icon}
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
          {...bubble.bind}
          aria-label={label}
          aria-valuetext={`${value}%`}
          className="cc-range absolute inset-0 h-full w-full"
        />
        <ValueBubble show={bubble.show} p={p} inset={8} lift={26}>
          {value}
        </ValueBubble>
      </span>
      <span className={pct} aria-hidden>
        <RollingNumber value={reading} still={bubble.dragging} />
      </span>
    </div>
  );
}

const pct = `w-[36px] shrink-0 text-right ${T.label} font-semibold ${T.num} text-[var(--ink-2)]`;

const OUTPUTS: { value: Output; label: string; icon: ReactNode }[] = [
  { value: "speakers", label: "Speakers", icon: <TrayVolume style={GLYPH} /> },
  { value: "headphones", label: "Headphones", icon: <Headphones16Regular style={GLYPH} /> },
];

/** Milliseconds between the tiles Airplane mode switches: Airplane, then Wi-Fi, then Bluetooth. */
const SEQ = 60;

/**
 * Whether the last change to the radios came from Airplane mode, so Wi-Fi
 * and Bluetooth follow it in sequence instead of all at once.
 */
function useAirplaneSequence(s: CCState) {
  const [seen, setSeen] = useState({ air: s.airplane, wifi: s.wifi, bt: s.bt, seq: false });
  if (seen.air !== s.airplane || seen.wifi !== s.wifi || seen.bt !== s.bt) {
    const seq = seen.air !== s.airplane;
    setSeen({ air: s.airplane, wifi: s.wifi, bt: s.bt, seq });
    return seq;
  }
  return seen.seq;
}

/**
 * The panel's contents. Rows share one rhythm: 12px padding, 8px between
 * tiles, 32px controls (icon buttons, sliders and the output switch) on a
 * 4px step, and a hairline over the battery line.
 */
export function Panel({ s, dispatch, firstRef }: { s: CCState; dispatch: Dispatch<CCAction>; firstRef: Ref<HTMLButtonElement> }) {
  const lv = level(s);
  const Vol = PANEL_GLYPH[lv];
  const quiet = s.muted || s.volume === 0;
  const accent = useAAAccent();
  const seq = useAirplaneSequence(s);
  const delayOf = (k: ToggleKey) => (!seq ? 0 : k === "wifi" ? SEQ : k === "bt" ? SEQ * 2 : 0);
  return (
    <div className="flex flex-col p-3 text-[var(--ink)]" style={accent}>
      <div className="grid grid-cols-2 gap-2">
        {TILES.map((t, n) => (
          <Tile
            key={t.key}
            t={t}
            on={s[t.key]}
            delay={delayOf(t.key)}
            onToggle={() => dispatch({ type: "toggle", key: t.key })}
            tileRef={n === 0 ? firstRef : undefined}
          />
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-1">
        <SliderRow
          icon={
            <IconButton label="Mute" pressed={s.muted} onClick={() => dispatch({ type: "mute" })} stop={false}>
              <IconSwap k={lv} preset={volumePreset(lv)}>
                <Vol style={GLYPH} />
              </IconSwap>
            </IconButton>
          }
          label="Volume"
          value={s.volume}
          faded={quiet}
          reading={quiet ? "Off" : `${s.volume}%`}
          onChange={(v) => dispatch({ type: "volume", value: v })}
        />

        <div className="flex items-center gap-2">
          <PillGroup
            label="Output"
            options={OUTPUTS}
            value={s.output}
            onChange={(v) => dispatch({ type: "output", value: v })}
            height={32}
            stop={false}
            className="min-w-0 flex-1"
          />
          <IconButton label="Mute microphone" pressed={s.micMuted} onClick={() => dispatch({ type: "mic" })} stop={false}>
            <IconSwap k={s.micMuted ? "off" : "on"} preset="pop">
              {s.micMuted ? <MicOff16Regular style={GLYPH} /> : <Mic16Regular style={GLYPH} />}
            </IconSwap>
          </IconButton>
        </div>

        <SliderRow
          icon={
            <span className="grid h-8 w-8 shrink-0 place-items-center text-[var(--ink-2)]" aria-hidden>
              <IconSwap k={s.brightness < 50 ? "low" : "high"} preset="spin">
                {s.brightness < 50 ? <BrightnessLow16Regular style={GLYPH} /> : <BrightnessHigh16Regular style={GLYPH} />}
              </IconSwap>
            </span>
          }
          label="Brightness"
          value={s.brightness}
          min={MIN_BRIGHTNESS}
          reading={`${s.brightness}%`}
          onChange={(v) => dispatch({ type: "brightness", value: v })}
        />
      </div>

      <div className={`mt-2 flex h-10 items-center gap-2 border-t border-[var(--ink-4)] pt-2 ${T.label}`}>
        <span className="grid h-8 w-8 shrink-0 place-items-center">
          <IconSwap k={s.saver ? "saver" : "bat"} size={20}>
            {s.saver ? <BatterySaverGlyph on variant="regular" appear /> : <Battery820Regular style={TILE_GLYPH} />}
          </IconSwap>
        </span>
        <span className={`font-semibold ${T.num}`}>{BATTERY}%</span>
        <RollingNumber value={batteryLeft(s)} className="min-w-0 truncate text-[var(--ink-2)]" />
      </div>
    </div>
  );
}
