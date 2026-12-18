/** State for the Control Center demo: what each quick setting is set to. */

export type ToggleKey = "wifi" | "bt" | "airplane" | "dnd" | "night" | "saver";
export type Output = "speakers" | "headphones";

export type CCState = Record<ToggleKey, boolean> & {
  volume: number;
  muted: boolean;
  output: Output;
  micMuted: boolean;
  brightness: number;
  /** Wi-Fi and Bluetooth as they were when Airplane mode went on, put back when it goes off. */
  radios: { wifi: boolean; bt: boolean } | null;
};

export type CCAction =
  | { type: "toggle"; key: ToggleKey }
  | { type: "volume"; value: number }
  | { type: "mute" }
  | { type: "output"; value: Output }
  | { type: "mic" }
  | { type: "brightness"; value: number };

export const INITIAL: CCState = {
  wifi: true,
  bt: true,
  airplane: false,
  dnd: false,
  night: false,
  saver: false,
  volume: 64,
  muted: false,
  output: "speakers",
  micMuted: false,
  brightness: 90,
  radios: null,
};

export const BATTERY = 82;
export const MIN_BRIGHTNESS = 10;

export function reduce(s: CCState, a: CCAction): CCState {
  switch (a.type) {
    case "toggle":
      if (a.key === "airplane") {
        // Like Windows: Airplane mode turns the radios off, and back to how they were after.
        return s.airplane
          ? { ...s, airplane: false, wifi: s.radios?.wifi ?? s.wifi, bt: s.radios?.bt ?? s.bt, radios: null }
          : { ...s, airplane: true, radios: { wifi: s.wifi, bt: s.bt }, wifi: false, bt: false };
      }
      return { ...s, [a.key]: !s[a.key] };
    case "volume":
      // Moving the slider unmutes, as it does on Windows.
      return { ...s, volume: a.value, muted: false };
    case "mute":
      return { ...s, muted: !s.muted };
    case "output":
      return { ...s, output: a.value };
    case "mic":
      return { ...s, micMuted: !s.micMuted };
    case "brightness":
      return { ...s, brightness: a.value };
  }
}

/** Warm screen tints the screen warm; low brightness darkens it. Both are plain overlays. */
export const warmth = (s: CCState) => (s.night ? 0.16 : 0);
export const dimness = (s: CCState) => ((100 - s.brightness) / (100 - MIN_BRIGHTNESS)) * 0.55;

export const batteryLeft = (s: CCState) => (s.saver ? "About 6 h 40 min left" : "About 5 h 10 min left");

/** What the status button says to a screen reader. */
export function summary(s: CCState): string {
  const net = s.airplane ? "Airplane mode on" : s.wifi ? "Wi-Fi on" : "Wi-Fi off";
  const vol = s.muted || s.volume === 0 ? "sound muted" : `volume ${s.volume}%`;
  const extra = [s.dnd && "Do not disturb on", s.saver && "Battery saver on"].filter(Boolean).join(", ");
  return `Quick settings. ${net}, ${vol}, battery ${BATTERY}%${extra ? `, ${extra}` : ""}.`;
}
