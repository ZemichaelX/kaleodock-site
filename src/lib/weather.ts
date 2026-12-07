"use client";

import { useSyncExternalStore } from "react";

/**
 * The weather every widget, dock and Island shows: one fixed New York reading
 * at the site's sample moment (Sat 5 Dec 2026, 21:27, see SAMPLE_START in
 * state.tsx), as the Figma file shows it. Nothing is fetched, so it always
 * agrees with the clocks and costs no request.
 *
 * Temperatures are stored in °C and shown in °F by default; the visitor can
 * switch to °C (remembered in localStorage).
 */

export const CITY = { name: "New York", lat: 40.71, lon: -74.01, tz: "America/New_York" };

/* ---------- Units ---------- */

export type TempUnit = "F" | "C";
const UNIT_KEY = "kaleo-temp-unit";
let unit: TempUnit = "F";
let unitLoaded = false;
const unitListeners = new Set<() => void>();

function loadUnit() {
  if (unitLoaded || typeof window === "undefined") return;
  unitLoaded = true;
  try {
    if (localStorage.getItem(UNIT_KEY) === "C") unit = "C";
  } catch {
    // storage blocked: °F
  }
}

export function useTempUnit(): TempUnit {
  return useSyncExternalStore(
    (cb) => {
      loadUnit();
      unitListeners.add(cb);
      if (unit !== "F") cb();
      return () => unitListeners.delete(cb);
    },
    () => unit,
    () => "F",
  );
}

export function toggleTempUnit() {
  unit = unit === "F" ? "C" : "F";
  try {
    localStorage.setItem(UNIT_KEY, unit);
  } catch {
    // ignore
  }
  unitListeners.forEach((fn) => fn());
}

/** A °C reading in the chosen unit, rounded. */
export function temp(c: number, u: TempUnit) {
  return Math.round(u === "F" ? (c * 9) / 5 + 32 : c);
}

export type Sky = "clear" | "partly" | "cloudy" | "fog" | "drizzle" | "rain" | "snow" | "thunder";

export type Weather = {
  temp: number;
  feels: number;
  humidity: number;
  wind: number;
  code: number;
  isDay: boolean;
  high: number;
  low: number;
  hours: { time: string; temp: number; code: number; isDay: boolean }[];
  days: { date: string; code: number; high: number; low: number }[];
  sunrise: string;
  sunset: string;
};

/** Always "sample": the fixed New York reading below. */
type State = { status: "sample"; data: Weather };

const f = (deg: number) => ((deg - 32) * 5) / 9;
const DAY = "2026-12-05";
const NEXT = "2026-12-06";

/** New York at 21:27 on Sat 5 Dec: 64°F and partly cloudy, H 68 L 55, drizzle after 2 am. */
const SAMPLE_WEATHER: Weather = {
  temp: f(64),
  feels: f(63),
  humidity: 72,
  wind: 9,
  code: 2,
  isDay: false,
  high: f(68),
  low: f(55),
  hours: [
    { time: `${DAY}T22:00`, temp: f(62), code: 2, isDay: false },
    { time: `${DAY}T23:00`, temp: f(60), code: 3, isDay: false },
    { time: `${NEXT}T00:00`, temp: f(59), code: 3, isDay: false },
    { time: `${NEXT}T01:00`, temp: f(57), code: 3, isDay: false },
    { time: `${NEXT}T02:00`, temp: f(56), code: 51, isDay: false },
    { time: `${NEXT}T03:00`, temp: f(55), code: 51, isDay: false },
  ],
  days: [
    { date: DAY, code: 2, high: f(68), low: f(55) },
    { date: NEXT, code: 51, high: f(61), low: f(50) },
    { date: "2026-12-07", code: 3, high: f(57), low: f(46) },
    { date: "2026-12-08", code: 1, high: f(54), low: f(43) },
    { date: "2026-12-09", code: 0, high: f(52), low: f(41) },
  ],
  sunrise: `${DAY}T07:05`,
  sunset: `${DAY}T16:29`,
};

const STATE: State = { status: "sample", data: SAMPLE_WEATHER };

/** Weather for the default city: the fixed sample reading, the same on the server and in the browser. */
export function useWeather(): State {
  return STATE;
}

/** WMO weather code to a sky type and a plain label. */
export function describe(code: number): { sky: Sky; label: string } {
  if (code === 0) return { sky: "clear", label: "Clear" };
  if (code === 1) return { sky: "partly", label: "Mostly clear" };
  if (code === 2) return { sky: "partly", label: "Partly cloudy" };
  if (code === 3) return { sky: "cloudy", label: "Overcast" };
  if (code === 45 || code === 48) return { sky: "fog", label: "Fog" };
  if (code >= 51 && code <= 57) return { sky: "drizzle", label: "Drizzle" };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { sky: "rain", label: code >= 80 ? "Showers" : "Rain" };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { sky: "snow", label: "Snow" };
  if (code >= 95) return { sky: "thunder", label: "Thunderstorm" };
  return { sky: "cloudy", label: "Cloudy" };
}
