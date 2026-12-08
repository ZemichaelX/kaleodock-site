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
  Board16Regular,
  Camera16Regular,
  DataBarVertical16Regular,
  Emoji16Regular,
  Flash16Regular,
  HardDrive20Regular,
  ImageMultiple16Regular,
  LocalLanguage16Regular,
  Mail16Regular,
  PhoneLaptop20Regular,
  QrCode20Regular,
  Sparkle16Regular,
  Water16Regular,
  AirplaneTakeOff16Regular,
  AlertBadge16Regular,
  AlertOff16Regular,
  AlertOn16Regular,
  ArrowDownload16Regular,
  ArrowExport16Regular,
  ArrowSwap16Regular,
  ArrowSync16Regular,
  ArrowTrending16Regular,
  Battery720Regular,
  BatteryCheckmark20Regular,
  Bed16Regular,
  Bluetooth16Regular,
  Bookmark16Regular,
  BookOpen16Regular,
  Braces16Regular,
  BracesVariable20Regular,
  Branch16Regular,
  BranchRequest16Regular,
  BrightnessHigh16Regular,
  BuildingBank16Regular,
  BuildingMultiple16Regular,
  Calculator16Regular,
  Calendar3Day16Regular,
  CalendarAgenda16Regular,
  CalendarArrowRight16Regular,
  CalendarClock16Regular,
  CalendarDate20Regular,
  CalendarEmpty16Regular,
  CalendarMonth16Regular,
  CalendarRtl16Regular,
  CalendarSparkle16Regular,
  CalendarStar16Regular,
  CalendarToday16Regular,
  CalendarWeekNumbers20Regular,
  ChartMultiple16Regular,
  CheckmarkCircle16Regular,
  Circle16Regular,
  ClipboardClock20Regular,
  Clock16Regular,
  ClockAlarm16Regular,
  CloudSync16Regular,
  Clover16Regular,
  Code16Regular,
  CoinMultiple16Regular,
  Color16Regular,
  CurrencyDollarEuro16Regular,
  DarkTheme20Regular,
  DataArea20Regular,
  DataLine16Regular,
  Delete16Regular,
  DesktopPulse16Regular,
  DeveloperBoard16Regular,
  DeviceEq16Regular,
  DocumentMultiple16Regular,
  DocumentText16Regular,
  DoorArrowRight16Regular,
  DrinkCoffee16Regular,
  Drop16Regular,
  ErrorCircle16Regular,
  Eye16Regular,
  Eyedropper16Regular,
  Fingerprint16Regular,
  Flag16Regular,
  Fps12020Regular,
  Fps3016Regular,
  Gauge16Regular,
  Gift16Regular,
  Glasses16Regular,
  Globe16Regular,
  GlobeClock16Regular,
  Headphones16Regular,
  HeadphonesSoundWave16Regular,
  HeartPulse20Regular,
  History16Regular,
  Home16Regular,
  HomeHeart16Regular,
  Hourglass16Regular,
  Image16Regular,
  Layer20Regular,
  LeafTwo16Regular,
  Library16Regular,
  Lightbulb16Regular,
  LightbulbFilament16Regular,
  Luggage16Regular,
  Mic16Regular,
  Money16Regular,
  News16Regular,
  Note16Regular,
  NoteEdit20Regular,
  NumberSymbol16Regular,
  Pen16Regular,
  People16Regular,
  PersonWalking16Regular,
  Pin16Regular,
  Play16Regular,
  PlugConnected16Regular,
  PlugDisconnected16Regular,
  Pulse20Regular,
  Ram16Regular,
  Receipt16Regular,
  ReceiptMoney16Regular,
  Record16Regular,
  RecordStop16Regular,
  Rocket16Regular,
  Router20Regular,
  Rss16Regular,
  Ruler16Regular,
  Run16Regular,
  Savings16Regular,
  ScreenCut20Regular,
  Screenshot16Regular,
  Search16Regular,
  Server16Regular,
  ShiftsActivity16Regular,
  Sleep20Regular,
  SlideMicrophone20Regular,
  SlideMultiple16Regular,
  Speaker216Regular,
  SportSoccer16Regular,
  Storage16Regular,
  TargetArrow16Regular,
  TaskListSquareLtr16Regular,
  Temperature16Regular,
  TemperatureDegreeCelsius16Regular,
  TemperatureDegreeFahrenheit16Regular,
  TextBulletListSquare16Regular,
  TextFont16Regular,
  TextQuote16Regular,
  TextWordCount20Regular,
  TicketDiagonal16Regular,
  TimePicker20Regular,
  Timer16Regular,
  Timer220Regular,
  Trophy16Regular,
  VehicleBus16Regular,
  VehicleSubway16Regular,
  VideoPersonCall16Regular,
  Wallet16Regular,
  Warning16Regular,
  WeatherCloudy20Regular,
  WeatherMoon16Regular,
  WeatherPartlyCloudyDay16Regular,
  WeatherRain20Regular,
  WeatherSqualls20Regular,
  WeatherSunny16Regular,
  WeatherSunnyLow20Regular,
  Wifi120Regular,
  WifiWarning20Regular,
  WindowConsole20Regular,
  WindowDevTools16Regular,
  Wrench16Regular,
  XboxController16Regular,
} from "@fluentui/react-icons";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/sections/catalog/BrandLogo";
import { useAAAccent } from "@/components/widgets/ui";
import type { Brand } from "@/lib/widgetCatalog";
import { FrameIcon, hasFace } from "@/components/widgets/frame/FrameFace";
import { figFor, figIcon } from "./fig15";
import {
  BatteryKind,
  ButtonKind,
  CodeKind,
  ConvKind,
  CupsKind,
  DialKind,
  EventKind,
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
  WaveKind,
  type Detail,
  type Story,
} from "./kinds";
import { LiveClock, LiveDate, LiveFace, Month, Sun, Today, WeatherDays, WeatherHours, WeatherNow, WeekNo, Wind, Zones } from "./live";
import { zOf, type MiniSize, type Z } from "./parts";
import {
  Agenda,
  Apps,
  Breathing,
  Calc,
  ChatKind,
  Contrast,
  Eq,
  Flight,
  FontKind,
  Friends,
  Habit,
  ImgKind,
  LiveTimer,
  Lyrics,
  MiniPlayer,
  Moon,
  NowPlaying,
  Picker,
  Radar,
  Ruler,
  SceneSwitch,
  SearchKind,
  Shot,
  Sticky,
  Swatches,
  Tiles,
} from "./rich";
import { Tool, type ToolId } from "./tool";

type Mini =
  | { k: "clock" | "face" | "date" | "week" | "moon" | "sun" | "wnow" | "whours" | "wdays" | "radar" | "wind" | "np" | "lyrics" | "eq" | "player" | "month" | "sticky" | "habit" | "apps" | "calc" | "search" | "avatars" | "shot" | "live" | "chat" | "scenes" | "picker" | "swatch" | "font" | "img" | "ruler" | "contrast" | "breath" | "flight" | "quote" | "tiles" | "agenda" | "today"; seed?: number; focus?: boolean; home?: boolean }
  | { k: "t"; v: string; s?: string; mono?: boolean; d?: Detail }
  | { k: "ring"; p: number; v: string; s?: string; d?: Detail }
  | { k: "meter" | "scale"; p: number; v: string; s?: string; d?: Detail }
  | { k: "toggle"; v: string; on: boolean; s?: string; opts?: [string, boolean | string][] }
  | { k: "list"; items: string[]; check?: boolean; r?: string[]; v?: string; s?: string }
  | { k: "files"; items: [string, string][] }
  | { k: "spark"; v: string; seed: number; s?: string; cores?: boolean; d?: Detail }
  | { k: "bars"; seed: number; v: string; s?: string; d?: Detail }
  | { k: "battery"; p: number; s?: string; d?: Detail }
  | { k: "updown"; v: string; s: string }
  | { k: "conv"; v: string; s: string; a?: string; b?: string; d?: Detail }
  | { k: "event" | "button"; v: string; s: string; when?: string; d?: Detail }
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
  "Top apps": [DataBarVertical16Regular, { k: "fig" }],
  "Quick settings": [Wifi120Regular, { k: "fig" }],
  Microphone: [Mic16Regular, { k: "fig" }],
  "Device batteries": [PhoneLaptop20Regular, { k: "fig" }],
  "Disk activity": [HardDrive20Regular, { k: "fig" }],
  "Power mode": [Flash16Regular, { k: "fig" }],
  "Keyboard layout": [LocalLanguage16Regular, { k: "fig" }],
  "Camera and mic": [Camera16Regular, { k: "fig" }],
  "Unread mail": [Mail16Regular, { k: "fig" }],
  "Window layouts": [Board16Regular, { k: "fig" }],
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
  "Now playing": [logo("Spotify"), { k: "np" }],
  "Up next": [TextBulletListSquare16Regular, { k: "list", items: ["Overpass", "Rain on Tin", "Afterburn", "Glass Harbour", "Slow Signal", "Night Bus"], r: ["3:41", "2:58", "4:12", "3:20", "5:02", "3:33"] }],
  "Lyrics": [SlideMicrophone20Regular, { k: "lyrics" }],
  "Volume": [Speaker216Regular, { k: "meter", p: 0.6, v: "60", s: "Speakers", d: [["Browser", "80"], ["Music", "60"], ["Calls", "100"]] }],
  "Audio output": [HeadphonesSoundWave16Regular, { k: "t", v: "Headset", s: "Playing to", d: [["Speakers", "Realtek"], ["Monitor", "HDMI"], ["Earbuds", "Bluetooth"]] }],
  "Equaliser": [DeviceEq16Regular, { k: "eq" }],
  "Recently played": [History16Regular, { k: "list", items: ["Low Tide Study", "Paper Lanterns", "Overpass", "Afterburn", "Glass Harbour"], r: ["Now", "1h", "2h", "Yesterday", "Mon"] }],
  "Waveform": [Pulse20Regular, { k: "bars", seed: 2, v: "Overpass", s: "Night Bus Club", d: [["Peak", "−3 dB"], ["Loudness", "−14 LUFS"], ["Length", "3:41"]] }],
  "Sleep timer": [Sleep20Regular, { k: "ring", p: 0.4, v: "20m", s: "then pause", d: [["Set", "30 min"], ["Ends", "23:40"], ["Fade", "On"]] }],
  "Mini player": [Play16Regular, { k: "player" }],
  "Calendar - Today": [CalendarToday16Regular, { k: "today" }],
  "Next event": [CalendarArrowRight16Regular, { k: "event", v: "Standup", s: "Video call", when: "09:30, in 20 min", d: [["Design review", "11:00"], ["Lunch with Sami", "13:00"], ["Seminar", "15:00"]] }],
  "Month": [CalendarMonth16Regular, { k: "month" }],
  "Week agenda": [CalendarAgenda16Regular, { k: "agenda" }],
  "Join meeting": [VideoPersonCall16Regular, { k: "button", v: "Join", s: "Design review", when: "11:00, in 6 min", d: [["Room", "Video call"], ["Organiser", "Jo"]] }],
  "Birthdays": [Gift16Regular, { k: "t", v: "Sami", s: "Friday, turns 30", d: [["Jo", "12 Dec"], ["Mika", "3 Jan"], ["Dad", "19 Jan"]] }],
  "Holidays": [Flag16Regular, { k: "t", v: "25 Dec", s: "Christmas Day", d: [["New Year's Day", "1 Jan"], ["MLK Day", "18 Jan"], ["Presidents' Day", "15 Feb"]] }],
  "Time until": [CalendarClock16Regular, { k: "t", v: "3h 12m", s: "until 18:00", d: [["Target", "18:00, end of work"], ["Since 09:00", "5h 48m"]] }],
  "Countdown to event": [CalendarSparkle16Regular, { k: "tool", id: "event" }],
  "Focus blocks": [CalendarStar16Regular, { k: "agenda", focus: true }],
  "CPU": [DeveloperBoard16Regular, { k: "spark", v: "24%", seed: 1, s: "8 cores, 3.6 GHz", cores: true }],
  "GPU": [Gauge16Regular, { k: "spark", v: "33%", seed: 4, s: "Load", d: [["VRAM", "3.1 GB"], ["Temp", "54°C"], ["Clock", "1.8 GHz"]] }],
  "Memory": [Ram16Regular, { k: "meter", p: 0.52, v: "8.3 GB", s: "of 16 GB in use", d: [["Browser", "3.2 GB"], ["Editor", "1.4 GB"], ["System", "2.1 GB"]] }],
  "Battery": [Battery720Regular, { k: "battery", p: 0.82, s: "4h 10m left", d: [["Mode", "Balanced"], ["Health", "92%"], ["Plugged in", "No"]] }],
  "Temperatures": [Temperature16Regular, { k: "t", v: "52°C", s: "CPU", d: [["GPU", "48°C"], ["SSD", "41°C"], ["Board", "38°C"]] }],
  "Fan speed": [ArrowSync16Regular, { k: "t", v: "1,240", s: "rpm, CPU fan", d: [["Case fan", "880 rpm"], ["GPU fan", "Idle"], ["Mode", "Quiet"]] }],
  "Wi-Fi": [Wifi120Regular, { k: "toggle", v: "Home", on: true, s: "Connected", opts: [["Home 5G", "Connected"], ["Office", "Saved"], ["Cafe Lumen", "Open"]] }],
  "Bluetooth": [Bluetooth16Regular, { k: "toggle", v: "2 devices", on: true, s: "Connected", opts: [["Earbuds", "Connected"], ["Keyboard", "Connected"], ["Controller", "Not connected"]] }],
  "Brightness": [BrightnessHigh16Regular, { k: "meter", p: 0.7, v: "70%", s: "Built-in display", d: [["Auto", "Off"], ["Night light", "21:00"], ["Monitor 2", "55%"]] }],
  "Night light": [LightbulbFilament16Regular, { k: "toggle", v: "Night light", on: false, s: "From 21:00", opts: [["Strength", "40%"], ["Schedule", "21:00 to 07:00"], ["Turn on now", false]] }],
  "Recycle Bin": [Delete16Regular, { k: "t", v: "14", s: "items, 2.3 GB", d: [["Oldest", "12 days"], ["Largest", "trip.mov, 1.8 GB"], ["Empties", "After 30 days"]] }],
  "Uptime": [Server16Regular, { k: "t", v: "3d 4h", s: "since restart", d: [["Last restart", "Sun 06:12"], ["Sleeps", "5"], ["Updates waiting", "None"]] }],
  "Windows updates": [CloudSync16Regular, { k: "t", v: "None", s: "updates waiting", d: [["Last update", "26 Nov"], ["Restart needed", "No"], ["Next check", "Tomorrow"]] }],
  "Focus timer": [TargetArrow16Regular, { k: "ring", p: 0.72, v: "18", s: "Round 2 of 4", d: [["Focus", "25 min"], ["Break", "5 min"], ["Today", "1h 15m"]] }],
  "Sticky note": [NoteEdit20Regular, { k: "sticky" }],
  "Pinned files": [Pin16Regular, { k: "files", items: [["Thesis.docx", "Edited today"], ["Budget.xlsx", "Edited Mon"], ["Slides.pptx", "Edited 2 Dec"], ["Contract.pdf", "Opened Sun"]] }],
  "Recent files": [DocumentMultiple16Regular, { k: "files", items: [["Notes.txt", "10 min ago"], ["Trip.zip", "1h ago"], ["Invoice.pdf", "Yesterday"], ["Draft.docx", "Mon"]] }],
  "Do Not Disturb": [AlertOff16Regular, { k: "toggle", v: "Do Not Disturb", on: true, s: "Until 18:00", opts: [["Allow alarms", true], ["Allow calls from favourites", true], ["Show badges", false]] }],
  "Habit tracker": [CheckmarkCircle16Regular, { k: "habit" }],
  "Word count goal": [TextWordCount20Regular, { k: "meter", p: 0.6, v: "1,200", s: "of 2,000 words today", d: [["Chapter", "4"], ["This week", "6,840"], ["Streak", "5 days"]] }],
  "Quick launcher": [Rocket16Regular, { k: "apps" }],
  "Currency converter": [CurrencyDollarEuro16Regular, { k: "conv", v: "$100", s: "€94", a: "US dollar", b: "Euro", d: [["£100", "$127"], ["¥10,000", "$66"], ["€50", "£42"]] }],
  "Search": [Search16Regular, { k: "search" }],
  "Snippets": [DocumentText16Regular, { k: "list", items: ["Best, Mara", "Thanks, talk soon", "Call me after 3", "My address", "Invoice note"], r: [";sig", ";ty", ";call", ";addr", ";inv"], v: "5", s: "snippets" }],
  "FPS counter": [Fps12020Regular, { k: "t", v: "146", s: "FPS", mono: true, d: [["Average", "139"], ["1% low", "117"], ["GPU", "88%"]] }],
  "1% lows": [Fps3016Regular, { k: "t", v: "117", s: "1% low FPS", mono: true, d: [["Average", "139"], ["0.1% low", "96"], ["Frame time", "7.2 ms"]] }],
  "GPU temperature": [TemperatureDegreeCelsius16Regular, { k: "t", v: "64°C", s: "GPU, under load", d: [["Hot spot", "76°C"], ["Fan", "1,620 rpm"], ["Power", "182 W"]] }],
  "Frame time graph": [DataLine16Regular, { k: "spark", v: "6.8 ms", seed: 7, s: "Average, last 60 s", d: [["Worst", "11.2 ms"], ["Spikes", "2"], ["FPS", "146"]] }],
  "Game library": [Library16Regular, { k: "tiles" }],
  "Friends online": [People16Regular, { k: "avatars" }],
  "Session timer": [Timer220Regular, { k: "t", v: "1:42", s: "this session", mono: true, d: [["Started", "19:20"], ["Today", "3h 05m"], ["Break", "in 18 min"]] }],
  "Latency": [WifiWarning20Regular, { k: "spark", v: "12 ms", seed: 9, s: "Ping", d: [["Jitter", "2 ms"], ["Loss", "0%"], ["Server", "Frankfurt"]] }],
  "Controller battery": [XboxController16Regular, { k: "battery", p: 0.6, s: "Wireless pad", d: [["Link", "Bluetooth"], ["Play time", "About 9h"], ["Charged", "Monday"]] }],
  "Download queue": [ArrowDownload16Regular, { k: "meter", p: 0.45, v: "2 of 3", s: "4.1 GB left, about 6 min", d: [["Speed", "92 Mb/s"], ["Next", "Tidewalk"], ["Done", "1"]] }],
  "Screenshot": [Screenshot16Regular, { k: "shot" }],
  "Clip recorder": [Record16Regular, { k: "rec", v: "Last 30s", s: "Saved on Alt F10" }],
  "Live timer": [logo("Twitch"), { k: "live" }],
  "Viewer count": [Eye16Regular, { k: "t", v: "1,295", s: "watching", d: [["Peak", "1,410"], ["Followers today", "+38"], ["Chatters", "212"]] }],
  "Chat": [logo("Twitch"), { k: "chat" }],
  "Bitrate": [DataArea20Regular, { k: "spark", v: "6,000", seed: 5, s: "kb/s, upload", d: [["Target", "6,000"], ["Dropped", "0.1%"], ["Encoder", "Hardware"]] }],
  "Dropped frames": [ErrorCircle16Regular, { k: "t", v: "0.1%", s: "12 of 9,840", d: [["Encoder", "Hardware"], ["Bitrate", "6,000 kb/s"], ["Network", "Stable"]] }],
  "Scene switcher": [SlideMultiple16Regular, { k: "scenes" }],
  "Mic level": [Mic16Regular, { k: "bars", seed: 6, v: "−12 dB", s: "Peak −4 dB", d: [["Input", "USB mic"], ["Noise filter", "On"], ["Gain", "+6 dB"]] }],
  "Stream schedule": [CalendarRtl16Regular, { k: "agenda", seed: 2 }],
  "Goal tracker": [Trophy16Regular, { k: "meter", p: 0.74, v: "74", s: "of 100 followers", d: [["Today", "+6"], ["Best day", "+18"], ["Days left", "27"]] }],
  "Recording": [RecordStop16Regular, { k: "rec", v: "00:14:08" }],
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
    case "bars":
      return <WaveKind seed={m.seed} v={m.v} s={m.s} d={m.d} z={z} />;
    case "battery":
      return <BatteryKind p={m.p} s={m.s} d={m.d} z={z} />;
    case "updown":
      return <UpDown v={m.v} s={m.s} z={z} />;
    case "conv":
      return <ConvKind v={m.v} s={m.s} a={m.a} b={m.b} d={m.d} z={z} />;
    case "event":
      return <EventKind v={m.v} s={m.s} when={m.when} d={m.d} z={z} />;
    case "button":
      return <ButtonKind v={m.v} s={m.s} when={m.when} d={m.d} z={z} />;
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
    case "np":
      return <NowPlaying z={z} />;
    case "player":
      return <MiniPlayer z={z} />;
    case "lyrics":
      return <Lyrics z={z} />;
    case "eq":
      return <Eq z={z} />;
    case "agenda":
      return <Agenda z={z} focus={m.focus} seed={m.seed} />;
    case "sticky":
      return <Sticky z={z} />;
    case "habit":
      return <Habit z={z} />;
    case "apps":
      return <Apps z={z} />;
    case "tiles":
      return <Tiles z={z} home={m.home} />;
    case "calc":
      return <Calc z={z} />;
    case "search":
      return <SearchKind z={z} />;
    case "avatars":
      return <Friends z={z} />;
    case "shot":
      return <Shot z={z} />;
    case "live":
      return <LiveTimer z={z} />;
    case "chat":
      return <ChatKind z={z} />;
    case "scenes":
      return <SceneSwitch z={z} />;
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
