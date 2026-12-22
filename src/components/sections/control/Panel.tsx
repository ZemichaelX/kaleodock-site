"use client";

import { KitExternalLink16 } from "@/components/icons/kitset/KitExternalLink16";
import { KitSunLow16 } from "@/components/icons/kitset/KitSunLow16";
import { KitSun16 } from "@/components/icons/kitset/KitSun16";
import { useState, type ComponentType, type CSSProperties, type Dispatch, type ReactNode, type Ref } from "react";
import { IconSwap, PillGroup, Pulse, RollingNumber, StateGlyph, ValueBubble, useValueBubble, type Preset } from "@/components/motion";
import { SysGlyph, speakerName, type SysName } from "@/components/SysGlyph";
import { GLYPH, IconButton, T, useAAAccent } from "@/components/widgets/ui";
import { BATTERY, MIN_BRIGHTNESS, batteryLeft, type CCAction, type CCState, type Output, type ToggleKey } from "./model";

type Glyph = ComponentType<{ style?: CSSProperties; className?: string }>;

/**
 * Round 32: every system glyph here is Kaleo's own at Regular weight (design/system-glyphs):
 * 20px on the tiles and the battery line, 16px on the controls (icon buttons, the output switch).
 */
const reg20 = (name: SysName<"reg20">): Glyph =>
  function Reg20({ className }) {
    return <SysGlyph set="reg20" name={name} className={className} />;
  };

/**
 * The Wi-Fi arcs fill one by one from the dot out: the glyph takes the motion classes
 * (globals.css, .mo-wifi), and its paths, one per arc with the outer arc first
 * (scripts/system-glyphs.mjs), get their order from .tray-wifi.
 */
function WifiOnGlyph({ on, delay }: { on: boolean; delay: number }) {
  return (
    <SysGlyph
      set="reg20"
      name="wi-fi-4"
      className="mo-wifi tray-wifi block shrink-0 overflow-visible"
      data-on={on ? "" : undefined}
      style={{ "--mo-d": `${Math.round(delay * 1000)}ms` } as CSSProperties}
    />
  );
}

/** Bluetooth's glyph comes in small and settles, under its pulse ring. */
const BT_IN: Preset = { from: { opacity: 0, scale: 0.7 }, to: { opacity: 0, scale: 0.85 } };

/**
 * What each tile's "on" glyph does as the setting turns on (and back off):
 * Wi-Fi bars fill one by one, Bluetooth pulses, the plane glides in from the
 * left and out to the right, the moon rotates in, the sun turns, the leaf grows.
 */
const ON_GLYPH: Record<ToggleKey, (on: boolean, delay: number) => ReactNode> = {
  wifi: (on, d) => <WifiOnGlyph on={on} delay={d} />,
  bt: (on, d) => (
    <>
      <StateGlyph on={on} preset={BT_IN} delay={d}>
        <SysGlyph set="reg20" name="bluetooth-on" />
      </StateGlyph>
      <Pulse on={on} size={30} delay={d} />
    </>
  ),
  airplane: (on, d) => (
    <StateGlyph on={on} preset="glide" delay={d}>
      <SysGlyph set="reg20" name="airplane-mode-default" />
    </StateGlyph>
  ),
  dnd: (on, d) => (
    <StateGlyph on={on} preset="rotate" delay={d}>
      <SysGlyph set="reg20" name="bell-off" />
    </StateGlyph>
  ),
  night: (on, d) => (
    <StateGlyph on={on} preset="spin" delay={d}>
      <SysGlyph set="reg20" name="warm-screen-default" />
    </StateGlyph>
  ),
  saver: (on, d) => (
    <StateGlyph on={on} preset="fade" delay={d}>
      <SysGlyph set="reg20" name="battery-saver" />
    </StateGlyph>
  ),
};

const TILES: { key: ToggleKey; label: string; off: Glyph; sub?: string; opens?: string }[] = [
  { key: "wifi", label: "Wi-Fi", off: reg20("wi-fi-off"), sub: "Home" },
  { key: "bt", label: "Bluetooth", off: reg20("bluetooth-off") },
  // Round 43 (Design): Airplane mode opens Windows Settings; Do not disturb and Warm screen toggle in place.
  { key: "airplane", label: "Airplane mode", off: reg20("airplane-mode-default"), opens: "Settings" },
  // Do not disturb uses the bell with its slash, on and off (system-glyphs README).
  { key: "dnd", label: "Do not disturb", off: reg20("bell-off") },
  { key: "night", label: "Warm screen", off: reg20("warm-screen-default") },
  { key: "saver", label: "Battery saver", off: reg20("battery-saver") },
];

/** The speaker for a volume, mute and output (waves by volume: 0, 1 from 1%, 2 from 50%). */
const level = (s: CCState) => speakerName(s.volume, s.muted, s.output === "headphones");

/** The speaker glyph for a volume, mute and output, shared by the panel and the dock. */
export function volumeGlyph(s: CCState): { key: string; Icon: Glyph } {
  const k = level(s);
  return { key: k, Icon: reg20(k) };
}

/** Speaker levels crossfade; mute and the output switch pop. */
export const volumePreset = (k: string) => (k === "speaker-mute" || k === "headphones-default" ? "pop" : "fade");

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
  if (t.opens)
    return (
      <button
        ref={tileRef}
        type="button"
        className="cc-tile relative isolate flex h-[52px] min-w-0 items-center gap-2.5 rounded-[12px] px-3 text-left"
      >
        {/* Named by a hidden line, not an aria-label, so the name holds the tile's own words (WCAG 2.5.3). */}
        <span className="sr-only">{`${t.label}. Opens Windows Settings`}</span>
        <span className="relative grid h-5 w-5 shrink-0 place-items-center" aria-hidden>
          <Off />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-[3px]" aria-hidden>
          <span className={`block min-w-0 truncate ${T.label} font-semibold`}>{t.label}</span>
          <span className={`cc-note flex min-w-0 items-center gap-1 ${T.cap}`}>
            <span className="min-w-0 truncate">{t.opens}</span>
            <KitExternalLink16 className="shrink-0" style={{ width: 12, height: 12 }} />
          </span>
        </span>
      </button>
    );
  return (
    <button
      ref={tileRef}
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      data-on={on ? "" : undefined}
      style={{ "--cc-delay": `${delay}ms` } as CSSProperties}
      className="cc-tile relative isolate flex h-[52px] min-w-0 items-center gap-2.5 rounded-[12px] px-3 text-left"
    >
      <span className="sr-only">{t.label}</span>
      <span className="cc-tile-on absolute inset-0 -z-[1] rounded-[12px]" aria-hidden />
      <span className="relative grid h-5 w-5 shrink-0 place-items-center" aria-hidden>
        <span className="cc-face is-off absolute inset-0 grid place-items-center">
          <Off />
        </span>
        <span className="cc-face-glyph absolute inset-0 grid place-items-center">{ON_GLYPH[t.key](on, delay / 1000)}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-[3px]" aria-hidden>
        <span className="grid min-w-0">
          <span className={`cc-face is-off block min-w-0 truncate [grid-area:1/1] ${T.label} font-semibold`}>{t.label}</span>
          <span className={`cc-face is-on block min-w-0 truncate [grid-area:1/1] ${T.label} font-semibold`}>{t.label}</span>
        </span>
        {/* Round 25 (owner): the whole tile is the switch (role="switch" on the button), so
            there is no switch drawn inside it; the tile's fill and this word say on or off. */}
        <span className="grid min-w-0">
          <span className={`cc-face is-off cc-note block min-w-0 truncate [grid-area:1/1] ${T.cap}`}>Off</span>
          <span className={`cc-face is-on cc-note block min-w-0 truncate [grid-area:1/1] ${T.cap}`}>{t.sub ?? "On"}</span>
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
  { value: "speakers", label: "Speakers", icon: <SysGlyph set="reg16" name="speaker-2" /> },
  { value: "headphones", label: "Headphones", icon: <SysGlyph set="reg16" name="headphones-default" /> },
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
                <SysGlyph set="reg16" name={lv} />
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
              <SysGlyph set="reg16" name={s.micMuted ? "mic-off" : "mic-on"} />
            </IconSwap>
          </IconButton>
        </div>

        <SliderRow
          icon={
            <span className="grid h-8 w-8 shrink-0 place-items-center text-[var(--ink-2)]" aria-hidden>
              <IconSwap k={s.brightness < 50 ? "low" : "high"} preset="spin">
                {s.brightness < 50 ? <KitSunLow16 style={GLYPH} /> : <KitSun16 style={GLYPH} />}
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
            {/* BATTERY is 82: the nearest 10 is 80. */}
            <SysGlyph set="reg20" name={s.saver ? "battery-saver" : "battery-80"} />
          </IconSwap>
        </span>
        <span className={`font-semibold ${T.num}`}>{BATTERY}%</span>
        <RollingNumber value={batteryLeft(s)} className="min-w-0 truncate text-[var(--ink-2)]" />
      </div>
    </div>
  );
}
