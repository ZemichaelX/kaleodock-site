"use client";

import { useId } from "react";
import type { Sky } from "@/lib/weather";

/** Clean, flat-shaded weather icons. 24 x 24 grid. */

const CLOUD = "M6.6 19h10.9a4.1 4.1 0 0 0 .5-8.17A5.6 5.6 0 0 0 7.2 9.5 4.75 4.75 0 0 0 6.6 19z";

function Sun({ id, cx = 12, cy = 12, r = 4.6, rays = true }: { id: string; cx?: number; cy?: number; r?: number; rays?: boolean }) {
  return (
    <g>
      {rays &&
        Array.from({ length: 8 }, (_, i) => {
          const a = (i * Math.PI) / 4;
          const r1 = r + 2.1;
          const r2 = r + 4;
          return (
            <line
              key={i}
              x1={Math.round((cx + Math.cos(a) * r1) * 100) / 100}
              y1={Math.round((cy + Math.sin(a) * r1) * 100) / 100}
              x2={Math.round((cx + Math.cos(a) * r2) * 100) / 100}
              y2={Math.round((cy + Math.sin(a) * r2) * 100) / 100}
              stroke="#F5B53F"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          );
        })}
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}-sun)`} />
    </g>
  );
}

function Moon({ id, x = 0, y = 0, s = 1 }: { id: string; x?: number; y?: number; s?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${s})`}
      d="M15.6 3.6a7.6 7.6 0 1 0 4.8 13.1A6.2 6.2 0 0 1 15.6 3.6z"
      fill={`url(#${id}-moon)`}
    />
  );
}

export function WeatherGlyph({ sky, isDay = true, size = 28, className = "" }: { sky: Sky; isDay?: boolean; size?: number; className?: string }) {
  const id = useId().replace(/:/g, "");
  const cloud = (dark = false, dy = 0) => (
    <g transform={`translate(0 ${dy})`}>
      <path d={CLOUD} fill={`url(#${id}-${dark ? "dcloud" : "cloud"})`} />
      <path d={CLOUD} fill="none" stroke="rgb(255 253 248 / 0.5)" strokeWidth="0.6" />
    </g>
  );
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className={`weather-glyph ${className}`} aria-hidden>
      <defs>
        <linearGradient id={`${id}-sun`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFDB7A" />
          <stop offset="1" stopColor="#F39A2B" />
        </linearGradient>
        <linearGradient id={`${id}-moon`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#F7E3AE" />
          <stop offset="1" stopColor="#D9A452" />
        </linearGradient>
        <linearGradient id={`${id}-cloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F6F4EF" />
          <stop offset="1" stopColor="#C5CCD6" />
        </linearGradient>
        <linearGradient id={`${id}-dcloud`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9AA3B2" />
          <stop offset="1" stopColor="#5E6778" />
        </linearGradient>
      </defs>

      {sky === "clear" && (isDay ? <Sun id={id} /> : <Moon id={id} x={0.5} y={0.5} />)}

      {sky === "partly" && (
        <>
          {isDay ? <Sun id={id} cx={9} cy={8.6} r={3.7} /> : <Moon id={id} x={-3} y={-2.4} s={0.82} />}
          {cloud(false, 1)}
        </>
      )}

      {sky === "cloudy" && (
        <>
          <g transform="translate(3.5 -3.2) scale(0.72)" opacity="0.75">
            <path d={CLOUD} fill={`url(#${id}-dcloud)`} />
          </g>
          {cloud(false, 0.5)}
        </>
      )}

      {sky === "fog" && (
        <>
          {cloud(false, -2.5)}
          <path d="M5 19.2h14M7.5 21.8h10" stroke="#B8C0CC" strokeWidth="1.5" strokeLinecap="round" />
        </>
      )}

      {(sky === "rain" || sky === "drizzle" || sky === "thunder" || sky === "snow") && cloud(sky === "thunder", -3)}

      {sky === "rain" &&
        [7.5, 11.5, 15.5].map((x) => <path key={x} d={`M${x} 18.4l-1.2 3`} stroke="#5FA2EA" strokeWidth="1.6" strokeLinecap="round" />)}
      {sky === "drizzle" && [7.8, 11.8, 15.8].map((x) => <circle key={x} cx={x} cy={19.6} r={0.95} fill="#7DB4EE" />)}
      {sky === "snow" &&
        [7.8, 12, 16.2].map((x) => (
          <g key={x} stroke="#BFD8F2" strokeWidth="1.1" strokeLinecap="round">
            <path d={`M${x} 18.1v3.2M${x - 1.4} 18.9l2.8 1.6M${x - 1.4} 20.5l2.8-1.6`} />
          </g>
        ))}
      {sky === "thunder" && <path d="M12.6 15.6l-2.6 4h2.4l-1.4 3.6 4-5h-2.5l1.5-2.6z" fill="#FFC93C" />}
    </svg>
  );
}
