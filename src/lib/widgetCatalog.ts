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
  | "TikTok";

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
  })),
);

export const CATALOG_CATEGORIES: WidgetCategory[] = RAW.map(([c]) => c);

export const CATALOG_LAUNCH = WIDGET_CATALOG.filter((w) => w.launch).length;
/** Every widget listed, at launch or coming soon. */
export const CATALOG_TOTAL = WIDGET_CATALOG.length;

/** Whether any of these widgets shows a brand name and logo (and so needs NOT_AFFILIATED). */
export const anyBranded = (list: CatalogWidget[]) => list.some((w) => w.brands?.length);

/**
 * The landing page's featured row, Builders first. In this order they pack
 * two full rows of an 8-column grid (one wide, five medium, two small).
 */
export const LANDING_FEATURED: CatalogWidget[] = ["Docker containers", "Claude Code usage", "GitHub streak", "Dev servers", "Vercel deploys", "Stripe revenue", "GitHub PRs", "GitHub CI"].map(
  (n) => {
    const w = WIDGET_CATALOG.find((x) => x.name === n);
    if (!w) throw new Error(`LANDING_FEATURED names ${n}, which isn't in the catalogue`);
    return w;
  },
);

{
  const seen = new Set<string>();
  for (const w of WIDGET_CATALOG) {
    if (seen.has(w.name)) throw new Error(`Widget catalogue lists ${w.name} twice`);
    seen.add(w.name);
  }
  for (const n of Object.keys(BRANDS)) if (!seen.has(n)) throw new Error(`Brand entry for ${n}, which isn't in the catalogue`);
}

// The catalogue must back up the headline.
if (CATALOG_LAUNCH < WIDGETS_AT_LAUNCH) throw new Error(`Widget catalogue lists ${CATALOG_LAUNCH} launch widgets, fewer than WIDGETS_AT_LAUNCH`);
