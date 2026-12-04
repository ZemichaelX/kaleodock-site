/**
 * The widget catalogue shown on the site.
 *
 * NEEDS THE OWNER'S SIGN-OFF BEFORE LAUNCH: every entry with launch: true is
 * a promise that the widget ships at launch. Names are generic on purpose,
 * except where a widget talks to a named service (Builders, 2026-12-02;
 * Trading and Social, 2026-12-03): there the real names are the integration
 * labels, shown with their logos and "Not affiliated with these companies."
 * in small print.
 */

import type { WidgetId } from "./scenes";

/** Copy reads these; never write the numbers by hand. */
export const WIDGETS_AT_LAUNCH = 100;
export const WIDGETS_PLANNED = 200;
/** "100+ widgets at launch, 200+ on the way" */
export const WIDGET_COUNT_LINE = `${WIDGETS_AT_LAUNCH}+ widgets at launch, ${WIDGETS_PLANNED}+ on the way`;

export type WidgetCategory =
  | "Builders"
  | "Utilities"
  | "Time"
  | "Weather"
  | "Music"
  | "Calendar"
  | "System"
  | "Productivity"
  | "Gaming"
  | "Streaming"
  | "Creative"
  | "Code"
  | "Health"
  | "Home"
  | "Social"
  | "Money"
  | "Trading"
  | "Travel"
  | "News";

/**
 * The widget's footprint, as in the app's widget grid:
 * s = small (1 x 1), m = medium (2 x 1), w = wide (2 x 2).
 * Picked per widget by what it shows: a single reading is small, a row of
 * values or a short list is medium, a chart, a month or a player is wide.
 */
export type WidgetShape = "s" | "m" | "w";
export const SHAPE_LABEL: Record<WidgetShape, string> = { s: "Small", m: "Medium", w: "Wide" };
/** Grid cells each shape covers, for "about two rows" budgets. */
export const SHAPE_AREA: Record<WidgetShape, number> = { s: 1, m: 2, w: 4 };

export type CatalogWidget = {
  name: string;
  category: WidgetCategory;
  launch: boolean;
  shape: WidgetShape;
  /** The playground widget this is, for "Add to dock"; null for all but the six in IN_PLAYGROUND. */
  family: WidgetId | null;
  /** Featured at the top of its category, with a one-line note. */
  featured?: string;
  /**
   * The services it talks to, by their real names, shown with their logos.
   * Integration labels only: every place that shows them says NOT_AFFILIATED.
   */
  brands?: Brand[];
  /** The home page chip it sits under (from its category, see GROUP_OF). */
  group: WidgetGroup;
  /** One line on what it shows: the featured note, or its own line from LINES. */
  line: string;
  /** Search words beyond its name and category (from TAGS and CATEGORY_TAGS). */
  tags: string[];
  /** What it needs before it shows your numbers: a sign-in, or something running on your PC. Absent when it needs neither. */
  needs?: string;
  /** Where it can live in the app. Large (w) widgets are desktop only, except the six the playground puts in the dock. */
  lives: WidgetHome;
  /** A brand colour that makes it recognisable at a glance; everything else uses the Scene accent. */
  tint?: string;
  /** A shorter title for the small (1 x 1) card, where the full name would not fit. Titles never truncate. */
  short?: string;
};

export type WidgetHome = "dock" | "desktop" | "both";

/**
 * The home page's chips (2026-12-03, round 8). Every catalogue category sits
 * under one of them, so chip counts and filters come from the data. Code
 * joins Builders; Gaming joins System (frame rates, temperatures, the PC
 * under the game); Money, Home, Travel and News join Everyday.
 */
export type WidgetGroup = "Builders" | "Everyday" | "Media" | "System" | "Trading" | "Social";
export const WIDGET_GROUPS: WidgetGroup[] = ["Builders", "Everyday", "Media", "System", "Trading", "Social"];
export const GROUP_OF: Record<WidgetCategory, WidgetGroup> = {
  Builders: "Builders",
  Code: "Builders",
  Utilities: "Everyday",
  Time: "Everyday",
  Weather: "Everyday",
  Calendar: "Everyday",
  Productivity: "Everyday",
  Health: "Everyday",
  Home: "Everyday",
  Money: "Everyday",
  Travel: "Everyday",
  News: "Everyday",
  Music: "Media",
  Streaming: "Media",
  Creative: "Media",
  System: "System",
  Gaming: "System",
  Trading: "Trading",
  Social: "Social",
};

/** Services a widget integrates with. Logos live in public/logos/ (from svgl.app). */
export type Brand =
  | "Claude Code"
  | "Codex"
  | "Cursor"
  | "Grok"
  | "Anthropic"
  | "OpenAI"
  | "GitHub"
  | "Vercel"
  | "Netlify"
  | "Docker"
  | "Jira"
  | "Linear"
  | "Slack"
  | "Google Meet"
  | "Zoom"
  | "Microsoft Teams"
  | "Stripe"
  | "PostHog"
  | "Plausible"
  | "Product Hunt"
  | "Sentry"
  | "Bitcoin"
  | "Ethereum"
  | "Solana"
  | "MetaTrader 5"
  | "YouTube"
  | "X"
  | "Instagram"
  | "TikTok"
  | "Spotify";

/** The small print wherever brand names and logos appear. */
export const NOT_AFFILIATED = "Not affiliated with these companies.";

/** Widgets that name a service, and the services they name. */
const BRANDS: Record<string, Brand[]> = {
  "Claude Code usage": ["Claude Code"],
  "Codex usage": ["Codex"],
  "Cursor requests": ["Cursor"],
  "Grok Build": ["Grok"],
  "API spend": ["Anthropic", "OpenAI"],
  "GitHub PRs": ["GitHub"],
  "GitHub CI": ["GitHub"],
  "GitHub streak": ["GitHub"],
  "GitHub stars": ["GitHub"],
  "Vercel deploys": ["Vercel"],
  "Netlify deploys": ["Netlify"],
  "Docker containers": ["Docker"],
  "Now playing": ["Spotify"],
  "Jira tickets": ["Jira"],
  "Linear issues": ["Linear"],
  "Slack unread": ["Slack"],
  "Next meeting": ["Google Meet", "Zoom", "Microsoft Teams"],
  "Stripe revenue": ["Stripe"],
  "Live users": ["PostHog", "Plausible"],
  "Product Hunt rank": ["Product Hunt"],
  "Sentry errors": ["Sentry"],
  "Crypto price": ["Bitcoin"],
  "Crypto watchlist": ["Bitcoin", "Ethereum", "Solana"],
  "Price alert": ["Bitcoin"],
  "MT5 positions": ["MetaTrader 5"],
  "YouTube channel counter": ["YouTube"],
  "X followers": ["X"],
  "Instagram followers": ["Instagram"],
  "TikTok followers": ["TikTok"],
};

/**
 * Search words (round 8). Search matches the name, the category, the chip
 * group, the services named and these tags. Comma separated; a tag can be
 * two words ("pull requests").
 */
const CATEGORY_TAGS: Record<WidgetCategory, string> = {
  Builders: "dev, developer, founder, vibe coding",
  Utilities: "tool, tools, everyday",
  Time: "time, clock",
  Weather: "forecast, temperature, rain",
  Music: "music, audio, song",
  Calendar: "calendar, schedule, events, meetings",
  System: "pc, hardware, performance",
  Productivity: "work, focus",
  Gaming: "games, gaming, gamer",
  Streaming: "stream, live, creator",
  Creative: "design, art, creator",
  Code: "dev, developer, programming, coding",
  Health: "health, wellbeing",
  Home: "smart home",
  Social: "followers, social media, creator",
  Money: "money, finance",
  Trading: "markets, finance, prices, trading",
  Travel: "travel, trip",
  News: "news, reading",
};

const TAGS: Record<string, string> = {
  "Claude Code usage": "ai, tokens, limits, usage",
  "Codex usage": "ai, limits, usage",
  "Cursor requests": "ai, usage",
  "Grok Build": "ai",
  "API spend": "ai, cost, billing",
  "GitHub streak": "github, contributions, commits",
  "GitHub PRs": "github, pull requests, review",
  "GitHub CI": "github, actions, build, tests",
  "GitHub stars": "github, repo",
  "Vercel deploys": "deploy, hosting",
  "Netlify deploys": "deploy, hosting",
  "Docker containers": "containers",
  "Dev servers": "localhost, ports, server",
  "Jira tickets": "tickets, issues",
  "Linear issues": "tickets, issues",
  "Slack unread": "chat, messages",
  "Next meeting": "meeting, call, video call",
  "Stripe revenue": "revenue, sales, payments",
  "Live users": "analytics, visitors",
  "Product Hunt rank": "launch",
  "Sentry errors": "errors, monitoring",
  "Uptime status": "monitoring, status, website",
  "Clipboard history": "copy, paste",
  "Screen time": "usage, apps, privacy",
  "Keep awake": "sleep, caffeine",
  Timer: "countdown, kitchen timer",
  Stopwatch: "lap",
  "To-dos": "tasks, todo, checklist",
  "Quick note": "notes, text",
  Calculator: "maths, math, sums",
  "Unit converter": "convert, units",
  "Colour picker": "color, eyedropper, hex",
  "Network speed": "internet, download, upload, wifi",
  "Disk space": "storage, drive, ssd",
  "Battery health": "battery, laptop",
  "Headphone battery": "bluetooth, earbuds, battery",
  Clock: "digital clock",
  "Analog clock": "watch, face",
  "World clock": "time zones",
  Date: "today, day",
  Alarm: "wake up",
  "Sunrise and sunset": "sun, daylight",
  "Moon phase": "moon",
  Weather: "now, feels like",
  "Hourly forecast": "hourly",
  "5-day forecast": "week, daily",
  "Rain radar": "radar, map",
  "Air quality": "aqi, pollution",
  "UV index": "sun, uv",
  Wind: "wind speed",
  Pollen: "allergy, hay fever",
  "Weather alerts": "storm, warning",
  "Now playing": "player, track, controls",
  "Up next": "queue",
  Volume: "sound",
  "Audio output": "speakers, headphones, sound",
  Equaliser: "eq, equalizer, sound",
  "Recently played": "history",
  Waveform: "visualiser, visualizer",
  "Mini player": "player, controls",
  Today: "agenda, events",
  "Next event": "meeting",
  Month: "month view",
  "Week agenda": "week",
  "Join meeting": "call, video call",
  "Time until": "countdown",
  "Countdown to event": "countdown",
  CPU: "processor, load, cores",
  GPU: "graphics",
  Memory: "ram",
  Battery: "power, laptop, charging",
  Temperatures: "temp, heat",
  "Fan speed": "fans, rpm",
  "Wi-Fi": "wifi, network, internet",
  Bluetooth: "devices",
  Brightness: "screen, display",
  "Night light": "blue light, display",
  "Recycle Bin": "trash, bin",
  "Windows updates": "update",
  "Focus timer": "pomodoro, timer",
  "Sticky note": "notes",
  "Pinned files": "files, folders",
  "Recent files": "files",
  "Do Not Disturb": "dnd, notifications, quiet",
  "Habit tracker": "habits, streak",
  "Word count goal": "writing, words",
  "Quick launcher": "apps, shortcuts, launcher",
  "Currency converter": "currency, exchange, money",
  Snippets: "text, templates",
  "FPS counter": "fps, frames, frame rate",
  "1% lows": "fps, frames",
  "GPU temperature": "temp, graphics",
  "Frame time graph": "fps, stutter, frames",
  "Game library": "library, launcher",
  "Friends online": "friends, party",
  "Session timer": "playtime",
  Latency: "ping, lag",
  "Controller battery": "gamepad, controller",
  "Download queue": "downloads, updates",
  Screenshot: "capture",
  "Clip recorder": "clips, record, capture",
  "Viewer count": "viewers",
  Bitrate: "upload, bandwidth",
  "Mic level": "microphone, audio",
  Recording: "record",
  "YouTube channel counter": "youtube, subscribers, views, video",
  "Instagram followers": "instagram",
  "X followers": "twitter",
  "TikTok followers": "tiktok",
  Palette: "colours, colors, swatches",
  "Export progress": "render, export",
  "Render queue": "render",
  "Font preview": "fonts, typography",
  "Reference image": "moodboard, reference",
  Ruler: "measure, pixels",
  "Pen pressure": "tablet, stylus, drawing",
  "Screen recorder": "record, capture",
  "Contrast checker": "accessibility, contrast",
  "Git branch": "git, branch",
  "Build status": "ci, build",
  "Pull requests": "github, git, review",
  Terminal: "shell, command line",
  "Port monitor": "localhost, ports",
  "JSON formatter": "json",
  "Colour codes": "hex, rgb, color",
  Base64: "encode, decode",
  UUID: "guid, id",
  "Regex tester": "regex, regular expression",
  "Break reminder": "break, rest",
  Water: "drink, hydration",
  Breathing: "calm, breathe",
  "Eye rest": "eyes",
  Steps: "walking",
  Lights: "lamp",
  Thermostat: "heating",
  "Exchange rates": "currency, forex, exchange",
  Budget: "spending",
  Subscriptions: "bills",
  "Crypto watchlist": "crypto, bitcoin, ethereum, solana, coins",
  "Price alert": "crypto, bitcoin, price, alert",
  "Crypto price": "crypto, bitcoin, btc, price, coin",
  "Forex pairs": "forex, fx, currency",
  "Stock ticker": "stocks, shares",
  "Market hours": "stocks, forex, open, close",
  "MT5 positions": "metatrader, mt5, forex, positions",
  Flight: "plane, airport",
  Commute: "traffic",
  "Time zones": "time zones, abroad",
  Transit: "bus, train",
  "RSS feed": "rss, feeds",
  "On this day": "history",
  "Sports scores": "sport, football, scores",
};

/** One line for every widget without a featured note (those use the note). */
const LINES: Record<string, string> = {
  "Vercel deploys": "Your latest deploys and whether they went through.",
  "Docker containers": "Running containers, their ports and how hard they work.",
  "GitHub PRs": "Pull requests waiting on you, and yours waiting on others.",
  "GitHub CI": "The last run on your branch: passing, failing or running.",
  "GitHub stars": "Stars on your repo and this week's new ones.",
  "Netlify deploys": "The last deploy of your site and how long it took.",
  "Codex usage": "How much of your Codex limit is left.",
  "Cursor requests": "Requests used this month in Cursor.",
  "Grok Build": "Your Grok Build usage at a glance.",
  "API spend": "What your AI API keys cost this month.",
  "Jira tickets": "Tickets assigned to you, by status.",
  "Linear issues": "Your open issues and the cycle's progress.",
  "Slack unread": "Unread messages and mentions.",
  "Next meeting": "Your next call, with a join button.",
  "Stripe revenue": "Today's revenue and how it compares.",
  "Live users": "People on your site right now.",
  "Product Hunt rank": "Where your launch sits today.",
  "Sentry errors": "New errors since your last deploy.",
  "Uptime status": "Whether your sites are up, checked every minute.",
  Timer: "Set it, start it, get on with things.",
  Stopwatch: "Start, lap and stop from the dock.",
  "To-dos": "A short list you can tick off.",
  "Quick note": "Jot something down without opening an app.",
  Calculator: "Quick sums, always one click away.",
  "Unit converter": "Lengths, weights and temperatures, converted as you type.",
  "Colour picker": "Pick any colour on screen and copy its code.",
  "Network speed": "Download and upload speed, live.",
  "Disk space": "How full your drives are.",
  "Battery health": "Your laptop battery's wear and charge cycles.",
  "Headphone battery": "Charge left in your Bluetooth headphones.",
  Date: "Today's date, big and clear.",
  Alarm: "Your next alarm, one click to change.",
  "Sunrise and sunset": "When the light comes and goes today.",
  "Week number": "Which week of the year it is.",
  "Moon phase": "Tonight's moon.",
  "Rain radar": "Rain moving in, on a small map.",
  "Air quality": "The air index for your city.",
  "UV index": "How strong the sun is right now.",
  Wind: "Wind speed and direction.",
  Pollen: "Pollen levels for today.",
  "Weather alerts": "Warnings for your area as they're issued.",
  Lyrics: "The words of the song that's playing.",
  Volume: "Volume and mute, one scroll away.",
  "Audio output": "Switch between speakers and headphones.",
  Equaliser: "Shape the sound with a few presets.",
  "Recently played": "The last thing you listened to.",
  Waveform: "A moving waveform of what's playing.",
  "Sleep timer": "Stops the music after a set time.",
  "Next event": "What's next and how long until it starts.",
  "Join meeting": "One click into your next call.",
  Birthdays: "Whose birthday is coming up.",
  Holidays: "The next public holiday.",
  "Time until": "Counts down to a time you set.",
  "Countdown to event": "Days to a date that matters to you.",
  "Focus blocks": "Time set aside for deep work today.",
  GPU: "Graphics load right now.",
  Battery: "Charge left and whether it's charging.",
  Temperatures: "CPU and GPU temperatures.",
  "Fan speed": "How fast your fans are spinning.",
  "Wi-Fi": "Your network and signal, one click to switch.",
  Bluetooth: "Connected devices and a quick toggle.",
  Brightness: "Screen brightness on a slider.",
  "Night light": "Warmer colours at night, on or off.",
  "Recycle Bin": "What's in the bin, and empty it.",
  Uptime: "How long since your PC last restarted.",
  "Windows updates": "Updates waiting to install.",
  "Sticky note": "A note that stays where you put it.",
  "Pinned files": "The files you keep coming back to.",
  "Recent files": "What you opened last.",
  "Do Not Disturb": "Quiet notifications with one click.",
  "Habit tracker": "Tick off the habits you're building.",
  "Word count goal": "Words written today against your goal.",
  "Currency converter": "Convert between currencies at today's rate.",
  Search: "Search your PC and the web from the dock.",
  Snippets: "Text you paste often, ready to copy.",
  "1% lows": "The dips your average FPS hides.",
  "GPU temperature": "How hot your graphics card is running.",
  "Friends online": "Who's online and what they're playing.",
  "Session timer": "How long you've been playing.",
  Latency: "Ping to the server you're on.",
  "Controller battery": "Charge left in your controller.",
  "Download queue": "Game downloads and how long they'll take.",
  Screenshot: "Your latest screenshot, ready to share.",
  "Clip recorder": "Save the last 30 seconds of play.",
  Chat: "Your stream's chat, next to the game.",
  "Dropped frames": "Frames lost on the way to your viewers.",
  "Scene switcher": "Switch stream scenes from the dock.",
  "Mic level": "Your mic level, so you know it's on.",
  "Stream schedule": "When you're live next.",
  "Goal tracker": "Progress to your follower or sub goal.",
  Recording: "Whether you're recording, and for how long.",
  "X followers": "Followers and the week's change.",
  "TikTok followers": "Followers and the week's change.",
  "Export progress": "How far along your export is.",
  "Render queue": "Renders waiting and running.",
  "Font preview": "Try a line of text in your fonts.",
  Ruler: "Measure anything on screen in pixels.",
  "Pen pressure": "Check your pen's pressure as you draw.",
  "Screen recorder": "Record your screen from the dock.",
  "Contrast checker": "Check two colours pass for readable text.",
  "Pull requests": "Open pull requests across your repos.",
  Terminal: "A small terminal on the desktop.",
  "Port monitor": "Which ports are in use, and by what.",
  "Colour codes": "Convert between hex, RGB and HSL.",
  Base64: "Encode and decode in one click.",
  UUID: "A fresh UUID, copied on click.",
  "Regex tester": "Try a pattern against sample text.",
  "Stand up": "A nudge to stand up every hour.",
  Breathing: "A minute of slow breathing.",
  "Eye rest": "Look away for 20 seconds, every 20 minutes.",
  Steps: "Today's steps from your phone.",
  Sleep: "How you slept last night.",
  Doorbell: "Who's at the door.",
  "Room temperature": "The temperature where you sit.",
  Plugs: "Turn smart plugs on and off.",
  "Scenes at home": "Set the room for work, play or bed.",
  Budget: "What's left of this month's budget.",
  Subscriptions: "What you pay for, and when.",
  "Bills due": "The next bill and when it's due.",
  "Savings goal": "How close you are to your goal.",
  "Crypto price": "One coin's price and today's move.",
  "Forex pairs": "The currency pairs you trade.",
  "Stock ticker": "The stocks you follow, scrolling by.",
  "Market hours": "Which markets are open right now.",
  "MT5 positions": "Your open positions and floating profit.",
  Flight: "Your flight's status and gate.",
  Commute: "How long the trip home takes right now.",
  "Packing list": "Things to pack, ticked off as you go.",
  Transit: "The next bus or train from your stop.",
  "RSS feed": "New posts from the sites you follow.",
  "Read later": "Links you saved to read later.",
  "Word of the day": "A new word each day.",
  "On this day": "What happened on this date.",
  Notifications: "Your latest notifications in one place.",
  "Sports scores": "Live scores for your teams.",
};

/** What a widget needs before it shows your own numbers. Widgets not listed need neither a sign-in nor a running app. */
const NEEDS: Record<string, string> = {
  "Claude Code usage": "Claude Code on this PC",
  "Codex usage": "A Codex sign-in",
  "Cursor requests": "A Cursor sign-in",
  "Grok Build": "A Grok sign-in",
  "API spend": "An Anthropic or OpenAI API key",
  "GitHub streak": "GitHub sign-in",
  "GitHub PRs": "GitHub sign-in",
  "GitHub CI": "GitHub sign-in",
  "GitHub stars": "GitHub sign-in",
  "Pull requests": "GitHub sign-in",
  "Vercel deploys": "Vercel sign-in",
  "Netlify deploys": "Netlify sign-in",
  "Docker containers": "Docker running on this PC",
  "Jira tickets": "Jira sign-in",
  "Linear issues": "Linear sign-in",
  "Slack unread": "Slack sign-in",
  "Next meeting": "Your calendar, linked in the app",
  "Stripe revenue": "Stripe sign-in",
  "Live users": "PostHog or Plausible sign-in",
  "Sentry errors": "Sentry sign-in",
  Today: "Your calendar, linked in the app",
  "Next event": "Your calendar, linked in the app",
  "Week agenda": "Your calendar, linked in the app",
  "Join meeting": "Your calendar, linked in the app",
  Birthdays: "Your calendar, linked in the app",
  "Focus blocks": "Your calendar, linked in the app",
  "Headphone battery": "Bluetooth headphones",
  "Controller battery": "A wireless controller",
  "YouTube channel counter": "A YouTube channel",
  "Instagram followers": "An Instagram account",
  "X followers": "An X account",
  "TikTok followers": "A TikTok account",
  "MT5 positions": "A MetaTrader 5 terminal on this PC",
};

/** Brand colours people know at a glance (round 8, owner): GitHub's greens, Claude's terracotta, Spotify green for the player, YouTube red, Bitcoin orange. */
const TINT: Record<string, string> = {
  "GitHub streak": "#2DA44E",
  "GitHub PRs": "#2DA44E",
  "GitHub CI": "#2DA44E",
  "GitHub stars": "#2DA44E",
  "Claude Code usage": "#D97757",
  "Now playing": "#1DB954",
  "YouTube channel counter": "#FF0033",
  "Crypto price": "#F7931A",
  "Price alert": "#F7931A",
};

/**
 * Titles for the small card (round 9): the header holds a 16px icon, an 8px
 * gap and about 80px of title at the tightest wall (128px cells on phones),
 * so every name wider than that gets a short form here. Medium and large
 * cards, search and the panel keep the full name.
 */
const SHORT: Record<string, string> = {
  "YouTube channel counter": "YouTube",
  "Countdown to event": "Countdown",
  "Instagram followers": "Instagram",
  "Currency converter": "Currency",
  "Claude Code usage": "Claude Code",
  "Headphone battery": "Headphones",
  "Sunrise and sunset": "Daylight",
  "Room temperature": "Room temp",
  "Product Hunt rank": "Product Hunt",
  "Docker containers": "Docker",
  "Windows updates": "Updates",
  "Frame time graph": "Frame time",
  "Controller battery": "Controller",
  "GPU temperature": "GPU temp",
  "Clipboard history": "Clipboard",
  "Contrast checker": "Contrast",
  "Reference image": "Reference",
  "Download queue": "Downloads",
  "Stream schedule": "Schedule",
  "Crypto watchlist": "Watchlist",
  "Quote of the day": "Quote",
  "Word count goal": "Word goal",
  "Cursor requests": "Cursor",
  "Dropped frames": "Drops",
  "TikTok followers": "TikTok",
  "Screen recorder": "Recorder",
  "Recently played": "Recent",
  "Export progress": "Export",
  "Scenes at home": "Home scenes",
  "Trip countdown": "Trip",
  "JSON formatter": "JSON",
  "Break reminder": "Breaks",
  "Word of the day": "Daily word",
  "Hourly forecast": "Hourly",
  "Scene switcher": "Scenes",
  "Exchange rates": "Rates",
  "Network speed": "Network",
  "Quick launcher": "Launcher",
  "Netlify deploys": "Netlify",
};

const tagList = (s?: string) => (s ? s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean) : []);

const L = true;
const S = false;

/**
 * The six widgets the site playground really has. Only these get "Add to
 * dock"; every other launch widget says "In the app at launch". The
 * playground's System widget shows CPU load, so it stands for "CPU".
 */
const IN_PLAYGROUND: Record<string, WidgetId> = {
  Clock: "clock",
  Weather: "weather",
  "Now playing": "nowplaying",
  Today: "calendar",
  "Focus timer": "pomodoro",
  CPU: "system",
};

type Row = [name: string, launch: boolean, shape: WidgetShape, featured?: string];

const RAW: [WidgetCategory, Row[]][] = [
  [
    // For vibe coders, developers and founders (2026-12-02, owner). At launch:
    // GitHub, Vercel and Netlify deploys, local dev servers, Docker and Claude
    // Code usage (read from its local files). The rest are coming soon.
    "Builders",
    [
      ["Claude Code usage", L, "m", "Today's tokens and your current block, read from local files."],
      ["GitHub streak", L, "m", "Your contribution graph and streak, next to your apps."],
      ["Dev servers", L, "m", "Every local server and its port, one click to open."],
      ["Vercel deploys", L, "m"],
      ["Docker containers", L, "w"],
      ["GitHub PRs", L, "s"],
      ["GitHub CI", L, "s"],
      ["GitHub stars", L, "s"],
      ["Netlify deploys", L, "s"],
      ["Codex usage", S, "s"],
      ["Cursor requests", S, "s"],
      ["Grok Build", S, "s"],
      ["API spend", S, "m"],
      ["Jira tickets", S, "m"],
      ["Linear issues", S, "m"],
      ["Slack unread", S, "s"],
      ["Next meeting", S, "m"],
      ["Stripe revenue", S, "m"],
      ["Live users", S, "s"],
      ["Product Hunt rank", S, "s"],
      ["Sentry errors", S, "s"],
      ["Uptime status", S, "s"],
    ],
  ],
  [
    // Everyday tools (2026-12-03, owner), all at launch. Stopwatch and Timer
    // (was "Countdown") came from Time; Clipboard history (was "Clipboard"),
    // Disk space and Network speed from System; Colour picker from Creative;
    // Screen time, Quick note, To-dos (was "To-do"), Calculator and Unit
    // converter from Productivity. Screen time stays on the PC.
    "Utilities",
    [
      ["Clipboard history", L, "m", "The last things you copied, ready to copy again."],
      ["Screen time", L, "m", "Tracked on your PC only, never sent anywhere."],
      ["Keep awake", L, "s", "No sleep until the download is done."],
      ["Timer", L, "s"],
      ["Stopwatch", L, "s"],
      ["To-dos", L, "w"],
      ["Quick note", L, "s"],
      ["Calculator", L, "s"],
      ["Unit converter", L, "s"],
      ["Colour picker", L, "m"],
      ["Network speed", L, "m"],
      ["Disk space", L, "s"],
      ["Battery health", L, "s"],
      ["Headphone battery", L, "s"],
    ],
  ],
  [
    "Time",
    [
      ["Clock", L, "m", "Big, clear time with the date under it."],
      ["Analog clock", L, "s", "A quiet face for the corner of the dock."],
      ["World clock", L, "w", "Your people's time zones at a glance."],
      ["Date", L, "s"],
      ["Alarm", L, "s"],
      ["Sunrise and sunset", L, "m"],
      ["Week number", L, "s"],
      ["Moon phase", S, "s"],
    ],
  ],
  [
    "Weather",
    [
      ["Weather", L, "m", "Now, feels like, and today's high and low."],
      ["Hourly forecast", L, "m", "The next six hours, hour by hour."],
      ["5-day forecast", L, "w", "Highs and lows for the week ahead."],
      ["Rain radar", S, "s"],
      ["Air quality", L, "s"],
      ["UV index", L, "s"],
      ["Wind", L, "s"],
      ["Pollen", S, "s"],
      ["Weather alerts", S, "s"],
    ],
  ],
  [
    "Music",
    [
      ["Now playing", L, "w", "Art, track and controls for whatever plays."],
      ["Up next", L, "m", "The next few tracks in the queue."],
      ["Lyrics", S, "m"],
      ["Volume", L, "s"],
      ["Audio output", L, "s"],
      ["Equaliser", S, "m"],
      ["Recently played", L, "s"],
      ["Waveform", L, "s"],
      ["Sleep timer", L, "s"],
      ["Mini player", L, "m", "Play, skip and scrub in one slim strip."],
    ],
  ],
  [
    "Calendar",
    [
      ["Today", L, "m", "What's on today, in order."],
      ["Next event", L, "s"],
      ["Month", L, "w", "The whole month, today marked."],
      ["Week agenda", L, "m", "Five days of meetings side by side."],
      ["Join meeting", L, "s"],
      ["Birthdays", S, "s"],
      ["Holidays", L, "s"],
      ["Time until", L, "s"],
      ["Countdown to event", S, "m"],
      ["Focus blocks", S, "m"],
    ],
  ],
  [
    "System",
    [
      ["CPU", L, "w", "Load over the last minute, per core."],
      ["GPU", L, "s"],
      ["Memory", L, "s", "How much RAM is in use right now."],
      ["Battery", L, "s"],
      ["Temperatures", L, "s"],
      ["Fan speed", S, "s"],
      ["Wi-Fi", L, "s"],
      ["Bluetooth", L, "s"],
      ["Brightness", L, "s"],
      ["Night light", L, "s"],
      ["Recycle Bin", L, "s"],
      ["Uptime", L, "s"],
      ["Windows updates", S, "s"],
    ],
  ],
  [
    "Productivity",
    [
      ["Focus timer", L, "m", "Pomodoro rounds with a ring you can read across the room."],
      ["Sticky note", L, "s"],
      ["Pinned files", L, "m"],
      ["Recent files", L, "s"],
      ["Do Not Disturb", L, "s"],
      ["Habit tracker", S, "m"],
      ["Word count goal", S, "s"],
      ["Quick launcher", L, "m", "Your four most used apps, one click away."],
      ["Currency converter", L, "s"],
      ["Search", L, "m"],
      ["Snippets", S, "s"],
    ],
  ],
  [
    "Gaming",
    [
      ["FPS counter", L, "s", "Frames per second, big enough to read mid-game."],
      ["1% lows", L, "s"],
      ["GPU temperature", L, "s"],
      ["Frame time graph", L, "w", "Spot the stutter before you feel it."],
      ["Game library", L, "m", "Recent games, ready to launch."],
      ["Friends online", S, "m"],
      ["Session timer", L, "s"],
      ["Latency", L, "s"],
      ["Controller battery", L, "s"],
      ["Download queue", L, "m"],
      ["Screenshot", L, "s"],
      ["Clip recorder", S, "s"],
    ],
  ],
  [
    "Streaming",
    [
      ["Live timer", L, "m", "How long you've been live."],
      ["Viewer count", L, "s", "Who's watching, updated as it changes."],
      ["Chat", S, "w"],
      ["Bitrate", L, "m", "Upload bitrate over time, so drops stand out."],
      ["Dropped frames", L, "s"],
      ["Scene switcher", S, "m"],
      ["Mic level", L, "s"],
      ["Stream schedule", L, "m"],
      ["Goal tracker", S, "s"],
      ["Recording", L, "s"],
    ],
  ],
  [
    // Follower counts (2026-12-03, owner): YouTube at launch, the rest coming soon.
    "Social",
    [
      ["YouTube channel counter", L, "m", "Subscribers and this week's views, next to your apps."],
      ["Instagram followers", S, "s", "Followers and the week's change, at a glance."],
      ["X followers", S, "s"],
      ["TikTok followers", S, "s"],
    ],
  ],
  [
    "Creative",
    [
      ["Palette", L, "m", "Keep a project's colours one click away."],
      ["Export progress", L, "s"],
      ["Render queue", S, "m"],
      ["Font preview", S, "s"],
      ["Reference image", L, "w", "Pin a reference above your canvas."],
      ["Ruler", L, "m"],
      ["Pen pressure", S, "s"],
      ["Screen recorder", S, "s"],
      ["Contrast checker", L, "s"],
    ],
  ],
  [
    "Code",
    [
      ["Git branch", L, "s", "The branch you're on and how far ahead."],
      ["Build status", L, "s", "Passing or failing, without opening the terminal."],
      ["Pull requests", S, "s"],
      ["Terminal", S, "w"],
      ["Port monitor", L, "s"],
      ["JSON formatter", L, "m", "Paste JSON, get it tidy."],
      ["Colour codes", L, "s"],
      ["Base64", L, "s"],
      ["UUID", L, "s"],
      ["Regex tester", S, "s"],
    ],
  ],
  [
    "Health",
    [
      ["Break reminder", L, "s", "A nudge to step away, on your schedule."],
      ["Water", L, "m", "Count glasses with one click."],
      ["Stand up", L, "s"],
      ["Breathing", L, "s"],
      ["Eye rest", L, "s"],
      ["Steps", S, "m"],
      ["Sleep", S, "s"],
    ],
  ],
  [
    "Home",
    [
      ["Lights", S, "s", "Switch the desk lamp without your phone."],
      ["Thermostat", S, "s", "Nudge the heating from the dock."],
      ["Doorbell", S, "s"],
      ["Room temperature", S, "s"],
      ["Plugs", S, "s"],
      ["Scenes at home", S, "m"],
    ],
  ],
  [
    "Money",
    [
      ["Exchange rates", L, "s", "The rates you check, always current."],
      ["Budget", S, "m"],
      ["Subscriptions", S, "m"],
      ["Bills due", S, "s"],
      ["Savings goal", S, "s"],
    ],
  ],
  [
    // Markets (2026-12-03, owner): crypto at launch; forex, stocks, market
    // hours and MetaTrader 5 coming soon. "Crypto price" was Money's "Crypto"
    // (coming soon, now at launch); "Stock ticker" was Money's "Stocks" (at
    // launch, now coming soon with the other non-crypto markets).
    "Trading",
    [
      ["Crypto watchlist", L, "w", "Your coins in one list, with today's move."],
      ["Price alert", L, "s", "Set a price for a coin and get a nudge when it crosses."],
      ["Crypto price", L, "s"],
      ["Forex pairs", S, "m"],
      ["Stock ticker", S, "m"],
      ["Market hours", S, "m"],
      ["MT5 positions", S, "w"],
    ],
  ],
  [
    "Travel",
    [
      ["Flight", S, "m"],
      ["Commute", S, "s"],
      ["Time zones", L, "m", "Where your next trip's clock is at."],
      ["Packing list", S, "s"],
      ["Trip countdown", L, "s", "Days to go, on the dock."],
      ["Transit", S, "s"],
    ],
  ],
  [
    "News",
    [
      ["Headlines", L, "m", "Top stories from the feeds you pick."],
      ["RSS feed", L, "m"],
      ["Read later", L, "s"],
      ["Quote of the day", L, "m", "One line to start the day."],
      ["Word of the day", L, "s"],
      ["On this day", L, "s"],
      ["Notifications", L, "s"],
      ["Sports scores", S, "m"],
    ],
  ],
];

export const WIDGET_CATALOG: CatalogWidget[] = RAW.flatMap(([category, list]) =>
  list.map(([name, launch, shape, featured]) => ({
    name,
    category,
    launch,
    shape,
    family: IN_PLAYGROUND[name] ?? null,
    ...(featured ? { featured } : {}),
    ...(BRANDS[name] ? { brands: BRANDS[name] } : {}),
    group: GROUP_OF[category],
    line: featured ?? LINES[name] ?? "",
    tags: [...new Set([...tagList(TAGS[name]), ...tagList(CATEGORY_TAGS[category])])],
    ...(NEEDS[name] ? { needs: NEEDS[name] } : {}),
    // The six playground widgets already sit in the dock as tiles; other large ones live on the desktop.
    lives: shape === "w" && !IN_PLAYGROUND[name] ? ("desktop" as const) : ("both" as const),
    ...(TINT[name] ? { tint: TINT[name] } : {}),
    ...(SHORT[name] ? { short: SHORT[name] } : {}),
  })),
);

/** Widgets in each chip group, in catalogue order. */
export const GROUP_COUNT: Record<WidgetGroup, number> = Object.fromEntries(
  WIDGET_GROUPS.map((g) => [g, WIDGET_CATALOG.filter((w) => w.group === g).length]),
) as Record<WidgetGroup, number>;

/** Words in any order, each found in the name, category, group, a service it names or a tag. */
export function widgetMatches(w: CatalogWidget, words: string[]) {
  if (!words.length) return true;
  const hay = `${w.name} ${w.category} ${w.group} ${w.brands?.join(" ") ?? ""} ${w.tags.join(" ")}`.toLowerCase();
  return words.every((x) => hay.includes(x));
}

/** A search box's text as lowercase words. */
export const searchWords = (q: string) => q.trim().toLowerCase().split(/\s+/).filter(Boolean);

/**
 * The home page's widget wall (round 8): 45 widgets, recognisable ones first
 * (GitHub, Claude Code, the player, weather, timers, crypto, YouTube, the PC).
 * Shapes mix S, M and L at their real sizes.
 */
const WALL_NAMES = [
  "Claude Code usage",
  "Now playing",
  "GitHub streak",
  "Weather",
  "Focus timer",
  "Crypto price",
  "YouTube channel counter",
  "CPU",
  "Clock",
  "Price alert",
  "Docker containers",
  "Clipboard history",
  "Timer",
  "Hourly forecast",
  "Stopwatch",
  "5-day forecast",
  "GitHub PRs",
  "GitHub CI",
  "Vercel deploys",
  "Crypto watchlist",
  "Screen time",
  "Mini player",
  "Memory",
  "Battery",
  "Today",
  "Month",
  "Analog clock",
  "Keep awake",
  "Instagram followers",
  "Network speed",
  "Dev servers",
  "World clock",
  "FPS counter",
  "GitHub stars",
  "To-dos",
  "Frame time graph",
  "Quick note",
  "Calculator",
  "Viewer count",
  "Bitrate",
  "Colour picker",
  "Up next",
  "Disk space",
  "Air quality",
  "Palette",
];
export const WALL: CatalogWidget[] = WALL_NAMES.map((n) => {
  const w = WIDGET_CATALOG.find((x) => x.name === n);
  if (!w) throw new Error(`WALL names ${n}, which isn't in the catalogue`);
  return w;
});

export const CATALOG_CATEGORIES: WidgetCategory[] = RAW.map(([c]) => c);

export const CATALOG_LAUNCH = WIDGET_CATALOG.filter((w) => w.launch).length;
/** Every widget listed, at launch or coming soon. */
export const CATALOG_TOTAL = WIDGET_CATALOG.length;

/** Whether any of these widgets shows a brand name and logo (and so needs NOT_AFFILIATED). */
export const anyBranded = (list: CatalogWidget[]) => list.some((w) => w.brands?.length);

{
  const seen = new Set<string>();
  for (const w of WIDGET_CATALOG) {
    if (seen.has(w.name)) throw new Error(`Widget catalogue lists ${w.name} twice`);
    seen.add(w.name);
  }
  for (const [label, map] of [["Brand", BRANDS], ["Tag", TAGS], ["Line", LINES], ["Needs", NEEDS], ["Tint", TINT]] as const)
    for (const n of Object.keys(map)) if (!seen.has(n)) throw new Error(`${label} entry for ${n}, which isn't in the catalogue`);
  for (const w of WIDGET_CATALOG) if (!w.line) throw new Error(`Widget ${w.name} has no line`);
}

// The catalogue must back up the headline.
if (CATALOG_LAUNCH < WIDGETS_AT_LAUNCH) throw new Error(`Widget catalogue lists ${CATALOG_LAUNCH} launch widgets, fewer than WIDGETS_AT_LAUNCH`);
