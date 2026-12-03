"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Live weather for one default city from Open-Meteo (free, no key, CORS
 * enabled). The visitor's location is never requested: the browser simply
 * asks for New York. Data by Open-Meteo.com, CC BY 4.0.
 *
 * Temperatures arrive in °C and are shown in °F by default; the visitor can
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

/**
 * "ready" is live data. "sample" means the request failed (offline, blocked):
 * every display then shows the same New York sample below, never a per-Scene
 * number, and the page tries again when the connection or the tab comes back.
 */
type State = { status: "idle" | "loading" | "ready" | "sample"; data: Weather | null };

let state: State = { status: "idle", data: null };
const listeners = new Set<() => void>();
function set(next: State) {
  state = next;
  listeners.forEach((fn) => fn());
}

const URL_ =
  `https://api.open-meteo.com/v1/forecast?latitude=${CITY.lat}&longitude=${CITY.lon}` +
  "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,is_day,wind_speed_10m" +
  "&hourly=temperature_2m,weather_code,is_day&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset" +
  `&forecast_days=6&timezone=${encodeURIComponent(CITY.tz)}`;

type Raw = {
  current: { temperature_2m: number; apparent_temperature: number; relative_humidity_2m: number; weather_code: number; is_day: number; wind_speed_10m: number; time: string };
  hourly: { time: string[]; temperature_2m: number[]; weather_code: number[]; is_day: number[] };
  daily: { time: string[]; weather_code: number[]; temperature_2m_max: number[]; temperature_2m_min: number[]; sunrise: string[]; sunset: string[] };
};

export function parseWeather(raw: Raw): Weather {
  const c = raw.current;
  const start = Math.max(0, raw.hourly.time.findIndex((t) => t >= c.time.slice(0, 13)));
  const hours = raw.hourly.time.slice(start + 1, start + 7).map((time, i) => ({
    time,
    temp: raw.hourly.temperature_2m[start + 1 + i],
    code: raw.hourly.weather_code[start + 1 + i],
    isDay: raw.hourly.is_day[start + 1 + i] === 1,
  }));
  // A short or partial reply falls back to the offline sample (the caller catches this).
  if (hours.length < 6 || raw.daily.time.length < 5 || hours.some((h) => typeof h.temp !== "number")) throw new Error("partial weather");
  return {
    temp: c.temperature_2m,
    feels: c.apparent_temperature,
    humidity: c.relative_humidity_2m,
    wind: c.wind_speed_10m,
    code: c.weather_code,
    isDay: c.is_day === 1,
    high: raw.daily.temperature_2m_max[0],
    low: raw.daily.temperature_2m_min[0],
    hours,
    days: raw.daily.time.slice(0, 5).map((date, i) => ({
      date,
      code: raw.daily.weather_code[i],
      high: raw.daily.temperature_2m_max[i],
      low: raw.daily.temperature_2m_min[i],
    })),
    sunrise: raw.daily.sunrise[0],
    sunset: raw.daily.sunset[0],
  };
}

/** A plausible early-winter New York reading, used everywhere when offline. */
function sample(): Weather {
  const now = new Date();
  const ymd = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: CITY.tz });
  const today = ymd(now);
  const hour = Number(now.toLocaleTimeString("en-GB", { timeZone: CITY.tz, hour: "2-digit", hour12: false }));
  const temps = [3, 4, 5, 5, 4, 3];
  const hours = temps.map((t, i) => {
    const h = (hour + 1 + i) % 24;
    return { time: `${today}T${String(h).padStart(2, "0")}:00`, temp: t, code: i < 3 ? 2 : 3, isDay: h >= 7 && h < 17 };
  });
  const days = [
    [2, 6, -1],
    [3, 5, 0],
    [61, 7, 2],
    [2, 4, -2],
    [0, 3, -3],
  ].map(([code, high, low], i) => ({ date: ymd(new Date(now.getTime() + i * 86_400_000)), code, high, low }));
  return {
    temp: 3,
    feels: 0,
    humidity: 62,
    wind: 14,
    code: 2,
    isDay: hour >= 7 && hour < 17,
    high: 6,
    low: -1,
    hours,
    days,
    sunrise: `${today}T07:06`,
    sunset: `${today}T16:29`,
  };
}

async function load() {
  if (state.status === "loading" || state.status === "ready") return;
  const prev = state;
  set({ status: "loading", data: prev.data });
  try {
    const ctrl = new AbortController();
    const timer = window.setTimeout(() => ctrl.abort(), 8000);
    const res = await fetch(URL_, { cache: "no-store", signal: ctrl.signal });
    window.clearTimeout(timer);
    if (!res.ok) throw new Error(String(res.status));
    set({ status: "ready", data: parseWeather((await res.json()) as Raw) });
  } catch {
    set({ status: "sample", data: prev.data ?? sample() });
  }
}

/** Try again after a failed request (also runs when the connection or the tab comes back). */
export function retryWeather() {
  if (state.status === "sample") load();
}

let retryHooked = false;
function hookRetry() {
  if (retryHooked || typeof window === "undefined") return;
  retryHooked = true;
  window.addEventListener("online", retryWeather);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && retryWeather());
}

/** Weather for the default city. Fetches once per page view, on first use. */
export function useWeather(): State {
  const s = useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => state,
    () => state,
  );
  useEffect(() => {
    hookRetry();
    load();
  }, []);
  return s;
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
