import type { SceneId } from "./scenes";

/** Made-up but believable live data for each scene, driven by a 1s tick. */

export const TRACKS: Record<SceneId, { title: string; artist: string; art: [string, string, string]; length: number; start: number }> = {
  desktop: { title: "Low Tide Study", artist: "Mara Ilse", art: ["#9CC9B8", "#F1C79E", "#3E7D6E"], length: 214, start: 71 },
  focus: { title: "Low Tide Study", artist: "Mara Ilse", art: ["#9CC9B8", "#F1C79E", "#3E7D6E"], length: 214, start: 71 },
  game: { title: "Afterburn", artist: "Kilns", art: ["#FF6A3D", "#3A0E14", "#FFB36B"], length: 187, start: 40 },
  stream: { title: "Overpass", artist: "Night Bus Club", art: ["#C6F24E", "#0E3B33", "#2FD1A8"], length: 242, start: 118 },
  chill: { title: "Paper Lanterns", artist: "Soft Harbor", art: ["#FFC48C", "#C4566B", "#FFE6C4"], length: 231, start: 96 },
  night: { title: "Rain on Tin", artist: "Small Hours", art: ["#2B3A5E", "#E3A256", "#0D1220"], length: 305, start: 162 },
  code: { title: "Overpass", artist: "Night Bus Club", art: ["#C6F24E", "#0E3B33", "#2FD1A8"], length: 242, start: 60 },
  create: { title: "Paper Lanterns", artist: "Soft Harbor", art: ["#FFC48C", "#C4566B", "#FFE6C4"], length: 231, start: 30 },
};

export const WEATHER: Record<SceneId, { temp: number; label: string; icon: "sun" | "rain" | "cloud" | "sunset" | "moon" }> = {
  desktop: { temp: 19, label: "Partly cloudy", icon: "sunset" },
  focus: { temp: 17, label: "Clear", icon: "sun" },
  game: { temp: 11, label: "Rain", icon: "rain" },
  stream: { temp: 9, label: "Cloudy", icon: "cloud" },
  chill: { temp: 21, label: "Sunset 19:42", icon: "sunset" },
  night: { temp: 8, label: "Clear night", icon: "moon" },
  code: { temp: 12, label: "Cloudy", icon: "cloud" },
  create: { temp: 22, label: "Sunny", icon: "sun" },
};

export const EVENTS: Record<SceneId, { title: string; time: string }> = {
  desktop: { title: "Standup", time: "09:30" },
  focus: { title: "Seminar, room 2.14", time: "14:00" },
  game: { title: "Raid night", time: "21:00" },
  stream: { title: "Stream ends", time: "22:30" },
  chill: { title: "Dinner with Ana", time: "19:30" },
  night: { title: "Dentist, tomorrow", time: "09:15" },
  code: { title: "Code review", time: "15:00" },
  create: { title: "Client feedback", time: "16:30" },
};

const POMODORO = 25 * 60;
export function pomodoro(tick: number) {
  const elapsed = (6 * 60 + 18 + tick) % POMODORO;
  const left = POMODORO - elapsed;
  return { left, progress: elapsed / POMODORO, label: fmt(left) };
}

export function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function fmtHms(sec: number) {
  const h = Math.floor(sec / 3600);
  return `${h}:${fmt(sec % 3600)}`;
}

/** Deterministic noise so server and client agree. */
function noise(i: number) {
  const x = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
}

export function fps(tick: number) {
  return { fps: 141 + Math.round(noise(tick) * 6), low: 116 + Math.round(noise(tick + 99) * 5), gpu: 63 + Math.round(noise(tick + 7) * 2) };
}

export function stream(tick: number) {
  return { live: 4345 + tick, viewers: 1284 + Math.round(Math.sin(tick / 7) * 9 + noise(tick) * 6) };
}

/** Last 24 samples of a load series in [0, 1]. */
export function series(tick: number, base: number, swing: number, seed = 0) {
  const out: number[] = [];
  for (let i = tick - 23; i <= tick; i++) {
    const v = base + Math.sin((i + seed) / 3.1) * swing * 0.5 + (noise(i + seed) - 0.5) * swing;
    out.push(Math.min(0.98, Math.max(0.04, v)));
  }
  return out;
}

export function sparkPath(values: number[], w: number, h: number) {
  const step = w / (values.length - 1);
  return values
    .map((v, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${(h - v * h).toFixed(1)}`)
    .join(" ");
}
