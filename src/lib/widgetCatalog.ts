/**
 * The widget catalogue shown on the site.
 *
 * NEEDS THE OWNER'S SIGN-OFF BEFORE LAUNCH: every entry with launch: true is
 * a promise that the widget ships at launch. Names are generic on purpose; a
 * widget that talks to a named service should only be listed once that
 * integration is real.
 */

import type { WidgetId } from "./scenes";

/** Copy reads these; never write the numbers by hand. */
export const WIDGETS_AT_LAUNCH = 100;
export const WIDGETS_PLANNED = 200;
/** "100+ widgets at launch, 200+ on the way" */
export const WIDGET_COUNT_LINE = `${WIDGETS_AT_LAUNCH}+ widgets at launch, ${WIDGETS_PLANNED}+ on the way`;

export type WidgetCategory =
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
  | "Money"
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
  /**
   * The site playground's nearest widget, used by "Add to dock". The
   * playground has six; null means there is no sensible stand-in, and the
   * site says "In the app at launch" instead.
   */
  family: WidgetId | null;
  /** Featured at the top of its category, with a one-line note. */
  featured?: string;
};

const L = true;
const S = false;

// Families, short so the table stays readable.
const C: WidgetId = "clock";
const W: WidgetId = "weather";
const N: WidgetId = "nowplaying";
const K: WidgetId = "calendar";
const Y: WidgetId = "system";
const P: WidgetId = "pomodoro";
const X = null;

type Row = [name: string, launch: boolean, shape: WidgetShape, family: WidgetId | null, featured?: string];

const RAW: [WidgetCategory, Row[]][] = [
  [
    "Time",
    [
      ["Clock", L, "m", C, "Big, clear time with the date under it."],
      ["Analog clock", L, "s", C, "A quiet face for the corner of the dock."],
      ["World clock", L, "w", C, "Your people's time zones at a glance."],
      ["Date", L, "s", C],
      ["Stopwatch", L, "s", C],
      ["Countdown", L, "s", C],
      ["Alarm", L, "s", C],
      ["Sunrise and sunset", L, "m", C],
      ["Week number", L, "s", K],
      ["Moon phase", S, "s", C],
    ],
  ],
  [
    "Weather",
    [
      ["Weather", L, "m", W, "Now, feels like, and today's high and low."],
      ["Hourly forecast", L, "m", W, "The next six hours, hour by hour."],
      ["5-day forecast", L, "w", W, "Highs and lows for the week ahead."],
      ["Rain radar", S, "s", W],
      ["Air quality", L, "s", W],
      ["UV index", L, "s", W],
      ["Wind", L, "s", W],
      ["Pollen", S, "s", W],
      ["Weather alerts", S, "s", W],
    ],
  ],
  [
    "Music",
    [
      ["Now playing", L, "w", N, "Art, track and controls for whatever plays."],
      ["Up next", L, "m", N, "The next few tracks in the queue."],
      ["Lyrics", S, "m", N],
      ["Volume", L, "s", N],
      ["Audio output", L, "s", N],
      ["Equaliser", S, "m", N],
      ["Recently played", L, "s", N],
      ["Waveform", L, "s", N],
      ["Sleep timer", L, "s", N],
      ["Mini player", L, "m", N, "Play, skip and scrub in one slim strip."],
    ],
  ],
  [
    "Calendar",
    [
      ["Today", L, "m", K, "What's on today, in order."],
      ["Next event", L, "s", K],
      ["Month", L, "w", K, "The whole month, today marked."],
      ["Week agenda", L, "m", K, "Five days of meetings side by side."],
      ["Join meeting", L, "s", K],
      ["Birthdays", S, "s", K],
      ["Holidays", L, "s", K],
      ["Time until", L, "s", K],
      ["Focus blocks", S, "m", K],
    ],
  ],
  [
    "System",
    [
      ["CPU", L, "w", Y, "Load over the last minute, per core."],
      ["GPU", L, "s", Y],
      ["Memory", L, "s", Y, "How much RAM is in use right now."],
      ["Disk space", L, "s", Y],
      ["Network speed", L, "m", Y, "Down and up, live."],
      ["Battery", L, "s", Y],
      ["Temperatures", L, "s", Y],
      ["Fan speed", S, "s", Y],
      ["Wi-Fi", L, "s", Y],
      ["Bluetooth", L, "s", Y],
      ["Brightness", L, "s", Y],
      ["Night light", L, "s", Y],
      ["Clipboard", L, "m", X],
      ["Recycle Bin", L, "s", X],
      ["Uptime", L, "s", Y],
      ["Windows updates", S, "s", Y],
    ],
  ],
  [
    "Productivity",
    [
      ["Focus timer", L, "m", P, "Pomodoro rounds with a ring you can read across the room."],
      ["To-do", L, "w", X, "A short list you can tick off from the dock."],
      ["Quick note", L, "s", X],
      ["Sticky note", L, "s", X],
      ["Pinned files", L, "m", X],
      ["Recent files", L, "s", X],
      ["Screen time", L, "m", Y],
      ["Do Not Disturb", L, "s", P],
      ["Habit tracker", S, "m", X],
      ["Word count goal", S, "s", X],
      ["Quick launcher", L, "m", X, "Your four most used apps, one click away."],
      ["Calculator", L, "s", X],
      ["Unit converter", L, "s", X],
      ["Currency converter", L, "s", X],
      ["Search", L, "m", X],
      ["Snippets", S, "s", X],
    ],
  ],
  [
    "Gaming",
    [
      ["FPS counter", L, "s", Y, "Frames per second, big enough to read mid-game."],
      ["1% lows", L, "s", Y],
      ["GPU temperature", L, "s", Y],
      ["Frame time graph", L, "w", Y, "Spot the stutter before you feel it."],
      ["Game library", L, "m", X, "Recent games, ready to launch."],
      ["Friends online", S, "m", X],
      ["Session timer", L, "s", P],
      ["Latency", L, "s", Y],
      ["Controller battery", L, "s", Y],
      ["Download queue", L, "m", Y],
      ["Screenshot", L, "s", X],
      ["Clip recorder", S, "s", X],
    ],
  ],
  [
    "Streaming",
    [
      ["Live timer", L, "m", Y, "How long you've been live."],
      ["Viewer count", L, "s", Y, "Who's watching, updated as it changes."],
      ["Chat", S, "w", X],
      ["Bitrate", L, "m", Y, "Upload bitrate over time, so drops stand out."],
      ["Dropped frames", L, "s", Y],
      ["Scene switcher", S, "m", X],
      ["Mic level", L, "s", Y],
      ["Stream schedule", L, "m", K],
      ["Goal tracker", S, "s", X],
      ["Recording", L, "s", Y],
    ],
  ],
  [
    "Creative",
    [
      ["Colour picker", L, "m", X, "Pick any pixel on screen, copy the hex."],
      ["Palette", L, "m", X, "Keep a project's colours one click away."],
      ["Export progress", L, "s", X],
      ["Render queue", S, "m", X],
      ["Font preview", S, "s", X],
      ["Reference image", L, "w", X, "Pin a reference above your canvas."],
      ["Ruler", L, "m", X],
      ["Pen pressure", S, "s", X],
      ["Screen recorder", S, "s", X],
      ["Contrast checker", L, "s", X],
    ],
  ],
  [
    "Code",
    [
      ["Git branch", L, "s", X, "The branch you're on and how far ahead."],
      ["Build status", L, "s", X, "Passing or failing, without opening the terminal."],
      ["Pull requests", S, "s", X],
      ["Terminal", S, "w", X],
      ["Port monitor", L, "s", X],
      ["JSON formatter", L, "m", X, "Paste JSON, get it tidy."],
      ["Colour codes", L, "s", X],
      ["Base64", L, "s", X],
      ["UUID", L, "s", X],
      ["Regex tester", S, "s", X],
    ],
  ],
  [
    "Health",
    [
      ["Break reminder", L, "s", P, "A nudge to step away, on your schedule."],
      ["Water", L, "m", X, "Count glasses with one click."],
      ["Stand up", L, "s", P],
      ["Breathing", L, "s", P],
      ["Eye rest", L, "s", P],
      ["Steps", S, "m", X],
      ["Sleep", S, "s", X],
    ],
  ],
  [
    "Home",
    [
      ["Lights", S, "s", X, "Switch the desk lamp without your phone."],
      ["Thermostat", S, "s", X, "Nudge the heating from the dock."],
      ["Doorbell", S, "s", X],
      ["Room temperature", S, "s", X],
      ["Plugs", S, "s", X],
      ["Scenes at home", S, "m", X],
    ],
  ],
  [
    "Money",
    [
      ["Stocks", L, "m", X, "A watchlist with today's move."],
      ["Crypto", S, "s", X],
      ["Exchange rates", L, "s", X, "The rates you check, always current."],
      ["Budget", S, "m", X],
      ["Subscriptions", S, "m", X],
      ["Bills due", S, "s", X],
      ["Savings goal", S, "s", X],
    ],
  ],
  [
    "Travel",
    [
      ["Flight", S, "m", X],
      ["Commute", S, "s", X],
      ["Time zones", L, "m", C, "Where your next trip's clock is at."],
      ["Packing list", S, "s", X],
      ["Trip countdown", L, "s", K, "Days to go, on the dock."],
      ["Transit", S, "s", X],
    ],
  ],
  [
    "News",
    [
      ["Headlines", L, "m", X, "Top stories from the feeds you pick."],
      ["RSS feed", L, "m", X],
      ["Read later", L, "s", X],
      ["Quote of the day", L, "m", X, "One line to start the day."],
      ["Word of the day", L, "s", X],
      ["On this day", L, "s", X],
      ["Notifications", L, "s", X],
    ],
  ],
];

export const WIDGET_CATALOG: CatalogWidget[] = RAW.flatMap(([category, list]) =>
  list.map(([name, launch, shape, family, featured]) => ({ name, category, launch, shape, family, ...(featured ? { featured } : {}) })),
);

export const CATALOG_CATEGORIES: WidgetCategory[] = RAW.map(([c]) => c);

export const CATALOG_LAUNCH = WIDGET_CATALOG.filter((w) => w.launch).length;

// The catalogue must back up the headline.
if (CATALOG_LAUNCH < WIDGETS_AT_LAUNCH) throw new Error(`Widget catalogue lists ${CATALOG_LAUNCH} launch widgets, fewer than WIDGETS_AT_LAUNCH`);
