"use client";

/**
 * Previews for the widget catalogue: each widget drawn in its own style, with
 * its own icon, at three sizes. Small (1 x 1) shows the one reading, medium
 * (2 x 1) adds a row of context, wide (2 x 2) shows the full widget: more
 * days, more rows, a real chart. Clock, date and weather read the same live
 * sources as the rest of the page (the visitor's clock, the New York reading).
 * Generated from a spec table; every catalogue name has exactly one entry.
 */

import {
  Airplane20Regular,
  AirplaneTakeOff20Regular,
  AlertBadge20Regular,
  AlertOff20Regular,
  AlertOn20Regular,
  ArrowDownload20Regular,
  ArrowExport20Regular,
  ArrowSwap20Regular,
  ArrowSync20Regular,
  ArrowTrending20Regular,
  Battery720Regular,
  BatteryCheckmark20Regular,
  Bed20Regular,
  BuildingMultiple20Regular,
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
  CalendarSparkle20Regular,
  CalendarStar20Regular,
  CalendarToday20Regular,
  CalendarWeekNumbers20Regular,
  ChartMultiple20Regular,
  Chat20Regular,
  CheckmarkCircle20Regular,
  Circle20Regular,
  ClipboardClock20Regular,
  Clock20Regular,
  ClockAlarm20Regular,
  CloudSync20Regular,
  Clover20Regular,
  Code20Regular,
  CoinMultiple20Regular,
  Color20Regular,
  CurrencyDollarEuro20Regular,
  DarkTheme20Regular,
  DesktopPulse20Regular,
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
  HeartPulse20Regular,
  TicketDiagonal20Regular,
  WindowDevTools20Regular,
  Fps3020Regular,
  Gauge20Regular,
  Gift20Regular,
  Glasses20Regular,
  Globe20Regular,
  GlobeClock20Regular,
  Headphones20Regular,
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
  Money20Regular,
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
  SportSoccer20Regular,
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
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import type { Brand } from "@/lib/widgetCatalog";
import { useWeatherReading } from "@/components/hero/widgets";
import { WeatherGlyph } from "@/components/widgets/WeatherGlyph";
import { useMinuteLive } from "@/lib/state";
import { CITY, describe, temp, useTempUnit } from "@/lib/weather";

/** s = small (1 x 1), m = medium (2 x 1) and featured, w = wide (2 x 2). */
export type MiniSize = "s" | "m" | "w";

type Mini =
  | { k: "clock" | "face" | "date" | "week" | "moon" | "sun" | "wnow" | "whours" | "wdays" | "radar" | "wind" | "np" | "lyrics" | "eq" | "player" | "month" | "sticky" | "habit" | "apps" | "calc" | "search" | "avatars" | "shot" | "live" | "chat" | "scenes" | "picker" | "swatch" | "font" | "img" | "ruler" | "contrast" | "breath" | "flight" | "quote" | "tiles" | "agenda" | "today"; seed?: number; focus?: boolean; home?: boolean }
  | { k: "t"; v: string; s?: string; mono?: boolean }
  | { k: "ring"; p: number; v: string; s?: string }
  | { k: "meter" | "scale"; p: number; v: string; s?: string }
  | { k: "toggle"; v: string; on: boolean; s?: string }
  | { k: "list" | "files"; items: string[]; check?: boolean }
  | { k: "spark"; v: string; seed: number; s?: string; cores?: boolean }
  | { k: "bars"; seed: number }
  | { k: "battery"; p: number }
  | { k: "updown" | "conv" | "event" | "button"; v: string; s: string }
  | { k: "note" | "code" | "rec" | "status"; v: string; dot?: string; s?: string; more?: string[] }
  | { k: "zones"; rows: [string, string][] }
  | { k: "cups"; p: number }
  | { k: "dial"; v: string }
  | { k: "lines"; n: number }
  | { k: "build"; id: BuildId }
  | { k: "tool"; id: ToolId };

/** The title-row icon: a Fluent glyph, or a service's logo where the widget names one. */
type TitleIcon = FluentIcon | ((p: { className?: string; "aria-hidden"?: boolean }) => ReactNode);

/** A brand logo standing in for the Fluent icon in a preview's title row. */
const logo = (b: Brand): TitleIcon =>
  function LogoIcon({ className }: { className?: string; "aria-hidden"?: boolean }) {
    return <BrandLogo brand={b} className={className} />;
  };

const SPEC: Record<string, [TitleIcon, Mini]> = {
  // Builders: sample numbers, real service logos.
  "Claude Code usage": [logo("Claude Code"), { k: "build", id: "claude" }],
  "GitHub streak": [logo("GitHub"), { k: "build", id: "streak" }],
  "Dev servers": [WindowDevTools20Regular, { k: "build", id: "devservers" }],
  "Vercel deploys": [logo("Vercel"), { k: "build", id: "vercel" }],
  "Docker containers": [logo("Docker"), { k: "build", id: "docker" }],
  "GitHub PRs": [logo("GitHub"), { k: "build", id: "prs" }],
  "GitHub CI": [logo("GitHub"), { k: "build", id: "ci" }],
  "GitHub stars": [logo("GitHub"), { k: "build", id: "stars" }],
  "Netlify deploys": [logo("Netlify"), { k: "build", id: "netlify" }],
  "Codex usage": [logo("Codex"), { k: "build", id: "codex" }],
  "Cursor requests": [logo("Cursor"), { k: "build", id: "cursor" }],
  "Grok Build": [logo("Grok"), { k: "build", id: "grok" }],
  "API spend": [logo("Anthropic"), { k: "build", id: "spend" }],
  "Jira tickets": [TicketDiagonal20Regular, { k: "build", id: "jira" }],
  "Linear issues": [logo("Linear"), { k: "build", id: "linear" }],
  "Slack unread": [logo("Slack"), { k: "build", id: "slack" }],
  "Next meeting": [logo("Google Meet"), { k: "build", id: "meeting" }],
  "Stripe revenue": [logo("Stripe"), { k: "build", id: "stripe" }],
  "Live users": [logo("PostHog"), { k: "build", id: "live" }],
  "Product Hunt rank": [logo("Product Hunt"), { k: "build", id: "ph" }],
  "Sentry errors": [logo("Sentry"), { k: "build", id: "sentry" }],
  "Uptime status": [HeartPulse20Regular, { k: "build", id: "uptime" }],
  // Utilities: everyday tools.
  "Clipboard history": [ClipboardClock20Regular, { k: "tool", id: "clip" }],
  "Screen time": [ShiftsActivity20Regular, { k: "tool", id: "screen" }],
  "Keep awake": [DesktopPulse20Regular, { k: "tool", id: "awake" }],
  "Timer": [Hourglass20Regular, { k: "tool", id: "timer" }],
  "Stopwatch": [Timer20Regular, { k: "tool", id: "stopwatch" }],
  "To-dos": [TaskListSquareLtr20Regular, { k: "list", items: ["Send invoice", "Ship v1.2", "Call Sami", "Book dentist", "Renew domain", "Back up photos"], check: true }],
  "Quick note": [Note20Regular, { k: "note", v: "Buy filters, ask about the 3rd PC" }],
  "Calculator": [Calculator20Regular, { k: "calc" }],
  "Unit converter": [ArrowSwap20Regular, { k: "conv", v: "10 mi", s: "16.1 km" }],
  "Colour picker": [Eyedropper20Regular, { k: "picker" }],
  "Network speed": [Router20Regular, { k: "updown", v: "105", s: "12" }],
  "Disk space": [Storage20Regular, { k: "meter", p: 0.71, v: "412 GB free", s: "Drive C" }],
  "Battery health": [BatteryCheckmark20Regular, { k: "tool", id: "health" }],
  "Headphone battery": [Headphones20Regular, { k: "tool", id: "buds" }],
  // Trading: sample prices, real coin logos.
  "Crypto watchlist": [CoinMultiple20Regular, { k: "tool", id: "watchlist" }],
  "Price alert": [AlertOn20Regular, { k: "tool", id: "alert" }],
  "Crypto price": [logo("Bitcoin"), { k: "tool", id: "crypto" }],
  "Forex pairs": [Money20Regular, { k: "tool", id: "forex" }],
  "Stock ticker": [ArrowTrending20Regular, { k: "tool", id: "ticker" }],
  "Market hours": [BuildingMultiple20Regular, { k: "tool", id: "hours" }],
  "MT5 positions": [ChartMultiple20Regular, { k: "tool", id: "mt5" }],
  // Social: sample counts, real logos.
  "YouTube channel counter": [logo("YouTube"), { k: "tool", id: "youtube" }],
  "Instagram followers": [logo("Instagram"), { k: "tool", id: "instagram" }],
  "X followers": [logo("X"), { k: "tool", id: "x" }],
  "TikTok followers": [logo("TikTok"), { k: "tool", id: "tiktok" }],
  "Clock": [Clock20Regular, { k: "clock" }],
  "Analog clock": [TimePicker20Regular, { k: "face" }],
  "World clock": [GlobeClock20Regular, { k: "zones", rows: [["London", "Europe/London"], ["Tokyo", "Asia/Tokyo"], ["Los Angeles", "America/Los_Angeles"], ["Sydney", "Australia/Sydney"]] }],
  "Date": [CalendarDate20Regular, { k: "date" }],
  "Alarm": [ClockAlarm20Regular, { k: "toggle", v: "07:00", on: true, s: "Weekdays" }],
  "Sunrise and sunset": [WeatherSunnyLow20Regular, { k: "sun" }],
  "Week number": [CalendarWeekNumbers20Regular, { k: "week" }],
  "Moon phase": [WeatherMoon20Regular, { k: "moon" }],
  "Weather": [WeatherPartlyCloudyDay20Regular, { k: "wnow" }],
  "Hourly forecast": [WeatherCloudy20Regular, { k: "whours" }],
  "5-day forecast": [Calendar3Day20Regular, { k: "wdays" }],
  "Rain radar": [WeatherRain20Regular, { k: "radar" }],
  "Air quality": [LeafTwo20Regular, { k: "meter", p: 0.22, v: "AQI 32", s: "Good" }],
  "UV index": [WeatherSunny20Regular, { k: "scale", p: 0.12, v: "UV 1", s: "Low" }],
  "Wind": [WeatherSqualls20Regular, { k: "wind" }],
  "Pollen": [Clover20Regular, { k: "scale", p: 0.08, v: "Low", s: "Tree pollen" }],
  "Weather alerts": [Warning20Regular, { k: "t", v: "All clear", s: "No alerts" }],
  "Now playing": [MusicNote220Regular, { k: "np" }],
  "Up next": [TextBulletListSquare20Regular, { k: "list", items: ["Overpass", "Rain on Tin", "Afterburn", "Glass Harbour", "Slow Signal", "Night Bus"] }],
  "Lyrics": [SlideMicrophone20Regular, { k: "lyrics" }],
  "Volume": [Speaker220Regular, { k: "meter", p: 0.6, v: "60", s: "Speakers" }],
  "Audio output": [HeadphonesSoundWave20Regular, { k: "t", v: "Headphones", s: "Output" }],
  "Equaliser": [DeviceEq20Regular, { k: "eq" }],
  "Recently played": [History20Regular, { k: "list", items: ["Low Tide Study", "Paper Lanterns", "Overpass", "Afterburn"] }],
  "Waveform": [Pulse20Regular, { k: "bars", seed: 2 }],
  "Sleep timer": [Sleep20Regular, { k: "ring", p: 0.4, v: "20m", s: "then pause" }],
  "Mini player": [Play20Regular, { k: "player" }],
  "Today": [CalendarToday20Regular, { k: "today" }],
  "Next event": [CalendarArrowRight20Regular, { k: "event", v: "Standup", s: "in 20 min" }],
  "Month": [CalendarMonth20Regular, { k: "month" }],
  "Week agenda": [CalendarAgenda20Regular, { k: "agenda" }],
  "Join meeting": [VideoPersonCall20Regular, { k: "button", v: "Join", s: "Design review" }],
  "Birthdays": [Gift20Regular, { k: "t", v: "Sami", s: "Friday" }],
  "Holidays": [Flag20Regular, { k: "t", v: "25 Dec", s: "in 23 days" }],
  "Time until": [CalendarClock20Regular, { k: "t", v: "3h 12m", s: "until 18:00" }],
  "Countdown to event": [CalendarSparkle20Regular, { k: "tool", id: "event" }],
  "Focus blocks": [CalendarStar20Regular, { k: "agenda", focus: true }],
  "CPU": [DeveloperBoard20Regular, { k: "spark", v: "24%", seed: 1, s: "8 cores", cores: true }],
  "GPU": [Gauge20Regular, { k: "spark", v: "33%", seed: 4, s: "Load" }],
  "Memory": [Ram20Regular, { k: "meter", p: 0.52, v: "8.3 GB", s: "of 16 GB in use" }],
  "Battery": [Battery720Regular, { k: "battery", p: 0.82 }],
  "Temperatures": [Temperature20Regular, { k: "t", v: "52°C", s: "CPU" }],
  "Fan speed": [ArrowSync20Regular, { k: "t", v: "1,240", s: "rpm" }],
  "Wi-Fi": [Wifi120Regular, { k: "toggle", v: "Home", on: true }],
  "Bluetooth": [Bluetooth20Regular, { k: "toggle", v: "2 devices", on: true }],
  "Brightness": [BrightnessHigh20Regular, { k: "meter", p: 0.7, v: "70%" }],
  "Night light": [LightbulbFilament20Regular, { k: "toggle", v: "From 21:00", on: false }],
  "Recycle Bin": [Delete20Regular, { k: "t", v: "14", s: "items" }],
  "Uptime": [Server20Regular, { k: "t", v: "3d 4h", s: "since restart" }],
  "Windows updates": [CloudSync20Regular, { k: "t", v: "Up to date", s: "Checked today" }],
  "Focus timer": [TargetArrow20Regular, { k: "ring", p: 0.72, v: "18", s: "Round 2 of 4" }],
  "Sticky note": [NoteEdit20Regular, { k: "sticky" }],
  "Pinned files": [Pin20Regular, { k: "files", items: ["Thesis.docx", "Budget.xlsx", "Slides.pptx"] }],
  "Recent files": [DocumentMultiple20Regular, { k: "files", items: ["Notes.txt", "Trip.zip"] }],
  "Do Not Disturb": [AlertOff20Regular, { k: "toggle", v: "Until 18:00", on: true }],
  "Habit tracker": [CheckmarkCircle20Regular, { k: "habit" }],
  "Word count goal": [TextWordCount20Regular, { k: "meter", p: 0.6, v: "1,200 / 2,000" }],
  "Quick launcher": [Rocket20Regular, { k: "apps" }],
  "Currency converter": [CurrencyDollarEuro20Regular, { k: "conv", v: "$100", s: "€94" }],
  "Search": [Search20Regular, { k: "search" }],
  "Snippets": [DocumentText20Regular, { k: "code", v: "Best, Kaleo" }],
  "FPS counter": [Fps12020Regular, { k: "t", v: "146", s: "FPS", mono: true }],
  "1% lows": [Fps3020Regular, { k: "t", v: "117", s: "1% low", mono: true }],
  "GPU temperature": [TemperatureDegreeCelsius20Regular, { k: "t", v: "64°C", s: "GPU" }],
  "Frame time graph": [DataLine20Regular, { k: "spark", v: "6.8 ms", seed: 7, s: "Average, last 60 s" }],
  "Game library": [Library20Regular, { k: "tiles" }],
  "Friends online": [People20Regular, { k: "avatars" }],
  "Session timer": [Timer220Regular, { k: "t", v: "1:42", s: "this session", mono: true }],
  "Latency": [WifiWarning20Regular, { k: "spark", v: "12 ms", seed: 9, s: "Ping" }],
  "Controller battery": [XboxController20Regular, { k: "battery", p: 0.6 }],
  "Download queue": [ArrowDownload20Regular, { k: "meter", p: 0.45, v: "2 of 3", s: "4.1 GB left" }],
  "Screenshot": [Screenshot20Regular, { k: "shot" }],
  "Clip recorder": [Record20Regular, { k: "rec", v: "Last 30s" }],
  "Live timer": [Live20Regular, { k: "live" }],
  "Viewer count": [Eye20Regular, { k: "t", v: "1,295", s: "watching" }],
  "Chat": [Chat20Regular, { k: "chat" }],
  "Bitrate": [DataArea20Regular, { k: "spark", v: "6,000 kb/s", seed: 5, s: "Upload" }],
  "Dropped frames": [ErrorCircle20Regular, { k: "t", v: "0.1%", s: "dropped" }],
  "Scene switcher": [SlideMultiple20Regular, { k: "scenes" }],
  "Mic level": [Mic20Regular, { k: "bars", seed: 6 }],
  "Stream schedule": [CalendarRtl20Regular, { k: "agenda", seed: 2 }],
  "Goal tracker": [Trophy20Regular, { k: "meter", p: 0.74, v: "74 / 100", s: "Followers" }],
  "Recording": [RecordStop20Regular, { k: "rec", v: "00:14:08" }],
  "Palette": [Color20Regular, { k: "swatch" }],
  "Export progress": [ArrowExport20Regular, { k: "ring", p: 0.5, v: "50%", s: "trailer.mp4" }],
  "Render queue": [Layer20Regular, { k: "list", items: ["hero@2x.png", "dock.mp4", "og.png", "icons.zip"] }],
  "Font preview": [TextFont20Regular, { k: "font" }],
  "Reference image": [Image20Regular, { k: "img" }],
  "Ruler": [Ruler20Regular, { k: "ruler" }],
  "Pen pressure": [Pen20Regular, { k: "spark", v: "0.62", seed: 8 }],
  "Screen recorder": [ScreenCut20Regular, { k: "rec", v: "00:42" }],
  "Contrast checker": [DarkTheme20Regular, { k: "contrast" }],
  "Git branch": [Branch20Regular, { k: "code", v: "main ↑2", s: "2 ahead of origin" }],
  "Build status": [Wrench20Regular, { k: "status", v: "Passing", s: "main, 2 min ago" }],
  "Pull requests": [BranchRequest20Regular, { k: "t", v: "3", s: "open" }],
  "Terminal": [WindowConsole20Regular, { k: "code", v: "> npm run dev", more: ["> npm run dev", "  ready on :3000", "> git status", "  2 files changed", "> git commit -m \"dock\"", "> _"] }],
  "Port monitor": [PlugConnected20Regular, { k: "code", v: ":3000  ok" }],
  "JSON formatter": [Braces20Regular, { k: "code", v: "{ \"ok\": true }", more: ["{", "  \"edge\": \"bottom\",", "  \"scene\": \"focus\"", "}"] }],
  "Colour codes": [NumberSymbol20Regular, { k: "code", v: "#8B7CF6", dot: "#8B7CF6" }],
  "Base64": [BracesVariable20Regular, { k: "code", v: "S2FsZW8=" }],
  "UUID": [Fingerprint20Regular, { k: "code", v: "4f9a-1c2e" }],
  "Regex tester": [Code20Regular, { k: "code", v: "/^\\d+$/" }],
  "Break reminder": [DrinkCoffee20Regular, { k: "ring", p: 0.3, v: "12m", s: "until a break" }],
  "Water": [Drop20Regular, { k: "cups", p: 4 }],
  "Stand up": [PersonWalking20Regular, { k: "t", v: "Stand up", s: "in 8 min" }],
  "Breathing": [Circle20Regular, { k: "breath" }],
  "Eye rest": [Glasses20Regular, { k: "t", v: "20 s", s: "look away" }],
  "Steps": [Run20Regular, { k: "meter", p: 0.62, v: "6,240", s: "of 10,000" }],
  "Sleep": [Bed20Regular, { k: "t", v: "7h 20m", s: "last night" }],
  "Lights": [Lightbulb20Regular, { k: "toggle", v: "Desk lamp", on: true, s: "80% warm" }],
  "Thermostat": [TemperatureDegreeFahrenheit20Regular, { k: "dial", v: "70°" }],
  "Doorbell": [DoorArrowRight20Regular, { k: "t", v: "Front door", s: "No visitors" }],
  "Room temperature": [Home20Regular, { k: "t", v: "71°", s: "Living room" }],
  "Plugs": [PlugDisconnected20Regular, { k: "toggle", v: "Heater", on: false }],
  "Scenes at home": [HomeHeart20Regular, { k: "tiles", home: true }],
  "Exchange rates": [BuildingBank20Regular, { k: "t", v: "1.07", s: "EUR/USD", mono: true }],
  "Budget": [Wallet20Regular, { k: "meter", p: 0.4, v: "$420 left", s: "of $700 this month" }],
  "Subscriptions": [Receipt20Regular, { k: "list", items: ["Music  $10", "Cloud  $3", "News  $5", "Video  $12"] }],
  "Bills due": [ReceiptMoney20Regular, { k: "t", v: "2", s: "due this week" }],
  "Savings goal": [Savings20Regular, { k: "ring", p: 0.6, v: "60%", s: "New desk" }],
  "Flight": [Airplane20Regular, { k: "flight" }],
  "Commute": [VehicleSubway20Regular, { k: "t", v: "24 min", s: "to work" }],
  "Time zones": [Globe20Regular, { k: "zones", rows: [["Paris", "Europe/Paris"], ["Dubai", "Asia/Dubai"], ["Sydney", "Australia/Sydney"]] }],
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
  "Sports scores": [SportSoccer20Regular, { k: "tool", id: "sports" }],
};

/* ---------- Small parts ---------- */

const INK = "text-[var(--page-ink)]";
const INK2 = "text-[var(--page-ink-2)]";
const INK3 = "text-[var(--page-ink-3)]";
const NUM = "font-display tabular-nums tracking-[-0.02em]";
const SOFT = "bg-[color-mix(in_srgb,var(--page-ink)_8%,transparent)]";
const TRACK = "color-mix(in srgb, var(--page-ink) 12%, transparent)";

/** A seeded wobble so each sparkline and bar set looks different but never changes. */
function wave(seed: number, n: number) {
  return Array.from({ length: n }, (_, i) => 0.5 + 0.32 * Math.sin(i * 0.9 + seed * 1.7) + 0.16 * Math.sin(i * 2.3 + seed));
}

function pad(n: number) {
  return String(n).padStart(2, "0");
}

const VALUE_SIZE: Record<MiniSize, string> = {
  s: "text-[20px] leading-[23px]",
  m: "text-[34px] leading-[36px]",
  w: "text-[48px] leading-[50px]",
};

function Value({ v, s, mono, z = "s" }: { v: string; s?: string; mono?: boolean; z?: MiniSize }) {
  return (
    <span className="flex min-w-0 flex-col items-start">
      <span className={`${mono ? "font-mono tracking-[-0.02em]" : NUM} ${INK} ${VALUE_SIZE[z]} max-w-full truncate font-medium`}>{v}</span>
      {s && <span className={`${INK2} max-w-full truncate ${z === "s" ? "text-[11px] leading-[14px]" : "mt-1 text-[13px] leading-[16px]"}`}>{s}</span>}
    </span>
  );
}

function Ring({ p, v, d = 44 }: { p: number; v: string; d?: number }) {
  const r = 15;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: d, height: d }}>
      <svg viewBox="0 0 40 40" className="absolute inset-0 -rotate-90">
        <circle cx="20" cy="20" r={r} fill="none" stroke={TRACK} strokeWidth="3.5" />
        <circle cx="20" cy="20" r={r} fill="none" stroke="var(--accent)" strokeWidth="3.5" strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} />
      </svg>
      <span className={`${NUM} ${INK} font-semibold`} style={{ fontSize: Math.round(d * 0.26) }}>
        {v}
      </span>
    </span>
  );
}

function Bar({ p, h = 6 }: { p: number; h?: number }) {
  return (
    <span className="relative block w-full overflow-hidden rounded-[2px] bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]" style={{ height: h }}>
      <span className="absolute inset-y-0 left-0 rounded-[2px] bg-[var(--accent)]" style={{ width: `${Math.round(p * 100)}%` }} />
    </span>
  );
}

function Toggle({ on, big }: { on: boolean; big?: boolean }) {
  return (
    <span className={`relative shrink-0 rounded-full ${big ? "h-6 w-11" : "h-[18px] w-8"} ${on ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--page-ink)_16%,transparent)]"}`}>
      <span
        className={`absolute rounded-full bg-[#F6F3EC] shadow-sm ${big ? "top-[4px] h-4 w-4" : "top-[3px] h-3 w-3"} ${on ? (big ? "left-[24px]" : "left-[17px]") : big ? "left-[4px]" : "left-[3px]"}`}
      />
    </span>
  );
}

/** A sparkline that fills its box. */
function Spark({ seed, n = 12, grid, className = "h-[22px] w-14", tone = "var(--accent)" }: { seed: number; n?: number; grid?: boolean; className?: string; tone?: string }) {
  const pts = wave(seed, n);
  const d = pts.map((y, i) => `${i ? "L" : "M"}${((i / (pts.length - 1)) * 100).toFixed(2)},${(30 - y * 28).toFixed(2)}`).join(" ");
  return (
    <svg viewBox="0 0 100 30" preserveAspectRatio="none" className={`shrink-0 overflow-visible ${className}`} aria-hidden>
      {grid &&
        [7.5, 15, 22.5].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="color-mix(in srgb, var(--page-ink) 9%, transparent)" vectorEffect="non-scaling-stroke" strokeDasharray="3 4" />)}
      <path d={`${d} L100,30 L0,30 Z`} fill={`color-mix(in srgb, ${tone} 16%, transparent)`} />
      <path d={d} fill="none" stroke={tone} strokeWidth="1.6" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function Lines({ n, w = [90, 70, 80], h = 6 }: { n: number; w?: number[]; h?: number }) {
  return (
    <span className="flex w-full flex-col gap-1.5">
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="block rounded-[2px] bg-[color-mix(in_srgb,var(--page-ink)_14%,transparent)]" style={{ width: `${w[i % w.length]}%`, height: h }} />
      ))}
    </span>
  );
}

/** A clock face at any size. */
function Face({ h, m, d = 40, night }: { h: number; m: number; d?: number; night?: boolean }) {
  return (
    <svg width={d} height={d} viewBox="0 0 40 40" className="shrink-0" aria-hidden>
      <circle
        cx="20"
        cy="20"
        r="18"
        fill={night ? "color-mix(in srgb, var(--page-ink) 14%, transparent)" : "color-mix(in srgb, var(--page-ink) 5%, transparent)"}
        stroke="color-mix(in srgb, var(--page-ink) 18%, transparent)"
        vectorEffect="non-scaling-stroke"
      />
      {Array.from({ length: 12 }, (_, i) => (
        <line key={i} x1="20" y1="4.5" x2="20" y2={i % 3 ? 6.5 : 8} stroke="var(--page-ink)" strokeOpacity=".45" strokeWidth="1.2" transform={`rotate(${i * 30} 20 20)`} />
      ))}
      <line x1="20" y1="20" x2="20" y2="11" stroke="var(--page-ink)" strokeWidth="2.2" strokeLinecap="round" transform={`rotate(${(h % 12) * 30 + m / 2} 20 20)`} />
      <line x1="20" y1="20" x2="20" y2="7" stroke="var(--accent)" strokeWidth="1.6" strokeLinecap="round" transform={`rotate(${m * 6} 20 20)`} />
      <circle cx="20" cy="20" r="1.8" fill="var(--accent)" />
    </svg>
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Shown on the server and during hydration, before the visitor's clock is read. */
const FALLBACK_DAY = new Date(2026, 11, 2, 10, 8);

function isoWeek(now: Date) {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  return Math.ceil(((d.getTime() - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
}

/* ---------- Live minis: the visitor's clock ---------- */

function LiveClock({ z }: { z: MiniSize }) {
  const now = useMinuteLive();
  const hm = now ? `${pad(now.getHours())}:${pad(now.getMinutes())}` : "00:00";
  if (z === "s") return <Value v={hm} s={now ? now.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }) : " "} />;
  const d = now ?? FALLBACK_DAY;
  const dayP = (d.getHours() * 60 + d.getMinutes()) / 1440;
  return (
    <span className="flex w-full flex-col items-start gap-2">
      <span className={`${NUM} ${INK} text-[48px] font-medium leading-[48px] tracking-[-0.03em]`}>
        {hm}
        <span className={`${INK3} ml-1 text-[20px]`}>{now ? pad(now.getSeconds()) : "00"}</span>
      </span>
      <span className={`${INK2} text-[13px] leading-[16px]`}>{now ? now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : " "}</span>
      <span className="flex w-full items-center gap-2">
        <Bar p={dayP} h={4} />
        <span className={`${INK3} shrink-0 text-[11px] tabular-nums`}>{Math.round(dayP * 100)}% of today</span>
      </span>
    </span>
  );
}

function LiveFace({ z }: { z: MiniSize }) {
  const now = useMinuteLive();
  const d = now ?? FALLBACK_DAY;
  if (z === "s") return <Face h={d.getHours()} m={d.getMinutes()} d={56} />;
  return (
    <span className="flex items-center gap-5">
      <Face h={d.getHours()} m={d.getMinutes()} d={z === "w" ? 150 : 96} />
      <Value v={`${pad(d.getHours())}:${pad(d.getMinutes())}`} s="Local time" z="m" />
    </span>
  );
}

/** New York's hours and minutes, for placing the sun. */
const nyTime = new Intl.DateTimeFormat("en-GB", { timeZone: CITY.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" });

/** One Intl formatter per time zone, made once: creating them is costly. */
const zoneFormats = new Map<string, Intl.DateTimeFormat>();
function zoneFormat(tz: string) {
  let f = zoneFormats.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23", day: "numeric" });
    zoneFormats.set(tz, f);
  }
  return f;
}

function zoneParts(now: Date, tz: string) {
  const parts = zoneFormat(tz).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value ?? 0);
  const h = get("hour");
  const m = get("minute");
  // Offset from the visitor, in whole and half hours.
  const local = now.getHours() * 60 + now.getMinutes();
  let diff = h * 60 + m - local;
  const dayDiff = get("day") - now.getDate();
  if (dayDiff > 0 || dayDiff < -20) diff += 1440;
  else if (dayDiff < 0 || dayDiff > 20) diff -= 1440;
  const hrs = Math.round(diff / 30) / 2;
  const off = hrs === 0 ? "Same time" : `${hrs > 0 ? "+" : "−"}${Math.abs(hrs)}h`;
  return { h, m, off, night: h < 7 || h >= 19 };
}

function Zones({ rows, z }: { rows: [string, string][]; z: MiniSize }) {
  const now = useMinuteLive();
  const list = rows.map(([city, tz]) => ({ city, ...(now ? zoneParts(now, tz) : { h: 0, m: 0, off: " ", night: false }) }));
  const time = (r: { h: number; m: number }) => (now ? `${pad(r.h)}:${pad(r.m)}` : "--:--");
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-[3px] text-[11px] leading-[14px] tabular-nums">
        {list.slice(0, 3).map((r) => (
          <span key={r.city} className="flex justify-between gap-2">
            <span className={`${INK2} truncate`}>{r.city}</span>
            <span className={`${INK} font-semibold`}>{time(r)}</span>
          </span>
        ))}
      </span>
    );
  if (z === "m")
    return (
      <span className="grid w-full grid-cols-3 gap-3">
        {list.slice(0, 3).map((r) => (
          <span key={r.city} className="flex min-w-0 flex-col">
            <span className={`${INK2} truncate text-[12px] leading-[15px]`}>{r.city}</span>
            <span className={`${NUM} ${INK} text-[26px] font-medium leading-[30px]`}>{time(r)}</span>
            <span className={`${INK3} text-[11px] leading-[14px] tabular-nums`}>{r.off}</span>
          </span>
        ))}
      </span>
    );
  return (
    <span className="flex w-full flex-col divide-y divide-[var(--page-line)]">
      {list.map((r) => (
        <span key={r.city} className="flex items-center gap-3 py-2 first:pt-0 last:pb-0">
          <Face h={r.h} m={r.m} d={40} night={r.night} />
          <span className="flex min-w-0 flex-1 flex-col">
            <span className={`${INK} truncate text-[13.5px] font-semibold leading-[17px]`}>{r.city}</span>
            <span className={`${INK3} text-[11.5px] leading-[14px] tabular-nums`}>{r.off}</span>
          </span>
          <span className={`${NUM} ${INK} text-[24px] font-medium`}>{time(r)}</span>
        </span>
      ))}
    </span>
  );
}

function LiveDate({ z }: { z: MiniSize }) {
  const now = useMinuteLive();
  const d = now ?? FALLBACK_DAY;
  const chip = (big: boolean) => (
    <span className={`flex shrink-0 flex-col overflow-hidden rounded-[8px] text-center ${SOFT} ${big ? "h-16 w-14" : "h-11 w-10"}`}>
      <span className={`bg-[var(--accent)] font-bold uppercase text-[var(--accent-ink)] ${big ? "text-[10px] leading-[16px]" : "text-[8.5px] leading-[12px]"}`}>{DAYS[d.getDay()]}</span>
      <span className={`${NUM} ${INK} flex flex-1 items-center justify-center font-semibold ${big ? "text-[26px]" : "text-[17px]"}`}>{d.getDate()}</span>
    </span>
  );
  if (z === "s")
    return (
      <span className="flex items-center gap-2.5">
        {chip(false)}
        <span className={`${INK2} text-[11.5px] leading-[14px]`}>{MONTHS[d.getMonth()]}</span>
      </span>
    );
  return (
    <span className="flex items-center gap-4">
      {chip(true)}
      <span className="flex flex-col">
        <span className={`font-display ${INK} text-[22px] font-medium leading-[26px] tracking-[-0.02em]`}>{d.toLocaleDateString("en-GB", { weekday: "long" })}</span>
        <span className={`${INK2} text-[13px] leading-[17px]`}>
          {d.getDate()} {MONTHS[d.getMonth()]}, week {isoWeek(d)}
        </span>
      </span>
    </span>
  );
}

function WeekNo({ z }: { z: MiniSize }) {
  const now = useMinuteLive() ?? FALLBACK_DAY;
  const week = isoWeek(now);
  if (z === "s") return <Value v={`Week ${week}`} s="of 52" />;
  const today = (now.getDay() + 6) % 7;
  return (
    <span className="flex w-full flex-col gap-3">
      <Value v={`Week ${week}`} s="of 52" z="m" />
      <span className="grid w-full grid-cols-7 gap-1">
        {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
          <span key={i} className={`rounded-[4px] py-0.5 text-center text-[10.5px] font-semibold ${i === today ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `${SOFT} ${INK2}`}`}>
            {l}
          </span>
        ))}
      </span>
    </span>
  );
}

/** Monday-first cells for a month: null for the blanks before the 1st. */
function monthCells(y: number, m: number) {
  const first = (new Date(y, m, 1).getDay() + 6) % 7;
  const days = new Date(y, m + 1, 0).getDate();
  return [...Array.from({ length: first }, () => null), ...Array.from({ length: days }, (_, i) => i + 1)];
}

function Month({ z }: { z: MiniSize }) {
  const now = useMinuteLive() ?? FALLBACK_DAY;
  if (z === "s")
    return (
      <span className="grid grid-cols-7 gap-[3px]">
        {Array.from({ length: 28 }, (_, i) => (
          <span key={i} className={`h-[8px] w-[10px] rounded-[2px] ${i === 9 ? "bg-[var(--accent)]" : "bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]"}`} />
        ))}
      </span>
    );
  const cells = monthCells(now.getFullYear(), now.getMonth());
  const big = z === "w";
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span className="flex items-baseline justify-between">
        <span className={`font-display ${INK} font-medium tracking-[-0.02em] ${big ? "text-[20px]" : "text-[15px]"}`}>{MONTHS[now.getMonth()]}</span>
        <span className={`${INK3} text-[11.5px] tabular-nums`}>{now.getFullYear()}</span>
      </span>
      <span className={`grid grid-cols-7 text-center tabular-nums ${big ? "gap-y-1 text-[12px]" : "gap-y-0 text-[9.5px]"}`}>
        {["M", "T", "W", "T", "F", "S", "S"].map((l, i) => (
          <span key={`h${i}`} className={`${INK3} font-semibold`}>
            {l}
          </span>
        ))}
        {cells.map((c, i) => (
          <span key={i} className="grid place-items-center">
            {c && (
              <span
                className={`grid place-items-center rounded-full ${big ? "h-7 w-7" : "h-[15px] w-[15px]"} ${
                  c === now.getDate() ? "bg-[var(--accent)] font-semibold text-[var(--accent-ink)]" : i % 7 > 4 ? INK3 : INK
                }`}
              >
                {c}
              </span>
            )}
          </span>
        ))}
      </span>
    </span>
  );
}

const EVENTS: [string, string][] = [
  ["09:30", "Standup"],
  ["11:00", "Design review"],
  ["13:00", "Lunch with Sami"],
];

function Today({ z }: { z: MiniSize }) {
  const now = useMinuteLive() ?? FALLBACK_DAY;
  if (z === "s") return <Value v={`${DAYS[now.getDay()]} ${now.getDate()}`} s="3 events" />;
  return (
    <span className="flex w-full items-start gap-4">
      <span className="flex shrink-0 flex-col">
        <span className={`${INK2} text-[12px] font-semibold uppercase tracking-[0.06em]`}>{DAYS[now.getDay()]}</span>
        <span className={`${NUM} ${INK} text-[40px] font-medium leading-[42px]`}>{now.getDate()}</span>
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1.5">
        {EVENTS.map(([t, name], i) => (
          <span key={t} className="flex min-w-0 items-stretch gap-2">
            <span className="w-[3px] shrink-0 rounded-[2px] bg-[var(--accent)]" style={{ opacity: 1 - i * 0.25 }} />
            <span className="flex min-w-0 flex-col">
              <span className={`${INK} truncate text-[12.5px] font-semibold leading-[15px]`}>{name}</span>
              <span className={`${INK3} text-[11px] leading-[13px] tabular-nums`}>{t}</span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}

/* ---------- Live minis: the shared New York weather ---------- */

function WeatherNow({ z }: { z: MiniSize }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Lines n={2} w={[60, 40]} />;
  if (z === "s")
    return (
      <span className="flex items-center gap-2">
        <WeatherGlyph sky={w.sky} isDay={w.isDay} size={32} />
        <Value v={`${temp(w.temp, u)}°`} s={CITY.name} />
      </span>
    );
  return (
    <span className="flex w-full items-center gap-4">
      <WeatherGlyph sky={w.sky} isDay={w.isDay} size={56} />
      <span className={`${NUM} ${INK} text-[44px] font-medium leading-[46px]`}>{temp(w.temp, u)}°</span>
      <span className="flex min-w-0 flex-col text-[12.5px] leading-[17px]">
        <span className={`${INK} truncate font-semibold`}>{w.label}</span>
        <span className={`${INK2} tabular-nums`}>
          H {temp(w.data.high, u)}° L {temp(w.data.low, u)}°
        </span>
        <span className={`${INK3} truncate`}>{CITY.name}</span>
      </span>
    </span>
  );
}

function WeatherHours({ z }: { z: MiniSize }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Lines n={2} w={[80, 60]} />;
  const n = z === "s" ? 4 : 6;
  return (
    <span className={`grid w-full gap-0.5 text-center tabular-nums ${z === "s" ? "text-[10.5px]" : "text-[12.5px]"}`} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      {w.data.hours.slice(0, n).map((h) => (
        <span key={h.time} className={`flex flex-col items-center ${z === "s" ? "gap-0.5" : "gap-1.5"}`}>
          <span className={INK2}>{h.time.slice(11, 13)}</span>
          <WeatherGlyph sky={describe(h.code).sky} isDay={h.isDay} size={z === "s" ? 16 : 26} />
          <span className={`${INK} font-semibold`}>{temp(h.temp, u)}°</span>
        </span>
      ))}
    </span>
  );
}

function WeatherDays({ z }: { z: MiniSize }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  if (!w) return <Lines n={z === "w" ? 5 : 2} w={[80, 60]} />;
  const day = (date: string) => DAYS[new Date(`${date}T12:00`).getDay()];
  if (z !== "w") {
    const n = z === "s" ? 4 : 5;
    return (
      <span className={`grid w-full gap-0.5 text-center tabular-nums ${z === "s" ? "text-[10.5px]" : "text-[12.5px]"}`} style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        {w.data.days.slice(0, n).map((d) => (
          <span key={d.date} className={`flex flex-col items-center ${z === "s" ? "gap-0.5" : "gap-1.5"}`}>
            <span className={INK2}>{day(d.date)}</span>
            <WeatherGlyph sky={describe(d.code).sky} isDay size={z === "s" ? 16 : 26} />
            <span className={`${INK} font-semibold`}>{temp(d.high, u)}°</span>
            {z === "m" && <span className={INK3}>{temp(d.low, u)}°</span>}
          </span>
        ))}
      </span>
    );
  }
  // Wide: one row per day, with the low-to-high range drawn on the week's scale.
  const lo = Math.min(...w.data.days.map((d) => d.low));
  const hi = Math.max(...w.data.days.map((d) => d.high));
  const span = Math.max(1, hi - lo);
  return (
    <span className="flex w-full flex-col gap-2.5 text-[13px] tabular-nums">
      <span className="flex items-baseline justify-between">
        <span className={`${NUM} ${INK} text-[28px] font-medium leading-[30px]`}>{temp(w.temp, u)}°</span>
        <span className={`${INK2} text-[12px]`}>
          {w.label}, {CITY.name}
        </span>
      </span>
      {w.data.days.slice(0, 5).map((d, i) => (
        <span key={d.date} className="grid grid-cols-[34px_22px_30px_1fr_30px] items-center gap-2">
          <span className={`${INK} font-semibold`}>{i === 0 ? "Today" : day(d.date)}</span>
          <WeatherGlyph sky={describe(d.code).sky} isDay size={20} />
          <span className={`${INK3} text-right`}>{temp(d.low, u)}°</span>
          <span className="relative h-1 rounded-[2px] bg-[color-mix(in_srgb,var(--page-ink)_10%,transparent)]">
            <span
              className="absolute inset-y-0 rounded-[2px] bg-[linear-gradient(90deg,#4F8BE0,var(--accent),#F2B45A)]"
              style={{ left: `${((d.low - lo) / span) * 100}%`, right: `${((hi - d.high) / span) * 100}%` }}
            />
          </span>
          <span className={`${INK} font-semibold`}>{temp(d.high, u)}°</span>
        </span>
      ))}
    </span>
  );
}

function Wind({ z }: { z: MiniSize }) {
  const w = useWeatherReading();
  const u = useTempUnit();
  const v = w ? (u === "F" ? `${Math.round(w.data.wind * 0.621)} mph` : `${Math.round(w.data.wind)} km/h`) : "Wind";
  const d = z === "s" ? 34 : 64;
  return (
    <span className="flex items-center gap-3">
      <svg width={d} height={d} viewBox="0 0 30 30" aria-hidden>
        <circle cx="15" cy="15" r="13" fill="none" stroke="color-mix(in srgb, var(--page-ink) 18%, transparent)" vectorEffect="non-scaling-stroke" />
        <path d="M15 5 L19 17 L15 14.5 L11 17 Z" fill="var(--accent)" transform="rotate(-40 15 15)" />
      </svg>
      <Value v={v} s={CITY.name} z={z === "s" ? "s" : "m"} />
    </span>
  );
}

/** Sunrise and sunset from the New York reading, the sun placed by New York's time now. */
function Sun({ z }: { z: MiniSize }) {
  const w = useWeatherReading();
  const now = useMinuteLive();
  const rise = w?.data.sunrise.slice(11, 16) ?? "--:--";
  const set = w?.data.sunset.slice(11, 16) ?? "--:--";
  const mins = (s: string) => Number(s.slice(0, 2)) * 60 + Number(s.slice(3, 5));
  let p = 0.58;
  if (w && now) {
    const ny = nyTime.format(now);
    p = Math.min(1, Math.max(0, (mins(ny) - mins(rise)) / Math.max(1, mins(set) - mins(rise))));
  }
  // A point on the drawn curve (M2 28 Q50 -8 98 28) at p.
  const x = 2 + p * 96;
  const y = 28 - 72 * p * (1 - p);
  const big = z !== "s";
  return (
    <span className="flex w-full flex-col gap-1">
      <span className={`relative w-full ${big ? "h-14" : "h-8"}`}>
        <svg viewBox="0 0 100 30" preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden>
          <path d="M2 28 Q50 -8 98 28" fill="none" stroke="color-mix(in srgb, var(--page-ink) 25%, transparent)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" />
          <line x1="0" x2="100" y1="28" y2="28" stroke="color-mix(in srgb, var(--page-ink) 14%, transparent)" vectorEffect="non-scaling-stroke" />
        </svg>
        <span
          className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#F2B45A] shadow-[0_0_10px_#F2B45A] ${big ? "h-3.5 w-3.5" : "h-2.5 w-2.5"}`}
          style={{ left: `${x}%`, top: `${(y / 30) * 100}%` }}
        />
      </span>
      <span className={`flex justify-between tabular-nums ${big ? "text-[12.5px]" : "text-[10.5px]"}`}>
        <span className={INK2}>
          {big && "Sunrise "}
          <b className={`${INK} font-semibold`}>{rise}</b>
        </span>
        <span className={INK2}>
          {big && "Sunset "}
          <b className={`${INK} font-semibold`}>{set}</b>
        </span>
      </span>
    </span>
  );
}

/* ---------- The rest ---------- */

const ART = "bg-[linear-gradient(135deg,#C6F24E,#2FD1A8_55%,#0E3B33)]";

function Controls({ big }: { big?: boolean }) {
  const tri = big ? "h-2.5 w-2.5" : "h-2 w-2";
  return (
    <span className={`flex items-center ${big ? "gap-5" : "gap-3"}`}>
      <span className={`${tri} rotate-180 bg-[var(--page-ink-3)] [clip-path:polygon(0_0,100%_50%,0_100%)]`} />
      <span className={`grid place-items-center rounded-full bg-[var(--accent)] ${big ? "h-8 w-8" : "h-5 w-5"}`}>
        <span className={`${tri} bg-[var(--accent-ink)] [clip-path:polygon(0_0,35%_0,35%_100%,0_100%,0_0,65%_0,100%_0,100%_100%,65%_100%,65%_0)]`} />
      </span>
      <span className={`${tri} bg-[var(--page-ink-3)] [clip-path:polygon(0_0,100%_50%,0_100%)]`} />
    </span>
  );
}

function Track({ title = "Overpass", artist = "Night Bus Club", big }: { title?: string; artist?: string; big?: boolean }) {
  return (
    <span className="flex min-w-0 flex-col">
      <span className={`${INK} truncate font-semibold ${big ? "text-[16px] leading-[20px]" : "text-[12px] leading-[15px]"}`}>{title}</span>
      <span className={`${INK2} truncate ${big ? "text-[13px] leading-[17px]" : "text-[10.5px] leading-[13px]"}`}>{artist}</span>
    </span>
  );
}

function Progress({ p = 0.38 }: { p?: number }) {
  return (
    <span className="flex w-full items-center gap-2 text-[10.5px] tabular-nums">
      <span className={INK3}>1:24</span>
      <Bar p={p} h={4} />
      <span className={INK3}>3:41</span>
    </span>
  );
}

function Body({ m, z }: { m: Mini; z: MiniSize }): ReactNode {
  const big = z !== "s";
  switch (m.k) {
    case "clock":
      return <LiveClock z={z} />;
    case "face":
      return <LiveFace z={z} />;
    case "date":
      return <LiveDate z={z} />;
    case "week":
      return <WeekNo z={z} />;
    case "month":
      return <Month z={z} />;
    case "today":
      return <Today z={z} />;
    case "wnow":
      return <WeatherNow z={z} />;
    case "whours":
      return <WeatherHours z={z} />;
    case "wdays":
      return <WeatherDays z={z} />;
    case "wind":
      return <Wind z={z} />;
    case "sun":
      return <Sun z={z} />;
    case "zones":
      return <Zones rows={m.rows} z={z} />;
    case "t":
      return <Value v={m.v} s={m.s} mono={m.mono} z={z === "w" ? "w" : z} />;
    case "ring":
      if (!big) return <Ring p={m.p} v={m.v} d={52} />;
      return (
        <span className="flex items-center gap-4">
          <Ring p={m.p} v={m.v} d={z === "w" ? 120 : 84} />
          {m.s && <span className={`${INK2} text-[13px] leading-[17px]`}>{m.s}</span>}
        </span>
      );
    case "meter":
      return (
        <span className={`flex w-full flex-col ${big ? "gap-2.5" : "gap-1.5"}`}>
          <span className={`${NUM} ${INK} truncate font-medium ${big ? "text-[30px] leading-[32px]" : "text-[16px] leading-[18px]"}`}>{m.v}</span>
          <Bar p={m.p} h={big ? 8 : 6} />
          {m.s && <span className={`${INK2} truncate ${big ? "text-[12.5px] leading-[16px]" : "text-[10.5px] leading-[13px]"}`}>{m.s}</span>}
        </span>
      );
    case "scale":
      return (
        <span className={`flex w-full flex-col ${big ? "gap-2.5" : "gap-1.5"}`}>
          <span className={`${NUM} ${INK} font-medium ${big ? "text-[30px] leading-[32px]" : "text-[16px] leading-[18px]"}`}>{m.v}</span>
          <span className="relative block h-1.5 w-full rounded-[2px] bg-[linear-gradient(90deg,#4FBF8A,#E8C547,#E8833A,#D8452F,#8E4FD0)]">
            <span className="absolute -top-[3px] h-3 w-1.5 rounded-[2px] border border-[var(--page)] bg-[var(--page-ink)]" style={{ left: `${m.p * 100}%` }} />
          </span>
          {m.s && <span className={`${INK2} text-[10.5px] leading-[13px]`}>{m.s}</span>}
        </span>
      );
    case "toggle":
      return (
        <span className="flex w-full items-center justify-between gap-2">
          <span className="flex min-w-0 flex-col">
            <span className={`${INK} truncate font-semibold ${big ? "text-[18px] leading-[22px]" : "text-[13px] leading-[16px]"}`}>{m.v}</span>
            {m.s && <span className={`${INK2} truncate ${big ? "text-[12.5px]" : "text-[10.5px]"}`}>{m.s}</span>}
          </span>
          <Toggle on={m.on} big={big} />
        </span>
      );
    case "list": {
      const n = z === "s" ? 3 : z === "m" ? 4 : 6;
      const items = m.items.slice(0, n);
      return (
        <span className={`grid w-full min-w-0 grid-cols-1 ${z === "w" ? "gap-2.5" : "gap-[4px]"}`}>
          {items.map((t, i) => (
            <span key={t} className={`flex min-w-0 items-center gap-2 ${z === "w" ? "text-[13.5px] leading-[18px]" : big ? "text-[12.5px] leading-[16px]" : "text-[11px] leading-[14px]"}`}>
              {m.check ? (
                <span className={`shrink-0 rounded-[3px] border ${z === "w" ? "h-3.5 w-3.5" : "h-2.5 w-2.5"} ${i === 0 ? "border-[var(--accent)] bg-[var(--accent)]" : "border-[var(--page-ink-3)]"}`} />
              ) : (
                <span className={`shrink-0 rounded-full bg-[var(--accent)] ${big ? "h-1.5 w-1.5" : "h-1 w-1"}`} style={{ opacity: 1 - i * 0.12 }} />
              )}
              <span className={`${i === 0 && m.check ? "line-through opacity-60" : ""} ${INK} truncate`}>{t}</span>
            </span>
          ))}
        </span>
      );
    }
    case "files": {
      const items = m.items.slice(0, big ? 3 : 2);
      const colors = ["#F0A92A", "#4F8BE0", "#D8542F"];
      if (!big)
        return (
          <span className="flex w-full min-w-0 flex-col gap-1.5">
            {items.map((t, i) => (
              <span key={t} className="flex min-w-0 items-center gap-1.5 text-[11px] leading-[14px]">
                <span className="h-3.5 w-3 shrink-0 rounded-[2px]" style={{ background: colors[i] }} />
                <span className={`${INK} truncate`}>{t}</span>
              </span>
            ))}
          </span>
        );
      return (
        <span className="grid w-full grid-cols-3 gap-2">
          {items.map((t, i) => (
            <span key={t} className={`flex min-w-0 flex-col items-center gap-1.5 rounded-[8px] px-1 py-2 ${SOFT}`}>
              <span className="relative h-8 w-6 rounded-[3px]" style={{ background: colors[i] }}>
                <span className="absolute right-0 top-0 h-2 w-2 rounded-bl-[2px] bg-[color-mix(in_srgb,#F6F3EC_55%,transparent)]" />
              </span>
              <span className={`${INK} max-w-full truncate text-[11.5px]`}>{t}</span>
            </span>
          ))}
        </span>
      );
    }
    case "spark":
      if (z === "s")
        return (
          <span className="flex w-full flex-col gap-1.5">
            <span className={`${NUM} ${INK} truncate text-[16px] font-medium leading-[18px]`}>{m.v}</span>
            <Spark seed={m.seed} className="h-7 w-full" />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full items-end gap-4">
            <span className="flex shrink-0 flex-col">
              <span className={`${NUM} ${INK} text-[30px] font-medium leading-[32px]`}>{m.v}</span>
              {m.s && <span className={`${INK2} text-[12px] leading-[15px]`}>{m.s}</span>}
            </span>
            <Spark seed={m.seed} n={18} className="h-14 min-w-0 flex-1" />
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col gap-3">
          <span className="flex items-baseline justify-between gap-2">
            <span className={`${NUM} ${INK} text-[36px] font-medium leading-[38px]`}>{m.v}</span>
            {m.s && <span className={`${INK2} text-[12px]`}>{m.s}</span>}
          </span>
          <Spark seed={m.seed} n={28} grid className="h-[96px] w-full" />
          {m.cores ? (
            <span className="grid grid-cols-8 items-end gap-1">
              {wave(m.seed + 3, 8).map((y, i) => (
                <span key={i} className="flex flex-col items-center gap-1">
                  <span className="relative h-8 w-full overflow-hidden rounded-[3px] bg-[color-mix(in_srgb,var(--page-ink)_8%,transparent)]">
                    <span className="absolute inset-x-0 bottom-0 bg-[var(--accent)]" style={{ height: `${Math.round(y * 70)}%`, opacity: 0.6 + y * 0.4 }} />
                  </span>
                  <span className={`${INK3} text-[9.5px] tabular-nums`}>{i}</span>
                </span>
              ))}
            </span>
          ) : (
            <span className={`flex justify-between text-[11px] tabular-nums ${INK3}`}>
              <span>60 s ago</span>
              <span>now</span>
            </span>
          )}
        </span>
      );
    case "bars": {
      const n = big ? 32 : 16;
      return (
        <span className={`flex w-full items-center justify-between ${big ? "h-14" : "h-9"}`}>
          {wave(m.seed, n).map((y, i) => (
            <span key={i} className="w-[3px] rounded-[2px] bg-[var(--accent)]" style={{ height: `${Math.max(14, y * 100)}%`, opacity: 0.55 + y * 0.45 }} />
          ))}
        </span>
      );
    }
    case "battery": {
      const pct = `${Math.round(m.p * 100)}%`;
      return (
        <span className="flex items-center gap-2.5">
          <span className={`relative rounded-[4px] border border-[var(--page-ink-3)] p-[2px] ${big ? "h-7 w-14" : "h-5 w-10"}`}>
            <span className="block h-full rounded-[2px] bg-[var(--accent)]" style={{ width: pct }} />
            <span className="absolute -right-[4px] top-1/2 h-2 w-[3px] -translate-y-1/2 rounded-r-[2px] bg-[var(--page-ink-3)]" />
          </span>
          <span className={`${NUM} ${INK} font-medium ${big ? "text-[30px]" : "text-[17px]"}`}>{pct}</span>
        </span>
      );
    }
    case "updown":
      if (!big)
        return (
          <span className={`flex flex-col gap-0.5 text-[11.5px] tabular-nums ${INK}`}>
            <span>
              <span className="text-[var(--accent)]">↓</span> <b className={`${NUM} text-[17px] font-medium`}>{m.v}</b> Mb/s
            </span>
            <span className={INK2}>↑ {m.s} Mb/s</span>
          </span>
        );
      return (
        <span className="grid w-full grid-cols-2 gap-4">
          {[
            ["↓ Down", m.v, 3],
            ["↑ Up", m.s, 10],
          ].map(([label, v, seed]) => (
            <span key={label as string} className="flex min-w-0 flex-col gap-1">
              <span className={`${INK2} text-[12px]`}>{label}</span>
              <span className={`${INK} tabular-nums`}>
                <b className={`${NUM} text-[28px] font-medium`}>{v}</b> <span className="text-[12px]">Mb/s</span>
              </span>
              <Spark seed={seed as number} className="h-6 w-full" />
            </span>
          ))}
        </span>
      );
    case "conv":
      return (
        <span className="flex flex-col gap-0.5">
          <span className={`${NUM} ${INK} font-medium ${big ? "text-[30px] leading-[32px]" : "text-[17px] leading-[19px]"}`}>{m.v}</span>
          <span className={`font-semibold text-[var(--accent)] ${big ? "text-[15px]" : "text-[12px] leading-[14px]"}`}>= {m.s}</span>
        </span>
      );
    case "event":
      return (
        <span className="flex w-full items-stretch gap-2">
          <span className="w-[3px] rounded-[2px] bg-[var(--accent)]" />
          <Value v={m.v} s={m.s} z={big ? "m" : "s"} />
        </span>
      );
    case "button":
      return (
        <span className="flex w-full flex-col items-start gap-2">
          <span className={`${INK2} max-w-full truncate text-[11px]`}>{m.s}</span>
          <span className="rounded-[8px] bg-[var(--accent)] px-3 py-1 text-[12px] font-semibold text-[var(--accent-ink)]">{m.v}</span>
        </span>
      );
    case "note":
      return <span className={`${INK} line-clamp-3 text-[12px] leading-[16px]`}>{m.v}</span>;
    case "sticky":
      return <span className="block -rotate-2 rounded-[3px] bg-[#F7DF7A] px-2.5 py-2 text-[11.5px] leading-[14px] text-[#3A3112] shadow-sm">Water the plants</span>;
    case "code":
      if (m.more && big)
        return (
          <span className={`flex w-full min-w-0 flex-col rounded-[8px] px-3 py-2.5 font-mono ${z === "w" ? "gap-1 text-[12.5px] leading-[18px]" : "text-[11.5px] leading-[16px]"} ${SOFT}`}>
            {m.more.slice(0, z === "w" ? 6 : 4).map((l, i) => (
              <span key={i} className={`truncate whitespace-pre ${l.startsWith(">") ? INK : INK2}`}>
                {l === "> _" ? (
                  <>
                    {"> "}
                    <span className="inline-block h-3 w-1.5 translate-y-[2px] bg-[var(--accent)]" />
                  </>
                ) : (
                  l
                )}
              </span>
            ))}
          </span>
        );
      return (
        <span className="flex min-w-0 flex-col items-start gap-1.5">
          <span className={`flex min-w-0 max-w-full items-center gap-1.5 rounded-[6px] ${big ? "px-3 py-1.5" : "px-2 py-1"} ${SOFT}`}>
            {m.dot && <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: m.dot }} />}
            <span className={`${INK} truncate font-mono ${big ? "text-[18px]" : "text-[11.5px]"}`}>{m.v}</span>
          </span>
          {big && m.s && <span className={`${INK2} text-[12.5px]`}>{m.s}</span>}
        </span>
      );
    case "rec":
      return (
        <span className="flex items-center gap-2">
          <span className="grid h-4 w-4 place-items-center rounded-full border border-[#D8452F]">
            <span className="h-2 w-2 rounded-full bg-[#D8452F]" />
          </span>
          <span className={`${NUM} ${INK} font-medium ${big ? "text-[24px]" : "text-[14px]"}`}>{m.v}</span>
        </span>
      );
    case "status":
      return (
        <span className="flex flex-col items-start gap-1.5">
          <span className={`flex items-center gap-1.5 rounded-[6px] bg-[color-mix(in_srgb,#2E9E6A_14%,transparent)] px-2 py-1 font-semibold text-[#2E9E6A] ${big ? "text-[15px]" : "text-[12px]"}`}>
            <span className="h-1.5 w-1.5 rounded-full bg-[#2E9E6A]" /> {m.v}
          </span>
          {m.s && <span className={`${INK2} ${big ? "text-[12.5px]" : "text-[10.5px]"}`}>{m.s}</span>}
        </span>
      );
    case "cups":
      return (
        <span className="flex flex-col items-start gap-2">
          <span className={`flex ${big ? "gap-2" : "gap-1"}`}>
            {Array.from({ length: 8 }, (_, i) => (
              <span
                key={i}
                className={`rounded-b-[3px] rounded-t-[1px] border border-[var(--accent)] ${big ? "h-9 w-5" : "h-5 w-2.5"}`}
                style={{ background: i < m.p ? "var(--accent)" : "transparent", opacity: i < m.p ? 0.9 : 0.5 }}
              />
            ))}
          </span>
          {big && <span className={`${INK2} text-[12.5px] tabular-nums`}>{m.p} of 8 glasses</span>}
        </span>
      );
    case "dial":
      return (
        <span className={`grid place-items-center rounded-full border-[var(--accent)] border-b-transparent ${big ? "h-20 w-20 border-[5px]" : "h-12 w-12 border-[3px]"}`}>
          <span className={`${NUM} ${INK} font-semibold ${big ? "text-[22px]" : "text-[13px]"}`}>{m.v}</span>
        </span>
      );
    case "lines":
      if (!big)
        return (
          <span className="flex w-full items-center gap-2">
            <span className="h-9 w-9 shrink-0 rounded-[6px] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_60%,transparent),color-mix(in_srgb,var(--accent)_15%,transparent))]" />
            <Lines n={m.n} />
          </span>
        );
      return (
        <span className="flex w-full flex-col gap-3">
          {[0, 1].map((r) => (
            <span key={r} className="flex w-full items-center gap-3">
              <span
                className="h-11 w-14 shrink-0 rounded-[6px]"
                style={{ background: `linear-gradient(135deg, color-mix(in srgb, var(--accent) ${60 - r * 25}%, transparent), color-mix(in srgb, var(--page-ink) 8%, transparent))` }}
              />
              <Lines n={r ? 2 : 3} w={r ? [85, 50] : [95, 65, 40]} h={7} />
            </span>
          ))}
        </span>
      );
    case "moon":
      return (
        <span className="flex items-center gap-2.5">
          <span className="relative h-8 w-8 overflow-hidden rounded-full bg-[#E9E3CF]">
            <span className="absolute inset-0 translate-x-[30%] rounded-full bg-[color-mix(in_srgb,var(--page-ink)_55%,var(--page))]" />
          </span>
          <Value v="Waning" s="78% lit" />
        </span>
      );
    case "radar":
      return (
        <span className="relative h-12 w-12 overflow-hidden rounded-full border border-[color-mix(in_srgb,var(--page-ink)_18%,transparent)]">
          <span className="absolute inset-[30%] rounded-full border border-[color-mix(in_srgb,var(--page-ink)_18%,transparent)]" />
          <span className="absolute left-[18%] top-[22%] h-5 w-6 rounded-full bg-[#4F8BE0] opacity-60 blur-[2px]" />
          <span className="absolute bottom-[18%] right-[16%] h-3.5 w-3.5 rounded-full bg-[#4FBF8A] opacity-70 blur-[2px]" />
        </span>
      );
    case "np":
      if (z === "s")
        return (
          <span className="flex min-w-0 items-center gap-2">
            <span className={`h-10 w-10 shrink-0 rounded-[6px] ${ART}`} />
            <Track />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 items-center gap-4">
            <span className={`h-[76px] w-[76px] shrink-0 rounded-[8px] ${ART}`} />
            <span className="flex min-w-0 flex-1 flex-col gap-2.5">
              <Track big />
              <Progress />
            </span>
          </span>
        );
      return (
        <span className="flex h-full w-full flex-col gap-3">
          <span className="flex min-w-0 items-end gap-4">
            <span className={`h-[120px] w-[120px] shrink-0 rounded-[12px] shadow-[0_12px_28px_-14px_rgba(14,59,51,0.8)] ${ART}`} />
            <span className="flex min-w-0 flex-col gap-1 pb-1">
              <span className={`${INK3} text-[11px] font-semibold uppercase tracking-[0.06em]`}>Now playing</span>
              <Track big />
            </span>
          </span>
          <Progress />
          <span className="flex justify-center">
            <Controls big />
          </span>
        </span>
      );
    case "player":
      if (!big)
        return (
          <span className="flex w-full flex-col items-center gap-2">
            <Bar p={0.38} h={4} />
            <Controls />
          </span>
        );
      return (
        <span className="flex w-full min-w-0 items-center gap-3">
          <span className={`h-11 w-11 shrink-0 rounded-[6px] ${ART}`} />
          <span className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Track />
            <Progress />
          </span>
          <Controls />
        </span>
      );
    case "lyrics":
      return (
        <span className={`flex w-full flex-col ${big ? "gap-1 text-[13.5px] leading-[18px]" : "text-[11px] leading-[14px]"}`}>
          <span className={INK3}>under the overpass</span>
          <span className={`${INK} font-semibold ${big ? "text-[16px] leading-[21px]" : ""}`}>the city hums along</span>
          <span className={INK2}>and we drive</span>
        </span>
      );
    case "eq": {
      const bands = big ? [0.3, 0.6, 0.45, 0.7, 0.4, 0.55, 0.65, 0.35] : [0.3, 0.6, 0.45, 0.7, 0.4, 0.55];
      const labels = ["60", "150", "400", "1k", "2.4k", "6k", "10k", "15k"];
      return (
        <span className={`flex w-full justify-between ${big ? "h-[84px]" : "h-12"}`}>
          {bands.map((y, i) => (
            <span key={i} className="flex flex-col items-center gap-1">
              <span className="relative w-[3px] flex-1 rounded-[2px] bg-[color-mix(in_srgb,var(--page-ink)_14%,transparent)]">
                <span className="absolute left-1/2 h-2.5 w-2.5 -translate-x-1/2 rounded-full bg-[var(--accent)]" style={{ top: `${(1 - y) * 80}%` }} />
              </span>
              {big && <span className={`${INK3} text-[9.5px] tabular-nums`}>{labels[i]}</span>}
            </span>
          ))}
        </span>
      );
    }
    case "agenda": {
      const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
      return (
        <span className={`grid w-full grid-cols-5 ${big ? "gap-1.5" : "gap-1"}`}>
          {days.map((label, d) => (
            <span key={d} className="flex flex-col gap-1">
              {big && <span className={`${INK3} text-center text-[10.5px] font-semibold`}>{label}</span>}
              <span className={`relative rounded-[4px] bg-[color-mix(in_srgb,var(--page-ink)_6%,transparent)] ${big ? "h-[68px]" : "h-12"}`}>
                <span
                  className="absolute inset-x-[2px] rounded-[2px] bg-[var(--accent)]"
                  style={{ top: `${((d * 37 + (m.seed ?? 0) * 13) % 50) + 6}%`, height: m.focus ? "40%" : "22%", opacity: m.focus ? 0.9 : 0.7 }}
                />
                {big && !m.focus && (
                  <span className="absolute inset-x-[2px] rounded-[2px] bg-[color-mix(in_srgb,var(--accent)_35%,transparent)]" style={{ top: `${((d * 53 + 20) % 30) + 62}%`, height: "14%" }} />
                )}
              </span>
            </span>
          ))}
        </span>
      );
    }
    case "habit": {
      const done = [1, 1, 0, 1, 1, 1, 0];
      return (
        <span className="flex flex-col items-start gap-2">
          <span className={`flex ${big ? "gap-2" : "gap-1"}`}>
            {done.map((on, i) => (
              <span key={i} className="flex flex-col items-center gap-1">
                <span className={`rounded-full ${big ? "h-6 w-6" : "h-3.5 w-3.5"} ${on ? "bg-[var(--accent)]" : "border border-[var(--page-ink-3)]"}`} />
                {big && <span className={`${INK3} text-[10px]`}>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>}
              </span>
            ))}
          </span>
          {big && <span className={`${INK2} text-[12.5px]`}>3 day streak</span>}
        </span>
      );
    }
    case "apps":
    case "tiles": {
      const colors = m.home
        ? ["#F2B45A", "#4F8BE0", "#8B7CF6", "#4FBF8A"]
        : m.k === "apps"
          ? ["#1F7A6B", "#E8558B", "#4F8BE0", "#F2B45A"]
          : ["#D8452F", "#2FD1A8", "#3A3F8F", "#F29A7C"];
      const labels = m.home ? ["Evening", "Movie", "Focus", "Away"] : null;
      const sq = m.k === "tiles" && !m.home;
      return (
        <span className={`grid grid-cols-4 ${big ? "gap-2.5" : "gap-1.5"}`}>
          {colors.map((c, i) => (
            <span key={c} className="flex flex-col items-center gap-1">
              <span
                className={`${big ? (sq ? "h-[72px] w-14" : "h-12 w-12") : sq ? "h-8 w-6" : "h-6 w-6"} ${sq ? "rounded-[4px]" : big ? "rounded-[12px]" : "rounded-[6px]"}`}
                style={{ background: `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 55%, #101217))` }}
              />
              {big && labels && <span className={`${INK2} text-[10.5px]`}>{labels[i]}</span>}
            </span>
          ))}
        </span>
      );
    }
    case "calc":
      return (
        <span className="flex w-full flex-col items-end gap-1">
          <span className={`${INK2} text-[11px] tabular-nums`}>1,248 + 36</span>
          <span className={`${NUM} ${INK} font-medium ${big ? "text-[34px] leading-[36px]" : "text-[20px] leading-[22px]"}`}>1,284</span>
        </span>
      );
    case "search":
      return (
        <span className={`flex w-full items-center gap-2 rounded-[8px] px-3 text-[var(--page-ink-3)] ${SOFT} ${big ? "h-11 text-[14px]" : "h-8 text-[11.5px]"}`}>
          <Search20Regular className="h-4 w-4 shrink-0" aria-hidden />
          <span className="truncate">{big ? "Apps, files and settings" : "Apps, files"}</span>
          {big && <span className={`ml-auto rounded-[4px] border border-[var(--page-line)] px-1.5 text-[11px] ${INK3}`}>Alt Space</span>}
        </span>
      );
    case "avatars":
      return (
        <span className="flex items-center">
          {["#E8558B", "#4F8BE0", "#F2B45A", "#4FBF8A"].map((c, i) => (
            <span key={c} className={`relative rounded-full border-2 border-[var(--page)] ${big ? "h-10 w-10" : "h-7 w-7"} ${i ? (big ? "-ml-2.5" : "-ml-1.5") : ""}`} style={{ background: c }} />
          ))}
          <span className={`${INK2} ml-3 ${big ? "text-[13px]" : "text-[11px]"}`}>4 online</span>
        </span>
      );
    case "shot":
      return (
        <span className="relative h-11 w-16 rounded-[4px] bg-[linear-gradient(135deg,color-mix(in_srgb,var(--accent)_35%,transparent),color-mix(in_srgb,var(--page-ink)_10%,transparent))]">
          {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "bottom-0 left-0 border-b-2 border-l-2", "bottom-0 right-0 border-b-2 border-r-2"].map((c) => (
            <span key={c} className={`absolute h-2 w-2 border-[var(--page-ink)] ${c}`} />
          ))}
        </span>
      );
    case "live":
      return (
        <span className={`flex ${big ? "flex-col items-start gap-2" : "items-center gap-2"}`}>
          <span className="rounded-[4px] bg-[#E5484D] px-1.5 py-0.5 text-[10px] font-bold text-[#FBEDEC]">LIVE</span>
          <span className={`${NUM} ${INK} font-medium ${big ? "text-[40px] leading-[42px]" : "text-[15px]"}`}>1:12:43</span>
          {big && <span className={`${INK2} text-[12.5px]`}>Started 19:02</span>}
        </span>
      );
    case "chat": {
      const msgs: [string, string, string][] = [
        ["mika", "#8B7CF6", "that dock though"],
        ["jo_r", "#2E9E6A", "gg"],
        ["pix", "#E8558B", "which wallpaper is that"],
        ["sol", "#F2B45A", "night scene is so calm"],
        ["devon", "#4F8BE0", "how do you switch so fast"],
        ["mika", "#8B7CF6", "alt and a number"],
      ];
      return (
        <span className={`flex w-full min-w-0 flex-col ${z === "w" ? "h-full gap-2 text-[12.5px] leading-[16px]" : "gap-[3px] text-[10.5px] leading-[13px]"}`}>
          {msgs.slice(0, z === "w" ? 6 : 3).map(([who, c, t], i) => (
            <span key={i} className="truncate">
              <b className="font-semibold" style={{ color: c }}>
                {who}
              </b>{" "}
              <span className={INK}>{t}</span>
            </span>
          ))}
          {z === "w" && <span className={`mt-auto flex h-9 items-center rounded-[8px] px-3 text-[12.5px] ${SOFT} ${INK3}`}>Send a message</span>}
        </span>
      );
    }
    case "scenes":
      return (
        <span className={`flex flex-wrap ${big ? "gap-2" : "gap-1"}`}>
          {(big ? ["Starting", "Focus", "Game", "BRB"] : ["Focus", "Game", "BRB"]).map((s) => (
            <span
              key={s}
              className={`rounded-[6px] font-semibold ${big ? "px-3 py-2 text-[13px]" : "px-1.5 py-1 text-[10.5px]"} ${s === "Game" ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `${SOFT} ${INK}`}`}
            >
              {s}
            </span>
          ))}
        </span>
      );
    case "picker":
      return (
        <span className="flex items-center gap-3">
          <span className={`rounded-[8px] bg-[linear-gradient(to_top,#101217,transparent),linear-gradient(to_right,#F6F3EC,#E8558B)] ${big ? "h-[76px] w-[96px]" : "h-10 w-10"}`} />
          <span className="flex flex-col gap-1">
            <span className={`rounded-[4px] bg-[#E8558B] ${big ? "h-6 w-6" : "h-3 w-3"}`} />
            <span className={`${INK} font-mono ${big ? "text-[15px]" : "text-[10.5px]"}`}>#E8558B</span>
            {big && <span className={`${INK2} font-mono text-[12px]`}>rgb 232 85 139</span>}
          </span>
        </span>
      );
    case "swatch": {
      const cs = ["#1F7A6B", "#9CC72F", "#F2B45A", "#D8452F", "#8B7CF6"];
      return (
        <span className={`flex ${big ? "w-full gap-2" : "gap-1"}`}>
          {cs.map((c) => (
            <span key={c} className={`flex flex-col gap-1 ${big ? "min-w-0 flex-1" : ""}`}>
              <span className={`rounded-[4px] ${big ? "h-14 w-full" : "h-8 w-4"}`} style={{ background: c }} />
              {big && <span className={`${INK2} truncate font-mono text-[10.5px]`}>{c}</span>}
            </span>
          ))}
        </span>
      );
    }
    case "font":
      return (
        <span className="flex items-baseline gap-2">
          <span className={`font-display ${INK} text-[28px] font-medium leading-none`}>Aa</span>
          <span className={`${INK2} text-[11px]`}>Funnel Display</span>
        </span>
      );
    case "img":
      return (
        <span className={`relative overflow-hidden rounded-[6px] bg-[linear-gradient(180deg,#F6C9A0,#E8558B_70%,#3A1E3F)] ${z === "w" ? "h-full min-h-[150px] w-full" : big ? "h-20 w-32" : "h-11 w-16"}`}>
          <span className="absolute bottom-0 h-[34%] w-full bg-[#3A1E3F] [clip-path:polygon(0_100%,0_40%,30%_0,55%_60%,80%_20%,100%_70%,100%_100%)]" />
          {z === "w" && <span className="absolute right-[18%] top-[18%] h-8 w-8 rounded-full bg-[#F9E3C4] opacity-90" />}
          {z === "w" && <span className="absolute bottom-2 left-2 rounded-[4px] bg-[rgb(16_18_23/0.55)] px-1.5 py-0.5 text-[10.5px] font-semibold text-[#F6F3EC]">Pinned, 40% opacity</span>}
        </span>
      );
    case "ruler": {
      const n = big ? 40 : 14;
      return (
        <span className="flex w-full flex-col gap-1">
          <span className={`flex w-full items-start justify-between border-t border-[var(--page-ink-3)] ${big ? "h-8" : "h-6"}`}>
            {Array.from({ length: n }, (_, i) => (
              <span key={i} className="w-px shrink-0 bg-[var(--page-ink-3)]" style={{ height: i % 5 ? 5 : 12 }} />
            ))}
          </span>
          <span className={`${INK} text-[11px] font-semibold tabular-nums`}>1440 px</span>
        </span>
      );
    }
    case "contrast":
      return (
        <span className="flex items-center gap-2">
          <span className="grid h-9 w-9 place-items-center rounded-[6px] bg-[#101217] text-[14px] font-semibold text-[#F6F3EC]">Aa</span>
          <Value v="7.2:1" s="AAA" />
        </span>
      );
    case "breath":
      return (
        <span className="relative grid h-12 w-12 place-items-center">
          <span className="absolute inset-0 rounded-full bg-[color-mix(in_srgb,var(--accent)_18%,transparent)]" />
          <span className="absolute inset-[22%] rounded-full bg-[color-mix(in_srgb,var(--accent)_40%,transparent)]" />
          <span className={`relative text-[10px] font-semibold ${INK}`}>In</span>
        </span>
      );
    case "flight":
      return (
        <span className="flex w-full flex-col gap-2">
          <span className={`flex w-full items-center justify-between gap-1 font-semibold ${INK} ${big ? "text-[22px]" : "text-[13px]"}`}>
            <span>JFK</span>
            <span className="relative mx-2 h-px flex-1 bg-[var(--page-ink-3)]">
              <span className="absolute -top-[3px] left-[60%] h-[7px] w-[7px] rotate-45 bg-[var(--accent)]" />
            </span>
            <span>LHR</span>
          </span>
          {big && (
            <span className={`flex justify-between text-[12px] tabular-nums ${INK2}`}>
              <span>Departs 19:40</span>
              <span>Lands 07:25</span>
            </span>
          )}
        </span>
      );
    case "quote":
      return (
        <span className="flex w-full gap-2">
          <span className={`font-display leading-[0.8] text-[var(--accent)] ${big ? "text-[48px]" : "text-[26px]"}`}>&ldquo;</span>
          <Lines n={big ? 3 : 2} w={[95, 80, 45]} h={big ? 7 : 6} />
        </span>
      );
    case "build":
      return <Build id={m.id} z={z} />;
    case "tool":
      return <Tool id={m.id} z={z} />;
  }
}

/* ---------- Builders: sample numbers, drawn like the real thing ---------- */

type BuildId =
  | "claude"
  | "codex"
  | "cursor"
  | "grok"
  | "spend"
  | "prs"
  | "ci"
  | "streak"
  | "stars"
  | "vercel"
  | "netlify"
  | "devservers"
  | "docker"
  | "jira"
  | "linear"
  | "slack"
  | "meeting"
  | "stripe"
  | "live"
  | "ph"
  | "sentry"
  | "uptime";

const OK = "#2E9E6A";
const WARN = "#D9962B";
const BAD = "#D8452F";

function Dot({ c, ring }: { c: string; ring?: boolean }) {
  return <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c, boxShadow: ring ? `0 0 0 3px color-mix(in srgb, ${c} 25%, transparent)` : undefined }} />;
}

type BRow = { l: string; r?: string; c?: string; mono?: boolean; brand?: Brand; tag?: string };

/** A short list of rows: a status dot or logo, a label, and a reading on the right. */
function BRows({ rows, z, n }: { rows: BRow[]; z: MiniSize; n?: number }) {
  const count = n ?? (z === "w" ? 6 : 3);
  const wide = z === "w";
  return (
    <span className={`flex w-full min-w-0 flex-col ${wide ? "gap-2" : "gap-[5px]"}`}>
      {rows.slice(0, count).map((r, i) => (
        <span key={i} className={`flex min-w-0 items-center gap-2 ${wide ? "text-[13px] leading-[17px]" : "text-[12px] leading-[15px]"}`}>
          {r.brand ? <BrandLogo brand={r.brand} className={wide ? "h-4 w-4" : "h-3.5 w-3.5"} /> : r.c ? <Dot c={r.c} /> : null}
          <span className={`${INK} min-w-0 flex-1 truncate ${r.mono ? "font-mono text-[11.5px]" : ""}`}>{r.l}</span>
          {r.tag && <span className={`shrink-0 rounded-[4px] px-1.5 text-[10.5px] font-semibold leading-[16px] ${SOFT} ${INK2}`}>{r.tag}</span>}
          {r.r && <span className={`${INK2} shrink-0 tabular-nums`}>{r.r}</span>}
        </span>
      ))}
    </span>
  );
}

/** A status pill: dot and word. */
function Status({ c, v, big }: { c: string; v: string; big?: boolean }) {
  return (
    <span
      className={`flex w-fit items-center gap-1.5 rounded-[6px] px-2 py-1 font-semibold ${big ? "text-[15px]" : "text-[12px]"}`}
      style={{ color: c, background: `color-mix(in srgb, ${c} 14%, transparent)` }}
    >
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} /> {v}
    </span>
  );
}

/** A big number with a label, and a bar under it when given a share. */
function Stat({ v, s, p, z, mono }: { v: string; s?: string; p?: number; z: MiniSize; mono?: boolean }) {
  return (
    <span className="flex w-full min-w-0 flex-col gap-1.5">
      <Value v={v} s={s} z={z === "s" ? "s" : "m"} mono={mono} />
      {p !== undefined && <Bar p={p} h={z === "s" ? 5 : 6} />}
    </span>
  );
}

/** Usage against a limit: the reading on the left, the bars on the right. */
function Quota({ v, s, rows, z }: { v: string; s: string; rows: [string, number, string][]; z: MiniSize }) {
  if (z === "s") return <Stat v={rows[0][2]} s={rows[0][0]} p={rows[0][1]} z="s" />;
  return (
    <span className="flex w-full min-w-0 flex-col gap-4">
      <span className="flex w-full min-w-0 items-center gap-5">
        <span className="shrink-0">
          <Value v={v} s={s} z="m" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col gap-2.5">
          {rows.slice(0, 2).map(([l, p, r]) => (
            <span key={l} className="flex min-w-0 flex-col gap-1">
              <span className="flex justify-between gap-2 text-[11.5px] leading-[14px]">
                <span className={`${INK2} truncate`}>{l}</span>
                <span className={`${INK} shrink-0 font-semibold tabular-nums`}>{r}</span>
              </span>
              <Bar p={p} h={5} />
            </span>
          ))}
        </span>
      </span>
      {z === "w" && <Week seed={13} label="Tokens, last 7 days" />}
    </span>
  );
}

/** Seven days of bars with day letters. */
function Week({ seed, label }: { seed: number; label: string }) {
  return (
    <span className="flex w-full flex-col gap-1.5">
      <span className={`${INK3} text-[11px] font-semibold uppercase tracking-[0.06em]`}>{label}</span>
      <span className="flex h-16 w-full items-end gap-1.5">
        {wave(seed, 7).map((y, i) => (
          <span key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <span className="w-full rounded-[2px] bg-[var(--accent)]" style={{ height: `${Math.round(y * 78)}%`, opacity: i === 6 ? 1 : 0.5 }} />
            <span className={`${INK3} text-[10px]`}>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

/** A contribution graph: weeks across, days down, darker for busier days. */
function Contrib({ weeks, cell, gap }: { weeks: number; cell: number; gap: number }) {
  const lv = (w: number, d: number) => {
    const y = 0.5 + 0.3 * Math.sin(w * 1.3 + d * 0.7) + 0.25 * Math.sin(w * 0.4 + d * 2.1);
    // The streak: the last three weeks are never empty.
    if (w >= weeks - 3) return Math.max(1, Math.min(4, Math.round(y * 4)));
    return Math.max(0, Math.min(4, Math.round(y * 4.4 - 0.8)));
  };
  return (
    <span className="grid shrink-0" style={{ gridTemplateColumns: `repeat(${weeks}, ${cell}px)`, gridTemplateRows: `repeat(7, ${cell}px)`, gridAutoFlow: "column", gap }}>
      {Array.from({ length: weeks * 7 }, (_, i) => {
        const l = lv(Math.floor(i / 7), i % 7);
        return (
          <span
            key={i}
            className="rounded-[2px]"
            style={{ background: l ? `color-mix(in srgb, var(--accent) ${25 + l * 18}%, transparent)` : "color-mix(in srgb, var(--page-ink) 8%, transparent)" }}
          />
        );
      })}
    </span>
  );
}

/** Thirty days of checks, one bar each. */
function UptimeBars({ n = 30, h = 22 }: { n?: number; h?: number }) {
  return (
    <span className="flex w-full items-stretch gap-[2px]" style={{ height: h }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className="flex-1 rounded-[1px]" style={{ background: i === n - 9 ? WARN : OK, opacity: i === n - 9 ? 1 : 0.75 }} />
      ))}
    </span>
  );
}

function Join({ brand, big }: { brand: Brand; big?: boolean }) {
  return (
    <span className={`flex shrink-0 items-center gap-1.5 rounded-[8px] bg-[var(--accent)] font-semibold text-[var(--accent-ink)] ${big ? "h-8 px-3 text-[13px]" : "h-7 px-2.5 text-[12px]"}`}>
      <span className="grid h-4 w-4 place-items-center rounded-[4px] bg-[#F6F3EC]">
        <BrandLogo brand={brand} className="h-3 w-3" />
      </span>
      Join
    </span>
  );
}

const DEPLOYS: BRow[] = [
  { l: "main", tag: "Production", r: "2m", c: OK },
  { l: "feat/widgets-page", r: "40s", c: WARN },
  { l: "fix/dock-overflow", r: "1h", c: OK },
  { l: "chore/deps", r: "3h", c: BAD },
  { l: "main", tag: "Production", r: "5h", c: OK },
  { l: "feat/scenes", r: "1d", c: OK },
];

const SERVERS: BRow[] = [
  { l: ":3000  next dev", r: "Open", c: OK, mono: true },
  { l: ":5173  vite", r: "Open", c: OK, mono: true },
  { l: ":5432  postgres", r: "TCP", c: OK, mono: true },
  { l: ":6379  redis", r: "TCP", c: OK, mono: true },
  { l: ":8080  api", r: "Stopped", c: "var(--page-ink-3)", mono: true },
  { l: ":9229  node debug", r: "Open", c: OK, mono: true },
];

function Build({ id, z }: { id: BuildId; z: MiniSize }): ReactNode {
  const s = z === "s";
  const w = z === "w";
  switch (id) {
    case "claude":
      return (
        <Quota
          v="1.4M"
          s="tokens today"
          rows={[
            ["5-hour block", 0.62, "62%"],
            ["This week", 0.38, "38%"],
          ]}
          z={z}
        />
      );
    case "codex":
      return (
        <Quota
          v="41%"
          s="of your 5-hour limit"
          rows={[
            ["5-hour limit", 0.41, "41%"],
            ["Weekly limit", 0.18, "18%"],
          ]}
          z={z}
        />
      );
    case "cursor":
      if (s) return <Stat v="312" s="requests left" p={0.62} z="s" />;
      return (
        <Quota
          v="312"
          s="requests left"
          rows={[
            ["Used this month", 0.38, "188 / 500"],
            ["Month so far", 0.7, "resets 11 Dec"],
          ]}
          z={z}
        />
      );
    case "grok":
      if (s)
        return (
          <span className="flex flex-col items-start gap-1.5">
            <Status c="var(--accent)" v="Running" />
            <span className={`${INK2} text-[11px] leading-[14px]`}>Step 3 of 5</span>
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex items-center justify-between gap-3">
            <span className={`${INK} truncate text-[14px] font-semibold`}>Add rate limits to the API</span>
            <Status c="var(--accent)" v="Running" />
          </span>
          <span className="grid w-full grid-cols-5 gap-1">
            {[1, 1, 0.5, 0, 0].map((p, i) => (
              <span key={i} className="h-1.5 rounded-[2px]" style={{ background: p ? "var(--accent)" : TRACK, opacity: p === 0.5 ? 0.55 : 1 }} />
            ))}
          </span>
          {w ? (
            <BRows
              z="w"
              rows={[
                { l: "Read the routes", r: "done", c: OK },
                { l: "Plan the change", r: "done", c: OK },
                { l: "Edit 4 files", r: "now", c: "var(--accent)" },
                { l: "Run the tests", c: "var(--page-ink-3)" },
                { l: "Open a pull request", c: "var(--page-ink-3)" },
              ]}
            />
          ) : (
            <span className={`${INK2} text-[12px]`}>Step 3 of 5, editing 4 files</span>
          )}
        </span>
      );
    case "spend":
      if (s) return <Stat v="$24.52" s="API spend today" z="s" />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex w-full min-w-0 items-center gap-5">
            <span className="shrink-0">
              <Value v="$24.52" s="today" z="m" />
            </span>
            <BRows
              z="m"
              rows={[
                { l: "Anthropic", r: "$18.40", brand: "Anthropic" },
                { l: "OpenAI", r: "$6.12", brand: "OpenAI" },
              ]}
            />
          </span>
          {w && (
            <span className="flex flex-col gap-1">
              <span className={`flex justify-between text-[11.5px] ${INK2}`}>
                <span>This month</span>
                <b className={`${INK} font-semibold tabular-nums`}>$412.80</b>
              </span>
              <Spark seed={14} n={24} grid className="h-[84px] w-full" />
            </span>
          )}
        </span>
      );
    case "prs": {
      const rows: BRow[] = [
        { l: "#482 Fix dock overflow", r: "Review", c: WARN },
        { l: "#479 Widgets page", r: "Approved", c: OK },
        { l: "#477 Scene hotkeys", r: "Draft", c: "var(--page-ink-3)" },
        { l: "#471 Bump deps", r: "Changes", c: BAD },
      ];
      if (s) return <Value v="4 open" s="2 need your review" />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-2.5">
          {w && <Value v="4 open" s="2 need your review" z="m" />}
          <BRows rows={rows} z={z} n={w ? 4 : 3} />
        </span>
      );
    }
    case "ci":
      if (s)
        return (
          <span className="flex flex-col items-start gap-1.5">
            <Status c={OK} v="Passing" />
            <span className={`${INK2} text-[11px] leading-[14px]`}>main, 3 min ago</span>
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-2.5">
          {w && <Status c={OK} v="Passing on main" big />}
          <BRows
            z={z}
            n={w ? 5 : 3}
            rows={[
              { l: "build", r: "1m 12s", c: OK, mono: true },
              { l: "test", r: "2m 40s", c: OK, mono: true },
              { l: "lint", r: "18s", c: OK, mono: true },
              { l: "e2e", r: "4m 02s", c: OK, mono: true },
              { l: "deploy preview", r: "36s", c: OK, mono: true },
            ]}
          />
        </span>
      );
    case "streak":
      if (s)
        return (
          <span className="flex flex-col gap-2">
            <Value v="23 days" s="streak" />
            <Contrib weeks={6} cell={8} gap={2} />
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col gap-3" : "items-center gap-4"}`}>
          <span className="shrink-0">
            <Value v="23" s={w ? "day streak, 1,412 this year" : "day streak"} z="m" />
          </span>
          <span className="min-w-0 overflow-hidden">
            <Contrib weeks={w ? 22 : 16} cell={w ? 11 : 9} gap={w ? 3 : 2} />
          </span>
        </span>
      );
    case "stars":
      if (s) return <Value v="1,284" s="+12 this week" />;
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col gap-3" : "items-end gap-4"}`}>
          <span className="shrink-0">
            <Value v="1,284" s="stars, +12 this week" z="m" />
          </span>
          <Spark seed={15} n={w ? 28 : 18} grid={w} className={w ? "h-[96px] w-full" : "h-14 min-w-0 flex-1"} />
        </span>
      );
    case "vercel":
    case "netlify": {
      const rows = id === "netlify" ? DEPLOYS.map((r) => (r.tag ? { ...r, tag: "Published" } : r)) : DEPLOYS;
      if (s)
        return (
          <span className="flex flex-col items-start gap-1.5">
            <Status c={OK} v={id === "netlify" ? "Published" : "Ready"} />
            <span className={`${INK2} text-[11px] leading-[14px]`}>Production, {id === "netlify" ? "6m" : "2m"} ago</span>
          </span>
        );
      return <BRows rows={rows} z={z} n={w ? 6 : 3} />;
    }
    case "devservers":
      if (s)
        return (
          <span className="flex flex-col gap-1">
            <Value v="5 running" />
            <span className={`${INK2} truncate font-mono text-[11px]`}>:3000 :5173 :5432</span>
          </span>
        );
      return <BRows rows={SERVERS} z={z} n={w ? 6 : 3} />;
    case "docker": {
      const rows: BRow[] = [
        { l: "web", r: "0.4%  :3000", c: OK, mono: true },
        { l: "api", r: "2.1%  :8080", c: OK, mono: true },
        { l: "postgres", r: "0.8%  :5432", c: OK, mono: true },
        { l: "redis", r: "0.1%  :6379", c: OK, mono: true },
        { l: "worker", r: "12%", c: OK, mono: true },
        { l: "mailpit", r: "Exited", c: "var(--page-ink-3)", mono: true },
      ];
      if (s) return <Value v="5 up" s="1 stopped" />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          {w && (
            <span className="flex items-baseline justify-between gap-2">
              <Value v="5 running" z="m" />
              <span className={`${INK2} text-[12px] tabular-nums`}>CPU 15%, 1.9 GB</span>
            </span>
          )}
          <BRows rows={rows} z={z} n={w ? 6 : 3} />
        </span>
      );
    }
    case "jira":
    case "linear": {
      const rows: BRow[] =
        id === "jira"
          ? [
              { l: "KD-142 Overflow on 4K", tag: "In progress", c: "#4F8BE0" },
              { l: "KD-139 Tray drag lag", tag: "To do", c: "var(--page-ink-3)" },
              { l: "KD-131 Night wallpaper", tag: "Review", c: WARN },
              { l: "KD-128 Docs for codes", tag: "To do", c: "var(--page-ink-3)" },
              { l: "KD-120 Fix hotkey on AZERTY", tag: "Done", c: OK },
            ]
          : [
              { l: "ENG-212 Search ranking", tag: "Urgent", c: BAD },
              { l: "ENG-209 Cache weather", tag: "High", c: WARN },
              { l: "ENG-204 Tray empty state", tag: "Medium", c: "#4F8BE0" },
              { l: "ENG-198 Dock spacing", tag: "Low", c: "var(--page-ink-3)" },
              { l: "ENG-190 Scene names", tag: "Low", c: "var(--page-ink-3)" },
            ];
      if (s) return <Value v={id === "jira" ? "6 tickets" : "4 issues"} s={id === "jira" ? "assigned to you" : "in this cycle"} />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          {w && (
            <span className="flex flex-col gap-1.5">
              <span className={`flex justify-between text-[11.5px] ${INK2}`}>
                <span>{id === "jira" ? "Sprint 14" : "Cycle 9"}</span>
                <span className="tabular-nums">4 days left</span>
              </span>
              <Bar p={0.58} h={5} />
            </span>
          )}
          <BRows rows={rows} z={z} n={w ? 5 : 3} />
        </span>
      );
    }
    case "slack":
      if (s) return <Value v="7 unread" s="2 mentions" />;
      return (
        <BRows
          z={z}
          n={w ? 6 : 3}
          rows={[
            { l: "# launch", r: "3", c: "var(--accent)" },
            { l: "# design", r: "2", c: "var(--accent)" },
            { l: "Sami", r: "2", c: OK },
            { l: "# random", r: "", c: "var(--page-ink-3)" },
            { l: "# support", r: "", c: "var(--page-ink-3)" },
            { l: "Jo", r: "", c: "var(--page-ink-3)" },
          ]}
        />
      );
    case "meeting":
      if (s)
        return (
          <span className="flex w-full flex-col items-start gap-1.5">
            <Value v="in 6 min" s="Design review" />
            <Join brand="Google Meet" />
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex w-full min-w-0 items-center gap-3">
            <span className="w-[3px] self-stretch rounded-[2px] bg-[var(--accent)]" />
            <span className="flex min-w-0 flex-1 flex-col">
              <span className={`${INK} truncate text-[15px] font-semibold leading-[19px]`}>Design review</span>
              <span className={`${INK2} text-[12px] leading-[16px] tabular-nums`}>11:00, in 6 min, Google Meet</span>
            </span>
            <Join brand="Google Meet" big />
          </span>
          {w && (
            <BRows
              z="w"
              rows={[
                { l: "14:00  Investor call", r: "Zoom", brand: "Zoom" },
                { l: "16:30  Sprint review", r: "Teams", brand: "Microsoft Teams" },
                { l: "Tomorrow  Standup", r: "Meet", brand: "Google Meet" },
              ]}
            />
          )}
        </span>
      );
    case "stripe":
      if (s) return <Value v="$1,284" s="revenue today" />;
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col gap-3" : "items-end gap-4"}`}>
          <span className={`flex shrink-0 ${w ? "items-end justify-between" : "flex-col gap-2"}`}>
            <Value v="$1,284" s="today" z="m" />
            <span className={`text-[12px] leading-[15px] tabular-nums ${INK2}`}>
              MRR <b className={`${INK} font-semibold`}>$8,420</b> <span style={{ color: OK }}>+3.2%</span>
            </span>
          </span>
          <Spark seed={16} n={w ? 28 : 18} grid={w} className={w ? "h-[110px] w-full" : "h-14 min-w-0 flex-1"} />
        </span>
      );
    case "live":
      if (s)
        return (
          <span className="flex flex-col gap-1">
            <span className="flex items-center gap-2">
              <Dot c={OK} ring />
              <Value v="38" />
            </span>
            <span className={`${INK2} text-[11px] leading-[14px]`}>on the site now</span>
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col gap-3" : "items-end gap-4"}`}>
          <span className="flex shrink-0 flex-col">
            <span className="flex items-center gap-2">
              <Dot c={OK} ring />
              <span className={`${NUM} ${INK} text-[34px] font-medium leading-[36px]`}>38</span>
            </span>
            <span className={`${INK2} mt-1 text-[13px] leading-[16px]`}>on the site now</span>
          </span>
          {w ? (
            <BRows
              z="w"
              n={4}
              rows={[
                { l: "/", r: "21", c: "var(--accent)" },
                { l: "/pricing", r: "9", c: "var(--accent)" },
                { l: "/docs/setup", r: "5", c: "var(--accent)" },
                { l: "/blog/launch", r: "3", c: "var(--accent)" },
              ]}
            />
          ) : (
            <Spark seed={17} n={18} className="h-14 min-w-0 flex-1" />
          )}
        </span>
      );
    case "ph":
      if (s) return <Value v="#4 today" s="312 upvotes" />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex items-end justify-between gap-3">
            <Value v="#4" s="Product of the day" z="m" />
            <span className={`${INK2} text-right text-[12px] leading-[16px] tabular-nums`}>
              312 upvotes
              <br />
              48 comments
            </span>
          </span>
          {w && <Spark seed={18} n={24} grid className="h-[96px] w-full" />}
        </span>
      );
    case "sentry":
      if (s) return <Value v="3 new" s="issues, last hour" />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-2.5">
          {w && <Value v="3 new issues" s="last hour, 41 events" z="m" />}
          <BRows
            z={z}
            n={w ? 4 : 3}
            rows={[
              { l: "TypeError: x is undefined", r: "24", c: BAD, mono: true },
              { l: "Fetch failed /api/weather", r: "12", c: WARN, mono: true },
              { l: "ChunkLoadError", r: "5", c: WARN, mono: true },
              { l: "ResizeObserver loop", r: "1", c: "var(--page-ink-3)", mono: true },
            ]}
          />
        </span>
      );
    case "uptime":
      if (s)
        return (
          <span className="flex w-full flex-col gap-2">
            <Value v="99.98%" s="last 30 days" />
            <UptimeBars n={20} h={14} />
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex items-end justify-between gap-3">
            <Value v="99.98%" s="last 30 days" z="m" />
            <Status c={OK} v="All up" />
          </span>
          <UptimeBars h={w ? 34 : 18} />
          {w && (
            <BRows
              z="w"
              n={3}
              rows={[
                { l: "Website", r: "142 ms", c: OK },
                { l: "API", r: "88 ms", c: OK },
                { l: "Checkout", r: "210 ms", c: OK },
              ]}
            />
          )}
        </span>
      );
  }
}

/* ---------- Utilities, Trading, Social and the odd one out: sample data ---------- */

type ToolId =
  | "clip"
  | "screen"
  | "awake"
  | "timer"
  | "stopwatch"
  | "health"
  | "buds"
  | "watchlist"
  | "alert"
  | "crypto"
  | "forex"
  | "ticker"
  | "hours"
  | "mt5"
  | "youtube"
  | "instagram"
  | "x"
  | "tiktok"
  | "sports"
  | "event";

/** A move up or down, green or red. Negative values start with a real minus. */
function Change({ v, big }: { v: string; big?: boolean }) {
  return (
    <span className={`shrink-0 font-semibold tabular-nums ${big ? "text-[13px] leading-[16px]" : "text-[11.5px] leading-[14px]"}`} style={{ color: v.startsWith("−") ? BAD : OK }}>
      {v}
    </span>
  );
}

/** A small rounded choice, the picked one in the accent. */
function Chip({ v, on }: { v: string; on?: boolean }) {
  return (
    <span className={`shrink-0 rounded-[6px] px-2 py-1 text-[11.5px] font-semibold leading-[14px] ${on ? "bg-[var(--accent)] text-[var(--accent-ink)]" : `${SOFT} ${INK2}`}`}>{v}</span>
  );
}

const CLIPS: BRow[] = [
  { l: "#1F7A6B", r: "now", c: "#1F7A6B", mono: true },
  { l: "kaleodock.com/widgets", r: "2m" },
  { l: "npm run dev", r: "9m", mono: true },
  { l: "Meeting moved to 3pm", r: "14m" },
  { l: "Invoice 0142.pdf", r: "1h" },
  { l: "hello@kaleodock.com", r: "2h" },
];

const COINS: { b: Brand; sym: string; price: string; ch: string; seed: number }[] = [
  { b: "Bitcoin", sym: "BTC", price: "$96,840", ch: "+2.1%", seed: 21 },
  { b: "Ethereum", sym: "ETH", price: "$3,412", ch: "−0.8%", seed: 22 },
  { b: "Solana", sym: "SOL", price: "$238.50", ch: "+4.6%", seed: 23 },
];

function CoinRow({ c, z }: { c: (typeof COINS)[number]; z: MiniSize }) {
  const w = z === "w";
  return (
    <span className={`flex min-w-0 items-center gap-2 ${w ? "text-[13.5px] leading-[17px]" : "text-[12px] leading-[15px]"}`}>
      <BrandLogo brand={c.b} className={w ? "h-6 w-6" : "h-4 w-4"} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className={`${INK} truncate font-semibold`}>{c.sym}</span>
        {w && <span className={`${INK3} truncate text-[11px] leading-[14px]`}>{c.b}</span>}
      </span>
      {w && <Spark seed={c.seed} tone={c.ch.startsWith("−") ? BAD : OK} className="h-6 w-16" />}
      {z !== "s" && <span className={`${INK} shrink-0 tabular-nums ${w ? "w-[72px] text-right" : ""}`}>{c.price}</span>}
      <span className={w ? "w-12 text-right" : ""}>
        <Change v={c.ch} />
      </span>
    </span>
  );
}

const PAIRS: [string, string, string, number][] = [
  ["EUR/USD", "1.0712", "+0.18%", 31],
  ["GBP/USD", "1.2694", "+0.05%", 32],
  ["USD/JPY", "151.42", "−0.31%", 33],
  ["AUD/USD", "0.6538", "+0.22%", 34],
  ["USD/CHF", "0.8841", "−0.12%", 35],
];

/** Index CFD names, as brokers list them. */
const INDICES: [string, string, string][] = [
  ["US 500", "6,032", "+0.4%"],
  ["US Tech 100", "21,410", "−0.2%"],
  ["UK 100", "8,312", "+0.3%"],
  ["Germany 40", "19,870", "+0.6%"],
  ["Japan 225", "38,910", "−0.5%"],
];

/** Regular sessions, in minutes from midnight local to each exchange's city, Monday to Friday. Holidays aside. */
const MARKETS: [string, string, number, number][] = [
  ["New York", "America/New_York", 570, 960],
  ["London", "Europe/London", 480, 990],
  ["Frankfurt", "Europe/Berlin", 540, 1050],
  ["Tokyo", "Asia/Tokyo", 540, 930],
  ["Hong Kong", "Asia/Hong_Kong", 570, 960],
  ["Sydney", "Australia/Sydney", 600, 960],
];

const marketFormats = new Map<string, Intl.DateTimeFormat>();
function marketState(now: Date, tz: string, open: number, close: number) {
  let f = marketFormats.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
    marketFormats.set(tz, f);
  }
  const parts = f.formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  const m = Number(get("hour")) * 60 + Number(get("minute"));
  const day = get("weekday");
  const weekday = day !== "Sat" && day !== "Sun";
  const span = (x: number) => (x >= 60 ? `${Math.floor(x / 60)}h${x % 60 ? ` ${x % 60}m` : ""}` : `${x}m`);
  if (weekday && m >= open && m < close) return { open: true, label: `Closes in ${span(close - m)}` };
  if (weekday && m < open) return { open: false, label: `Opens in ${span(open - m)}` };
  // After the close on Monday to Thursday it opens tomorrow; otherwise on Monday.
  if (weekday && day !== "Fri") return { open: false, label: `Opens in ${span(1440 - m + open)}` };
  return { open: false, label: "Opens Monday" };
}

/** Which markets are open now, from the visitor's clock (the scoped minute tick). */
function MarketHours({ z }: { z: MiniSize }) {
  const now = useMinuteLive();
  const rows = MARKETS.map(([city, tz, o, c]) => ({ city, ...(now ? marketState(now, tz, o, c) : { open: false, label: "--" }) }));
  if (z === "s")
    return (
      <span className="flex w-full flex-col gap-[5px] text-[11.5px] leading-[14px]">
        {rows.slice(0, 4).map((r) => (
          <span key={r.city} className="flex min-w-0 items-center gap-1.5">
            <Dot c={r.open ? OK : "var(--page-ink-3)"} />
            <span className={`${INK} min-w-0 flex-1 truncate`}>{r.city}</span>
            <span className={`${r.open ? INK : INK3} shrink-0`}>{r.open ? "Open" : "Shut"}</span>
          </span>
        ))}
      </span>
    );
  const list = <BRows z={z} n={z === "w" ? 6 : 3} rows={rows.map((r) => ({ l: r.city, r: r.label, c: r.open ? OK : "var(--page-ink-3)" }))} />;
  if (z === "m") return list;
  const open = rows.filter((r) => r.open).length;
  return (
    <span className="flex w-full min-w-0 flex-col gap-3">
      <Value v={now ? `${open} of ${rows.length} open` : "Markets"} s="Regular sessions, your time" z="m" />
      {list}
    </span>
  );
}

const POSITIONS: [string, string, string, string][] = [
  ["EURUSD", "Buy 0.50", "+$42.10", "1.0688"],
  ["XAUUSD", "Sell 0.10", "−$8.40", "2,641.2"],
  ["US500", "Buy 0.20", "+$12.60", "6,018.4"],
  ["GBPJPY", "Sell 0.30", "−$12.60", "192.31"],
];

function PositionRows({ n, big }: { n: number; big?: boolean }) {
  return (
    <span className={`flex w-full min-w-0 flex-col ${big ? "gap-2" : "gap-[5px]"}`}>
      {POSITIONS.slice(0, n).map(([sym, side, pl, at]) => (
        <span key={sym} className={`flex min-w-0 items-center gap-2 ${big ? "text-[13px] leading-[17px]" : "text-[12px] leading-[15px]"}`}>
          <span className={`${INK} w-[58px] shrink-0 font-mono text-[11.5px] font-semibold`}>{sym}</span>
          <span className={`shrink-0 rounded-[4px] px-1.5 text-[10.5px] font-semibold leading-[16px] ${SOFT}`} style={{ color: side.startsWith("Buy") ? OK : BAD }}>
            {side}
          </span>
          {big && <span className={`${INK3} min-w-0 flex-1 truncate tabular-nums`}>at {at}</span>}
          <span className={big ? "" : "ml-auto"}>
            <Change v={pl} big={big} />
          </span>
        </span>
      ))}
    </span>
  );
}

/** A follower count: the number, the week's change, and a line for the month. */
function Followers({ v, d, seed, label = "followers", z }: { v: string; d: string; seed: number; label?: string; z: MiniSize }) {
  if (z === "s")
    return (
      <span className="flex w-full min-w-0 flex-col gap-1">
        <Value v={v} s={label} />
        <Change v={`${d} this week`} />
      </span>
    );
  if (z === "m")
    return (
      <span className="flex w-full min-w-0 items-end gap-4">
        <span className="flex shrink-0 flex-col gap-1">
          <Value v={v} s={label} z="m" />
          <Change v={`${d} this week`} big />
        </span>
        <Spark seed={seed} n={18} className="h-14 min-w-0 flex-1" />
      </span>
    );
  return (
    <span className="flex h-full w-full min-w-0 flex-col gap-3">
      <span className="flex items-end justify-between gap-2">
        <Value v={v} s={label} z="m" />
        <Change v={`${d} this week`} big />
      </span>
      <Spark seed={seed} n={28} grid className="h-[96px] w-full" />
      <span className={`flex justify-between text-[11px] ${INK3}`}>
        <span>30 days ago</span>
        <span>today</span>
      </span>
    </span>
  );
}

function Crest({ c }: { c: string }) {
  return <span className="h-3.5 w-3 shrink-0 rounded-b-[6px] rounded-t-[2px]" style={{ background: c }} />;
}

/** Made-up clubs: home, colour, goals, away, colour, goals, the clock. */
const MATCHES: [string, string, number, string, string, number, string][] = [
  ["Harbour", "#4F8BE0", 2, "Rovers", "#D8452F", 1, "78'"],
  ["Athletic", "#2E9E6A", 0, "Wanderers", "#F2B45A", 0, "HT"],
  ["Northgate", "#8B7CF6", 3, "Albion", "#E8558B", 2, "FT"],
];

function Tool({ id, z }: { id: ToolId; z: MiniSize }): ReactNode {
  const s = z === "s";
  const w = z === "w";
  switch (id) {
    case "clip":
      return <BRows rows={s ? CLIPS.map((c) => ({ ...c, r: undefined })) : CLIPS} z={z} n={w ? 6 : 3} />;
    case "screen": {
      const apps: [string, number, string][] = [
        ["Editor", 0.82, "2h 10m"],
        ["Browser", 0.54, "1h 25m"],
        ["Chat", 0.3, "48m"],
        ["Music", 0.18, "29m"],
      ];
      const bars = (h: string) => (
        <span className={`flex min-w-0 flex-1 items-end gap-1 ${h}`}>
          {wave(3, 7).map((y, i) => (
            <span key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <span className="w-full rounded-[2px] bg-[var(--accent)]" style={{ height: `${Math.round(y * (s ? 100 : 78))}%`, opacity: i === 2 ? 1 : 0.5 }} />
              {!s && <span className={`${INK3} text-[10px] leading-[12px]`}>{["M", "T", "W", "T", "F", "S", "S"][i]}</span>}
            </span>
          ))}
        </span>
      );
      if (s)
        return (
          <span className="flex w-full flex-col gap-2">
            <Value v="4h 52m" s="today" />
            {bars("h-7")}
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex w-full min-w-0 items-end gap-5">
            <span className="flex shrink-0 flex-col">
              <Value v="4h 52m" s="today" z="m" />
              <span className={`${INK3} mt-1 text-[11px] leading-[14px]`}>On this PC only</span>
            </span>
            {bars("h-16")}
          </span>
          {w && (
            <span className="flex flex-col gap-2">
              {apps.map(([name, p, t]) => (
                <span key={name} className="grid grid-cols-[64px_1fr_52px] items-center gap-2 text-[12.5px] leading-[16px]">
                  <span className={`${INK} truncate`}>{name}</span>
                  <Bar p={p} h={5} />
                  <span className={`${INK2} text-right tabular-nums`}>{t}</span>
                </span>
              ))}
            </span>
          )}
        </span>
      );
    }
    case "awake":
      if (s)
        return (
          <span className="flex w-full items-center justify-between gap-2">
            <span className="flex min-w-0 flex-col">
              <span className={`${INK} truncate text-[13px] font-semibold leading-[16px]`}>Awake</span>
              <span className={`${INK2} truncate text-[10.5px]`}>until 18:00</span>
            </span>
            <Toggle on />
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex w-full items-center justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className={`${INK} truncate text-[18px] font-semibold leading-[22px]`}>Staying awake</span>
              <span className={`${INK2} truncate text-[12.5px]`}>until 18:00, then back to normal</span>
            </span>
            <Toggle on big />
          </span>
          <span className="flex flex-wrap gap-1.5">
            <Chip v="30 min" />
            <Chip v="1 hour" />
            <Chip v="Until 18:00" on />
            {w && <Chip v="Until I turn it off" />}
          </span>
          {w && (
            <span className="flex flex-col gap-2 border-t border-[var(--page-line)] pt-3">
              <span className="flex items-center justify-between gap-3 text-[13px]">
                <span className={INK}>Keep the screen on</span>
                <Toggle on />
              </span>
              <span className="flex items-center justify-between gap-3 text-[13px]">
                <span className={INK}>Only while plugged in</span>
                <Toggle on={false} />
              </span>
            </span>
          )}
        </span>
      );
    case "timer":
      if (s)
        return (
          <span className="flex items-center gap-2.5">
            <Ring p={0.62} v="7:24" d={56} />
            <span className="flex min-w-0 flex-col">
              <span className={`${INK} truncate text-[12px] font-semibold leading-[15px]`}>Pasta</span>
              <span className={`${INK2} text-[10.5px] leading-[13px]`}>of 12 min</span>
            </span>
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col items-start gap-4" : "items-center gap-4"}`}>
          <Ring p={0.62} v="7:24" d={w ? 128 : 84} />
          <span className="flex min-w-0 flex-col gap-2">
            <span className="flex flex-col">
              <span className={`${INK} truncate text-[15px] font-semibold leading-[19px]`}>Pasta</span>
              <span className={`${INK2} text-[12.5px] leading-[16px]`}>7 min 24 s left of 12 min</span>
            </span>
            <span className="flex gap-1.5">
              <Chip v="+1 min" />
              <Chip v="Pause" on />
              {w && <Chip v="Reset" />}
            </span>
          </span>
        </span>
      );
    case "stopwatch": {
      const laps: [string, string][] = [
        ["Lap 3", "0:27.9"],
        ["Lap 2", "0:28.4"],
        ["Lap 1", "0:28.3"],
      ];
      if (s) return <Value v="01:24.6" s="Lap 3, 0:27.9" mono />;
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col gap-4" : "items-center gap-5"}`}>
          <span className="flex shrink-0 flex-col gap-2">
            <span className={`${INK} font-mono font-medium tracking-[-0.03em] ${w ? "text-[48px] leading-[50px]" : "text-[34px] leading-[36px]"}`}>01:24.6</span>
            {w && (
              <span className="flex gap-1.5">
                <Chip v="Lap" />
                <Chip v="Stop" on />
              </span>
            )}
          </span>
          <span className={`flex min-w-0 flex-1 flex-col ${w ? "gap-2 text-[13px]" : "gap-[3px] text-[12px]"} leading-[16px]`}>
            {laps.map(([l, t], i) => (
              <span key={l} className="flex justify-between gap-2 tabular-nums">
                <span className={INK2}>{l}</span>
                <span className={`${i === 0 ? INK : INK2} font-mono`}>{t}</span>
              </span>
            ))}
          </span>
        </span>
      );
    }
    case "health":
      if (s) return <Stat v="92%" s="health, 312 cycles" p={0.92} z="s" />;
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex w-full min-w-0 items-center gap-5">
            <span className="shrink-0">
              <Value v="92%" s="battery health" z="m" />
            </span>
            <BRows
              z="m"
              rows={[
                { l: "Full charge", r: "52.4 Wh" },
                { l: "Design", r: "57.0 Wh" },
                { l: "Cycles", r: "312" },
              ]}
            />
          </span>
          {w && (
            <span className="flex flex-col gap-1.5">
              <span className={`${INK3} text-[11px] font-semibold uppercase tracking-[0.06em]`}>Capacity, last 12 months</span>
              <Spark seed={24} n={12} grid className="h-[84px] w-full" />
            </span>
          )}
        </span>
      );
    case "buds": {
      const parts: [string, number][] = [
        ["Left", 0.8],
        ["Right", 0.76],
        ["Case", 0.4],
      ];
      if (s)
        return (
          <span className="flex w-full flex-col gap-[7px]">
            {parts.map(([l, p]) => (
              <span key={l} className="grid grid-cols-[34px_1fr_22px] items-center gap-1.5 text-[11px] leading-[13px]">
                <span className={INK2}>{l}</span>
                <Bar p={p} h={5} />
                <span className={`${INK} text-right font-semibold tabular-nums`}>{Math.round(p * 100)}</span>
              </span>
            ))}
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          {w && <Value v="Earbuds" s="Connected" z="m" />}
          <span className="grid w-full grid-cols-3 gap-3">
            {parts.map(([l, p]) => (
              <span key={l} className="flex flex-col items-center gap-1.5">
                <Ring p={p} v={`${Math.round(p * 100)}`} d={w ? 72 : 56} />
                <span className={`${INK2} text-[11.5px] leading-[14px]`}>{l}</span>
              </span>
            ))}
          </span>
          {w && <BRows z="w" n={1} rows={[{ l: "Headset", r: "64%", c: "var(--page-ink-3)", tag: "Not connected" }]} />}
        </span>
      );
    }
    case "watchlist":
      if (s)
        return (
          <span className="flex w-full flex-col gap-[6px]">
            {COINS.map((c) => (
              <CoinRow key={c.sym} c={c} z="s" />
            ))}
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 flex-col ${w ? "gap-3" : "gap-[7px]"}`}>
          {w && (
            <span className="flex flex-col gap-3">
              <Value v="3 coins" s="Up 1.9% on average today" z="m" />
              <span className={`flex justify-between text-[11px] font-semibold uppercase tracking-[0.06em] ${INK3}`}>
                <span>Watchlist</span>
                <span>24h</span>
              </span>
            </span>
          )}
          {COINS.map((c) => (
            <CoinRow key={c.sym} c={c} z={z} />
          ))}
          {w && <span className={`flex h-9 items-center justify-center rounded-[8px] border border-dashed border-[var(--page-line)] text-[12.5px] ${INK3}`}>Add a coin</span>}
        </span>
      );
    case "alert": {
      const track = (
        <span className="flex w-full flex-col gap-1.5">
          <span className="relative block h-1.5 w-full rounded-[2px]" style={{ background: TRACK }}>
            <span className="absolute inset-y-0 left-0 w-[78%] rounded-[2px] bg-[var(--accent)]" />
            <span className="absolute -top-[3px] right-0 h-3 w-[3px] rounded-[2px] bg-[var(--page-ink)]" />
          </span>
          {!s && (
            <span className={`flex justify-between text-[11px] tabular-nums ${INK3}`}>
              <span>Now $96,840</span>
              <span>Target $100,000</span>
            </span>
          )}
        </span>
      );
      if (s)
        return (
          <span className="flex w-full flex-col gap-1.5">
            <span className={`${INK2} flex items-center gap-1.5 text-[11px] leading-[14px]`}>
              <BrandLogo brand="Bitcoin" className="h-3.5 w-3.5" /> BTC above
            </span>
            <span className={`${NUM} ${INK} text-[18px] font-medium leading-[20px]`}>$100,000</span>
            {track}
            <span className={`${INK2} text-[10.5px] leading-[13px]`}>3.3% away</span>
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex w-full items-end justify-between gap-3">
            <span className="flex min-w-0 flex-col">
              <span className={`${INK2} flex items-center gap-1.5 text-[12px] leading-[15px]`}>
                <BrandLogo brand="Bitcoin" className="h-4 w-4" /> BTC above
              </span>
              <span className={`${NUM} ${INK} text-[30px] font-medium leading-[34px]`}>$100,000</span>
            </span>
            <Status c="var(--accent)" v="3.3% away" />
          </span>
          {track}
          {w && (
            <BRows
              z="w"
              n={2}
              rows={[
                { l: "ETH below $3,200", r: "Armed", brand: "Ethereum" },
                { l: "SOL above $230", r: "Hit 09:14", brand: "Solana" },
              ]}
            />
          )}
        </span>
      );
    }
    case "crypto": {
      const c = COINS[0];
      if (s)
        return (
          <span className="flex w-full flex-col gap-1.5">
            <span className={`${NUM} ${INK} text-[19px] font-medium leading-[22px]`}>{c.price}</span>
            <Change v={`${c.ch} today`} />
            <Spark seed={c.seed} tone={OK} className="h-6 w-full" />
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col gap-3" : "items-end gap-4"}`}>
          <span className="flex shrink-0 flex-col gap-1">
            <span className={`${INK2} text-[12px] leading-[15px]`}>Bitcoin, BTC</span>
            <span className={`${NUM} ${INK} text-[32px] font-medium leading-[34px]`}>{c.price}</span>
            <Change v={`${c.ch} today`} big />
          </span>
          <Spark seed={c.seed} n={w ? 28 : 18} grid={w} tone={OK} className={w ? "h-[96px] w-full" : "h-14 min-w-0 flex-1"} />
          {w && (
            <span className={`flex justify-between text-[12px] tabular-nums ${INK2}`}>
              <span>
                24h high <b className={`${INK} font-semibold`}>$97,310</b>
              </span>
              <span>
                low <b className={`${INK} font-semibold`}>$94,020</b>
              </span>
            </span>
          )}
        </span>
      );
    }
    case "forex":
      if (s)
        return (
          <span className="flex w-full flex-col gap-1">
            <span className={`${INK2} font-mono text-[11px] leading-[14px]`}>EUR/USD</span>
            <span className={`${INK} font-mono text-[20px] font-medium leading-[23px] tracking-[-0.02em]`}>1.0712</span>
            <Change v="+0.18%" />
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 flex-col ${w ? "gap-2.5" : "gap-[6px]"}`}>
          {PAIRS.slice(0, w ? 5 : 3).map(([pair, bid, ch, seed]) => (
            <span key={pair} className={`flex min-w-0 items-center gap-3 ${w ? "text-[13px]" : "text-[12px]"} leading-[16px]`}>
              <span className={`${INK} w-[62px] shrink-0 font-mono font-semibold`}>{pair}</span>
              <Spark seed={seed} tone={ch.startsWith("−") ? BAD : OK} className="h-4 min-w-0 flex-1" />
              <span className={`${INK} w-[52px] shrink-0 text-right font-mono`}>{bid}</span>
              <span className="w-[50px] text-right">
                <Change v={ch} />
              </span>
            </span>
          ))}
        </span>
      );
    case "ticker": {
      const tape = (
        <span
          className={`flex w-full min-w-0 items-center gap-4 overflow-hidden whitespace-nowrap rounded-[6px] px-2.5 py-1.5 text-[11.5px] leading-[14px] [mask-image:linear-gradient(90deg,#000_78%,transparent)] ${SOFT}`}
        >
          {INDICES.map(([n, v, ch]) => (
            <span key={n} className="flex shrink-0 items-center gap-1.5 tabular-nums">
              <span className={`${INK} font-semibold`}>{n}</span>
              <span className={INK2}>{v}</span>
              <Change v={ch} />
            </span>
          ))}
        </span>
      );
      if (s)
        return (
          <span className="flex w-full flex-col gap-1">
            <span className={`${INK2} text-[11px] leading-[14px]`}>US 500</span>
            <span className={`${NUM} ${INK} text-[20px] font-medium leading-[23px]`}>6,032</span>
            <Change v="+0.4% today" />
          </span>
        );
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 flex-col gap-2.5">
            <span className="flex w-full min-w-0 items-end gap-4">
              <span className="flex shrink-0 flex-col">
                <span className={`${INK2} text-[11.5px] leading-[14px]`}>US 500</span>
                <span className={`${NUM} ${INK} text-[26px] font-medium leading-[30px]`}>6,032</span>
              </span>
              <Spark seed={25} n={18} tone={OK} className="h-10 min-w-0 flex-1" />
            </span>
            {tape}
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <BRows z="w" n={5} rows={INDICES.map(([n, v, ch]) => ({ l: n, r: `${v}  ${ch}`, c: ch.startsWith("−") ? BAD : OK }))} />
          {tape}
        </span>
      );
    }
    case "hours":
      return <MarketHours z={z} />;
    case "mt5":
      if (s)
        return (
          <span className="flex w-full flex-col gap-1">
            <span className={`${NUM} text-[20px] font-medium leading-[23px]`} style={{ color: OK }}>
              +$33.70
            </span>
            <span className={`${INK2} text-[11px] leading-[14px]`}>4 open positions</span>
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex items-end justify-between gap-3">
            <span className="flex flex-col">
              <span className={`${INK2} text-[11.5px] leading-[14px]`}>MetaTrader 5, open P/L</span>
              <span className={`${NUM} ${w ? "text-[34px] leading-[36px]" : "text-[24px] leading-[28px]"} font-medium`} style={{ color: OK }}>
                +$33.70
              </span>
            </span>
            {w && (
              <span className={`${INK2} text-right text-[12px] leading-[16px] tabular-nums`}>
                Balance <b className={`${INK} font-semibold`}>$10,240.00</b>
                <br />
                Equity <b className={`${INK} font-semibold`}>$10,273.70</b>
              </span>
            )}
          </span>
          <PositionRows n={w ? 4 : 2} big={w} />
          {w && (
            <span className="flex flex-col gap-1.5">
              <span className={`${INK3} text-[11px] font-semibold uppercase tracking-[0.06em]`}>Equity today</span>
              <Spark seed={30} n={24} grid tone={OK} className="h-[48px] w-full" />
            </span>
          )}
        </span>
      );
    case "youtube":
      if (s) return <Followers v="48,215" d="+312" seed={26} label="subscribers" z="s" />;
      if (z === "m")
        return (
          <span className="flex w-full min-w-0 items-end gap-4">
            <span className="flex shrink-0 flex-col gap-1">
              <Value v="48,215" s="subscribers" z="m" />
              <Change v="+312 this week" big />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-1.5">
              <span className={`flex justify-between gap-2 text-[11.5px] leading-[14px] ${INK2}`}>
                <span className="truncate">Views, 7 days</span>
                <b className={`${INK} font-semibold tabular-nums`}>126K</b>
              </span>
              <Spark seed={26} n={18} className="h-11 w-full" />
            </span>
          </span>
        );
      return (
        <span className="flex w-full min-w-0 flex-col gap-3">
          <span className="flex items-end justify-between gap-2">
            <Value v="48,215" s="subscribers" z="m" />
            <Change v="+312 this week" big />
          </span>
          <Spark seed={26} n={28} grid className="h-[72px] w-full" />
          <span className="flex min-w-0 items-center gap-3">
            <span className="relative h-11 w-[76px] shrink-0 rounded-[6px] bg-[linear-gradient(135deg,#F2B45A,#D8452F_60%,#3A1E3F)]">
              <span className="absolute bottom-1 right-1 rounded-[3px] bg-[rgb(16_18_23/0.7)] px-1 text-[9.5px] font-semibold leading-[13px] text-[#F6F3EC]">12:40</span>
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={`${INK} truncate text-[13px] font-semibold leading-[17px]`}>My desk setup, 2026</span>
              <span className={`${INK2} text-[11.5px] leading-[15px] tabular-nums`}>12K views, 2 days ago</span>
            </span>
          </span>
        </span>
      );
    case "instagram":
      return <Followers v="8,940" d="+126" seed={27} z={z} />;
    case "x":
      return <Followers v="12.4K" d="+86" seed={28} z={z} />;
    case "tiktok":
      return <Followers v="31.2K" d="+1,040" seed={29} z={z} />;
    case "sports": {
      const [h, hc, hs, a, ac, as, t] = MATCHES[0];
      if (s)
        return (
          <span className="flex w-full flex-col gap-1 text-[12px] leading-[15px]">
            {(
              [
                [h, hc, hs],
                [a, ac, as],
              ] as const
            ).map(([n, c, g]) => (
              <span key={n} className="flex items-center gap-1.5">
                <Crest c={c} />
                <span className={`${INK} min-w-0 flex-1 truncate`}>{n}</span>
                <span className={`${NUM} ${INK} font-semibold`}>{g}</span>
              </span>
            ))}
            <span className="mt-0.5 flex items-center gap-1.5 text-[10.5px] font-semibold text-[#D8452F]">
              <Dot c="#D8452F" /> {t}
            </span>
          </span>
        );
      const main = (
        <span className="grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
          <span className="flex min-w-0 items-center justify-end gap-2">
            <span className={`${INK} truncate text-[14px] font-semibold`}>{h}</span>
            <Crest c={hc} />
          </span>
          <span className="flex flex-col items-center">
            <span className={`${NUM} ${INK} text-[30px] font-medium leading-[32px]`}>
              {hs} <span className={INK3}>:</span> {as}
            </span>
            <span className="flex items-center gap-1 text-[11px] font-semibold text-[#D8452F]">
              <Dot c="#D8452F" /> Live {t}
            </span>
          </span>
          <span className="flex min-w-0 items-center gap-2">
            <Crest c={ac} />
            <span className={`${INK} truncate text-[14px] font-semibold`}>{a}</span>
          </span>
        </span>
      );
      if (!w) return main;
      return (
        <span className="flex w-full min-w-0 flex-col gap-4">
          {main}
          <span className="flex flex-col gap-2 border-t border-[var(--page-line)] pt-3">
            {MATCHES.slice(1).map(([h2, hc2, hs2, a2, ac2, as2, t2]) => (
              <span key={h2} className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_28px] items-center gap-2 text-[12.5px] leading-[16px]">
                <span className="flex min-w-0 items-center justify-end gap-1.5">
                  <span className={`${INK} truncate`}>{h2}</span>
                  <Crest c={hc2} />
                </span>
                <span className={`${INK} font-semibold tabular-nums`}>
                  {hs2} : {as2}
                </span>
                <span className="flex min-w-0 items-center gap-1.5">
                  <Crest c={ac2} />
                  <span className={`${INK} truncate`}>{a2}</span>
                </span>
                <span className={`${INK3} text-right text-[11px] font-semibold`}>{t2}</span>
              </span>
            ))}
          </span>
        </span>
      );
    }
    case "event":
      if (s)
        return (
          <span className="flex w-full flex-col gap-1.5">
            <Value v="12 days" s="to the launch party" />
            <Bar p={0.6} h={5} />
          </span>
        );
      return (
        <span className={`flex w-full min-w-0 ${w ? "flex-col items-start gap-4" : "items-center gap-4"}`}>
          <Ring p={0.6} v="12d" d={w ? 120 : 84} />
          <span className="flex min-w-0 flex-col">
            <span className={`${INK} truncate text-[16px] font-semibold leading-[20px]`}>Launch party</span>
            <span className={`${INK2} text-[12.5px] leading-[16px]`}>Tuesday 15 December, 19:00</span>
            {w && <span className={`${INK3} mt-2 text-[12px] leading-[16px]`}>Then Sami&apos;s birthday, in 31 days</span>}
          </span>
        </span>
      );
  }
}

/** The widget's own icon, for the preview's title row. */
export function MiniIcon({ name, className }: { name: string; className?: string }) {
  const Icon = SPEC[name]?.[0];
  return Icon ? <Icon className={className} aria-hidden /> : null;
}

/** The preview contents for one catalogue widget at a size. */
export function MiniBody({ name, z }: { name: string; z: MiniSize }) {
  const spec = SPEC[name];
  if (!spec) return null;
  return <Body m={spec[1]} z={z} />;
}

/** Every catalogue name must have a preview. */
export function hasMini(name: string) {
  return name in SPEC;
}
