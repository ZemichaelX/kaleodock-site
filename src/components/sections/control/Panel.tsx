"use client";

import {
  Airplane20Filled,
  Airplane20Regular,
  Battery820Regular,
  BatterySaver20Filled,
  BatterySaver20Regular,
  Bluetooth20Filled,
  BluetoothDisabled20Regular,
  BrightnessHigh20Regular,
  BrightnessLow20Regular,
  Headphones20Regular,
  Mic20Regular,
  MicOff20Regular,
  Speaker020Regular,
  Speaker120Regular,
  Speaker220Regular,
  SpeakerMute20Regular,
  WeatherMoon20Filled,
  WeatherMoon20Regular,
  WeatherSunnyLow20Filled,
  WeatherSunnyLow20Regular,
  Wifi120Filled,
  WifiOff20Regular,
} from "@fluentui/react-icons";
import { motion } from "framer-motion";
import type { ComponentType, CSSProperties, Dispatch, ReactNode, Ref } from "react";
import { BATTERY, MIN_BRIGHTNESS, batteryLeft, type CCAction, type CCState, type ToggleKey } from "./model";

type Glyph = ComponentType<{ style?: CSSProperties; className?: string }>;

const ICON = { width: 20, height: 20 };
const SNAP = { duration: 0 };
const SLIDE = { type: "spring" as const, stiffness: 420, damping: 34 };

const TILES: { key: ToggleKey; label: string; on: Glyph; off: Glyph; sub?: string }[] = [
  { key: "wifi", label: "Wi-Fi", on: Wifi120Filled, off: WifiOff20Regular, sub: "Home" },
  { key: "bt", label: "Bluetooth", on: Bluetooth20Filled, off: BluetoothDisabled20Regular },
  { key: "airplane", label: "Airplane mode", on: Airplane20Filled, off: Airplane20Regular },
  { key: "dnd", label: "Do not disturb", on: WeatherMoon20Filled, off: WeatherMoon20Regular },
  { key: "night", label: "Night light", on: WeatherSunnyLow20Filled, off: WeatherSunnyLow20Regular },
  { key: "saver", label: "Battery saver", on: BatterySaver20Filled, off: BatterySaver20Regular },
];

/** The speaker glyph for a volume, mute and output, shared by the panel and the dock. */
export function volumeGlyph(s: CCState): { key: string; Icon: Glyph } {
  if (s.muted || s.volume === 0) return { key: "mute", Icon: SpeakerMute20Regular };
  if (s.output === "headphones") return { key: "phones", Icon: Headphones20Regular };
  if (s.volume < 34) return { key: "v0", Icon: Speaker020Regular };
  if (s.volume < 67) return { key: "v1", Icon: Speaker120Regular };
  return { key: "v2", Icon: Speaker220Regular };
}

/**
 * A quick-setting tile. Two faces share the box: the off face, and the
 * accent face on top that fades and settles in when it turns on, so a change
 * animates opacity and transform only.
 */
function Tile({ t, on, onToggle, tileRef }: { t: (typeof TILES)[number]; on: boolean; onToggle: () => void; tileRef?: Ref<HTMLButtonElement> }) {
  const face = (Icon: Glyph, sub: string) => (
    <>
      <Icon style={ICON} className="shrink-0" />
      <span className="min-w-0 leading-[15px]">
        <span className="block truncate text-[12.5px] font-semibold">{t.label}</span>
        <span className="cc-tile-sub block truncate text-[11.5px]">{sub}</span>
      </span>
    </>
  );
  return (
    <button ref={tileRef} type="button" role="switch" aria-checked={on} aria-label={t.label} onClick={onToggle} className="cc-tile relative h-[50px] min-w-0 rounded-[12px] text-left sm:h-[52px]">
      <span className="cc-face absolute inset-0 flex items-center gap-2.5 rounded-[12px] px-3" aria-hidden>
        {face(t.off, "Off")}
      </span>
      <span className="cc-face cc-face-on absolute inset-0 flex items-center gap-2.5 rounded-[12px] px-3" data-on={on ? "" : undefined} aria-hidden>
        {face(t.on, t.sub ?? "On")}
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

function IconButton({ label, pressed, onClick, children }: { label: string; pressed: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} aria-pressed={pressed} onClick={onClick} className="cc-icon-btn grid h-8 w-8 shrink-0 place-items-center rounded-[8px]">
      {children}
    </button>
  );
}

const pct = "w-[34px] shrink-0 text-right text-[12px] font-semibold tabular-nums text-[var(--ink-2)]";

export function Panel({
  s,
  dispatch,
  reduced,
  firstRef,
}: {
  s: CCState;
  dispatch: Dispatch<CCAction>;
  reduced: boolean;
  firstRef: Ref<HTMLButtonElement>;
}) {
  const vol = volumeGlyph(s);
  const quiet = s.muted || s.volume === 0;
  const out = s.output === "headphones";
  return (
    <div className="flex flex-col p-3 text-[var(--ink)] sm:p-3.5">
      <div className="grid grid-cols-2 gap-2">
        {TILES.map((t, n) => (
          <Tile key={t.key} t={t} on={s[t.key]} onToggle={() => dispatch({ type: "toggle", key: t.key })} tileRef={n === 0 ? firstRef : undefined} />
        ))}
      </div>

      <div className="mt-3 flex items-center gap-1.5 sm:mt-3.5">
        <IconButton label="Mute" pressed={s.muted} onClick={() => dispatch({ type: "mute" })}>
          <vol.Icon style={ICON} />
        </IconButton>
        <Slider label="Volume" value={s.volume} faded={quiet} onChange={(v) => dispatch({ type: "volume", value: v })} />
        <span className={pct} aria-hidden>
          {quiet ? "Off" : `${s.volume}%`}
        </span>
      </div>

      <div className="mt-1.5 flex items-center gap-2">
        <div role="group" aria-label="Output" className="relative grid h-8 min-w-0 flex-1 grid-cols-2 rounded-[12px] bg-[var(--chip)] p-[3px]">
          <motion.span
            className="absolute inset-y-[3px] left-[3px] w-[calc(50%-3px)] rounded-[8px] bg-[var(--accent)]"
            initial={false}
            animate={{ x: out ? "100%" : "0%" }}
            transition={reduced ? SNAP : SLIDE}
            aria-hidden
          />
          {(["speakers", "headphones"] as const).map((o) => {
            const on = s.output === o;
            const Icon = o === "speakers" ? Speaker220Regular : Headphones20Regular;
            return (
              <button
                key={o}
                type="button"
                aria-pressed={on}
                onClick={() => dispatch({ type: "output", value: o })}
                className={`relative flex min-w-0 items-center justify-center gap-1.5 rounded-[8px] text-[12.5px] font-semibold ${on ? "text-[var(--accent-ink)]" : "text-[var(--ink-2)]"}`}
              >
                <Icon style={{ width: 16, height: 16 }} className="shrink-0" />
                <span className="truncate">{o === "speakers" ? "Speakers" : "Headphones"}</span>
              </button>
            );
          })}
        </div>
        <IconButton label="Mute microphone" pressed={s.micMuted} onClick={() => dispatch({ type: "mic" })}>
          {s.micMuted ? <MicOff20Regular style={ICON} /> : <Mic20Regular style={ICON} />}
        </IconButton>
      </div>

      <div className="mt-1.5 flex items-center gap-1.5">
        <span className="grid h-8 w-8 shrink-0 place-items-center text-[var(--ink-2)]" aria-hidden>
          {s.brightness < 50 ? <BrightnessLow20Regular style={ICON} /> : <BrightnessHigh20Regular style={ICON} />}
        </span>
        <Slider label="Brightness" value={s.brightness} min={MIN_BRIGHTNESS} onChange={(v) => dispatch({ type: "brightness", value: v })} />
        <span className={pct} aria-hidden>
          {s.brightness}%
        </span>
      </div>

      <div className="mt-2.5 flex h-8 items-center gap-2 border-t border-[var(--ink-4)] pt-2.5 text-[12px] sm:mt-3">
        {s.saver ? <BatterySaver20Regular style={ICON} className="shrink-0" /> : <Battery820Regular style={ICON} className="shrink-0" />}
        <span className="font-semibold tabular-nums">{BATTERY}%</span>
        <span className="truncate text-[var(--ink-2)]">{batteryLeft(s)}</span>
      </div>
    </div>
  );
}
