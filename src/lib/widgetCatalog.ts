/**
 * The widget catalogue shown on the site: the Figma Widgets library (2026-12-07,
 * plus the 13 added in round 18 on 2026-12-08), 19 categories. Every count in
 * copy is derived from this list (CATALOG_TOTAL, CATALOG_LAUNCH, CATALOG_SOON,
 * GROUP_COUNT, CATEGORY_COUNT), never typed by hand. On 2026-12-08 that was 224
 * widgets, 121 at launch, 103 coming soon (docs/claude/round18-notes.md); on
 * 2026-12-16 File shelf (at launch) and Voice memo (coming soon) made it 226, 122
 * and 104; round 42 moved seven to coming soon (115 at launch) and round 43
 * removed WhatsApp: 225 widgets, 115 at launch, 110 coming soon. On 2026-12-22 (owner)
 * Crypto price, Price alert, Crypto watchlist, Viewer count and Stream schedule
 * moved to coming soon, then Vercel deploys (Vercel's API terms forbid asking users
 * for tokens): 225 widgets, 109 at launch, 116 coming soon.
 *
 * NEEDS THE OWNER'S SIGN-OFF BEFORE LAUNCH: every entry with launch: true is
 * a promise that the widget ships at launch. Names are generic on purpose,
 * except where a widget talks to a named service (Builders, 2026-12-02;
 * Trading and Social, 2026-12-03): there the real names are the integration
 * labels, shown with their logos and "Not affiliated with these companies."
 * in small print.
 */

import { IN_THE_APP } from "./launch";
import type { WidgetId } from "./scenes";

export type WidgetCategory =
  | "Builders"
  | "Utilities"
  | "Time"
  | "Weather"
  | "Calendar"
  | "Music"
  | "System"
  | "Productivity"
  | "Gaming"
  | "Streaming"
  | "Social"
  | "Creative"
  | "Code"
  | "Health"
  | "Home"
  | "Money"
  | "Trading"
  | "Travel"
  | "News";

/**
 * The app's three widget sizes (Figma, Widgets page): S 164 x 164, M 344 x
 * 164, L 344 x 344. Every widget comes in all three; `size` is the one the
 * catalogue shows it at (the Figma marketing grid). On a 164px grid with 16px
 * gutters, S covers 1 x 1 cells, M 2 x 1 and L 2 x 2.
 */
export type CatalogSize = "S" | "M" | "L";
export const CATALOG_SIZES: CatalogSize[] = ["S", "M", "L"];
export const SIZE_LABEL: Record<CatalogSize, string> = { S: "Small", M: "Medium", L: "Large" };
/** Outer size in px. */
export const SIZE_PX: Record<CatalogSize, { w: number; h: number }> = { S: { w: 164, h: 164 }, M: { w: 344, h: 164 }, L: { w: 344, h: 344 } };
/** Grid cells each size covers (columns x rows). */
export const SIZE_CELLS: Record<CatalogSize, { c: number; r: number }> = { S: { c: 1, r: 1 }, M: { c: 2, r: 1 }, L: { c: 2, r: 2 } };
/** Cell area, for "about two rows" budgets. */
export const SIZE_AREA: Record<CatalogSize, number> = { S: 1, M: 2, L: 4 };

export type CatalogWidget = {
  name: string;
  category: WidgetCategory;
  launch: boolean;
  /** The size the catalogue shows it at. Every widget comes in S, M and L. */
  size: CatalogSize;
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
  /** Where it can live in the app. Large widgets are desktop only, except the six the playground puts in the dock. */
  lives: WidgetHome;
  /** A brand colour that makes it recognisable at a glance; everything else uses the Scene accent. */
  tint?: string;
  /** A shorter title for the S card, where the full name would not fit. Titles never truncate. */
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
  | "DeepSeek"
  | "Gemini"
  | "GitHub Copilot"
  | "Antigravity"
  | "Devin"
  | "Mistral"
  | "GitHub"
  | "Vercel"
  | "Netlify"
  | "Docker"
  | "Supabase"
  | "Shopify"
  | "Search Console"
  | "LeetCode"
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
  | "Twitch"
  | "Bitcoin"
  | "Ethereum"
  | "Solana"
  | "MetaTrader 5"
  | "YouTube"
  | "X"
  | "Instagram"
  | "TikTok"
  | "Spotify"
  | "Paddle"
  | "Polar"
  | "Gumroad"
  | "Lemon Squeezy"
  | "Dodo Payments"
  | "Dub"
  | "Resend"
  | "Gmail"
  | "OpenCode"
  | "GLM";

/** The small print wherever brand names and logos appear. */
export const NOT_AFFILIATED = "Not affiliated with these companies.";

/** Widgets that name a service, and the services they name. */
const BRANDS: Record<string, Brand[]> = {
  "Claude Code usage": ["Claude Code"],
  "Codex usage": ["Codex"],
  // Grok Build was Cursor (renamed 30 Nov 2026) and keeps the Cursor logo; Grok is xAI's assistant.
  "Grok Build": ["Cursor"],
  Grok: ["Grok"],
  "API spend": ["Anthropic", "OpenAI"],
  "AI limits": ["Claude Code", "Codex", "Cursor", "GitHub Copilot", "Gemini"],
  DeepSeek: ["DeepSeek"],
  ChatGPT: ["OpenAI"],
  Gemini: ["Gemini"],
  "GitHub Copilot": ["GitHub Copilot"],
  Antigravity: ["Antigravity"],
  "Devin Desktop": ["Devin"],
  "Mistral Vibe": ["Mistral"],
  "Shopify orders": ["Shopify"],
  "Site visitors": ["Plausible"],
  "Total revenue": ["Stripe"],
  "Search Console": ["Search Console"],
  "Supabase usage": ["Supabase"],
  "LeetCode streak": ["LeetCode"],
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
  Chat: ["Twitch"],
  "Stripe revenue": ["Stripe"],
  "Live users": ["Plausible"],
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
  // Round 18 (2026-12-08). Polar, Dub and GLM show monogram stand-ins until the owner supplies marks.
  Paddle: ["Paddle"],
  Polar: ["Polar"],
  Gumroad: ["Gumroad"],
  "Lemon Squeezy": ["Lemon Squeezy"],
  "Dodo Payments": ["Dodo Payments"],
  "Dub links": ["Dub"],
  Resend: ["Resend"],
  Gmail: ["Gmail"],
  OpenCode: ["OpenCode"],
  GLM: ["GLM"],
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
  Paddle: "payments, revenue, sales, checkout",
  Polar: "payments, revenue, orders, subscribers",
  Gumroad: "payments, revenue, sales, creator",
  "Lemon Squeezy": "payments, revenue, orders",
  "Dodo Payments": "payments, revenue",
  "Dub links": "links, clicks, short links, analytics",
  Resend: "email, delivery, opens",
  Gmail: "email, inbox, mail, unread",
  OpenCode: "ai, agent, spend, sessions",
  GLM: "ai, z.ai, balance, spend",
  Screenshots: "screenshot, capture, images, files",
  Commands: "actions, shortcuts, launcher, scripts",
  "File shelf": "drag, drop, files, park, shelf",
  "Voice memo": "voice, record, audio, notes, mic",
  "Claude Code usage": "ai, tokens, limits, usage",
  "Codex usage": "ai, limits, usage",
  "Grok Build": "ai, cursor, agent, usage",
  Grok: "ai, xai, chat",
  "AI limits": "ai, limits, usage, claude, codex, copilot, gemini",
  DeepSeek: "ai, api, balance",
  ChatGPT: "ai, openai, limits",
  Gemini: "ai, google, limits",
  "GitHub Copilot": "ai, github, copilot, requests",
  Antigravity: "ai, google, quota",
  "Devin Desktop": "ai, windsurf, quota",
  "Mistral Vibe": "ai, le chat, mistral",
  "Shopify orders": "shop, store, orders, ecommerce",
  "Site visitors": "analytics, visitors, traffic",
  "Total revenue": "revenue, sales, stripe, paddle, lemon squeezy",
  "Search Console": "seo, google, search, clicks",
  "Supabase usage": "database, postgres, backend",
  "LeetCode streak": "coding, practice, streak",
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
  "Photo frame": "photos, slideshow, pictures",
  Downloads: "files, download",
  Emoji: "emoji, symbols, copy",
  "QR code": "qr, scan, phone, wifi",
  "Day progress": "progress, day, year",
  Tides: "tide, sea, water",
  "Top apps": "apps, processes, task manager",
  "Quick settings": "toggles, switches, settings",
  Microphone: "mic, mute",
  "Device batteries": "battery, phone, mouse, keyboard",
  "Disk activity": "disk, read, write, ssd",
  "Power mode": "power, battery, performance",
  "Keyboard layout": "keyboard, language, input",
  "Camera and mic": "privacy, camera, webcam, mic",
  "Unread mail": "email, inbox, mail",
  "Window layouts": "snap, windows, layout",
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
  "Calendar - Today": "today, agenda, events",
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
  "Warm screen": "night light, blue light, warm, tint, display",
  "Recycle Bin": "trash, bin",
  "Windows updates": "update",
  "Focus timer": "pomodoro, timer",
  "Sticky note": "notes",
  "Pinned files": "files, folders",
  "Recent files": "files",
  "Do not disturb": "dnd, notifications, quiet",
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
  Paddle: "Today's revenue, sales and the latest payments.",
  Polar: "Today's revenue, orders and new subscribers.",
  Gumroad: "Today's sales, views and the latest orders.",
  "Lemon Squeezy": "Today's revenue, orders and refunds.",
  "Dodo Payments": "Today's revenue, payments and where they came from.",
  "Dub links": "Clicks on your short links today and the top links.",
  Resend: "Emails sent in the last day, delivered and opened.",
  Gmail: "Unread count and the newest mail.",
  OpenCode: "Spend and sessions from your local OpenCode logs.",
  GLM: "API balance, spend today and your plan.",
  Screenshots: "Your last screenshot, one click to copy or open.",
  Commands: "One-click actions you pick, like Lock PC or Mute mic.",
  "File shelf": "Park files here, then drag them into any app later.",
  "Voice memo": "Quick voice notes, saved on your PC.",
  "Vercel deploys": "Your latest deploys and whether they went through.",
  "Docker containers": "Running containers, their ports and how hard they work.",
  "GitHub PRs": "Pull requests waiting on you, and yours waiting on others.",
  "GitHub CI": "The last run on your main branch: passing, failing or running.",
  "GitHub stars": "Stars on your repo and this week's new ones.",
  "Netlify deploys": "The last deploy of your site, and how it went.",
  "Codex usage": "How much of your Codex limit is left.",
  "Grok Build": "The agent's current step and the requests left this month. Grok Build was Cursor.",
  Grok: "Your Grok chat, image and DeepSearch limits.",
  "AI limits": "The tightest limit across your AI coding tools, in one number.",
  DeepSeek: "Your DeepSeek API balance, today's spend and cache hits.",
  ChatGPT: "Your ChatGPT plan limits: Thinking, deep research and images.",
  Gemini: "Gemini's daily limits for Pro prompts, Deep Research and video.",
  "GitHub Copilot": "Premium requests this month, plus weekly and session limits.",
  Antigravity: "Antigravity's 5-hour quotas per model group and the weekly baseline.",
  "Devin Desktop": "Daily and weekly quota, plus extra usage. Devin Desktop was Windsurf.",
  "Mistral Vibe": "Code mode, messages and web searches used. Mistral Vibe was Le Chat.",
  "Shopify orders": "New orders from your store, and what still needs sending.",
  "Site visitors": "Who is on your site now, and how today compares.",
  "Total revenue": "Sales from every store you sell through, added up.",
  "Search Console": "Clicks from Google search over the last 28 days.",
  "Supabase usage": "How much of your Supabase plan a project uses.",
  "LeetCode streak": "Your daily LeetCode streak and what you've solved.",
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
  Stopwatch: "Start and stop from the dock, take laps on the desktop.",
  "To-dos": "A short list you can tick off.",
  "Quick note": "Jot something down without opening an app.",
  Calculator: "Type a quick sum on your desktop and copy the answer.",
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
  "Next event": "What's next, and when it starts.",
  "Join meeting": "One click into your next call.",
  Birthdays: "Whose birthday is coming up.",
  Holidays: "The next public holiday.",
  "Time until": "Counts down to a date you set.",
  "Countdown to event": "Days to a date that matters to you.",
  "Focus blocks": "Time set aside for deep work today.",
  GPU: "Graphics load right now.",
  Battery: "Charge left and whether it's charging.",
  Temperatures: "CPU and GPU temperatures.",
  "Fan speed": "How fast your fans are spinning.",
  "Wi-Fi": "Your network, its signal and a switch for Wi-Fi.",
  Bluetooth: "Connected devices and a quick toggle.",
  Brightness: "Screen brightness on a slider.",
  "Warm screen": "A warm tint over the screen at night, on a schedule.",
  "Recycle Bin": "How full the bin is, and empty it.",
  Uptime: "How long since your PC last restarted.",
  "Windows updates": "Updates waiting to install.",
  "Sticky note": "A note that stays where you put it.",
  "Pinned files": "The files you keep coming back to.",
  "Recent files": "What you opened last.",
  "Do not disturb": "Quiet notifications with one click.",
  "Habit tracker": "Tick off the habits you're building.",
  "Word count goal": "Words written today against your goal.",
  "Currency converter": "Convert currencies at the European Central Bank's latest rate.",
  Search: "Search apps, files, settings and the web from your desktop.",
  Snippets: "Text you paste often, ready to copy.",
  "1% lows": "The dips your average FPS hides.",
  "GPU temperature": "How hot your graphics card is running.",
  "Friends online": "Who's online and what they're playing.",
  "Session timer": "How long you've been playing.",
  Latency: "Ping to any server you add.",
  "Controller battery": "Charge left in your controller.",
  "Download queue": "Steam game downloads and how long they'll take.",
  Screenshot: "Your latest screenshot, ready to share.",
  "Clip recorder": "Save the last 30 seconds of play.",
  Chat: "Your stream's chat, next to the game.",
  "Dropped frames": "Frames OBS lost on the way to your viewers.",
  "Scene switcher": "Switch stream scenes from the dock.",
  "Mic level": "Your mic level in OBS, so you know it's on.",
  "Stream schedule": "When you're live next.",
  "Goal tracker": "Progress to your follower or sub goal.",
  Recording: "Whether OBS is recording, and for how long.",
  "X followers": "Followers and the week's change.",
  "TikTok followers": "Followers and the week's change.",
  "Export progress": "The file being written, its size so far and speed, then Open folder.",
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
  Notifications: "How many notifications wait, and from which apps.",
  "Sports scores": "Live scores for your teams.",
  "Photo frame": "A slow slideshow of photos you pick.",
  Downloads: "What's downloading and what just finished.",
  Emoji: "The emoji you use most, one click to copy.",
  "QR code": "A link, your Wi-Fi or any text as a code your phone can scan.",
  "Day progress": "How much of the day, week, month and year has gone.",
  Tides: "High and low water for a place you pick.",
  "Top apps": "The apps working your PC hardest right now.",
  "Quick settings": "The switches you reach for most, one click each.",
  Microphone: "One switch that mutes your mic for every app.",
  "Device batteries": "Every battery your PC can see, in one place.",
  "Disk activity": "How hard your drive is working right now.",
  "Power mode": "The Windows power mode, one click from the desktop.",
  "Keyboard layout": "The layout you're typing in, and a quick switch.",
  "Camera and mic": "Which apps can see or hear you right now.",
  "Unread mail": "New mail across your inboxes, without opening them.",
  "Window layouts": "Snap open windows into a layout with one click.",
};

/** What a widget needs before it shows your own numbers. Widgets not listed need neither a sign-in nor a running app. */
const NEEDS: Record<string, string> = {
  Paddle: "A Paddle API key, read only",
  Polar: "A Polar access token, read only",
  Gumroad: "A Gumroad sign-in",
  "Lemon Squeezy": "A Lemon Squeezy API key, read only",
  "Dodo Payments": "A Dodo Payments API key, read only",
  "Dub links": "A Dub API key",
  Resend: "A Resend API key",
  Gmail: "A Gmail sign-in, read only",
  OpenCode: "OpenCode on this PC",
  GLM: "A Z.ai API key",
  "Claude Code usage": "Claude Code on this PC",
  "Codex usage": "A Codex sign-in",
  "Grok Build": "A Grok Build sign-in",
  Grok: "A Grok sign-in",
  "AI limits": "Your AI coding tools, signed in or on this PC",
  DeepSeek: "A DeepSeek API key",
  ChatGPT: "A ChatGPT sign-in",
  Gemini: "A Google sign-in",
  "GitHub Copilot": "GitHub sign-in",
  Antigravity: "A Google sign-in",
  "Devin Desktop": "A Devin Desktop sign-in",
  "Mistral Vibe": "A Mistral sign-in",
  "Shopify orders": "A read-only Shopify app key",
  "Site visitors": "A Plausible API key",
  "Total revenue": "Read-only keys for Stripe, Paddle or Lemon Squeezy",
  "Search Console": "A Google Search Console property",
  "Supabase usage": "A Supabase access token",
  "LeetCode streak": "Your public LeetCode profile name",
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
  "Live users": "Plausible sign-in",
  "Sentry errors": "Sentry sign-in",
  "Calendar - Today": "Your calendar, linked in the app",
  "Next event": "Your calendar, linked in the app",
  // Truth check (Lane 5, rows 40, 52, 54 to 58, 60, 65): what these read from.
  Month: "Your calendar, linked in the app",
  Latency: "A server's address",
  "Live timer": "OBS on this PC",
  "Dropped frames": "OBS on this PC",
  "Mic level": "OBS on this PC",
  Bitrate: "OBS on this PC",
  Recording: "OBS on this PC",
  "Build status": "GitHub sign-in",
  Notifications: "Notification access in Windows",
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
  "Unread mail": "Gmail or Outlook, read only",
  "Photo frame": "A folder on this PC or in OneDrive",
  Tides: "A place with public tide data",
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
 * Titles for the S card (164px, 16px padding): the header holds a 16px icon,
 * a 6px gap, the title and, on a coming-soon card, the Soon chip. These are
 * the short S titles exactly as the Figma round 15 S widgets show them (many
 * name the thing, not the widget: "Pasta", "Lisbon", "USD to EUR"); a title
 * that still runs long ends in an ellipsis, as in Figma. M and L cards,
 * search and the panel keep the full name.
 */
const SHORT: Record<string, string> = {
  // Figma round 15 S titles.
  "YouTube channel counter": "Subscribers",
  "X followers": "Followers",
  "TikTok followers": "Followers",
  "Currency converter": "Convert",
  "Headphone battery": "Aura Buds Pro",
  "Room temperature": "Office",
  "Word count goal": "Words",
  "Dropped frames": "Dropped",
  "Scene switcher": "Scene",
  "Screen recorder": "Record",
  "Exchange rates": "USD to EUR",
  "Crypto watchlist": "Ethereum",
  "Crypto price": "Bitcoin",
  "Price alert": "BTC above",
  "Forex pairs": "EUR/USD",
  "Market hours": "Forex",
  "Stock ticker": "FLDN",
  "MT5 positions": "MT5",
  "Time zones": "Lisbon",
  Flight: "AU 214",
  "Packing list": "Packing",
  Transit: "Line 3",
  Commute: "To work",
  "Sports scores": "Live, 67'",
  "Bills due": "Next bill",
  "Savings goal": "Trip",
  Timer: "Pasta",
  "Quick note": "Note",
  "Unit converter": "Length",
  "Disk space": "Disk C:",
  Date: "Saturday",
  "Next event": "Next",
  "Join meeting": "Video call",
  Holidays: "Next holiday",
  Waveform: "Low Tide Study",
  "Audio output": "Output",
  "Quick settings": "Toggles",
  Microphone: "Mic",
  "Fan speed": "Fans",
  "Power mode": "Power",
  "Camera and mic": "Camera",
  "Recent files": "Recent",
  Latency: "Ping",
  "Mic level": "Mic",
  "Goal tracker": "Goal",
  "Pen pressure": "Pen",
  "Colour codes": "Colour picker",
  "Pull requests": "PRs",
  "Regex tester": "Regex",
  "Stand up": "Stand",
  "Weather alerts": "Alert",
  "GitHub Copilot": "Copilot",
  "Devin Desktop": "Devin",
  // Short forms for S cards Figma doesn't draw (they sit beside the Soon chip).
  "Total revenue": "Revenue",
  "Mistral Vibe": "Mistral",
  "Photo frame": "Photos",
  "Moon phase": "Moon",
  "Day progress": "Day",
  "Focus blocks": "Focus",
  "Habit tracker": "Habits",
  "Unread mail": "Mail",
  "Window layouts": "Layouts",
  "Friends online": "Friends",
  "Clip recorder": "Clips",
  "Render queue": "Renders",
  "Font preview": "Fonts",
  Thermostat: "Heating",
  "Countdown to event": "Countdown",
  "Instagram followers": "Instagram",
  "Claude Code usage": "Claude Code",
  "Sunrise and sunset": "Daylight",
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
  "Quote of the day": "Quote",
  "Product Hunt rank": "Rank",
  "Export progress": "Export",
  "Scenes at home": "Scenes",
  "Trip countdown": "Trip",
  "JSON formatter": "JSON",
  "Break reminder": "Breaks",
  "Hourly forecast": "Hourly",
  "Network speed": "Network",
  "Quick launcher": "Launcher",
  "Netlify deploys": "Netlify",
  "Shopify orders": "Orders",
  "Site visitors": "Visitors",
  "Search Console": "Clicks",
  "Supabase usage": "Database",
  "LeetCode streak": "LeetCode",
  "Keyboard layout": "Keyboard",
};

const tagList = (s?: string) => (s ? s.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean) : []);

const L = true;
const S = false;

/**
 * Truth check (Lane 5, 23 Dec): two launch widgets ship only if the release has them. File shelf is
 * app PR #135; Netlify deploys needs the owner's Netlify client ID in the build. Set either to false
 * and every count on the site follows (109 at launch becomes 108).
 */
export const IN_RELEASE = { fileShelf: true, netlify: true } as const;

/**
 * The six widgets the site playground really has. Only these get "Add to
 * dock"; every other launch widget says "In the app at launch". The
 * playground's System widget shows CPU load, so it stands for "CPU".
 */
const IN_PLAYGROUND: Record<string, WidgetId> = {
  Clock: "clock",
  Weather: "weather",
  "Now playing": "nowplaying",
  "Calendar - Today": "calendar",
  "Focus timer": "pomodoro",
  CPU: "system",
};

type Row = [name: string, launch: boolean, size: CatalogSize, featured?: string];

const RAW: [WidgetCategory, Row[]][] = [
  [
    // For vibe coders, developers and founders (2026-12-02, owner; Figma 2026-12-07).
    // At launch (9): Claude Code usage, Dev servers, Vercel and Netlify deploys,
    // Docker, GitHub streak, PRs, CI and stars. The rest are coming soon. Cursor
    // requests merged into Grok Build (Cursor was renamed Grok Build on 30 Nov
    // 2026; the Cursor logo stays).
    "Builders",
    [
      ["Claude Code usage", L, "M", "Today's tokens and your current block, read from local files."],
      ["GitHub streak", L, "M", "Your contribution graph and streak, right on your desktop."],
      ["Dev servers", L, "M", "Dev servers on ports 3000 to 9000, one click to open."],
      ["Vercel deploys", S, "M"],
      ["Docker containers", L, "L"],
      ["GitHub PRs", L, "S"],
      ["GitHub CI", L, "S"],
      ["GitHub stars", L, "S"],
      ["Netlify deploys", IN_RELEASE.netlify, "S"],
      ["Codex usage", S, "S"],
      ["Grok", S, "S"],
      ["Grok Build", S, "S"],
      ["API spend", S, "M"],
      ["Jira tickets", S, "M"],
      ["Slack unread", S, "S"],
      ["Linear issues", S, "M"],
      ["Next meeting", S, "M"],
      ["Stripe revenue", S, "M"],
      ["Live users", S, "S"],
      ["Product Hunt rank", S, "S"],
      ["Sentry errors", S, "S"],
      ["Uptime status", S, "S"],
      ["Shopify orders", S, "S"],
      ["Site visitors", S, "S"],
      ["AI limits", S, "S"],
      ["Total revenue", S, "M"],
      ["Search Console", S, "S"],
      ["Supabase usage", S, "S"],
      ["LeetCode streak", S, "S"],
      ["DeepSeek", S, "M"],
      ["ChatGPT", S, "S"],
      ["Gemini", S, "S"],
      ["GitHub Copilot", S, "M"],
      ["Antigravity", S, "M"],
      ["Devin Desktop", S, "M"],
      ["Mistral Vibe", S, "M"],
      // Round 18 (2026-12-08): payments, links, email and two more AI tools, all coming soon.
      ["Paddle", S, "M"],
      ["Polar", S, "S"],
      ["Gumroad", S, "S"],
      ["Lemon Squeezy", S, "M"],
      ["Dodo Payments", S, "S"],
      ["Dub links", S, "M"],
      ["Resend", S, "M"],
      ["OpenCode", S, "S"],
      ["GLM", S, "S"],
    ],
  ],
  [
    "Utilities",
    [
      ["Clipboard history", L, "M", "The last texts you copied, ready to copy again. Never saved to disk."],
      ["Screen time", L, "M", "Tracked on your PC only, never sent anywhere."],
      ["Keep awake", L, "S", "The first press keeps your PC awake for 1 hour."],
      ["Timer", L, "S"],
      ["Stopwatch", L, "S"],
      ["To-dos", L, "L"],
      ["Quick note", L, "S"],
      ["Calculator", L, "S"],
      ["Unit converter", L, "S"],
      ["Disk space", L, "M"],
      ["Colour picker", L, "M"],
      ["Battery health", L, "M"],
      ["Network speed", L, "M"],
      ["Headphone battery", L, "M"],
      // Round 18: Downloads, Screenshots and Commands at launch, all local.
      ["Downloads", L, "M"],
      ["Screenshots", L, "M"],
      ["Commands", L, "M"],
      // 2026-12-16 (Figma 930:41220): links to files kept on this PC, never copies.
      ["File shelf", IN_RELEASE.fileShelf, "M"],
      ["Photo frame", S, "M"],
      ["Emoji", S, "M"],
      ["QR code", S, "M"],
      // 2026-12-16 (Figma 937:43850), coming soon. Round 35 (owner): in Utilities, not Productivity.
      ["Voice memo", S, "M"],
    ],
  ],
  [
    "Time",
    [
      ["Clock", L, "M", "Big, clear time with the date above it."],
      ["Analog clock", L, "L", "A quiet clock face for a corner of your desktop."],
      ["World clock", L, "M", "Your people's time zones at a glance."],
      ["Date", L, "S"],
      ["Alarm", L, "S"],
      ["Sunrise and sunset", L, "M"],
      ["Week number", L, "M"],
      ["Moon phase", S, "M"],
      ["Day progress", S, "M"],
    ],
  ],
  [
    "Weather",
    [
      ["Weather", L, "L", "Now, feels like, and today's high and low."],
      ["Hourly forecast", L, "M", "The next six hours, hour by hour."],
      ["5-day forecast", L, "M", "Highs and lows for today and the next four days."],
      ["Air quality", S, "S"],
      ["UV index", L, "S"],
      ["Wind", L, "M"],
      ["Rain radar", S, "M"],
      ["Pollen", S, "S"],
      ["Weather alerts", S, "S"],
      ["Tides", S, "M"],
    ],
  ],
  [
    "Calendar",
    [
      ["Calendar - Today", L, "M", "What's on today, in order."],
      ["Month", L, "L", "The whole month, today marked, with your calendar's events."],
      ["Next event", L, "S"],
      ["Join meeting", L, "S"],
      ["Week agenda", L, "M", "Your next seven days of events at a glance."],
      ["Holidays", L, "S"],
      ["Time until", L, "S"],
      ["Birthdays", S, "M"],
      ["Countdown to event", S, "M"],
      ["Focus blocks", S, "M"],
    ],
  ],
  [
    "Music",
    [
      ["Now playing", L, "L", "Art, track and controls for whatever plays."],
      ["Up next", S, "M", "The next few tracks in the queue."],
      ["Mini player", L, "M", "Play, skip and scrub in one slim strip."],
      ["Volume", L, "S"],
      ["Audio output", L, "S"],
      ["Recently played", L, "S"],
      ["Waveform", L, "S"],
      ["Sleep timer", L, "M"],
      ["Lyrics", S, "M"],
      ["Equaliser", S, "M"],
    ],
  ],
  [
    "System",
    [
      ["CPU", L, "L", "Load over the last minute, and how busy each core is."],
      ["Wi-Fi", L, "M"],
      ["Memory", L, "S", "How much RAM is in use right now."],
      ["GPU", L, "S"],
      ["Battery", L, "M"],
      ["Bluetooth", L, "S"],
      ["Brightness", L, "S"],
      ["Temperatures", S, "M"],
      ["Warm screen", L, "S"],
      ["Recycle Bin", L, "M"],
      ["Uptime", L, "S"],
      ["Fan speed", S, "S"],
      ["Windows updates", S, "M"],
      ["Top apps", S, "M"],
      ["Quick settings", S, "S"],
      ["Microphone", S, "S"],
      ["Device batteries", S, "M"],
      ["Disk activity", S, "S"],
      ["Power mode", S, "S"],
      ["Keyboard layout", S, "S"],
      ["Camera and mic", S, "S"],
    ],
  ],
  [
    "Productivity",
    [
      ["Focus timer", L, "M", "Pomodoro rounds, with a ring that shows the time left."],
      ["Sticky note", L, "L"],
      ["Quick launcher", L, "M", "Your most used apps, and any you add, one click away."],
      ["Search", L, "M"],
      ["Pinned files", L, "M"],
      ["Recent files", L, "S"],
      ["Do not disturb", L, "S"],
      ["Currency converter", L, "S"],
      ["Habit tracker", S, "M"],
      ["Word count goal", S, "S"],
      ["Snippets", S, "M"],
      ["Unread mail", S, "M"],
      ["Gmail", S, "M"],
      ["Window layouts", S, "M"],
    ],
  ],
  [
    "Gaming",
    [
      ["FPS counter", S, "L", "Frames per second, big enough to read mid-game."],
      ["GPU temperature", L, "M"],
      ["Latency", L, "S"],
      ["1% lows", S, "S"],
      ["Frame time graph", S, "M", "Spot the stutter before you feel it."],
      ["Session timer", L, "M"],
      ["Game library", L, "L", "Recent games, ready to launch."],
      ["Download queue", L, "M"],
      ["Controller battery", L, "S"],
      ["Screenshot", L, "S"],
      ["Friends online", S, "M"],
      ["Clip recorder", S, "M"],
    ],
  ],
  [
    "Streaming",
    [
      ["Live timer", L, "L", "How long you've been live in OBS."],
      ["Viewer count", S, "M", "Who's watching, updated as it changes."],
      ["Dropped frames", L, "S"],
      ["Mic level", L, "S"],
      ["Bitrate", L, "M", "OBS upload bitrate over time, so drops stand out."],
      ["Stream schedule", S, "M"],
      ["Recording", L, "M"],
      ["Chat", S, "M"],
      ["Scene switcher", S, "S"],
      ["Goal tracker", S, "S"],
    ],
  ],
  [
    // Follower counts (2026-12-03, owner): YouTube at launch, the rest coming soon.
    "Social",
    [
      ["YouTube channel counter", S, "L", "Subscribers and this week's views, next to your apps."],
      ["Instagram followers", S, "M", "Followers and the week's change, at a glance."],
      ["X followers", S, "S"],
      ["TikTok followers", S, "M"],
    ],
  ],
  [
    "Creative",
    [
      ["Palette", L, "L", "Keep a project's colours one click away."],
      ["Export progress", L, "M"],
      ["Ruler", L, "S"],
      ["Contrast checker", L, "S"],
      ["Reference image", L, "M", "Pin a reference above your canvas."],
      ["Render queue", S, "M"],
      ["Font preview", S, "M"],
      ["Pen pressure", S, "S"],
      ["Screen recorder", S, "S"],
    ],
  ],
  [
    "Code",
    [
      ["Git branch", L, "M", "The branch you're on and how far ahead."],
      ["Port monitor", L, "L"],
      ["Colour codes", L, "S"],
      ["UUID", L, "S"],
      ["Build status", L, "M", "Your latest GitHub Actions build, passing or failing."],
      ["JSON formatter", L, "M", "Paste JSON, get it tidy."],
      ["Base64", L, "M"],
      ["Terminal", S, "M"],
      ["Pull requests", S, "S"],
      ["Regex tester", S, "S"],
    ],
  ],
  [
    "Health",
    [
      ["Break reminder", L, "M", "A nudge to step away, on your schedule."],
      ["Eye rest", L, "L"],
      ["Stand up", L, "M"],
      ["Water", L, "M", "Count glasses with one click."],
      ["Breathing", L, "M"],
      ["Steps", S, "M"],
      ["Sleep", S, "M"],
    ],
  ],
  [
    "Home",
    [
      ["Lights", S, "L", "Switch the desk lamp without your phone."],
      ["Thermostat", S, "M", "Nudge the heating from the dock."],
      ["Room temperature", S, "S"],
      ["Doorbell", S, "S"],
      ["Plugs", S, "M"],
      ["Scenes at home", S, "M"],
    ],
  ],
  [
    "Money",
    [
      // Round 15: Subscriptions moves up beside the rates, as in Figma.
      ["Exchange rates", L, "L", "The rates you check, from the European Central Bank, which publishes them free on its site."],
      ["Subscriptions", S, "M"],
      ["Bills due", S, "S"],
      ["Budget", S, "M"],
      ["Savings goal", S, "S"],
    ],
  ],
  [
    // Markets (2026-12-03, owner): crypto at launch; forex, stocks, market hours
    // and MetaTrader 5 coming soon. 2026-12-22 (owner): crypto is coming soon too, so
    // Trading has nothing at launch. Round 15: the watchlist shows at S as its
    // top coin (Ethereum, where Figma's desk puts it); forex, MT5 are S on the desk.
    "Trading",
    [
      ["Crypto price", S, "L"],
      ["Price alert", S, "M", "Set a price for a coin and get a nudge when it crosses."],
      ["Crypto watchlist", S, "S", "Your coins in one list, with today's move."],
      ["Forex pairs", S, "S"],
      ["Market hours", S, "S"],
      ["Stock ticker", S, "S"],
      ["MT5 positions", S, "S"],
    ],
  ],
  [
    "Travel",
    [
      ["Time zones", L, "L", "The time in other cities, and when to call."],
      ["Trip countdown", L, "M", "Days to go, on the dock."],
      ["Flight", S, "S"],
      ["Packing list", S, "S"],
      ["Transit", S, "S"],
      ["Commute", S, "S"],
    ],
  ],
  [
    "News",
    [
      ["Headlines", L, "M", "The latest stories from the feeds you pick."],
      ["RSS feed", L, "L"],
      ["Quote of the day", L, "S", "One line to start the day."],
      ["Read later", L, "S"],
      ["On this day", L, "S"],
      ["Notifications", L, "S"],
      ["Word of the day", L, "S"],
      ["Sports scores", S, "S"],
    ],
  ],
];

export const WIDGET_CATALOG: CatalogWidget[] = RAW.flatMap(([category, list]) =>
  list.map(([name, launch, size, featured]) => ({
    name,
    category,
    launch,
    size,
    family: IN_PLAYGROUND[name] ?? null,
    ...(featured ? { featured } : {}),
    ...(BRANDS[name] ? { brands: BRANDS[name] } : {}),
    group: GROUP_OF[category],
    line: featured ?? LINES[name] ?? "",
    tags: [...new Set([...tagList(TAGS[name]), ...tagList(CATEGORY_TAGS[category])])],
    ...(NEEDS[name] ? { needs: NEEDS[name] } : {}),
    // Truth check (Lane 5, row 22): in the app every launch widget has a dock tile too, L included.
    // Coming-soon ones keep the old rule: large ones on the desktop, the playground six in the dock.
    lives: launch || size !== "L" || IN_PLAYGROUND[name] ? ("both" as const) : ("desktop" as const),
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
 * Sizes mix S, M and L.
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
  "Calendar - Today",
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

/** Every count in copy comes from here, never from a number typed by hand. */
export const CATALOG_LAUNCH = WIDGET_CATALOG.filter((w) => w.launch).length;
/** Every widget listed, at launch or coming soon. */
export const CATALOG_TOTAL = WIDGET_CATALOG.length;
export const CATALOG_SOON = CATALOG_TOTAL - CATALOG_LAUNCH;

/** The one widget count line (round 25, owner): "109 widgets at launch, 225 designed", from the counts above. */
export const WIDGET_COUNT_LINE = `${CATALOG_LAUNCH} widgets ${IN_THE_APP}, ${CATALOG_TOTAL} designed`;

/** One line per category, under its name on /widgets (Figma, Widgets page). Round 44 (owner): each leads with
 * what works at launch; coming-soon widgets only as "on the way" (a desk with none at launch says so first). */
export const CATEGORY_BLURB: Record<WidgetCategory, string> = {
  Builders: "For vibe coders, developers and founders: Claude Code limits, repos, CI, deploys and local servers, with revenue and launch numbers on the way.",
  Utilities: "The small tools you reach for all day: timers, your clipboard, notes and sums, and how your PC is holding up.",
  Time: "Clocks for here and elsewhere, the date and week, alarms and how much daylight is left.",
  Weather: "The hours and days ahead, UV and wind, for the city you pick.",
  Calendar: "The next event, the week ahead, the month and the call to join, from the calendars you already use.",
  Music: "What is playing, what you played and where the sound goes, with Spotify or any app that plays through Windows.",
  System: "Wi-Fi, Bluetooth, brightness and what your PC is working on: CPU, memory, GPU and battery.",
  Productivity: "Notes, files, focus and one box to open anything, so the work stays on the desk and not in menus.",
  Gaming: "GPU temperature, ping, how long you've played, your library and downloads, in the dock and on the desktop.",
  Streaming: "How long you have been live and whether the stream is healthy, without switching to OBS, with viewers and your schedule on the way.",
  Social: "On the way: your channel and follower counts, with the week's change, without opening the app.",
  Creative: "Palettes, references, exports and quick checks that sit next to your canvas.",
  Code: "Branches, builds, ports and small dev tools that sit next to your editor.",
  Health: "Small nudges to take a break, drink water, stand up and rest your eyes.",
  Home: "On the way: lights, heating, the front door and plugs, a glance from the desk.",
  Money: "Exchange rates today, with budgets, bills and savings on the way.",
  Trading: "On the way: crypto prices, a watchlist and price alerts, then stocks, forex and positions.",
  Travel: "Time zones and the days to your next trip, with flights and commutes on the way.",
  News: "New stories from the feeds you follow and what you saved to read, plus a word, a quote and a date in history.",
};

/** Total, at launch and coming soon for a list of widgets. */
export function countOf(list: CatalogWidget[]) {
  const launch = list.filter((w) => w.launch).length;
  return { total: list.length, launch, soon: list.length - launch };
}

/** Per category, in catalogue order. */
export const CATEGORY_COUNT = Object.fromEntries(
  CATALOG_CATEGORIES.map((c) => [c, countOf(WIDGET_CATALOG.filter((w) => w.category === c))]),
) as Record<WidgetCategory, ReturnType<typeof countOf>>;

/**
 * Round 34 (owner): Figma is the source of truth for a category's count. The data has 21
 * Utilities widgets (18 at launch); Figma has 20 (15). Until the owner has compared the two
 * lists, the Utilities desk shows Figma's count. Remove the entry once the data matches.
 */
export const FIGMA_CATEGORY_COUNT: Partial<Record<WidgetCategory, { total: number; launch: number }>> = {
  // Round 43 (owner): every pill comes from the data. WhatsApp is gone (no fair route for personal
  // accounts) and Figma is adding the other 10 to its desks, so no override is left.
};

/** "36 widgets, 9 at launch", "6 widgets, all coming soon", "12 widgets, all at launch". */
export function categoryPill(c: { total: number; launch: number }) {
  const n = `${c.total} widget${c.total === 1 ? "" : "s"}`;
  if (c.launch === 0) return `${n}, all coming soon`;
  if (c.launch === c.total) return `${n}, all ${IN_THE_APP}`;
  return `${n}, ${c.launch} ${IN_THE_APP}`;
}

/** Whether any of these widgets shows a brand name and logo (and so needs NOT_AFFILIATED). */
export const anyBranded = (list: CatalogWidget[]) => list.some((w) => w.brands?.length);

{
  const seen = new Set<string>();
  for (const w of WIDGET_CATALOG) {
    if (seen.has(w.name)) throw new Error(`Widget catalogue lists ${w.name} twice`);
    seen.add(w.name);
  }
  for (const [label, map] of [["Brand", BRANDS], ["Tag", TAGS], ["Line", LINES], ["Needs", NEEDS], ["Tint", TINT], ["Short", SHORT]] as const)
    for (const n of Object.keys(map)) if (!seen.has(n)) throw new Error(`${label} entry for ${n}, which isn't in the catalogue`);
  for (const w of WIDGET_CATALOG) if (!w.line) throw new Error(`Widget ${w.name} has no line`);
}

