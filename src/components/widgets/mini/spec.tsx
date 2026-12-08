"use client";

/**
 * The catalogue preview table: every catalogue name, its title-row icon (a
 * Fluent glyph, or the service's logo), and what its preview draws. Sample
 * numbers are made up and look it; live ones read the visitor's clock and
 * the New York weather.
 */

import {
  type FluentIcon,
  Airplane16Regular,
  Emoji16Regular,
  ImageMultiple16Regular,
  QrCode20Regular,
  Sparkle16Regular,
  Water16Regular,
  AirplaneTakeOff16Regular,
  AlertBadge16Regular,
  AlertOn16Regular,
  ArrowDownload16Regular,
  ArrowExport16Regular,
  ArrowSwap16Regular,
  ArrowTrending16Regular,
  BatteryCheckmark20Regular,
  Bed16Regular,
  Bookmark16Regular,
  BookOpen16Regular,
  Braces16Regular,
  BracesVariable20Regular,
  Branch16Regular,
  BranchRequest16Regular,
  BuildingBank16Regular,
  BuildingMultiple16Regular,
  Calculator16Regular,
  Calendar3Day16Regular,
  CalendarDate20Regular,
  CalendarEmpty16Regular,
  CalendarWeekNumbers20Regular,
  ChartMultiple16Regular,
  Circle16Regular,
  ClipboardClock20Regular,
  Clock16Regular,
  ClockAlarm16Regular,
  Clover16Regular,
  Code16Regular,
  CoinMultiple16Regular,
  Color16Regular,
  DarkTheme20Regular,
  DesktopPulse16Regular,
  DoorArrowRight16Regular,
  DrinkCoffee16Regular,
  Drop16Regular,
  Eyedropper16Regular,
  Fingerprint16Regular,
  Glasses16Regular,
  Globe16Regular,
  GlobeClock16Regular,
  Headphones16Regular,
  HeartPulse20Regular,
  Home16Regular,
  HomeHeart16Regular,
  Hourglass16Regular,
  Image16Regular,
  Layer20Regular,
  LeafTwo16Regular,
  Lightbulb16Regular,
  Luggage16Regular,
  Money16Regular,
  News16Regular,
  Note16Regular,
  NumberSymbol16Regular,
  Pen16Regular,
  PersonWalking16Regular,
  PlugConnected16Regular,
  PlugDisconnected16Regular,
  Receipt16Regular,
  ReceiptMoney16Regular,
  Router20Regular,
  Rss16Regular,
  Ruler16Regular,
  Run16Regular,
  Savings16Regular,
  ScreenCut20Regular,
  ShiftsActivity16Regular,
  SportSoccer16Regular,
  Storage16Regular,
  TaskListSquareLtr16Regular,
  TemperatureDegreeFahrenheit16Regular,
  TextFont16Regular,
  TextQuote16Regular,
  TicketDiagonal16Regular,
  TimePicker20Regular,
  Timer16Regular,
  VehicleBus16Regular,
  VehicleSubway16Regular,
  Wallet16Regular,
  Warning16Regular,
  WeatherCloudy20Regular,
  WeatherMoon16Regular,
  WeatherPartlyCloudyDay16Regular,
  WeatherRain20Regular,
  WeatherSqualls20Regular,
  WeatherSunny16Regular,
  WeatherSunnyLow20Regular,
  WindowConsole20Regular,
  WindowDevTools16Regular,
  Wrench16Regular,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { useAAAccent } from "@/components/widgets/ui";
import type { Brand } from "@/lib/widgetCatalog";
import { FrameIcon, hasFace } from "@/components/widgets/frame/FrameFace";
import { figFor, figIcon } from "./fig15";
import {
  CodeKind,
  ConvKind,
  CupsKind,
  DialKind,
  FilesKind,
  ListKind,
  MeterKind,
  NoteKind,
  QuoteKind,
  Reading,
  RecKind,
  RingKind,
  ScaleKind,
  SparkKind,
  StatusKind,
  StoriesKind,
  ToggleKind,
  UpDown,
  type Detail,
  type Story,
} from "./kinds";
import { LiveClock, LiveDate, LiveFace,  Sun,  WeatherDays, WeatherHours, WeatherNow, WeekNo, Wind, Zones } from "./live";
import { zOf, type MiniSize, type Z } from "./parts";
import {
  Breathing,
  Calc,
  Contrast,
  Flight,
  FontKind,
  ImgKind,
  Moon,
  Picker,
  Radar,
  Ruler,
  Swatches,
  Tiles,
} from "./rich";
import { Tool, type ToolId } from "./tool";

type Mini =
  | { k: "clock" | "face" | "date" | "week" | "moon" | "sun" | "wnow" | "whours" | "wdays" | "radar" | "wind" | "calc" | "picker" | "swatch" | "font" | "img" | "ruler" | "contrast" | "breath" | "flight" | "quote" | "tiles"; seed?: number; focus?: boolean; home?: boolean }
  | { k: "t"; v: string; s?: string; mono?: boolean; d?: Detail }
  | { k: "ring"; p: number; v: string; s?: string; d?: Detail }
  | { k: "meter" | "scale"; p: number; v: string; s?: string; d?: Detail }
  | { k: "toggle"; v: string; on: boolean; s?: string; opts?: [string, boolean | string][] }
  | { k: "list"; items: string[]; check?: boolean; r?: string[]; v?: string; s?: string }
  | { k: "files"; items: [string, string][] }
  | { k: "spark"; v: string; seed: number; s?: string; cores?: boolean; d?: Detail }
  | { k: "updown"; v: string; s: string }
  | { k: "conv"; v: string; s: string; a?: string; b?: string; d?: Detail }
  | { k: "note"; v: string; more?: string[] }
  | { k: "code"; v: string; dot?: string; s?: string; more?: string[]; hist?: [string, string][] }
  | { k: "rec"; v: string; s?: string }
  | { k: "status"; v: string; s?: string; d?: Detail }
  | { k: "zones"; rows: [string, string][] }
  | { k: "cups"; p: number }
  | { k: "dial"; v: string }
  | { k: "lines"; items: Story[] }
  | { k: "tool"; id: ToolId }
  /** Drawn from the Figma Widgets page in ./fig.tsx. */
  | { k: "fig" };

/** The title-row icon: a Fluent glyph, or a service's logo where the widget names one. */
type TitleIcon = FluentIcon | ((p: { className?: string; "aria-hidden"?: boolean }) => ReactNode);

/** A brand logo standing in for the Fluent icon in a preview's title row. */
const logo = (b: Brand): TitleIcon =>
  function LogoIcon({ className }: { className?: string; "aria-hidden"?: boolean }) {
    return <BrandLogo brand={b} className={className} />;
  };

const HEADLINES: Story[] = [
  ["City adds 40 km of protected bike lanes", "Metro desk", "2h"],
  ["The quiet return of the desk lamp", "Design", "4h"],
  ["Rail strike called off after late talks", "Transport", "5h"],
  ["Why small screens still win at night", "Tech", "7h"],
];
const FEED: Story[] = [
  ["Notes on a slower internet", "Field notes", "Today"],
  ["Building a keyboard from scraps", "Workbench", "Yesterday"],
  ["What I learned from 100 sketches", "Pencil and paper", "Mon"],
  ["A short guide to good defaults", "Small UX", "Sun"],
];

export const SPEC: Record<string, [TitleIcon, Mini]> = {
  // Builders: sample numbers, real service logos.
  "Claude Code usage": [logo("Claude Code"), { k: "fig" }],
  "GitHub streak": [logo("GitHub"), { k: "fig" }],
  "Dev servers": [WindowDevTools16Regular, { k: "fig" }],
  "Vercel deploys": [logo("Vercel"), { k: "fig" }],
  "Docker containers": [logo("Docker"), { k: "fig" }],
  "GitHub PRs": [logo("GitHub"), { k: "fig" }],
  "GitHub CI": [logo("GitHub"), { k: "fig" }],
  "GitHub stars": [logo("GitHub"), { k: "fig" }],
  "Netlify deploys": [logo("Netlify"), { k: "fig" }],
  "Codex usage": [logo("Codex"), { k: "fig" }],
  Grok: [logo("Grok"), { k: "fig" }],
  // Grok Build was Cursor (renamed 30 Nov 2026) and keeps the Cursor logo.
  "Grok Build": [logo("Cursor"), { k: "fig" }],
  "API spend": [logo("Anthropic"), { k: "fig" }],
  "Jira tickets": [TicketDiagonal16Regular, { k: "fig" }],
  "Linear issues": [logo("Linear"), { k: "fig" }],
  "Slack unread": [logo("Slack"), { k: "fig" }],
  "Next meeting": [logo("Google Meet"), { k: "fig" }],
  "Stripe revenue": [logo("Stripe"), { k: "fig" }],
  "Live users": [logo("PostHog"), { k: "fig" }],
  "Product Hunt rank": [logo("Product Hunt"), { k: "fig" }],
  "Sentry errors": [logo("Sentry"), { k: "fig" }],
  "Uptime status": [HeartPulse20Regular, { k: "fig" }],
  "Shopify orders": [logo("Shopify"), { k: "fig" }],
  "Site visitors": [logo("Plausible"), { k: "fig" }],
  "AI limits": [Sparkle16Regular, { k: "fig" }],
  "Total revenue": [Money16Regular, { k: "fig" }],
  "Search Console": [logo("Search Console"), { k: "fig" }],
  "Supabase usage": [logo("Supabase"), { k: "fig" }],
  "LeetCode streak": [logo("LeetCode"), { k: "fig" }],
  DeepSeek: [logo("DeepSeek"), { k: "fig" }],
  ChatGPT: [logo("OpenAI"), { k: "fig" }],
  Gemini: [logo("Gemini"), { k: "fig" }],
  "GitHub Copilot": [logo("GitHub Copilot"), { k: "fig" }],
  Antigravity: [logo("Antigravity"), { k: "fig" }],
  "Devin Desktop": [logo("Devin"), { k: "fig" }],
  "Mistral Vibe": [logo("Mistral"), { k: "fig" }],
  // Added 7 Dec outside Builders, all coming soon.
  "Photo frame": [ImageMultiple16Regular, { k: "fig" }],
  Downloads: [ArrowDownload16Regular, { k: "fig" }],
  Emoji: [Emoji16Regular, { k: "fig" }],
  "QR code": [QrCode20Regular, { k: "fig" }],
  "Day progress": [Hourglass16Regular, { k: "fig" }],
  Tides: [Water16Regular, { k: "fig" }],
  // Utilities: everyday tools.
  "Clipboard history": [ClipboardClock20Regular, { k: "tool", id: "clip" }],
  "Screen time": [ShiftsActivity16Regular, { k: "tool", id: "screen" }],
  "Keep awake": [DesktopPulse16Regular, { k: "tool", id: "awake" }],
  "Timer": [Hourglass16Regular, { k: "tool", id: "timer" }],
  "Stopwatch": [Timer16Regular, { k: "tool", id: "stopwatch" }],
  "To-dos": [TaskListSquareLtr16Regular, { k: "list", items: ["Send invoice", "Ship v1.2", "Call Sami", "Book dentist", "Renew domain", "Back up photos"], check: true, v: "5 left", s: "1 done today" }],
  "Quick note": [Note16Regular, { k: "note", v: "Buy filters, ask about the 3rd PC", more: ["Filters: 2 of the 62 mm", "Licence covers 3 PCs, check the laptop", "Return the HDMI cable"] }],
  "Calculator": [Calculator16Regular, { k: "calc" }],
  "Unit converter": [ArrowSwap16Regular, { k: "conv", v: "10 mi", s: "16.1 km", a: "Miles", b: "Kilometres", d: [["1 kg", "2.2 lb"], ["20 °C", "68 °F"], ["1 cup", "240 ml"]] }],
  "Colour picker": [Eyedropper16Regular, { k: "picker" }],
  "Network speed": [Router20Regular, { k: "updown", v: "105", s: "12" }],
  "Disk space": [Storage16Regular, { k: "meter", p: 0.59, v: "412 GB", s: "free of 1 TB on C:", d: [["Apps", "210 GB"], ["Photos", "148 GB"], ["Other", "230 GB"]] }],
  "Battery health": [BatteryCheckmark20Regular, { k: "tool", id: "health" }],
  "Headphone battery": [Headphones16Regular, { k: "tool", id: "buds" }],
  // Trading: sample prices, real coin logos.
  "Crypto watchlist": [CoinMultiple16Regular, { k: "tool", id: "watchlist" }],
  "Price alert": [AlertOn16Regular, { k: "tool", id: "alert" }],
  "Crypto price": [logo("Bitcoin"), { k: "tool", id: "crypto" }],
  "Forex pairs": [Money16Regular, { k: "tool", id: "forex" }],
  "Stock ticker": [ArrowTrending16Regular, { k: "tool", id: "ticker" }],
  "Market hours": [BuildingMultiple16Regular, { k: "tool", id: "hours" }],
  "MT5 positions": [ChartMultiple16Regular, { k: "tool", id: "mt5" }],
  // Social: sample counts, real logos.
  "YouTube channel counter": [logo("YouTube"), { k: "tool", id: "youtube" }],
  "Instagram followers": [logo("Instagram"), { k: "tool", id: "instagram" }],
  "X followers": [logo("X"), { k: "tool", id: "x" }],
  "TikTok followers": [logo("TikTok"), { k: "tool", id: "tiktok" }],
  "Clock": [Clock16Regular, { k: "clock" }],
  "Analog clock": [TimePicker20Regular, { k: "face" }],
  "World clock": [GlobeClock16Regular, { k: "zones", rows: [["London", "Europe/London"], ["Tokyo", "Asia/Tokyo"], ["Los Angeles", "America/Los_Angeles"], ["Sydney", "Australia/Sydney"]] }],
  "Date": [CalendarDate20Regular, { k: "date" }],
  "Alarm": [ClockAlarm16Regular, { k: "toggle", v: "07:00", on: true, s: "Weekdays", opts: [["08:30 Saturday", true], ["06:45 Gym days", false], ["Snooze", "9 min"]] }],
  "Sunrise and sunset": [WeatherSunnyLow20Regular, { k: "sun" }],
  "Week number": [CalendarWeekNumbers20Regular, { k: "week" }],
  "Moon phase": [WeatherMoon16Regular, { k: "moon" }],
  "Weather": [WeatherPartlyCloudyDay16Regular, { k: "wnow" }],
  "Hourly forecast": [WeatherCloudy20Regular, { k: "whours" }],
  "5-day forecast": [Calendar3Day16Regular, { k: "wdays" }],
  "Rain radar": [WeatherRain20Regular, { k: "radar" }],
  "Air quality": [LeafTwo16Regular, { k: "scale", p: 0.1, v: "AQI 32", s: "Good", d: [["PM2.5", "8 µg/m³"], ["Ozone", "41 ppb"], ["Best hour", "07:00"]] }],
  "UV index": [WeatherSunny16Regular, { k: "scale", p: 0.12, v: "UV 1", s: "Low, no cover needed", d: [["Peak", "UV 3"], ["Sunset", "16:29"], ["Tomorrow", "UV 2"]] }],
  "Wind": [WeatherSqualls20Regular, { k: "wind" }],
  "Pollen": [Clover16Regular, { k: "scale", p: 0.08, v: "Low", s: "Tree pollen", d: [["Grass", "None"], ["Weeds", "Low"], ["Tomorrow", "Low"]] }],
  "Weather alerts": [Warning16Regular, { k: "t", v: "All clear", s: "No alerts for New York", d: [["Checked", "10:05"], ["Area", "New York"], ["Last alert", "Wind, Monday"]] }],
  "Palette": [Color16Regular, { k: "swatch" }],
  "Export progress": [ArrowExport16Regular, { k: "ring", p: 0.5, v: "50%", s: "Trailer cut", d: [["Left", "3 min"], ["Size", "212 MB"], ["Format", "H.264"]] }],
  "Render queue": [Layer20Regular, { k: "list", items: ["hero@2x.png", "dock.mp4", "og.png", "icons.zip"], r: ["Done", "64%", "Queued", "Queued"], v: "1 of 4", s: "rendering" }],
  "Font preview": [TextFont16Regular, { k: "font" }],
  "Reference image": [Image16Regular, { k: "img" }],
  "Ruler": [Ruler16Regular, { k: "ruler" }],
  "Pen pressure": [Pen16Regular, { k: "spark", v: "0.62", seed: 8, s: "Pressure", d: [["Tilt", "34°"], ["Curve", "Soft"], ["Pen", "On"]] }],
  "Screen recorder": [ScreenCut20Regular, { k: "rec", v: "00:42" }],
  "Contrast checker": [DarkTheme20Regular, { k: "contrast" }],
  "Git branch": [Branch16Regular, { k: "code", v: "main ↑2", s: "2 ahead of origin", more: ["main ↑2", "  2 commits to push", "  3 files changed", "feat/widgets", "fix/dock-overflow"] }],
  "Build status": [Wrench16Regular, { k: "status", v: "Passing", s: "main, 2 min ago", d: [["build", "1m 12s"], ["test", "2m 40s"], ["lint", "18s"], ["e2e", "4m 02s"]] }],
  "Pull requests": [BranchRequest16Regular, { k: "t", v: "3", s: "open", d: [["#482 Fix dock overflow", "Review"], ["#479 Widgets page", "Approved"], ["#477 Scene hotkeys", "Draft"]] }],
  "Terminal": [WindowConsole20Regular, { k: "code", v: "> npm run dev", more: ["> npm run dev", "  ready on :3000", "> git status", "  2 files changed", "> git commit -m \"dock\"", "> _"] }],
  "Port monitor": [PlugConnected16Regular, { k: "code", v: ":3000  open", s: "next dev", more: [":3000  next dev    open", ":5173  vite        open", ":5432  postgres    tcp", ":8080  api         closed"] }],
  "JSON formatter": [Braces16Regular, { k: "code", v: "{\"ok\":true}", s: "Valid, 3 keys", more: ["{", "  \"edge\": \"bottom\",", "  \"scene\": \"focus\",", "  \"widgets\": 4", "}"] }],
  "Colour codes": [NumberSymbol16Regular, { k: "code", v: "#8B7CF6", dot: "#8B7CF6", s: "rgb 139 124 246", hist: [["#1F7A6B", "Pine"], ["#F2B45A", "Amber"], ["#D8452F", "Brick"]] }],
  "Base64": [BracesVariable20Regular, { k: "code", v: "RmllbGQ=", s: "Field", hist: [["Tm90ZXM=", "Notes"], ["VGFncw==", "Tags"], ["U2VhcmNo", "Search"]] }],
  "UUID": [Fingerprint16Regular, { k: "code", v: "4f9a-1c2e", s: "Click to copy", hist: [["b27e-90d4", "2 min ago"], ["0c3f-5a1b", "10 min ago"], ["e81d-7f62", "1h ago"]] }],
  "Regex tester": [Code16Regular, { k: "code", v: "/^\\d+$/", s: "3 of 5 lines match", hist: [["2026", "Match"], ["14b", "No match"], ["42", "Match"]] }],
  "Break reminder": [DrinkCoffee16Regular, { k: "ring", p: 0.3, v: "12m", s: "until a break", d: [["Every", "50 min"], ["Length", "5 min"], ["Today", "3 taken"]] }],
  "Water": [Drop16Regular, { k: "cups", p: 4 }],
  "Stand up": [PersonWalking16Regular, { k: "t", v: "8 min", s: "until you stand", d: [["Every", "50 min"], ["Today", "6 of 8"], ["Sitting now", "42 min"]] }],
  "Breathing": [Circle16Regular, { k: "breath" }],
  "Eye rest": [Glasses16Regular, { k: "t", v: "20 s", s: "look 6 m away", d: [["Next", "in 14 min"], ["Today", "9 rests"], ["Rule", "20, 20, 20"]] }],
  "Steps": [Run16Regular, { k: "meter", p: 0.62, v: "6,240", s: "of 10,000 steps", d: [["Distance", "4.6 km"], ["Active", "52 min"], ["Week", "41,300"]] }],
  "Sleep": [Bed16Regular, { k: "t", v: "7h 20m", s: "last night", d: [["Asleep", "23:40"], ["Awake", "07:00"], ["Week average", "7h 02m"]] }],
  "Lights": [Lightbulb16Regular, { k: "toggle", v: "Desk lamp", on: true, s: "80%, warm", opts: [["Ceiling", false], ["Shelf strip", true], ["Hall", false]] }],
  "Thermostat": [TemperatureDegreeFahrenheit16Regular, { k: "dial", v: "70°" }],
  "Doorbell": [DoorArrowRight16Regular, { k: "t", v: "Front door", s: "No visitors today", d: [["Last ring", "Wed 14:12"], ["Camera", "Online"]] }],
  "Room temperature": [Home16Regular, { k: "t", v: "71°", s: "Living room", d: [["Bedroom", "68°"], ["Office", "70°"], ["Humidity", "44%"]] }],
  "Plugs": [PlugDisconnected16Regular, { k: "toggle", v: "Heater", on: false, s: "Off since 08:10", opts: [["Kettle", false], ["Monitor", true], ["Fan", false]] }],
  "Scenes at home": [HomeHeart16Regular, { k: "tiles", home: true }],
  "Exchange rates": [BuildingBank16Regular, { k: "t", v: "1.07", s: "EUR to USD", mono: true, d: [["GBP to USD", "1.27"], ["USD to JPY", "151.4"], ["EUR to GBP", "0.84"]] }],
  "Budget": [Wallet16Regular, { k: "meter", p: 0.4, v: "$420 left", s: "of $700 this month", d: [["Spent", "$280"], ["Per day", "$15"], ["Days left", "27"]] }],
  "Subscriptions": [Receipt16Regular, { k: "list", items: ["Music", "Video", "News", "Cloud storage"], r: ["$10", "$12", "$5", "$3"], v: "$30", s: "a month, 4 subscriptions" }],
  "Bills due": [ReceiptMoney16Regular, { k: "t", v: "2", s: "due this week", d: [["Electric", "$64, Fri"], ["Phone", "$25, Sun"], ["Internet", "$40, 14 Dec"]] }],
  "Savings goal": [Savings16Regular, { k: "ring", p: 0.6, v: "60%", s: "New desk", d: [["Saved", "$360"], ["Goal", "$600"], ["By", "March"]] }],
  "Flight": [Airplane16Regular, { k: "flight" }],
  "Commute": [VehicleSubway16Regular, { k: "t", v: "24 min", s: "to work, on time", d: [["Leave by", "08:36"], ["Arrive", "09:00"], ["Route", "Line 6"]] }],
  "Time zones": [Globe16Regular, { k: "zones", rows: [["Paris", "Europe/Paris"], ["Dubai", "Asia/Dubai"], ["Sydney", "Australia/Sydney"], ["Mexico City", "America/Mexico_City"]] }],
  "Packing list": [Luggage16Regular, { k: "list", items: ["Charger", "Passport", "Socks", "Adapter", "Headphones"], check: true, v: "4 to pack", s: "for Lisbon, Friday" }],
  "Trip countdown": [AirplaneTakeOff16Regular, { k: "t", v: "13", s: "days to Lisbon", d: [["Flight", "Fri 19:40"], ["Hotel", "Booked"], ["Packing", "1 of 5"]] }],
  "Transit": [VehicleBus16Regular, { k: "t", v: "4 min", s: "M15 to South Ferry", d: [["Next", "16 min"], ["Then", "28 min"], ["Stop", "1 Av and E 14 St"]] }],
  "Headlines": [News16Regular, { k: "lines", items: HEADLINES }],
  "RSS feed": [Rss16Regular, { k: "lines", items: FEED }],
  "Read later": [Bookmark16Regular, { k: "files", items: [["Quiet desks", "8 min read"], ["On glass", "5 min read"], ["Defaults", "12 min read"], ["Slow apps", "6 min read"]] }],
  "Quote of the day": [TextQuote16Regular, { k: "quote" }],
  "Word of the day": [BookOpen16Regular, { k: "t", v: "Lumen", s: "noun, a unit of light", d: [["Say it", "LOO-men"], ["From", "Latin, light"], ["Plural", "lumens"]] }],
  "On this day": [CalendarEmpty16Regular, { k: "t", v: "3 Dec", s: "in history", d: [["1992", "First text message"], ["1967", "First heart transplant"]] }],
  "Notifications": [AlertBadge16Regular, { k: "t", v: "3", s: "new", d: [["Slack", "2"], ["Calendar", "1"], ["Mail", "0"]] }],
  "Sports scores": [SportSoccer16Regular, { k: "tool", id: "sports" }],
};

function Body({ m, z }: { m: Mini; z: Z }): ReactNode {
  switch (m.k) {
    case "clock":
      return <LiveClock z={z} />;
    case "face":
      return <LiveFace z={z} />;
    case "date":
      return <LiveDate z={z} />;
    case "week":
      return <WeekNo z={z} />;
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
    case "moon":
      return <Moon z={z} />;
    case "radar":
      return <Radar z={z} />;
    case "t":
      return <Reading v={m.v} s={m.s} mono={m.mono} d={m.d} z={z} />;
    case "ring":
      return <RingKind p={m.p} v={m.v} s={m.s} d={m.d} z={z} />;
    case "meter":
      return <MeterKind p={m.p} v={m.v} s={m.s} d={m.d} z={z} />;
    case "scale":
      return <ScaleKind p={m.p} v={m.v} s={m.s} d={m.d} z={z} />;
    case "toggle":
      return <ToggleKind v={m.v} on={m.on} s={m.s} opts={m.opts} z={z} />;
    case "list":
      return <ListKind items={m.items} check={m.check} r={m.r} v={m.v} s={m.s} z={z} />;
    case "files":
      return <FilesKind items={m.items} z={z} />;
    case "spark":
      return <SparkKind v={m.v} s={m.s} seed={m.seed} cores={m.cores} d={m.d} z={z} />;
    case "updown":
      return <UpDown v={m.v} s={m.s} z={z} />;
    case "conv":
      return <ConvKind v={m.v} s={m.s} a={m.a} b={m.b} d={m.d} z={z} />;
    case "note":
      return <NoteKind v={m.v} more={m.more} z={z} />;
    case "code":
      return <CodeKind v={m.v} dot={m.dot} s={m.s} more={m.more} hist={m.hist} z={z} />;
    case "rec":
      return <RecKind v={m.v} s={m.s} z={z} />;
    case "status":
      return <StatusKind v={m.v} s={m.s} d={m.d} z={z} />;
    case "cups":
      return <CupsKind p={m.p} z={z} />;
    case "dial":
      return <DialKind v={m.v} z={z} />;
    case "lines":
      return <StoriesKind items={m.items} z={z} />;
    case "quote":
      return <QuoteKind z={z} />;
    case "tiles":
      return <Tiles z={z} home={m.home} />;
    case "calc":
      return <Calc z={z} />;
    case "picker":
      return <Picker z={z} />;
    case "swatch":
      return <Swatches z={z} />;
    case "font":
      return <FontKind z={z} />;
    case "img":
      return <ImgKind z={z} />;
    case "ruler":
      return <Ruler z={z} />;
    case "contrast":
      return <Contrast z={z} />;
    case "breath":
      return <Breathing z={z} />;
    case "flight":
      return <Flight z={z} />;
    case "tool":
      return <Tool id={m.id} z={z} />;
    case "fig":
      return null;
  }
}

/** The widget's own icon, for the preview's title row (the Figma face's icon where it sets one). */
export function MiniIcon({ name, className, z }: { name: string; className?: string; z?: Z }) {
  if (hasFace(name)) return <FrameIcon name={name} className={className} />;
  const own = figIcon(name, z);
  if (typeof own === "string") return <BrandLogo brand={own} className={className} />;
  const Icon = own ?? SPEC[name]?.[0];
  // The icon is a module-level component looked up by name, not one made during render.
  // eslint-disable-next-line react-hooks/static-components
  return Icon ? <Icon className={className} aria-hidden /> : null;
}

/**
 * The preview contents for one catalogue widget at a size. The wrapper maps
 * the preview's ink to the page's (or to --wq-ink where a wall sets it) and
 * fills the body box the tile gives it.
 */
export function MiniBody({ name, z }: { name: string; z: MiniSize }) {
  const accent = useAAAccent();
  const spec = SPEC[name];
  if (!spec) return null;
  const size = zOf(z);
  const fig = figFor(name, size);
  if (fig)
    return (
      <div className="wq-mini fg-body flex h-full w-full min-w-0 flex-col" data-z={size} style={accent}>
        {fig.body(size)}
      </div>
    );
  return (
    <div className={`wq-mini flex w-full min-w-0 flex-col ${size === "l" ? "h-full" : "justify-center"}`} data-z={size} style={accent}>
      <Body m={spec[1]} z={size} />
    </div>
  );
}

/** Every catalogue name must have a preview. */
export function hasMini(name: string) {
  return name in SPEC || hasFace(name);
}
