export type SceneId = "focus" | "game" | "stream" | "chill" | "night";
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
  | "folio";
export type WidgetId =
  | "pomodoro"
  | "calendar"
  | "weather"
  | "system"
  | "nowplaying"
  | "clock";
export type WindowId =
  | "notes"
  | "library"
  | "party"
  | "studio"
  | "chat"
  | "player"
  | "reader";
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
};

export type Scene = {
  id: SceneId;
  name: string;
  key: number;
  /** One line for the scene cards. */
  line: string;
  accent: string;
  /** Text colour on top of the accent. */
  accentInk: string;
  /** Text colour on clear glass over this wallpaper. */
  ink: "dark" | "light";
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
};

export const SCENES: Scene[] = [
  {
    id: "focus",
    name: "Focus",
    key: 1,
    line: "Pomodoro in the Island, notifications held until your break.",
    accent: "#1F7A6B",
    accentInk: "#F4F1EA",
    ink: "dark",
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
    apps: ["chrome", "vscode", "notion", "obsidian", "spotify"],
    open: ["notion", "spotify"],
    widgets: ["pomodoro", "calendar", "weather", "nowplaying"],
    windows: [
      {
        id: "notes",
        app: "notion",
        title: "Notion",
        side: "left",
        x: "clamp(24px, 4.2vw, 96px)",
        y: "clamp(280px, 40vh, 440px)",
        w: "clamp(420px, 36vw, 640px)",
        h: "clamp(330px, 42vh, 480px)",
      },
    ],
    pillWidth: 308,
  },
  {
    id: "game",
    name: "Game",
    key: 2,
    line: "FPS and GPU temp in the Island. The dock steps aside in fullscreen.",
    accent: "#FF5A36",
    accentInk: "#1A0B08",
    ink: "light",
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
    apps: ["steam", "epic", "xbox", "discord", "spotify"],
    open: ["steam", "discord"],
    widgets: ["system", "nowplaying", "clock", "weather"],
    windows: [
      {
        id: "library",
        app: "steam",
        title: "Steam",
        side: "left",
        x: "clamp(24px, 3.4vw, 80px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(440px, 39vw, 700px)",
        h: "clamp(330px, 42vh, 480px)",
      },
      {
        id: "party",
        app: "discord",
        title: "Discord",
        side: "right",
        x: "clamp(24px, 3.8vw, 88px)",
        y: "clamp(300px, 44vh, 480px)",
        w: "clamp(250px, 19vw, 340px)",
        h: "clamp(270px, 33vh, 360px)",
      },
    ],
    pillWidth: 330,
  },
  {
    id: "stream",
    name: "Stream",
    key: 3,
    line: "Live timer and viewers in the Island. Alerts stay off your screen.",
    accent: "#C6F24E",
    accentInk: "#0F1A0B",
    ink: "light",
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
    apps: ["obs", "twitch", "youtube", "discord", "chrome"],
    open: ["obs", "twitch"],
    widgets: ["system", "calendar", "nowplaying", "clock"],
    windows: [
      {
        id: "studio",
        app: "obs",
        title: "OBS Studio",
        side: "left",
        x: "clamp(24px, 3.4vw, 80px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(460px, 40vw, 720px)",
        h: "clamp(330px, 42vh, 480px)",
      },
      {
        id: "chat",
        app: "twitch",
        title: "Twitch chat",
        side: "right",
        x: "clamp(24px, 3.8vw, 88px)",
        y: "clamp(290px, 42vh, 460px)",
        w: "clamp(250px, 19vw, 340px)",
        h: "clamp(290px, 36vh, 400px)",
      },
    ],
    pillWidth: 312,
  },
  {
    id: "chill",
    name: "Chill",
    key: 4,
    line: "Now playing in the Island, weather and music on the dock.",
    accent: "#D8542F",
    accentInk: "#FBF1E8",
    ink: "dark",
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
    apps: ["spotify", "netflix", "ytmusic", "chrome", "figma"],
    open: ["spotify"],
    widgets: ["nowplaying", "weather", "calendar", "clock"],
    windows: [
      {
        id: "player",
        app: "spotify",
        title: "Spotify",
        side: "right",
        x: "clamp(24px, 4.4vw, 100px)",
        y: "clamp(280px, 40vh, 440px)",
        w: "clamp(400px, 33vw, 580px)",
        h: "clamp(320px, 40vh, 460px)",
      },
    ],
    pillWidth: 300,
  },
  {
    id: "night",
    name: "Night",
    key: 5,
    line: "A warm, dim desk and a quiet Island until 07:00.",
    accent: "#F2B45A",
    accentInk: "#1A1206",
    ink: "light",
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
    apps: ["firefox", "obsidian", "notion", "spotify", "netflix"],
    open: [],
    widgets: ["clock", "weather", "calendar", "nowplaying"],
    windows: [
      {
        id: "reader",
        app: "folio",
        title: "Folio",
        side: "left",
        x: "clamp(24px, 5vw, 110px)",
        y: "clamp(270px, 39vh, 430px)",
        w: "clamp(400px, 32vw, 560px)",
        h: "clamp(330px, 43vh, 490px)",
      },
    ],
    pillWidth: 236,
  },
];

export const SCENE_BY_ID = Object.fromEntries(SCENES.map((s) => [s.id, s])) as Record<
  SceneId,
  Scene
>;

export const GLASS_STYLES: { id: GlassStyle; label: string }[] = [
  { id: "clear", label: "Clear" },
  { id: "prism", label: "Prism" },
  { id: "frost", label: "Frost" },
  { id: "solid", label: "Solid dark" },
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
export function wallpaperCss(scene: Scene): string {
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
