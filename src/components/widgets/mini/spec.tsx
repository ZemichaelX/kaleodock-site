"use client";

/**
 * The catalogue preview table: every catalogue name, its title-row icon (a
 * Fluent glyph, or the service's logo), and what its preview draws. Sample
 * numbers are made up and look it; live ones read the visitor's clock and
 * the New York weather. Round 16: widgets drawn on the WidgetFrame
 * (frame/faces) leave this table once migrated; hasMini counts them too.
 */

import {
  type FluentIcon,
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
  AlertOff16Regular,
  ArrowDownload16Regular,
  ArrowSwap16Regular,
  ArrowSync16Regular,
  BatteryCheckmark20Regular,
  Bluetooth16Regular,
  BrightnessHigh16Regular,
  Calculator16Regular,
  CalendarAgenda16Regular,
  CalendarArrowRight16Regular,
  CalendarClock16Regular,
  CalendarMonth16Regular,
  CalendarRtl16Regular,
  CalendarSparkle16Regular,
  CalendarStar16Regular,
  CheckmarkCircle16Regular,
  ClipboardClock20Regular,
  CloudSync16Regular,
  CurrencyDollarEuro16Regular,
  DataArea20Regular,
  DataLine16Regular,
  Delete16Regular,
  DesktopPulse16Regular,
  DeviceEq16Regular,
  DocumentMultiple16Regular,
  DocumentText16Regular,
  ErrorCircle16Regular,
  Eye16Regular,
  Eyedropper16Regular,
  Flag16Regular,
  Fps12020Regular,
  Fps3016Regular,
  Gauge16Regular,
  Gift16Regular,
  Headphones16Regular,
  HeadphonesSoundWave16Regular,
  History16Regular,
  Hourglass16Regular,
  Library16Regular,
  LightbulbFilament16Regular,
  Mic16Regular,
  Note16Regular,
  NoteEdit20Regular,
  People16Regular,
  Pin16Regular,
  Play16Regular,
  Pulse20Regular,
  Ram16Regular,
  Record16Regular,
  RecordStop16Regular,
  Rocket16Regular,
  Router20Regular,
  Screenshot16Regular,
  Search16Regular,
  Server16Regular,
  ShiftsActivity16Regular,
  Sleep20Regular,
  SlideMicrophone20Regular,
  SlideMultiple16Regular,
  Speaker216Regular,
  Storage16Regular,
  TaskListSquareLtr16Regular,
  Temperature16Regular,
  TemperatureDegreeCelsius16Regular,
  TextBulletListSquare16Regular,
  TextWordCount20Regular,
  Timer16Regular,
  Timer220Regular,
  Trophy16Regular,
  VideoPersonCall16Regular,
  Wifi120Regular,
  WifiWarning20Regular,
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
  SparkKind,
  StatusKind,
  StoriesKind,
  ToggleKind,
  UpDown,
  WaveKind,
  type Detail,
  type Story,
} from "./kinds";
import { Month, Zones } from "./live";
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
  Picker,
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
  | { k: "lyrics" | "eq" | "player" | "month" | "sticky" | "habit" | "apps" | "calc" | "search" | "avatars" | "shot" | "live" | "chat" | "scenes" | "picker" | "swatch" | "font" | "img" | "ruler" | "contrast" | "breath" | "flight" | "quote" | "tiles" | "agenda"; seed?: number; focus?: boolean; home?: boolean }
  | { k: "t"; v: string; s?: string; mono?: boolean; d?: Detail }
  | { k: "ring"; p: number; v: string; s?: string; d?: Detail }
  | { k: "meter"; p: number; v: string; s?: string; d?: Detail }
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

export const SPEC: Record<string, [TitleIcon, Mini]> = {
  // Builders: sample numbers, real service logos.
  // Grok Build was Cursor (renamed 30 Nov 2026) and keeps the Cursor logo.
  // Added 7 Dec outside Builders, all coming soon.
  "Photo frame": [ImageMultiple16Regular, { k: "fig" }],
  Downloads: [ArrowDownload16Regular, { k: "fig" }],
  Emoji: [Emoji16Regular, { k: "fig" }],
  "QR code": [QrCode20Regular, { k: "fig" }],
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
  "Up next": [TextBulletListSquare16Regular, { k: "list", items: ["Overpass", "Rain on Tin", "Afterburn", "Glass Harbour", "Slow Signal", "Night Bus"], r: ["3:41", "2:58", "4:12", "3:20", "5:02", "3:33"] }],
  "Lyrics": [SlideMicrophone20Regular, { k: "lyrics" }],
  "Volume": [Speaker216Regular, { k: "meter", p: 0.6, v: "60", s: "Speakers", d: [["Browser", "80"], ["Music", "60"], ["Calls", "100"]] }],
  "Audio output": [HeadphonesSoundWave16Regular, { k: "t", v: "Headset", s: "Playing to", d: [["Speakers", "Realtek"], ["Monitor", "HDMI"], ["Earbuds", "Bluetooth"]] }],
  "Equaliser": [DeviceEq16Regular, { k: "eq" }],
  "Recently played": [History16Regular, { k: "list", items: ["Low Tide Study", "Paper Lanterns", "Overpass", "Afterburn", "Glass Harbour"], r: ["Now", "1h", "2h", "Yesterday", "Mon"] }],
  "Waveform": [Pulse20Regular, { k: "bars", seed: 2, v: "Overpass", s: "Night Bus Club", d: [["Peak", "−3 dB"], ["Loudness", "−14 LUFS"], ["Length", "3:41"]] }],
  "Sleep timer": [Sleep20Regular, { k: "ring", p: 0.4, v: "20m", s: "then pause", d: [["Set", "30 min"], ["Ends", "23:40"], ["Fade", "On"]] }],
  "Mini player": [Play16Regular, { k: "player" }],
  "Next event": [CalendarArrowRight16Regular, { k: "event", v: "Standup", s: "Video call", when: "09:30, in 20 min", d: [["Design review", "11:00"], ["Lunch with Sami", "13:00"], ["Seminar", "15:00"]] }],
  "Month": [CalendarMonth16Regular, { k: "month" }],
  "Week agenda": [CalendarAgenda16Regular, { k: "agenda" }],
  "Join meeting": [VideoPersonCall16Regular, { k: "button", v: "Join", s: "Design review", when: "11:00, in 6 min", d: [["Room", "Video call"], ["Organiser", "Jo"]] }],
  "Birthdays": [Gift16Regular, { k: "t", v: "Sami", s: "Friday, turns 30", d: [["Jo", "12 Dec"], ["Mika", "3 Jan"], ["Dad", "19 Jan"]] }],
  "Holidays": [Flag16Regular, { k: "t", v: "25 Dec", s: "Christmas Day", d: [["New Year's Day", "1 Jan"], ["MLK Day", "18 Jan"], ["Presidents' Day", "15 Feb"]] }],
  "Time until": [CalendarClock16Regular, { k: "t", v: "3h 12m", s: "until 18:00", d: [["Target", "18:00, end of work"], ["Since 09:00", "5h 48m"]] }],
  "Countdown to event": [CalendarSparkle16Regular, { k: "tool", id: "event" }],
  "Focus blocks": [CalendarStar16Regular, { k: "agenda", focus: true }],
  "GPU": [Gauge16Regular, { k: "spark", v: "33%", seed: 4, s: "Load", d: [["VRAM", "3.1 GB"], ["Temp", "54°C"], ["Clock", "1.8 GHz"]] }],
  "Memory": [Ram16Regular, { k: "meter", p: 0.52, v: "8.3 GB", s: "of 16 GB in use", d: [["Browser", "3.2 GB"], ["Editor", "1.4 GB"], ["System", "2.1 GB"]] }],
  "Temperatures": [Temperature16Regular, { k: "t", v: "52°C", s: "CPU", d: [["GPU", "48°C"], ["SSD", "41°C"], ["Board", "38°C"]] }],
  "Fan speed": [ArrowSync16Regular, { k: "t", v: "1,240", s: "rpm, CPU fan", d: [["Case fan", "880 rpm"], ["GPU fan", "Idle"], ["Mode", "Quiet"]] }],
  "Wi-Fi": [Wifi120Regular, { k: "toggle", v: "Home", on: true, s: "Connected", opts: [["Home 5G", "Connected"], ["Office", "Saved"], ["Cafe Lumen", "Open"]] }],
  "Bluetooth": [Bluetooth16Regular, { k: "toggle", v: "2 devices", on: true, s: "Connected", opts: [["Earbuds", "Connected"], ["Keyboard", "Connected"], ["Controller", "Not connected"]] }],
  "Brightness": [BrightnessHigh16Regular, { k: "meter", p: 0.7, v: "70%", s: "Built-in display", d: [["Auto", "Off"], ["Night light", "21:00"], ["Monitor 2", "55%"]] }],
  "Night light": [LightbulbFilament16Regular, { k: "toggle", v: "Night light", on: false, s: "From 21:00", opts: [["Strength", "40%"], ["Schedule", "21:00 to 07:00"], ["Turn on now", false]] }],
  "Recycle Bin": [Delete16Regular, { k: "t", v: "14", s: "items, 2.3 GB", d: [["Oldest", "12 days"], ["Largest", "trip.mov, 1.8 GB"], ["Empties", "After 30 days"]] }],
  "Uptime": [Server16Regular, { k: "t", v: "3d 4h", s: "since restart", d: [["Last restart", "Sun 06:12"], ["Sleeps", "5"], ["Updates waiting", "None"]] }],
  "Windows updates": [CloudSync16Regular, { k: "t", v: "None", s: "updates waiting", d: [["Last update", "26 Nov"], ["Restart needed", "No"], ["Next check", "Tomorrow"]] }],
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
};

function Body({ m, z }: { m: Mini; z: Z }): ReactNode {
  switch (m.k) {
    case "month":
      return <Month z={z} />;
    case "zones":
      return <Zones rows={m.rows} z={z} />;
    case "t":
      return <Reading v={m.v} s={m.s} mono={m.mono} d={m.d} z={z} />;
    case "ring":
      return <RingKind p={m.p} v={m.v} s={m.s} d={m.d} z={z} />;
    case "meter":
      return <MeterKind p={m.p} v={m.v} s={m.s} d={m.d} z={z} />;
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
