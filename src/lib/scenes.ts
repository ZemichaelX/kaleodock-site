import { WALL_FILES } from "./wallFiles";
import { imageSet, wallBlur, wallColor, wallFile, type WallId } from "./wallImages";

export type SceneId = "desktop" | "focus" | "game" | "stream" | "chill" | "night" | "code" | "create";
export type AppId =
  | "chrome"
  | "vscode"
  | "spotify"
  | "discord"
  | "steam"
  | "obs"
  | "notion"
  | "figma"
  | "obsidian"
  | "epic"
  | "xbox"
  | "twitch"
  | "youtube"
  | "netflix"
  | "ytmusic"
  | "firefox"
  | "folio"
  | "terminal"
  | "pinwall";
export type WidgetId =
  | "pomodoro"
  | "calendar"
  | "weather"
  | "system"
  | "nowplaying"
  | "clock"
  // Round 13: Game's and Stream's dock widgets (the Island at launch doesn't show these).
  | "fps"
  | "gputemp"
  | "livetimer"
  | "viewers"
  // Round 15: the wide dock's last three (1920 only, Figma 392:21241).
  | "github"
  | "todos"
  | "network";
export type WindowId =
  | "notes"
  | "library"
  | "party"
  | "studio"
  | "chat"
  | "player"
  | "reader"
  | "explorer"
  | "browser"
  | "editor"
  | "shell"
  | "design"
  | "board";
export type GlassStyle = "clear" | "prism" | "frost" | "solid";

export type WindowSpec = {
  id: WindowId;
  app: AppId;
  title: string;
  side: "left" | "right";
  /** CSS lengths, relative to the desktop at 1440 x 900 and scaled with clamp() */
  x: string;
  y: string;
  w: string;
  h: string;
  /** Runs down behind the dock, so the dock's glass has a window to bend. */
  behindDock?: boolean;
};

/** How much tint glass needs over a wallpaper to hold AA: "far" from trouble needs the least. */
export type WallVeil = "far" | "mid" | "near";

export type Scene = {
  id: SceneId;
  name: string;
  key: number;
  /** One line for the scene cards. */
  line: string;
  accent: string;
  /** Text colour on top of the accent (accent/on). */
  accentInk: string;
  /**
   * Round 22 accent/chip: the fill for small chips and badges that carry accent/on text
   * (the calendar's today and Now markers, counters, the selected chip). The Scene's
   * accent shifted so accentInk clears 5.6:1 on it. CSS: var(--kd-accent-chip).
   */
  accentChip: string;
  /**
   * Round 25c (owner, Figma "Kaleo - Scene" accent/chip 587:40200 and accent/on-chip 820:249): the
   * chip on a Light surface and the text on it. On a Dark surface the chip stays accentChip under
   * accentInk. CSS: tone.css picks the pair per tone (--kd-accent-chip, --kd-accent-on).
   */
  chipLight: string;
  onChip: string;
  /**
   * KD-295: the Scene's marks (a timer's ring, a bar, a dot) on a Light surface, dark enough for 3:1
   * on their own track over any wallpaper: the app's colours (kaleodock-app, design/app-tokens.json
   * marksOnLight). On a Dark surface a mark is accentHi, as in the app. CSS: var(--kd-mark), picked in tone.css.
   */
  markLight: string;
  /**
   * Round 25c accent/hi (Figma Scenes collection): the accent lifted for a dark surface, where
   * accent/tile (the selected style) is this colour under dark ink. CSS: var(--kd-accent-hi).
   */
  accentHi: string;
  /** Figma accent/text-on-light and accent/text-on-dark: the accent as text on each tone. */
  accentText: string;
  accentTextDark: string;
  /** Text colour on clear glass over this wallpaper. */
  ink: "dark" | "light";
  /**
   * The Scene's own wallpaper behind the dock (bottom centre strip): light or
   * dark, and its average colour. Measured from the WebGL and CSS renders by
   * scripts/wallpaper-tone.mjs --scenes, never at runtime. Picks the dock's ink.
   */
  wallTone: "light" | "dark";
  wallColor: string;
  /** How much tint the dock's glass needs there to hold AA ("far": the least). Same script. */
  wallVeil: WallVeil;
  /** The same behind the Island (top centre), for the desktop's glass. Same script. */
  topVeil: WallVeil;
  /** Page colour around the desktop once it minimises. */
  page: string;
  pageInk: string;
  /** Direction the light travels, in screen space (y down). */
  light: [number, number];
  /** CSS angle for rims, pointing from the lit side. */
  lightAngle: string;
  /** Glass tint for clear glass, and how much of it to use on the Island card. */
  tint: string;
  /**
   * Wallpaper palette: top, bottom, bloom 1-3, ribbon 1-2, highlight.
   */
  wall: [string, string, string, string, string, string, string, string];
  /**
   * Wallpaper layout: ribbon 1 (angle, y, freq, amp), ribbon 2 (same),
   * blooms (cx, cy, spread, seed), misc (ribbon 1 width, ribbon 2 width, speed, vignette).
   */
  layout: [
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
    [number, number, number, number],
  ];
  apps: AppId[];
  /** Apps with an open window get a dot under their dock icon. */
  open: AppId[];
  widgets: WidgetId[];
  windows: WindowSpec[];
  pillWidth: number;
  /** "landscape" draws a scenic wallpaper instead of the abstract one; "image" paints `image`. */
  kind?: "abstract" | "landscape" | "image";
  /**
   * Round 17: the Scene's own wallpaper, from the owner's pack (wallImages.ts, wallFiles.ts):
   * the hero, the desks, thumbnails and swatches all show it. `wall` (the palette above) is
   * only its colour stand-in where nothing has loaded yet.
   */
  image?: WallId;
};

export const SCENES: Scene[] = [
  {
    id: "focus",
    name: "Focus",
    key: 1,
    line: "Pomodoro in the dock, your next event beside it.",
    accent: "#1F7A6B",
    accentInk: "#F4F1EA",
    accentChip: "#1B6A5D",
    chipLight: "#1B6A5D",
    onChip: "#F4F1EA",
    markLight: "#1B6A5D",
    accentHi: "#7FD8C6",
    accentText: "#0F4A41",
    accentTextDark: "#7FD8C6",
    ink: "dark",
    wallTone: "light",
    wallColor: "#D9D1C3",
    wallVeil: "far",
    topVeil: "mid",
    page: "#ECE8DE",
    pageInk: "#1B2220",
    light: [0.18, 1],
    lightAngle: "170deg",
    tint: "#F6F2E9",
    wall: [
      "#EFE7D8",
      "#C9D9CF",
      "#F4C39A",
      "#A3CDC0",
      "#F5F0E4",
      "#78AF9F",
      "#E9B68A",
      "#FBF7EE",
    ],
    layout: [
      [-0.32, 0.72, 2.2, 0.09],
      [-0.3, 0.44, 1.5, 0.07],
      [0.72, 0.08, 0.9, 1.3],
      [0.15, 0.11, 0.6, 0.18],
    ],
    // Round 42: each Scene's dock is Figma's Scenes desk (142:5808), apps and tiles in its order.
    apps: ["chrome", "vscode", "notion", "spotify"],
    open: ["notion", "spotify"],
    widgets: ["pomodoro", "calendar"],
    windows: [
      {
        id: "notes",
        app: "notion",
        title: "Notion",
        side: "left",
        x: "clamp(24px, 4.2vw, 96px)",
        y: "clamp(280px, 40vh, 440px)",
        w: "clamp(540px, 46vw, 880px)",
        h: "clamp(340px, 60vh, 640px)",
      },
    ],
    pillWidth: 308,
    kind: "image",
    image: "focus",
  },
  {
    id: "game",
    name: "Game",
    key: 2,
    line: "Steam and Discord up front, GPU temp in the dock, music in the Island.",
    accent: "#FF5A36",
    accentInk: "#1A0B08",
    accentChip: "#FF5A36",
    chipLight: "#C0381A",
    onChip: "#F4F1EA",
    markLight: "#BC1424",
    accentHi: "#FF9B82",
    accentText: "#9E2E15",
    accentTextDark: "#FF9B82",
    ink: "light",
    wallTone: "dark",
    wallColor: "#740B06",
    wallVeil: "mid",
    topVeil: "far",
    page: "#150E0D",
    pageInk: "#F4ECE6",
    light: [-1, 0.25],
    lightAngle: "260deg",
    tint: "#1A0E0D",
    wall: [
      "#100A0B",
      "#1F0E0D",
      "#FF4A2B",
      "#A3122B",
      "#FF9A3D",
      "#E2432A",
      "#5E0E1F",
      "#FFC4A0",
    ],
    layout: [
      [0.52, 0.58, 1.8, 0.11],
      [0.38, 0.86, 2.6, 0.06],
      [1.05, 0.55, 0.8, 4.1],
      [0.13, 0.09, 0.7, 0.55],
    ],
    apps: ["steam", "discord", "spotify"],
    open: ["steam", "discord"],
    widgets: ["gputemp", "nowplaying"],
    windows: [
      {
        id: "library",
        app: "steam",
        title: "Steam",
        side: "left",
        x: "clamp(24px, 3.4vw, 80px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(560px, 50vw, 960px)",
        h: "clamp(340px, 60vh, 640px)",
      },
      {
        id: "party",
        app: "discord",
        title: "Discord",
        side: "right",
        x: "clamp(24px, 3.8vw, 88px)",
        y: "clamp(300px, 44vh, 480px)",
        w: "clamp(250px, 19vw, 340px)",
        h: "clamp(320px, 46vh, 440px)",
      },
    ],
    pillWidth: 330,
    kind: "image",
    image: "game",
  },
  {
    id: "stream",
    name: "Stream",
    key: 3,
    line: "CPU and the clock in the dock. Alerts stay off your screen.",
    accent: "#C6F24E",
    accentInk: "#0F1A0B",
    accentChip: "#9CC72F",
    chipLight: "#4F6D0E",
    onChip: "#F4F1EA",
    markLight: "#4B680D",
    accentHi: "#C6F24E",
    accentText: "#3F5610",
    accentTextDark: "#C6F24E",
    ink: "light",
    wallTone: "dark",
    wallColor: "#175B37",
    wallVeil: "near",
    topVeil: "mid",
    page: "#0C1413",
    pageInk: "#EAF2EC",
    light: [0, 1],
    lightAngle: "180deg",
    tint: "#0C1615",
    wall: [
      "#0A1312",
      "#0E1F1C",
      "#1DB592",
      "#0D5C53",
      "#5CCFD6",
      "#25C79F",
      "#C4F05A",
      "#ECFFD2",
    ],
    layout: [
      [-0.14, 0.46, 2.0, 0.09],
      [0.22, 0.8, 1.4, 0.08],
      [0.5, -0.05, 1.1, 2.4],
      [0.12, 0.08, 0.9, 0.5],
    ],
    apps: ["obs", "discord", "chrome"],
    open: ["obs", "discord"],
    widgets: ["system", "clock"],
    windows: [
      {
        id: "studio",
        app: "obs",
        title: "OBS Studio",
        side: "left",
        x: "clamp(24px, 3.4vw, 80px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(580px, 52vw, 980px)",
        h: "clamp(340px, 60vh, 640px)",
      },
      {
        id: "chat",
        app: "twitch",
        title: "Twitch chat",
        side: "right",
        x: "clamp(24px, 3.8vw, 88px)",
        y: "clamp(290px, 42vh, 460px)",
        w: "clamp(250px, 19vw, 340px)",
        h: "clamp(320px, 50vh, 480px)",
      },
    ],
    pillWidth: 312,
    kind: "image",
    image: "stream",
  },
  {
    id: "chill",
    name: "Chill",
    key: 4,
    line: "Now playing in the Island, weather and music on the dock.",
    accent: "#D8542F",
    accentInk: "#1A0B08",
    accentChip: "#DE6E4F",
    chipLight: "#DE6E4F",
    onChip: "#1C1210",
    markLight: "#97431A",
    accentHi: "#F5B39A",
    accentText: "#742610",
    accentTextDark: "#F5B39A",
    ink: "dark",
    wallTone: "light",
    wallColor: "#F8C295",
    wallVeil: "far",
    topVeil: "mid",
    page: "#F0DFD2",
    pageInk: "#2A1712",
    light: [-1, 0.3],
    lightAngle: "250deg",
    tint: "#FBEDE2",
    wall: [
      "#F6C59A",
      "#B5585A",
      "#FFD79C",
      "#E9806A",
      "#8F4A63",
      "#FF9B6B",
      "#F4CFAE",
      "#FFF1E2",
    ],
    layout: [
      [0.28, 0.7, 1.5, 0.12],
      [0.12, 0.92, 2.4, 0.06],
      [1.1, 0.25, 0.9, 5.2],
      [0.16, 0.1, 0.55, 0.3],
    ],
    apps: ["spotify", "chrome", "figma"],
    open: ["spotify"],
    widgets: ["nowplaying", "weather"],
    windows: [
      {
        id: "player",
        app: "spotify",
        title: "Spotify",
        side: "right",
        x: "clamp(24px, 4.4vw, 100px)",
        y: "clamp(280px, 40vh, 440px)",
        w: "clamp(560px, 50vw, 940px)",
        h: "clamp(340px, 60vh, 640px)",
      },
    ],
    pillWidth: 300,
    kind: "image",
    image: "chill",
  },
  {
    id: "night",
    name: "Night",
    key: 5,
    line: "Notion and Spotify up front, alerts held until you leave it.",
    accent: "#F2B45A",
    accentInk: "#1A1206",
    accentChip: "#F2B45A",
    chipLight: "#8A5A10",
    onChip: "#F4F1EA",
    markLight: "#815209",
    accentHi: "#FFD99A",
    accentText: "#6E470C",
    accentTextDark: "#FFD99A",
    ink: "light",
    wallTone: "dark",
    wallColor: "#1D1C22",
    wallVeil: "far",
    topVeil: "far",
    page: "#0B0E16",
    pageInk: "#EDE7DA",
    light: [0.1, -1],
    lightAngle: "0deg",
    tint: "#0C101A",
    wall: [
      "#060912",
      "#121A2B",
      "#F0A23E",
      "#34466F",
      "#C4653A",
      "#22304F",
      "#D99A50",
      "#FFE0AE",
    ],
    layout: [
      [-0.18, 0.44, 1.3, 0.07],
      [0.1, 0.94, 2.1, 0.05],
      [0.62, 1.15, 0.8, 0.7],
      [0.15, 0.08, 0.45, 0.6],
    ],
    apps: ["notion", "spotify"],
    open: [],
    widgets: ["clock", "weather"],
    windows: [
      {
        id: "reader",
        app: "folio",
        title: "Folio",
        side: "left",
        x: "clamp(24px, 5vw, 110px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(560px, 50vw, 940px)",
        h: "clamp(340px, 60vh, 640px)",
      },
    ],
    pillWidth: 236,
    kind: "image",
    image: "night",
  },
  {
    id: "code",
    name: "Code",
    key: 6,
    line: "VS Code up front, PRs and CI on the desk, music in the Island.",
    accent: "#8B7CF6",
    accentInk: "#0E0B1F",
    accentChip: "#8D7EF6",
    chipLight: "#8D7EF6",
    onChip: "#14102E",
    markLight: "#5A47CC",
    accentHi: "#CFC8FF",
    accentText: "#4A39B8",
    accentTextDark: "#CFC8FF",
    ink: "light",
    wallTone: "dark",
    wallColor: "#2C3489",
    wallVeil: "near",
    topVeil: "far",
    page: "#0D0F17",
    pageInk: "#E7E6F2",
    light: [-0.2, 1],
    lightAngle: "190deg",
    tint: "#0E1120",
    wall: [
      "#090B14",
      "#12172A",
      "#3B2F7A",
      "#1C3552",
      "#5B4BB8",
      "#241E4A",
      "#2F5C85",
      "#C4BCFF",
    ],
    layout: [
      [-0.12, 0.58, 1.1, 0.06],
      [0.18, 0.86, 1.7, 0.05],
      [0.28, 0.2, 0.9, 0.55],
      [0.12, 0.08, 0.35, 0.55],
    ],
    apps: ["vscode", "chrome", "notion", "spotify"],
    open: ["vscode"],
    widgets: ["system", "clock"],
    windows: [
      {
        id: "editor",
        app: "vscode",
        title: "Visual Studio Code",
        side: "left",
        x: "clamp(24px, 3.4vw, 80px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(560px, 50vw, 960px)",
        h: "clamp(340px, 60vh, 640px)",
      },
      {
        id: "shell",
        app: "terminal",
        title: "Terminal",
        side: "right",
        x: "clamp(24px, 3.8vw, 88px)",
        y: "clamp(300px, 44vh, 480px)",
        w: "clamp(300px, 24vw, 440px)",
        h: "clamp(300px, 46vh, 440px)",
      },
    ],
    pillWidth: 300,
    kind: "image",
    image: "code",
  },
  {
    id: "create",
    name: "Create",
    key: 7,
    line: "Figma up front, a colour picker on the desk, a timer in the Island.",
    accent: "#E8558B",
    accentInk: "#1F0A12",
    accentChip: "#EA6093",
    chipLight: "#B8336A",
    onChip: "#F4F1EA",
    markLight: "#AB2C60",
    accentHi: "#FFC2D8",
    accentText: "#7A1D3F",
    accentTextDark: "#FFC2D8",
    ink: "dark",
    wallTone: "light",
    wallColor: "#F0C2BE",
    wallVeil: "far",
    topVeil: "mid",
    page: "#F6EEE9",
    pageInk: "#241A1E",
    light: [0.3, 1],
    lightAngle: "160deg",
    tint: "#FBF3EF",
    wall: [
      "#FFF1E4",
      "#F7D9E4",
      "#FFB86B",
      "#8FD3F4",
      "#FFE8F0",
      "#F48FB1",
      "#7FC8A9",
      "#FFFDF6",
    ],
    layout: [
      [-0.4, 0.66, 2.4, 0.1],
      [0.28, 0.4, 1.6, 0.08],
      [0.78, 0.12, 1.1, 1.6],
      [0.18, 0.14, 0.6, 0.15],
    ],
    apps: ["figma", "chrome", "spotify", "notion"],
    open: ["figma"],
    widgets: ["nowplaying", "pomodoro"],
    windows: [
      {
        id: "design",
        app: "figma",
        title: "Figma",
        side: "left",
        x: "clamp(24px, 3.4vw, 80px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(580px, 52vw, 980px)",
        h: "clamp(340px, 60vh, 640px)",
      },
      {
        id: "board",
        app: "pinwall",
        title: "Pinwall",
        side: "right",
        x: "clamp(24px, 3.6vw, 84px)",
        y: "clamp(290px, 42vh, 470px)",
        w: "clamp(260px, 21vw, 400px)",
        h: "clamp(300px, 46vh, 440px)",
      },
    ],
    pillWidth: 290,
    kind: "image",
    image: "create",
  },
];

/** How many Scenes ship. Copy reads from this, never a hard-coded number. */
export const SCENE_COUNT = 7;
const WORDS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
/** "seven", for copy. */
export const SCENE_COUNT_WORD = WORDS[SCENE_COUNT] ?? String(SCENE_COUNT);

/**
 * "Your desktop": the default hero state. A plain Windows 11 desktop with
 * Kaleo Dock on it. Not one of the Scenes, so it has no Alt key (Alt + 0 returns to it).
 */
export const DESKTOP: Scene = {
  id: "desktop",
  name: "Your desktop",
  key: 0,
  line: "Still Windows, just better.",
  accent: "#2D62C9",
  accentInk: "#F4F1EA",
  accentChip: "#2A5BBA",
  chipLight: "#2A5BBA",
  onChip: "#F4F1EA",
  markLight: "#2A5BBA",
  accentHi: "#9DBDFF",
  accentText: "#1D4BA8",
  accentTextDark: "#B4CCFF",
  ink: "dark",
  wallTone: "light",
  wallColor: "#DCCDB1",
  wallVeil: "far",
  topVeil: "far",
  page: "#E9EBEC",
  pageInk: "#1A2026",
  light: [0.2, 1],
  lightAngle: "170deg",
  tint: "#F3F5F6",
  // Round 17: Four petals (image below). These colours are its stand-in (the wall top and
  // bottom, then the petals and their light) where the image hasn't loaded.
  wall: ["#E4DCCF", "#CFC2AE", "#E9B85A", "#8FB8A4", "#B9C46A", "#E59A7A", "#F1E8D9", "#FFF6E6"],
  // misc: unused, unused, sun (x, y, size, _), (_, _, drift speed, vignette)
  layout: [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0.7, 0.45, 1, 0],
    [0, 0, 0.5, 0.25],
  ],
  apps: ["chrome", "vscode", "spotify", "discord", "figma", "notion"],
  open: ["chrome"],
  widgets: ["pomodoro", "nowplaying", "weather"],
  windows: [
    {
      id: "explorer",
      app: "chrome",
      title: "Documents",
      side: "left",
      x: "clamp(24px, 4vw, 96px)",
      y: "clamp(280px, 40vh, 440px)",
      w: "clamp(460px, 40vw, 720px)",
      h: "clamp(360px, 60vh, 640px)",
      behindDock: true,
    },
    {
      id: "browser",
      app: "chrome",
      title: "Chrome",
      side: "right",
      x: "clamp(24px, 3.6vw, 88px)",
      y: "clamp(300px, 44vh, 480px)",
      w: "clamp(320px, 27vw, 480px)",
      h: "clamp(280px, 36vh, 400px)",
    },
  ],
  pillWidth: 280,
  kind: "image",
  // Round 17: Four petals (Light) is the default; Four petals at night is its Dark pair
  // (the Desktop set, wallpapers.ts). Glass sunrise moved to the Desktop set.
  image: "four-petals-light",
};

/** Every scene, the desktop first. SCENES are the product Scenes (SCENE_COUNT of them). */
export const ALL_SCENES: Scene[] = [DESKTOP, ...SCENES];

export const SCENE_BY_ID = Object.fromEntries(ALL_SCENES.map((s) => [s.id, s])) as Record<SceneId, Scene>;

export const GLASS_STYLES: { id: GlassStyle; label: string }[] = [
  { id: "clear", label: "Clear" },
  { id: "prism", label: "Prism" },
  { id: "frost", label: "Frost" },
  { id: "solid", label: "Solid" },
];

export const APP_LABELS: Record<AppId, string> = {
  chrome: "Chrome",
  vscode: "VS Code",
  spotify: "Spotify",
  discord: "Discord",
  steam: "Steam",
  obs: "OBS Studio",
  notion: "Notion",
  figma: "Figma",
  obsidian: "Obsidian",
  epic: "Epic Games",
  xbox: "Xbox",
  twitch: "Twitch",
  youtube: "YouTube",
  netflix: "Netflix",
  ytmusic: "YouTube Music",
  firefox: "Firefox",
  folio: "Folio",
  terminal: "Terminal",
  pinwall: "Pinwall",
};

/** Text colour on glass for a scene and glass style. */
export function inkFor(scene: Scene, style: GlassStyle): "dark" | "light" {
  if (style === "solid") return "light";
  return scene.ink;
}

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

/** A static CSS version of the wallpaper, for cards and the no-WebGL fallback. */
/** The landscape wallpaper as an SVG, matching the shader: for CSS, swatches and first paint. */
function landscapeSvg(scene: Scene): string {
  const c = scene.wall;
  const [sx, sy] = scene.layout[2];
  const W = 1600;
  const H = 1000;
  const lake = 0.8;
  const ridge = (i: number, mirror: boolean) => {
    const pts: string[] = [];
    for (let k = 0; k <= 64; k++) {
      const x = k / 64;
      const h =
        0.5 + i * 0.055 - (0.1 - i * 0.014) * (0.55 * Math.sin(x * (3.1 + i * 1.7) + i * 1.3 + 0.4) + 0.3 * Math.sin(x * (7.3 + i * 2.3) + i * 0.7) + 0.12 * Math.sin(x * (19 + i * 5) + i));
      const y = mirror ? 2 * lake - h : h;
      pts.push(`${(x * W).toFixed(0)},${(y * H).toFixed(0)}`);
    }
    return mirror ? `M0,${lake * H} L${pts.join(" L")} L${W},${lake * H} Z` : `M${pts.join(" L")} L${W},${lake * H} L0,${lake * H} Z`;
  };
  const ridges = [0, 1, 2, 3].map((i) => `<path d="${ridge(i, false)}" fill="${c[2 + i]}"/>`).join("");
  const mirrored = [0, 1, 2, 3].map((i) => `<path d="${ridge(i, true)}" fill="${c[2 + i]}"/>`).join("");
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset="0.62" stop-color="${c[1]}"/></linearGradient>` +
    `<radialGradient id="g" cx="${sx}" cy="${sy}" r="0.35" gradientTransform="translate(${sx} ${sy}) scale(0.625 1) translate(${-sx} ${-sy})"><stop offset="0" stop-color="${c[7]}" stop-opacity="0.95"/><stop offset="0.12" stop-color="${c[7]}" stop-opacity="0.35"/><stop offset="1" stop-color="${c[7]}" stop-opacity="0"/></radialGradient></defs>` +
    `<rect width="${W}" height="${H}" fill="url(#s)"/><rect width="${W}" height="${H}" fill="url(#g)"/>${ridges}` +
    `<g opacity="0.62">${mirrored}</g><rect y="${lake * H}" width="${W}" height="${(1 - lake) * H}" fill="${c[6]}" opacity="0.4"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") center / cover no-repeat, ${c[1]}`;
}

const cssCache = new Map<string, string>();
const bitmapCss = new Map<SceneId, string>();

/** Use a rendered bitmap for this Scene's wallpaper from now on (see wallpaperRaster.ts). */
export function setWallpaperBitmap(id: SceneId, css: string) {
  bitmapCss.set(id, css);
  for (const k of [...cssCache.keys()]) if (k.startsWith(`${id}:`)) cssCache.delete(k);
}

/**
 * How big the wallpaper shows: a swatch (Edit tray, the dock's Wallpaper button), a card
 * (Scene cards, section wells), a desk (the Scene desk mocks) or the hero; "blur" is the
 * placeholder alone, under an <img> of the file.
 */
export type WallSize = "swatch" | "card" | "desk" | "hero" | "blur";

/**
 * The wallpaper as a CSS background, built once per Scene and size.
 *
 * Round 17: every Scene wallpaper is an image from the owner's pack, over its blurred
 * placeholder and average colour, AVIF then WebP, one file per size (wallpapers-build.mjs):
 * the 192 x 120 swatch, the 480 x 300 thumbnail for cards, the desk crop for desks (1280 at
 * 1x, 2560 at 2x), the 1440 hero crop for anything hero sized (the hero itself paints a
 * <picture>, HeroSceneWall.tsx).
 *
 * The landscape is an SVG at first; once the page is idle it is rendered to a
 * bitmap (see wallpaperRaster.ts): elements already on the page get it through
 * their own --wall-<id>, and anything rendered later uses it directly, because
 * Chrome repaints an SVG background on the main thread for every element and
 * size it appears at, while a bitmap decodes off the main thread.
 */
export function wallpaperCss(scene: Scene, size: WallSize = "card"): string {
  const key = `${scene.id}:${size}`;
  const hit = cssCache.get(key);
  if (hit) return hit;
  const css = buildWallpaperCss(scene, size);
  cssCache.set(key, css);
  return css;
}

/** The landscape's SVG, as a data URL, for rendering it to a bitmap. */
export function landscapeSvgUrl(scene: Scene): string {
  return landscapeSvg(scene).match(/url\("([^"]+)"\)/)![1];
}

function buildWallpaperCss(scene: Scene, size: WallSize): string {
  const bitmap = bitmapCss.get(scene.id);
  if (bitmap) return bitmap;
  if (scene.kind === "landscape") return `var(--wall-${scene.id}, ${landscapeSvg(scene)})`;
  if (scene.image) {
    const id = scene.image;
    // "blur": only the placeholder and colour, under an <img> that brings the file itself (DeskWallImg).
    if (size === "blur") return `url("${wallBlur(id)}") center / cover no-repeat, ${wallColor(id)}`;
    const img = size === "swatch" ? imageSet(id, "swatch") : size === "card" ? cardSet(id) : size === "desk" ? deskSet(id) : imageSet(id, "hero-1440-1440");
    return `${img} center / cover no-repeat, url("${wallBlur(id)}") center / cover no-repeat, ${wallColor(id)}`;
  }
  const [top, bottom, b1, b2, b3, r1, r2] = scene.wall;
  const [, , bl] = scene.layout;
  const bx = Math.round(Math.min(Math.max(bl[0], 0), 1) * 100);
  const by = Math.round(Math.min(Math.max(bl[1], 0), 1) * 100);
  return [
    `radial-gradient(60% 70% at ${bx}% ${by}%, ${b1}cc 0%, transparent 70%)`,
    `radial-gradient(50% 60% at ${100 - bx}% ${Math.min(by + 40, 100)}%, ${b2}bb 0%, transparent 70%)`,
    `radial-gradient(40% 40% at 30% 30%, ${b3}66 0%, transparent 70%)`,
    `linear-gradient(${scene.layout[0][0] * 57 + 100}deg, transparent 42%, ${r1}cc 55%, ${r2}99 62%, transparent 74%)`,
    `linear-gradient(180deg, ${top}, ${bottom})`,
  ].join(", ");
}

/** A card-sized background: the 480 x 300 thumbnail at 1x, the gallery's 1280 at 2x. */
function cardSet(id: WallId): string {
  const u = (name: string, f: "avif" | "webp", x: number) => `url("${wallFile(id, name, f)}") type("image/${f}") ${x}x`;
  return `image-set(${u("thumb", "avif", 1)}, ${u("wall-1280", "avif", 2)}, ${u("thumb", "webp", 1)}, ${u("wall-1280", "webp", 2)})`;
}

/** A desk-sized background: the desk crop (1280 at 1x, 2560 at 2x), or the gallery size where a wallpaper has no desk crop. */
function deskSet(id: WallId): string {
  const desk = "desk" in WALL_FILES[id];
  const name = desk ? "desk" : "wall";
  const u = (w: number, f: "avif" | "webp") => `url("${wallFile(id, `${name}-${w}`, f)}") type("image/${f}") ${w === 1280 ? 1 : 2}x`;
  return `image-set(${u(1280, "avif")}, ${u(2560, "avif")}, ${u(1280, "webp")}, ${u(2560, "webp")})`;
}

if (SCENES.length !== SCENE_COUNT) throw new Error("SCENE_COUNT is out of date");
