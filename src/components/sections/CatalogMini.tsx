"use client";

/**
 * Tiny previews for the widget catalogue: each widget drawn small, in its own
 * style, with its own icon. Clock and weather read the same live sources as
 * the rest of the page (the New York reading, the visitor's clock).
 * Generated from a spec table; every catalogue name has exactly one entry.
 */

import {
  Airplane20Regular,
  AirplaneTakeOff20Regular,
  AlertBadge20Regular,
  AlertOff20Regular,
  ArrowDownload20Regular,
  ArrowExport20Regular,
  ArrowSwap20Regular,
  ArrowSync20Regular,
  ArrowTrending20Regular,
  Battery720Regular,
  Bed20Regular,
  Bluetooth20Regular,
  BookOpen20Regular,
  Bookmark20Regular,
  Braces20Regular,
  BracesVariable20Regular,
  Branch20Regular,
  BranchRequest20Regular,
  BrightnessHigh20Regular,
  BuildingBank20Regular,
  Calculator20Regular,
  Calendar3Day20Regular,
  CalendarAgenda20Regular,
  CalendarArrowRight20Regular,
  CalendarClock20Regular,
  CalendarDate20Regular,
  CalendarEmpty20Regular,
  CalendarMonth20Regular,
  CalendarRtl20Regular,
  CalendarStar20Regular,
  CalendarToday20Regular,
  CalendarWeekNumbers20Regular,
  Chat20Regular,
  CheckmarkCircle20Regular,
  Circle20Regular,
  Clipboard20Regular,
  Clock20Regular,
  ClockAlarm20Regular,
  CloudSync20Regular,
  Clover20Regular,
  Code20Regular,
  CoinMultiple20Regular,
  Color20Regular,
  CurrencyDollarEuro20Regular,
  DarkTheme20Regular,
  DataArea20Regular,
  DataLine20Regular,
  Delete20Regular,
  DeveloperBoard20Regular,
  DeviceEq20Regular,
  DocumentMultiple20Regular,
  DocumentText20Regular,
  DoorArrowRight20Regular,
  DrinkCoffee20Regular,
  Drop20Regular,
  ErrorCircle20Regular,
  Eye20Regular,
  Eyedropper20Regular,
  Fingerprint20Regular,
  Flag20Regular,
  Fps12020Regular,
  Fps3020Regular,
  Gauge20Regular,
  Gift20Regular,
  Glasses20Regular,
  Globe20Regular,
  GlobeClock20Regular,
  HeadphonesSoundWave20Regular,
  History20Regular,
  Home20Regular,
  HomeHeart20Regular,
  Hourglass20Regular,
  Image20Regular,
  Layer20Regular,
  LeafTwo20Regular,
  Library20Regular,
  Lightbulb20Regular,
  LightbulbFilament20Regular,
  Live20Regular,
  Luggage20Regular,
  Mic20Regular,
  MusicNote220Regular,
  News20Regular,
  Note20Regular,
  NoteEdit20Regular,
  NumberSymbol20Regular,
  Pen20Regular,
  People20Regular,
  PersonWalking20Regular,
  Pin20Regular,
  Play20Regular,
  PlugConnected20Regular,
  PlugDisconnected20Regular,
  Pulse20Regular,
  Ram20Regular,
  Receipt20Regular,
  ReceiptMoney20Regular,
  Record20Regular,
  RecordStop20Regular,
  Rocket20Regular,
  Router20Regular,
  Rss20Regular,
  Ruler20Regular,
  Run20Regular,
  Savings20Regular,
  ScreenCut20Regular,
  Screenshot20Regular,
  Search20Regular,
  Server20Regular,
  ShiftsActivity20Regular,
  Sleep20Regular,
  SlideMicrophone20Regular,
  SlideMultiple20Regular,
  Speaker220Regular,
  Storage20Regular,
  TargetArrow20Regular,
  TaskListSquareLtr20Regular,
  Temperature20Regular,
  TemperatureDegreeCelsius20Regular,
  TemperatureDegreeFahrenheit20Regular,
  TextBulletListSquare20Regular,
  TextFont20Regular,
  TextQuote20Regular,
  TextWordCount20Regular,
  TimePicker20Regular,
  Timer20Regular,
  Timer220Regular,
  Trophy20Regular,
  VehicleBus20Regular,
  VehicleSubway20Regular,
  VideoPersonCall20Regular,
  Wallet20Regular,
  Warning20Regular,
  WeatherCloudy20Regular,
  WeatherMoon20Regular,
  WeatherPartlyCloudyDay20Regular,
  WeatherRain20Regular,
  WeatherSqualls20Regular,
  WeatherSunny20Regular,
  WeatherSunnyLow20Regular,
  Wifi120Regular,
  WifiWarning20Regular,
  WindowConsole20Regular,
  Wrench20Regular,
  XboxController20Regular,
  type FluentIcon,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { useWeatherReading } from "@/components/hero/widgets";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { useNow } from "@/lib/state";
import { describe, temp, useTempUnit } from "@/lib/weather";

type Mini =
  | { k: "clock" | "face" | "date" | "week" | "moon" | "sun" | "wnow" | "whours" | "wdays" | "radar" | "wind" | "np" | "lyrics" | "eq" | "player" | "month" | "sticky" | "habit" | "apps" | "calc" | "search" | "avatars" | "shot" | "live" | "chat" | "scenes" | "picker" | "swatch" | "font" | "img" | "ruler" | "contrast" | "breath" | "flight" | "quote" | "tiles" | "agenda" | "bars7"; seed?: number; focus?: boolean; home?: boolean }
  | { k: "t"; v: string; s?: string; mono?: boolean }
  | { k: "ring"; p: number; v: string }
  | { k: "meter" | "scale"; p: number; v: string; s?: string }
  | { k: "toggle"; v: string; on: boolean }
  | { k: "list" | "files"; items: string[]; check?: boolean }
  | { k: "spark"; v: string; seed: number }
  | { k: "bars"; seed: number }
  | { k: "battery"; p: number }
  | { k: "updown" | "conv" | "event" | "button"; v: string; s: string }
  | { k: "note" | "code" | "rec" | "status"; v: string; dot?: string }
  | { k: "zones"; rows: [string, number][] }
  | { k: "cups"; p: number }
  | { k: "dial"; v: string }
  | { k: "lines"; n: number };

const SPEC: Record<string, [FluentIcon, Mini]> = {
  "Clock": [Clock20Regular, { k: "clock" }],
  "Analog clock": [TimePicker20Regular, { k: "face" }],
  "World clock": [GlobeClock20Regular, { k: "zones", rows: [["London", 5], ["Tokyo", 14], ["LA", -3]] }],
  "Date": [CalendarDate20Regular, { k: "date" }],
  "Stopwatch": [Timer20Regular, { k: "t", v: "01:24.6", s: "Lap 3", mono: true }],
  "Countdown": [Hourglass20Regular, { k: "ring", p: 0.64, v: "4d" }],
  "Alarm": [ClockAlarm20Regular, { k: "toggle", v: "07:00", on: true }],
  "Sunrise and sunset": [WeatherSunnyLow20Regular, { k: "sun" }],
  "Week number": [CalendarWeekNumbers20Regular, { k: "week" }],
  "Moon phase": [WeatherMoon20Regular, { k: "moon" }],
  "Weather": [WeatherPartlyCloudyDay20Regular, { k: "wnow" }],
  "Hourly forecast": [WeatherCloudy20Regular, { k: "whours" }],
  "5-day forecast": [Calendar3Day20Regular, { k: "wdays" }],
  "Rain radar": [WeatherRain20Regular, { k: "radar" }],
  "Air quality": [LeafTwo20Regular, { k: "meter", p: 0.22, v: "AQI 32", s: "Good" }],
  "UV index": [WeatherSunny20Regular, { k: "scale", p: 0.12, v: "UV 1" }],
  "Wind": [WeatherSqualls20Regular, { k: "wind" }],
  "Pollen": [Clover20Regular, { k: "scale", p: 0.08, v: "Low" }],
  "Weather alerts": [Warning20Regular, { k: "t", v: "All clear", s: "No alerts" }],
  "Now playing": [MusicNote220Regular, { k: "np" }],
  "Up next": [TextBulletListSquare20Regular, { k: "list", items: ["Overpass", "Rain on Tin", "Afterburn"] }],
  "Lyrics": [SlideMicrophone20Regular, { k: "lyrics" }],
  "Volume": [Speaker220Regular, { k: "meter", p: 0.6, v: "60" }],
  "Audio output": [HeadphonesSoundWave20Regular, { k: "t", v: "Headphones", s: "Output" }],
  "Equaliser": [DeviceEq20Regular, { k: "eq" }],
  "Recently played": [History20Regular, { k: "list", items: ["Low Tide Study", "Paper Lanterns", "Overpass"] }],
  "Waveform": [Pulse20Regular, { k: "bars", seed: 2 }],
  "Sleep timer": [Sleep20Regular, { k: "ring", p: 0.4, v: "20m" }],
  "Mini player": [Play20Regular, { k: "player" }],
  "Today": [CalendarToday20Regular, { k: "t", v: "Wed 2", s: "3 events" }],
  "Next event": [CalendarArrowRight20Regular, { k: "event", v: "Standup", s: "in 20 min" }],
  "Month": [CalendarMonth20Regular, { k: "month" }],
  "Week agenda": [CalendarAgenda20Regular, { k: "agenda" }],
  "Join meeting": [VideoPersonCall20Regular, { k: "button", v: "Join", s: "Design review" }],
  "Birthdays": [Gift20Regular, { k: "t", v: "Sami", s: "Friday" }],
  "Holidays": [Flag20Regular, { k: "t", v: "25 Dec", s: "in 23 days" }],
  "Time until": [CalendarClock20Regular, { k: "t", v: "3h 12m", s: "until 18:00" }],
  "Focus blocks": [CalendarStar20Regular, { k: "agenda", focus: true }],
  "CPU": [DeveloperBoard20Regular, { k: "spark", v: "24%", seed: 1 }],
  "GPU": [Gauge20Regular, { k: "spark", v: "33%", seed: 4 }],
  "Memory": [Ram20Regular, { k: "meter", p: 0.52, v: "8.3 GB" }],
  "Disk space": [Storage20Regular, { k: "meter", p: 0.71, v: "412 GB free" }],
  "Network speed": [Router20Regular, { k: "updown", v: "105", s: "12" }],
  "Battery": [Battery720Regular, { k: "battery", p: 0.82 }],
  "Temperatures": [Temperature20Regular, { k: "t", v: "52°C", s: "CPU" }],
  "Fan speed": [ArrowSync20Regular, { k: "t", v: "1,240", s: "rpm" }],
  "Wi-Fi": [Wifi120Regular, { k: "toggle", v: "Home", on: true }],
  "Bluetooth": [Bluetooth20Regular, { k: "toggle", v: "2 devices", on: true }],
  "Brightness": [BrightnessHigh20Regular, { k: "meter", p: 0.7, v: "70%" }],
  "Night light": [LightbulbFilament20Regular, { k: "toggle", v: "From 21:00", on: false }],
  "Clipboard": [Clipboard20Regular, { k: "list", items: ["#1F7A6B", "meeting notes", "kaleodock.com"] }],
  "Recycle Bin": [Delete20Regular, { k: "t", v: "14", s: "items" }],
  "Uptime": [Server20Regular, { k: "t", v: "3d 4h", s: "since restart" }],
  "Windows updates": [CloudSync20Regular, { k: "t", v: "Up to date", s: "Checked today" }],
  "Focus timer": [TargetArrow20Regular, { k: "ring", p: 0.72, v: "18" }],
  "To-do": [TaskListSquareLtr20Regular, { k: "list", items: ["Send invoice", "Ship v1.2", "Call Sami"], check: true }],
  "Quick note": [Note20Regular, { k: "note", v: "Buy filters, ask about the 3rd PC" }],
  "Sticky note": [NoteEdit20Regular, { k: "sticky" }],
  "Pinned files": [Pin20Regular, { k: "files", items: ["Thesis.docx", "Budget.xlsx"] }],
  "Recent files": [DocumentMultiple20Regular, { k: "files", items: ["Notes.txt", "Trip.zip"] }],
  "Screen time": [ShiftsActivity20Regular, { k: "bars7", seed: 3 }],
  "Do Not Disturb": [AlertOff20Regular, { k: "toggle", v: "Until 18:00", on: true }],
  "Habit tracker": [CheckmarkCircle20Regular, { k: "habit" }],
  "Word count goal": [TextWordCount20Regular, { k: "meter", p: 0.6, v: "1,200 / 2,000" }],
  "Quick launcher": [Rocket20Regular, { k: "apps" }],
  "Calculator": [Calculator20Regular, { k: "calc" }],
  "Unit converter": [ArrowSwap20Regular, { k: "conv", v: "10 mi", s: "16.1 km" }],
  "Currency converter": [CurrencyDollarEuro20Regular, { k: "conv", v: "$100", s: "€94" }],
  "Search": [Search20Regular, { k: "search" }],
  "Snippets": [DocumentText20Regular, { k: "code", v: "Best, Kaleo" }],
  "FPS counter": [Fps12020Regular, { k: "t", v: "146", s: "FPS", mono: true }],
  "1% lows": [Fps3020Regular, { k: "t", v: "117", s: "1% low", mono: true }],
  "GPU temperature": [TemperatureDegreeCelsius20Regular, { k: "t", v: "64°C", s: "GPU" }],
  "Frame time graph": [DataLine20Regular, { k: "spark", v: "6.8 ms", seed: 7 }],
  "Game library": [Library20Regular, { k: "tiles" }],
  "Friends online": [People20Regular, { k: "avatars" }],
  "Session timer": [Timer220Regular, { k: "t", v: "1:42", s: "this session", mono: true }],
  "Latency": [WifiWarning20Regular, { k: "spark", v: "12 ms", seed: 9 }],
  "Controller battery": [XboxController20Regular, { k: "battery", p: 0.6 }],
  "Download queue": [ArrowDownload20Regular, { k: "meter", p: 0.45, v: "2 of 3" }],
  "Screenshot": [Screenshot20Regular, { k: "shot" }],
  "Clip recorder": [Record20Regular, { k: "rec", v: "Last 30s" }],
  "Live timer": [Live20Regular, { k: "live" }],
  "Viewer count": [Eye20Regular, { k: "t", v: "1,295", s: "watching" }],
  "Chat": [Chat20Regular, { k: "chat" }],
  "Bitrate": [DataArea20Regular, { k: "spark", v: "6,000 kb/s", seed: 5 }],
  "Dropped frames": [ErrorCircle20Regular, { k: "t", v: "0.1%", s: "dropped" }],
  "Scene switcher": [SlideMultiple20Regular, { k: "scenes" }],
  "Mic level": [Mic20Regular, { k: "bars", seed: 6 }],
  "Stream schedule": [CalendarRtl20Regular, { k: "agenda", seed: 2 }],
  "Goal tracker": [Trophy20Regular, { k: "meter", p: 0.74, v: "74 / 100" }],
  "Recording": [RecordStop20Regular, { k: "rec", v: "00:14:08" }],
  "Colour picker": [Eyedropper20Regular, { k: "picker" }],
  "Palette": [Color20Regular, { k: "swatch" }],
  "Export progress": [ArrowExport20Regular, { k: "ring", p: 0.5, v: "50%" }],
  "Render queue": [Layer20Regular, { k: "list", items: ["hero@2x.png", "dock.mp4", "og.png"] }],
  "Font preview": [TextFont20Regular, { k: "font" }],
  "Reference image": [Image20Regular, { k: "img" }],
  "Ruler": [Ruler20Regular, { k: "ruler" }],
  "Pen pressure": [Pen20Regular, { k: "spark", v: "0.62", seed: 8 }],
  "Screen recorder": [ScreenCut20Regular, { k: "rec", v: "00:42" }],
  "Contrast checker": [DarkTheme20Regular, { k: "contrast" }],
  "Git branch": [Branch20Regular, { k: "code", v: "main ↑2" }],
  "Build status": [Wrench20Regular, { k: "status", v: "Passing" }],
  "Pull requests": [BranchRequest20Regular, { k: "t", v: "3", s: "open" }],
  "Terminal": [WindowConsole20Regular, { k: "code", v: "> npm run dev" }],
  "Port monitor": [PlugConnected20Regular, { k: "code", v: ":3000  ok" }],
  "JSON formatter": [Braces20Regular, { k: "code", v: "{ \"ok\": true }" }],
  "Colour codes": [NumberSymbol20Regular, { k: "code", v: "#8B7CF6", dot: "#8B7CF6" }],
  "Base64": [BracesVariable20Regular, { k: "code", v: "S2FsZW8=" }],
  "UUID": [Fingerprint20Regular, { k: "code", v: "4f9a-1c2e" }],
  "Regex tester": [Code20Regular, { k: "code", v: "/^\\d+$/" }],
  "Break reminder": [DrinkCoffee20Regular, { k: "ring", p: 0.3, v: "12m" }],
  "Water": [Drop20Regular, { k: "cups", p: 4 }],
  "Stand up": [PersonWalking20Regular, { k: "t", v: "Stand up", s: "in 8 min" }],
  "Breathing": [Circle20Regular, { k: "breath" }],
  "Eye rest": [Glasses20Regular, { k: "t", v: "20 s", s: "look away" }],
  "Steps": [Run20Regular, { k: "meter", p: 0.62, v: "6,240" }],
  "Sleep": [Bed20Regular, { k: "t", v: "7h 20m", s: "last night" }],
  "Lights": [Lightbulb20Regular, { k: "toggle", v: "Desk lamp", on: true }],
  "Thermostat": [TemperatureDegreeFahrenheit20Regular, { k: "dial", v: "70°" }],
  "Doorbell": [DoorArrowRight20Regular, { k: "t", v: "Front door", s: "No visitors" }],
  "Room temperature": [Home20Regular, { k: "t", v: "71°", s: "Living room" }],
  "Plugs": [PlugDisconnected20Regular, { k: "toggle", v: "Heater", on: false }],
  "Scenes at home": [HomeHeart20Regular, { k: "tiles", home: true }],
  "Stocks": [ArrowTrending20Regular, { k: "spark", v: "+1.2%", seed: 11 }],
  "Crypto": [CoinMultiple20Regular, { k: "spark", v: "-0.4%", seed: 12 }],
  "Exchange rates": [BuildingBank20Regular, { k: "t", v: "1.07", s: "EUR/USD", mono: true }],
  "Budget": [Wallet20Regular, { k: "meter", p: 0.4, v: "$420 left" }],
  "Subscriptions": [Receipt20Regular, { k: "list", items: ["Music  $10", "Cloud  $3", "News  $5"] }],
  "Bills due": [ReceiptMoney20Regular, { k: "t", v: "2", s: "due this week" }],
  "Savings goal": [Savings20Regular, { k: "ring", p: 0.6, v: "60%" }],
  "Flight": [Airplane20Regular, { k: "flight" }],
  "Commute": [VehicleSubway20Regular, { k: "t", v: "24 min", s: "to work" }],
  "Time zones": [Globe20Regular, { k: "zones", rows: [["Paris", 6], ["Dubai", 9], ["Sydney", 16]] }],
  "Packing list": [Luggage20Regular, { k: "list", items: ["Charger", "Passport", "Socks"], check: true }],
  "Trip countdown": [AirplaneTakeOff20Regular, { k: "t", v: "12", s: "days to go" }],
  "Transit": [VehicleBus20Regular, { k: "t", v: "M15", s: "in 4 min" }],
  "Headlines": [News20Regular, { k: "lines", n: 3 }],
  "RSS feed": [Rss20Regular, { k: "lines", n: 2 }],
  "Read later": [Bookmark20Regular, { k: "files", items: ["The quiet desk", "On glass"] }],
  "Quote of the day": [TextQuote20Regular, { k: "quote" }],
  "Word of the day": [BookOpen20Regular, { k: "t", v: "Lumen", s: "noun" }],
  "On this day": [CalendarEmpty20Regular, { k: "t", v: "2 Dec", s: "in history" }],
  "Notifications": [AlertBadge20Regular, { k: "t", v: "3", s: "new" }],
};

/* ---------- Small parts ---------- */

const INK = "text-[var(--page-ink)]";
const INK2 = "text-[var(--page-ink-2)]";
const NUM = "font-display tabular-nums tracking-[-0.02em]";
const SOFT = "bg-[color-mix(in_srgb,var(--page-ink)_8%,transparent)]";

/** A seeded wobble so each sparkline and bar set looks different but never changes. */
function wave(seed: number, n: number) {
  return Array.from({ length: n }, (_, i) => 0.5 + 0.32 * Math.sin(i * 0.9 + seed * 1.7) + 0.16 * Math.sin(i * 2.3 + seed));
}

function Value({ v, s, mono }: { v: string; s?: string; mono?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col items-start">
      <span className={`${mono ? "font-mono" : NUM} ${INK} max-w-full truncate text-[17px] font-medium leading-[19px]`}>{v}</span>
      {s && <span className={`${INK2} max-w-full truncate text-[10.5px] leading-[13px]`}>{s}</span>}
    </span>
  );
}

function Ring({ p, v }: { p: number; v: string }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid h-10 w-10 place-items-center">
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke="color-mix(in srgb, var(--page-ink) 12%, transparent)" strokeWidth="3.5" />
        <circle cx="20" cy="20" r={r} fill="none" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      <span className={`${NUM} ${INK} text-[11px] font-semibold`}>{v}</span>
    </span>
  );
}

function Bar({ p }: { p: number }) {
  return (
    <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]">
      <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--accent)]" style={{ width: `${Math.round(p * 100)}%` }} />
    </span>
  );
}

function Toggle({ on }: { on: boolean }) {
  return (
    <span className={`relative h-[18px] w-8 shrink-0 rounded-full ${on ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--page-ink)_16%,transparent)]"}`}>
      <span className={`absolute top-[3px] h-3 w-3 rounded-full bg-[#F6F3EC] shadow-sm ${on ? "left-[17px]" : "left-[3px]"}`} />
    </span>
  );
}

function Spark({ seed, w = 56, h = 22 }: { seed: number; w?: number; h?: number }) {
  const pts = wave(seed, 12);
  const d = pts.map((y, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * w).toFixed(1)},${(h - y * h).toFixed(1)}`).join(" ");
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} className="shrink-0 overflow-visible">
      <path d={`${d} L${w},${h} L0,${h} Z`} fill="color-mix(in srgb, var(--accent) 16%, transparent)" />
      <path d={d} fill="none" stroke="var(--accent)" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

function Lines({ n, w = [90, 70, 80] }: { n: number; w?: number[] }) {
  return (
    <span className="flex w-full flex-col gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="block h-1.5 rounded-full bg-[color-mix(in_srgb,var(--page-ink)_14%,transparent)]" style={{ width: `${w[i % w.length]}%` }} />
      ))}
    </span>
  );
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/* ---------- Live minis: the visitor's clock and the shared New York weather ---------- */

function LiveClock() {
  const now = useNow();
  return <Value v={now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : "00:00"} s={now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : " "} />;
}

function Face() {
  const now = useNow();
  const h = now ? (now.getHours() % 12) + now.getMinutes() / 60 : 10.1;
  const m = now ? now.getMinutes() : 8;
  return (
    <svg width="40" height="40" viewBox="0 0 40 40">
      <circle cx="20" cy="20" r="18" fill="color-mix(in srgb, var(--page-ink) 5%, transparent)" stroke="color-mix(in srgb, var(--page-ink) 18%, transparent)" />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="20" y1="4.5" x2="20" y2={i % 3 ? 6.5 : 8} stroke="var(--page-ink)" strokeOpacity=".45" strokeWidth="1.2" transform={`rotate(${i * 30} 20 20)`} />
      ))}
      <line x1="20" y1="20" x2="20" y2="11" stroke="var(--page-ink)" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${h * 30} 20 20)`} />
      <line x1="20" y1="20" x2="20" y2="7" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${m * 6} 20 20)`} />
      <circle cx="20" cy="20" r="1.8" fill="var(--accent)" />
    </svg>
  );
}

function LiveDate() {
  const now = useNow();
  return (
    <span className="flex items-center gap-2.5">
      <span className={`flex h-10 w-9 flex-col overflow-hidden rounded-[8px] text-center ${SOFT}`}>
        <span className="bg-[var(--accent)] text-[8px] font-bold uppercase leading-[11px] text-[var(--accent-ink)]">{now ? now.toLocaleDateString("en-GB", { weekday: "short" }) : "Wed"}</span>
        <span className={`${NUM} ${INK} flex-1 text-[16px] font-semibold leading-[28px]`}>{now ? now.getDate() : 2}</span>
      </span>
      <span className={`${INK2} text-[11px] leading-[14px]`}>{now ? now.toLocaleDateString("en-GB", { month: "long" }) : "December"}</span>
    </span>
  );
}

function WeekNo() {
  const now = useNow() ?? new Date(2026, 11, 2);
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const week = Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
  return <Value v={`Week ${week}`} s="of 52" />;
}

function WeatherNow() {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Lines n={2} w={[60, 40]} />;
  return (
    <span className="flex items-center gap-2">
      <WeatherGlyph sky={w.sky} isDay={w.isDay} size={28} />
      <Value v={`${temp(w.temp, u)}°`} s="New York" />
    </span>
  );
}

function WeatherHours() {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Lines n={2} w={[80, 60]} />;
  return (
    <span className="grid w-full grid-cols-4 gap-0.5 text-center text-[10px] tabular-nums">
      {w.data.hours.slice(0, 4).map((h) => (
        <span key={h.time} className="flex flex-col items-center gap-0.5">
          <span className={INK2}>{h.time.slice(11, 13)}</span>
          <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={14} />
          <span className={`${INK} font-semibold`}>{temp(h.temp, u)}°</span>
        </span>
      ))}
    </span>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
function WeatherDays() {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Lines n={2} w={[80, 60]} />;
  return (
    <span className="grid w-full grid-cols-4 gap-0.5 text-center text-[10px] tabular-nums">
      {w.data.days.slice(0, 4).map((d) => (
        <span key={d.date} className="flex flex-col items-center gap-0.5">
          <span className={INK2}>{DAYS[new Date(`${d.date}T12:00`).getDay()]}</span>
          <WeatherGlyph sky={describe(d.code).sky} isDay size={14} />
          <span className={`${INK} font-semibold`}>{temp(d.high, u)}°</span>
        </span>
      ))}
    </span>
  );
}

function Wind() {
  const w = useWeatherReading();
  const u = useTempUnit();
  const v = w ? (u === "F" ? `${Math.round(w.data.wind * 0.621)} mph` : `${Math.round(w.data.wind)} km/h`) : "Wind";
  return (
    <span className="flex items-center gap-2.5">
      <svg width="30" height="30" viewBox="0 0 30 30">
        <circle cx="15" cy="15" r="13" fill="none" stroke="color-mix(in srgb, var(--page-ink) 18%, transparent)" />
        <path d="M15 5 L19 17 L15 14.5 L11 17 Z" fill="var(--accent)" transform="rotate(-40 15 15)" />
      </svg>
      <Value v={v} s="New York" />
    </span>
  );
}

/* ---------- The preview ---------- */

function Body({ m }: { m: Mini }): ReactNode {
  switch (m.k) {
    case "clock":
      return <LiveClock />;
    case "face":
      return <Face />;
    case "date":
      return <LiveDate />;
    case "week":
      return <WeekNo />;
    case "wnow":
      return <WeatherNow />;
    case "whours":
      return <WeatherHours />;
    case "wdays":
      return <WeatherDays />;
    case "wind":
      return <Wind />;
    case "t":
      return <Value v={m.v} s={m.s} mono={m.mono} />;
    case "ring":
      return <Ring p={m.p} v={m.v} />;
    case "meter":
      return (
        <span className="flex w-full flex-col gap-1.5">
          <span className={`${NUM} ${INK} truncate text-[14px] font-medium leading-[16px]`}>{m.v}</span>
          <Bar p={m.p} />
          {m.s && <span className={`${INK2} text-[10px] leading-[12px]`}>{m.s}</span>}
        </span>
      );
    case "scale":
      return (
        <span className="flex w-full flex-col gap-1.5">
          <span className={`${NUM} ${INK} text-[14px] font-medium leading-[16px]`}>{m.v}</span>
          <span className="relative block h-1.5 w-full rounded-full bg-[linear-gradient(90deg,#4FBF8A,#E8C547,#E8833A,#D8452F,#8E4FD0)]">
            <span className="absolute -top-[3px] h-3 w-1.5 rounded-full border border-[var(--page)] bg-[var(--page-ink)]" style={{ left: `${m.p * 100}%` }} />
          </span>
        </span>
      );
    case "toggle":
      return (
        <span className="flex w-full items-center justify-between gap-2">
          <span className={`${INK} truncate text-[12.5px] font-semibold`}>{m.v}</span>
          <Toggle on={m.on} />
        </span>
      );
    case "list":
      return (
        <span className="flex w-full min-w-0 flex-col gap-[3px]">
          {m.items.map((t, i) => (
            <span key={t} className="flex min-w-0 items-center gap-1.5 text-[10.5px] leading-[13px]">
              {m.check ? (
                <span className={`h-2.5 w-2.5 shrink-0 rounded-[3px] border ${i === 0 ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--page-ink-3)]"}`} />
              ) : (
                <span className="h-1 w-1 shrink-0 rounded-full bg-[var(--accent)]" />
              )}
              <span className={`${i === 0 && m.check ? "line-through opacity-60" : ""} ${INK} truncate`}>{t}</span>
            </span>
          ))}
        </span>
      );
    case "files":
      return (
        <span className="flex w-full min-w-0 flex-col gap-1">
          {m.items.map((t, i) => (
            <span key={t} className="flex min-w-0 items-center gap-1.5 text-[10.5px] leading-[13px]">
              <span className="h-3 w-2.5 shrink-0 rounded-[2px]" style={{ background: i ? "#4F8BE0" : "#F0A92A" }} />
              <span className={`${INK} truncate`}>{t}</span>
            </span>
          ))}
        </span>
      );
    case "spark":
      return (
        <span className="flex w-full items-end justify-between gap-2">
          <span className={`${NUM} ${INK} truncate text-[14px] font-medium leading-[16px]`}>{m.v}</span>
          <Spark seed={m.seed} />
        </span>
      );
    case "bars":
      return (
        <span className="flex h-7 items-center gap-[3px]">
          {wave(m.seed, 14).map((y, i) => (
            <span key={i} className="w-[3px] rounded-full bg-[var(--accent)]" style={{ height: `${Math.max(14, y * 100)}%`, opacity: 0.55 + y * 0.45 }} />
          ))}
        </span>
      );
    case "bars7":
      return (
        <span className="flex h-8 w-full items-end gap-1">
          {wave(m.seed ?? 3, 7).map((y, i) => (
            <span key={i} className="flex-1 rounded-[2px] bg-[var(--accent)]" style={{ height: `${y * 100}%`, opacity: i === 3 ? 1 : 0.5 }} />
          ))}
        </span>
      );
    case "battery":
      return (
        <span className="flex items-center gap-2">
          <span className="relative h-4 w-8 rounded-[4px] border border-[var(--page-ink-3)] p-[2px]">
            <span className="block h-full rounded-[2px] bg-[var(--accent)]" style={{ width: `${m.p * 100}%` }} />
            <span className="absolute -right-[3px] top-1 h-1.5 w-[2px] rounded-r bg-[var(--page-ink-3)]" />
          </span>
          <span className={`${NUM} ${INK} text-[14px] font-medium`}>{Math.round(m.p * 100)}%</span>
        </span>
      );
    case "updown":
      return (
        <span className={`flex gap-3 text-[11px] tabular-nums ${INK}`}>
          <span>
            <span className="text-[var(--accent)]">↓</span> <b className="font-semibold">{m.v}</b> Mb/s
          </span>
          <span>
            <span className={INK2}>↑</span> {m.s}
          </span>
        </span>
      );
    case "conv":
      return (
        <span className="flex flex-col gap-0.5">
          <span className={`${NUM} ${INK} text-[14px] font-medium leading-[16px]`}>{m.v}</span>
          <span className="text-[11px] font-semibold leading-[13px] text-[var(--accent)]">= {m.s}</span>
        </span>
      );
    case "event":
      return (
        <span className="flex w-full items-stretch gap-2">
          <span className="w-[3px] rounded-full bg-[var(--accent)]" />
          <Value v={m.v} s={m.s} />
        </span>
      );
    case "button":
      return (
        <span className="flex w-full items-center justify-between gap-2">
          <span className={`${INK2} truncate text-[10.5px]`}>{m.s}</span>
          <span className="rounded-[6px] bg-[var(--accent)] px-2 py-1 text-[11px] font-semibold text-[var(--accent-ink)]">{m.v}</span>
        </span>
      );
    case "note":
      return <span className={`${INK} line-clamp-2 text-[11px] leading-[14px]`}>{m.v}</span>;
    case "sticky":
      return <span className="block -rotate-2 rounded-[3px] bg-[#F7DF7A] px-2 py-1.5 text-[10.5px] leading-[13px] text-[#3A3112] shadow-sm">Water the plants</span>;
    case "code":
      return (
        <span className={`flex min-w-0 items-center gap-1.5 rounded-[6px] px-2 py-1 ${SOFT}`}>
          {m.dot && <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: m.dot }} />}
          <span className={`${INK} truncate font-mono text-[11px]`}>{m.v}</span>
        </span>
      );
    case "rec":
      return (
        <span className="flex items-center gap-2">
          <span className="grid h-4 w-4 place-items-center rounded-full border border-[#D8452F]">
            <span className="h-2 w-2 rounded-full bg-[#D8452F]" />
          </span>
          <span className={`${NUM} ${INK} text-[13px] font-medium`}>{m.v}</span>
        </span>
      );
    case "status":
      return (
        <span className="flex items-center gap-1.5 rounded-[6px] bg-[color-mix(in_srgb,#2E9E6A_14%,transparent)] px-2 py-1 text-[11.5px] font-semibold text-[#2E9E6A]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#2E9E6A]" /> {m.v}
        </span>
      );
    case "zones":
      return (
        <span className="flex w-full flex-col gap-[2px] text-[10.5px] leading-[13px] tabular-nums">
          {m.rows.map(([c, off]) => (
            <span key={c} className="flex justify-between gap-2">
              <span className={INK2}>{c}</span>
              <span className={`${INK} font-semibold`}>{pad((9 + off + 24) % 24)}:34</span>
            </span>
          ))}
        </span>
      );
    case "cups":
      return (
        <span className="flex gap-1">
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} className="h-5 w-2.5 rounded-b-[3px] rounded-t-[1px] border border-[var(--accent)]" style={{ background: i < m.p ? "var(--accent)" : "transparent", opacity: i < m.p ? 0.9 : 0.5 }} />
          ))}
        </span>
      );
    case "dial":
      return (
        <span className="grid h-10 w-10 place-items-center rounded-full border-[3px] border-[var(--accent)] border-b-transparent">
          <span className={`${NUM} ${INK} text-[12px] font-semibold`}>{m.v}</span>
        </span>
      );
    case "lines":
      return (
        <span className="flex w-full items-center gap-2">
          <span className="h-8 w-8 shrink-0 rounded-[6px] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_60%,transparent),color-mix(in_srgb,var(--accent)_15%,transparent))]" />
          <Lines n={m.n} />
        </span>
      );
    case "moon":
      return (
        <span className="flex items-center gap-2">
          <span className="relative h-7 w-7 overflow-hidden rounded-full bg-[#E9E3CF]">
            <span className="absolute inset-0 translate-x-[30%] rounded-full bg-[color-mix(in_srgb,var(--page-ink)_55%,var(--page))]" />
          </span>
          <Value v="Waning" s="78% lit" />
        </span>
      );
    case "sun":
      return (
        <span className="relative flex h-9 w-full items-end justify-between text-[10px] tabular-nums">
          <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-x-0 top-0 h-6 w-full">
            <path d="M2 28 Q50 -8 98 28" fill="none" stroke="color-mix(in srgb, var(--page-ink) 25%, transparent)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="absolute left-[58%] top-[2px] h-2.5 w-2.5 rounded-full bg-[#F2B45A] shadow-[0_0_8px_#F2B45A]" />
          <span className={INK2}>07:06</span>
          <span className={INK2}>16:29</span>
        </span>
      );
    case "radar":
      return (
        <span className="relative h-10 w-10 overflow-hidden rounded-full border border-[color-mix(in_srgb,var(--page-ink)_18%,transparent)]">
          <span className="absolute inset-[30%] rounded-full border border-[color-mix(in_srgb,var(--page-ink)_18%,transparent)]" />
          <span className="absolute left-[18%] top-[22%] h-4 w-5 rounded-full bg-[#4F8BE0] opacity-60 blur-[2px]" />
          <span className="absolute bottom-[18%] right-[16%] h-3 w-3 rounded-full bg-[#4FBF8A] opacity-70 blur-[2px]" />
        </span>
      );
    case "np":
      return (
        <span className="flex min-w-0 items-center gap-2">
          <span className="h-9 w-9 shrink-0 rounded-[6px] bg-[linear-gradient(135deg,#C6F24E,#2FD1A8_55%,#0E3B33)]" />
          <span className="flex min-w-0 flex-col">
            <span className={`${INK} truncate text-[11.5px] font-semibold leading-[14px]`}>Overpass</span>
            <span className={`${INK2} truncate text-[10px] leading-[12px]`}>Night Bus Club</span>
          </span>
        </span>
      );
    case "player":
      return (
        <span className="flex w-full flex-col items-center gap-1.5">
          <Bar p={0.38} />
          <span className="flex items-center gap-3">
            <span className="h-2 w-2 rotate-180 bg-[var(--page-ink-3)] [clip-path:polygon(0_0,100%_50%,0_100%)]" />
            <span className="grid h-5 w-5 place-items-center rounded-full bg-[var(--accent)]">
              <span className="h-2 w-2 bg-[var(--accent-ink)] [clip-path:polygon(0_0,35%_0,35%_100%,0_100%,0_0,65%_0,100%_0,100%_100%,65%_100%,65%_0)]" />
            </span>
            <span className="h-2 w-2 bg-[var(--page-ink-3)] [clip-path:polygon(0_0,100%_50%,0_100%)]" />
          </span>
        </span>
      );
    case "lyrics":
      return (
        <span className="flex flex-col text-[10.5px] leading-[13px]">
          <span className={INK2}>under the overpass</span>
          <span className={`${INK} font-semibold`}>the city hums along</span>
          <span className={INK2}>and we drive</span>
        </span>
      );
    case "eq":
      return (
        <span className="flex h-9 items-stretch gap-2">
          {[0.3, 0.6, 0.45, 0.7, 0.4, 0.55].map((y, i) => (
            <span key={i} className="relative w-[3px] rounded-full bg-[color-mix(in_srgb,var(--page-ink)_14%,transparent)]">
              <span className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-[var(--accent)]" style={{ top: `${(1 - y) * 80}%` }} />
            </span>
          ))}
        </span>
      );
    case "month":
      return (
        <span className="grid grid-cols-7 gap-[2px]">
          {Array.from({ length: 21 }, (_, i) => (
            <span key={i} className={`h-[7px] w-[9px] rounded-[2px] ${i === 9 ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]"}`} />
          ))}
        </span>
      );
    case "agenda":
      return (
        <span className="grid h-9 w-full grid-cols-5 gap-1">
          {[0, 1, 2, 3, 4].map((d) => (
            <span key={d} className="relative rounded-[3px] bg-[color-mix(in_srgb,var(--page-ink)_6%,transparent)]">
              <span
                className="absolute inset-x-[2px] rounded-[2px] bg-[var(--accent)]"
                style={{ top: `${((d * 37 + (m.seed ?? 0) * 13) % 50) + 6}%`, height: m.focus ? "40%" : "22%", opacity: m.focus ? 0.9 : 0.7 }}
              />
            </span>
          ))}
        </span>
      );
    case "habit":
      return (
        <span className="flex gap-1">
          {[1, 1, 0, 1, 1, 1, 0].map((on, i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full ${on ? "bg-[var(--accent)]" : "border border-[var(--page-ink-3)]"}`} />
          ))}
        </span>
      );
    case "apps":
    case "tiles": {
      const colors = m.home ? ["#F2B45A", "#4F8BE0", "#8B7CF6", "#4FBF8A"] : m.k === "apps" ? ["#1F7A6B", "#E8558B", "#4F8BE0", "#F2B45A"] : ["#D8452F", "#2FD1A8", "#3A3F8F", "#F29A7C"];
      return (
        <span className="grid grid-cols-4 gap-1">
          {colors.map((c) => (
            <span key={c} className={`h-5 w-5 ${m.k === "tiles" && !m.home ? "rounded-[3px]" : "rounded-[6px]"}`} style={{ background: `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 55%, #101217))` }} />
          ))}
        </span>
      );
    }
    case "calc":
      return (
        <span className="flex w-full flex-col items-end gap-1">
          <span className={`${INK2} text-[10px] tabular-nums`}>1,248 + 36</span>
          <span className={`${NUM} ${INK} text-[17px] font-medium leading-[18px]`}>1,284</span>
        </span>
      );
    case "search":
      return (
        <span className={`flex h-7 w-full items-center gap-1.5 rounded-[8px] px-2 text-[11px] text-[var(--page-ink-3)] ${SOFT}`}>
          <span className="h-2.5 w-2.5 shrink-0 rounded-full border-[1.5px] border-[var(--page-ink-3)]" />
          <span className="truncate">Apps, files</span>
        </span>
      );
    case "avatars":
      return (
        <span className="flex items-center">
          {["#E8558B", "#4F8BE0", "#F2B45A", "#4FBF8A"].map((c, i) => (
            <span key={c} className={`relative h-6 w-6 rounded-full border-2 border-[var(--page)] ${i ? "-ml-1.5" : ""}`} style={{ background: c }} />
          ))}
          <span className={`${INK2} ml-2 text-[10.5px]`}>4 online</span>
        </span>
      );
    case "shot":
      return (
        <span className="relative h-9 w-14 rounded-[4px] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_35%,transparent),color-mix(in_srgb,var(--page-ink)_10%,transparent))]">
          {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
            <span key={c} className={`absolute h-2 w-2 border-[var(--page-ink)] ${c}`} />
          ))}
        </span>
      );
    case "live":
      return (
        <span className="flex items-center gap-2">
          <span className="rounded-[4px] bg-[#E5484D] px-1.5 py-0.5 text-[9.5px] font-bold text-[#FBEDEC]">LIVE</span>
          <span className={`${NUM} ${INK} text-[14px] font-medium`}>1:12:43</span>
        </span>
      );
    case "chat":
      return (
        <span className="flex w-full min-w-0 flex-col gap-[3px] text-[10px] leading-[12px]">
          {[
            ["mika", "#8B7CF6", "that dock though"],
            ["jo_r", "#2E9E6A", "gg"],
            ["pix", "#E8558B", "which wallpaper is that"],
          ].map(([who, c, t]) => (
            <span key={who} className="truncate">
              <b className="font-semibold" style={{ color: c }}>
                {who}
              </b>{" "}
              <span className={INK}>{t}</span>
            </span>
          ))}
        </span>
      );
    case "scenes":
      return (
        <span className="flex gap-1">
          {["Focus", "Game", "BRB"].map((s, i) => (
            <span key={s} className={`rounded-[5px] px-1.5 py-1 text-[10px] font-semibold ${i === 1 ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `${SOFT} ${INK}`}`}>
              {s}
            </span>
          ))}
        </span>
      );
    case "picker":
      return (
        <span className="flex items-center gap-2">
          <span className="h-9 w-9 rounded-[6px] bg-[linear-gradient(to_top,#101217,transparent),linear-gradient(to_right,#F6F3EC,#E8558B)]" />
          <span className="flex flex-col gap-0.5">
            <span className="h-3 w-3 rounded-[3px] bg-[#E8558B]" />
            <span className={`${INK} font-mono text-[10px]`}>#E8558B</span>
          </span>
        </span>
      );
    case "swatch":
      return (
        <span className="flex gap-1">
          {["#1F7A6B", "#9CC72F", "#F2B45A", "#D8452F", "#8B7CF6"].map((c) => (
            <span key={c} className="h-7 w-4 rounded-[4px]" style={{ background: c }} />
          ))}
        </span>
      );
    case "font":
      return (
        <span className="flex items-baseline gap-2">
          <span className={`font-display ${INK} text-[24px] font-medium leading-none`}>Aa</span>
          <span className={`${INK2} text-[10.5px]`}>Funnel Display</span>
        </span>
      );
    case "img":
      return (
        <span className="relative h-9 w-14 overflow-hidden rounded-[4px] bg-[linear-gradient(180deg,#F6C9A0,#E8558B_70%,#3A1E3F)]">
          <span className="absolute bottom-0 h-3 w-full bg-[#3A1E3F] [clip-path:polygon(0_100%,0_40%,30%_0,55%_60%,80%_20%,100%_70%,100%_100%)]" />
        </span>
      );
    case "ruler":
      return (
        <span className="flex h-6 w-full items-start gap-[3px] border-t border-[var(--page-ink-3)]">
          {Array.from({ length: 14 }, (_, i) => (
            <span key={i} className="w-px shrink-0 bg-[var(--page-ink-3)]" style={{ height: i % 4 ? 5 : 10 }} />
          ))}
          <span className={`${INK} ml-1 text-[10px] font-semibold tabular-nums`}>1440 px</span>
        </span>
      );
    case "contrast":
      return (
        <span className="flex items-center gap-2">
          <span className="grid h-8 w-8 place-items-center rounded-[6px] bg-[#101217] text-[13px] font-semibold text-[#F6F3EC]">Aa</span>
          <Value v="7.2:1" s="AAA" />
        </span>
      );
    case "breath":
      return (
        <span className="relative grid h-10 w-10 place-items-center">
          <span className="absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--accent)_18%,transparent)]" />
          <span className="absolute inset-[22%] rounded-full bg-[color-mix(in_srgb,var(--accent)_40%,transparent)]" />
          <span className={`relative text-[9.5px] font-semibold ${INK}`}>In</span>
        </span>
      );
    case "flight":
      return (
        <span className={`flex w-full items-center justify-between gap-1 text-[12px] font-semibold ${INK}`}>
          <span>JFK</span>
          <span className="relative mx-1 h-px flex-1 bg-[var(--page-ink-3)]">
            <span className="absolute -top-[3px] left-[60%] h-[7px] w-[7px] rotate-45 bg-[var(--accent)]" />
          </span>
          <span>LHR</span>
        </span>
      );
    case "quote":
      return (
        <span className="flex w-full gap-1.5">
          <span className="font-display text-[22px] leading-[18px] text-[var(--accent)]">&ldquo;</span>
          <Lines n={2} w={[90, 60]} />
        </span>
      );
  }
}

/** The preview box for one catalogue widget, with its icon in the corner. */
export function CatalogMini({ name }: { name: string }) {
  const spec = SPEC[name];
  if (!spec) return null;
  const [Icon, mini] = spec;
  return (
    <span className="catalog-mini relative flex h-[72px] w-full items-center justify-center overflow-hidden rounded-[10px] px-3 pt-3.5">
      <Icon className="catalog-mini-icon absolute left-2 top-1.5 h-3.5 w-3.5" aria-hidden />
      <span className="flex w-full min-w-0 items-center justify-center">
        <Body m={mini} />
      </span>
    </span>
  );
}

/** Every catalogue name must have a preview. */
export function hasMini(name: string) {
  return name in SPEC;
}
