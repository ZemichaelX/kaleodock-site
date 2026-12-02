/**
 * The widget catalogue shown on the site.
 *
 * NEEDS THE OWNER'S SIGN-OFF BEFORE LAUNCH: every entry with launch: true is
 * a promise that the widget ships at launch. Names are generic on purpose; a
 * widget that talks to a named service should only be listed once that
 * integration is real.
 */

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

export type CatalogWidget = { name: string; category: WidgetCategory; launch: boolean };

const L = true;
const S = false;

const RAW: [WidgetCategory, [string, boolean][]][] = [
  ["Time", [["Clock", L], ["Analog clock", L], ["World clock", L], ["Date", L], ["Stopwatch", L], ["Countdown", L], ["Alarm", L], ["Sunrise and sunset", L], ["Week number", L], ["Moon phase", S]]],
  ["Weather", [["Weather", L], ["Hourly forecast", L], ["5-day forecast", L], ["Rain radar", S], ["Air quality", L], ["UV index", L], ["Wind", L], ["Pollen", S], ["Weather alerts", S]]],
  ["Music", [["Now playing", L], ["Up next", L], ["Lyrics", S], ["Volume", L], ["Audio output", L], ["Equaliser", S], ["Recently played", L], ["Waveform", L], ["Sleep timer", L], ["Mini player", L]]],
  ["Calendar", [["Today", L], ["Next event", L], ["Month", L], ["Week agenda", L], ["Join meeting", L], ["Birthdays", S], ["Holidays", L], ["Time until", L], ["Focus blocks", S]]],
  [
    "System",
    [
      ["CPU", L],
      ["GPU", L],
      ["Memory", L],
      ["Disk space", L],
      ["Network speed", L],
      ["Battery", L],
      ["Temperatures", L],
      ["Fan speed", S],
      ["Wi-Fi", L],
      ["Bluetooth", L],
      ["Brightness", L],
      ["Night light", L],
      ["Clipboard", L],
      ["Recycle Bin", L],
      ["Uptime", L],
      ["Windows updates", S],
    ],
  ],
  [
    "Productivity",
    [
      ["Focus timer", L],
      ["To-do", L],
      ["Quick note", L],
      ["Sticky note", L],
      ["Pinned files", L],
      ["Recent files", L],
      ["Screen time", L],
      ["Do Not Disturb", L],
      ["Habit tracker", S],
      ["Word count goal", S],
      ["Quick launcher", L],
      ["Calculator", L],
      ["Unit converter", L],
      ["Currency converter", L],
      ["Search", L],
      ["Snippets", S],
    ],
  ],
  [
    "Gaming",
    [
      ["FPS counter", L],
      ["1% lows", L],
      ["GPU temperature", L],
      ["Frame time graph", L],
      ["Game library", L],
      ["Friends online", S],
      ["Session timer", L],
      ["Latency", L],
      ["Controller battery", L],
      ["Download queue", L],
      ["Screenshot", L],
      ["Clip recorder", S],
    ],
  ],
  [
    "Streaming",
    [
      ["Live timer", L],
      ["Viewer count", L],
      ["Chat", S],
      ["Bitrate", L],
      ["Dropped frames", L],
      ["Scene switcher", S],
      ["Mic level", L],
      ["Stream schedule", L],
      ["Goal tracker", S],
      ["Recording", L],
    ],
  ],
  [
    "Creative",
    [
      ["Colour picker", L],
      ["Palette", L],
      ["Export progress", L],
      ["Render queue", S],
      ["Font preview", S],
      ["Reference image", L],
      ["Ruler", L],
      ["Pen pressure", S],
      ["Screen recorder", S],
      ["Contrast checker", L],
    ],
  ],
  [
    "Code",
    [
      ["Git branch", L],
      ["Build status", L],
      ["Pull requests", S],
      ["Terminal", S],
      ["Port monitor", L],
      ["JSON formatter", L],
      ["Colour codes", L],
      ["Base64", L],
      ["UUID", L],
      ["Regex tester", S],
    ],
  ],
  ["Health", [["Break reminder", L], ["Water", L], ["Stand up", L], ["Breathing", L], ["Eye rest", L], ["Steps", S], ["Sleep", S]]],
  ["Home", [["Lights", S], ["Thermostat", S], ["Doorbell", S], ["Room temperature", S], ["Plugs", S], ["Scenes at home", S]]],
  ["Money", [["Stocks", L], ["Crypto", S], ["Exchange rates", L], ["Budget", S], ["Subscriptions", S], ["Bills due", S], ["Savings goal", S]]],
  ["Travel", [["Flight", S], ["Commute", S], ["Time zones", L], ["Packing list", S], ["Trip countdown", L], ["Transit", S]]],
  ["News", [["Headlines", L], ["RSS feed", L], ["Read later", L], ["Quote of the day", L], ["Word of the day", L], ["On this day", L], ["Notifications", L]]],
];

export const WIDGET_CATALOG: CatalogWidget[] = RAW.flatMap(([category, list]) => list.map(([name, launch]) => ({ name, category, launch })));

export const CATALOG_LAUNCH = WIDGET_CATALOG.filter((w) => w.launch).length;

// The catalogue must back up the headline.
if (CATALOG_LAUNCH < WIDGETS_AT_LAUNCH) throw new Error(`Widget catalogue lists ${CATALOG_LAUNCH} launch widgets, fewer than WIDGETS_AT_LAUNCH`);
