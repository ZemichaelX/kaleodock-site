import type { AppId, SceneId } from "@/lib/scenes";

/**
 * Round 16: sample data for the dock's taskbar parts (Figma "Dock - taskbar
 * parts", 461:27193). Made up, on the sample clock (Sat 5 Dec, 21:27, New
 * York), around the site's sample company Fieldnote. Nothing here reads or
 * touches the visitor's PC.
 */

export type NoteGroup = {
  id: string;
  app: string;
  /** A logo in public/logos/, or a Kitset glyph name drawn by the list. */
  mark: { logo: string; mono?: boolean } | { glyph: "calendar" | "shield" };
  items: { id: string; title: string; body: string; when: string }[];
};

export const NOTE_GROUPS: NoteGroup[] = [
  {
    id: "slack",
    app: "Slack",
    mark: { logo: "/logos/slack.svg" },
    items: [
      { id: "s1", title: "Maya in #launch", body: "Pricing page copy is in.", when: "2 min" },
      { id: "s2", title: "Daniel in #design", body: "New icons are up for review.", when: "18 min" },
    ],
  },
  {
    id: "calendar",
    app: "Calendar",
    mark: { glyph: "calendar" },
    items: [{ id: "c1", title: "Design review", body: "In 10 min, Studio room.", when: "now" }],
  },
  {
    id: "update",
    app: "Windows Update",
    mark: { glyph: "shield" },
    items: [{ id: "u1", title: "Restart needed", body: "Ready to finish tonight at 02:00.", when: "1 h" }],
  },
];

/**
 * The one toast the hero shows (Figma 463:27394). 2026-12-17 (owner): toasts from the dock are
 * Kaleo's own (Timer done, Focus started, File shelf), never another app's message; the bell's
 * list may show other apps. It lands in its own Kaleo Dock group.
 */
export const DEMO_TOAST = {
  id: "k0",
  group: "kaleo",
  // Round 43 (Design): Timer's toast, "Tea is ready". KD-467: no clock time in it (the hero's clock is the
  // visitor's own), only how long the timer ran.
  app: "Timer",
  logo: "/brand/kaleo-app-icon.svg",
  title: "Tea is ready",
  body: "4 min timer.",
  short: "Tea is ready",
};

/** Hidden tray icons (Figma 462:27334): apps that run in the background. */
export const HIDDEN_ICONS: { id: string; name: string; app?: AppId; logo?: string; mono?: boolean }[] = [
  { id: "discord", name: "Discord", app: "discord" },
  { id: "steam", name: "Steam", app: "steam" },
  { id: "obs", name: "OBS Studio", app: "obs" },
  { id: "slack", name: "Slack", logo: "/logos/slack.svg" },
  { id: "docker", name: "Docker Desktop", logo: "/logos/docker.svg" },
  { id: "github", name: "GitHub Desktop", logo: "/logos/github.svg", mono: true },
  { id: "meet", name: "Google Meet", logo: "/logos/google-meet.svg" },
  { id: "spotify", name: "Spotify", app: "spotify" },
];

/** What uses the camera, the mic and the location (Figma 462:27415). The call on the Calendar chip is on now. */
export const PRIVACY = [
  { id: "camera", label: "Camera", app: "Google Meet", color: "#2E9E5B" },
  { id: "mic", label: "Microphone", app: "Google Meet", color: "#E8892B" },
  { id: "location", label: "Location", app: "Weather", color: "#3A76E0" },
] as const;

export const LANGUAGES = [
  { id: "en", code: "EN", tile: ["ENG", "US"], name: "English (United States)", layout: "US keyboard" },
  { id: "am", code: "AM", tile: ["AMH", "ET"], name: "Amharic", layout: "Ethiopic, phonetic" },
  { id: "fr", code: "FR", tile: ["FRA", "FR"], name: "French (France)", layout: "AZERTY" },
] as const;

/** Windows per running app (Figma 464:27495), for the hover previews. */
export type Win = { id: string; title: string; kind: "page" | "docs" | "list" | "code" | "player" | "chat" | "canvas" };

const DESKTOP_WINDOWS: Partial<Record<AppId, Win[]>> = {
  chrome: [
    { id: "w1", title: "Pricing - Fieldnote", kind: "page" },
    { id: "w2", title: "Docs - Fieldnote", kind: "docs" },
    { id: "w3", title: "Inbox", kind: "list" },
  ],
  vscode: [{ id: "w4", title: "fieldnote-site - page.tsx", kind: "code" }],
  spotify: [{ id: "w5", title: "Low Tide Study - Mara Ilse", kind: "player" }],
  discord: [{ id: "w6", title: "#fieldnote-team", kind: "chat" }],
  figma: [{ id: "w7", title: "Fieldnote app - Screens", kind: "canvas" }],
};

/** The Desktop Scene's running apps (Figma 466:28317); other Scenes run their own `open` apps. */
export const DESKTOP_RUNNING: AppId[] = ["chrome", "vscode", "spotify", "discord", "figma"];

export function windowsOf(app: AppId, scene: SceneId, name: string): Win[] {
  if (scene === "desktop") return DESKTOP_WINDOWS[app] ?? [{ id: `${app}-1`, title: name, kind: "page" }];
  return [{ id: `${app}-1`, title: name, kind: app === "vscode" || app === "terminal" ? "code" : app === "spotify" || app === "ytmusic" ? "player" : "page" }];
}

/** Badges, progress and attention on the Desktop Scene's dock (Figma 464:27671, 466:28317). */
/** Round 25d (owner): no app badges and no progress bars on dock icons in v1; the bell keeps its count. */
export const APP_STATE: Partial<Record<AppId, { attention?: boolean }>> = {
  vscode: { attention: true },
};

/** Recent files per app, for the right-click menu (Figma 464:27614). */
export const RECENT: Partial<Record<AppId, string[]>> = {
  vscode: ["pricing-page.tsx", "widget-layout-rules.md", "release-notes.md"],
  chrome: ["fieldnote.app/pricing", "fieldnote.app/docs", "Inbox"],
  figma: ["Fieldnote app", "Icons v3", "Launch visuals"],
  notion: ["Launch plan", "Fieldnote roadmap", "Meeting notes"],
  obsidian: ["Daily note", "Reading list", "Ideas"],
  discord: ["#fieldnote-team", "#general", "Voice: Studio"],
  spotify: ["Low Tide Study", "Focus mix", "Evening radio"],
};

/** The calendar flyout's day (Figma 464:28077). */
export const TODAY = [
  { id: "e1", title: "Call with Alex Morgan", where: "Google Meet", when: "10:30", color: "accent" },
  { id: "e2", title: "Design review", where: "Studio room", when: "14:00", color: "accent" },
  { id: "e3", title: "Cloudnest 2 TB renews", where: "$4.99, card ending 4417", when: "All day", color: "ink" },
] as const;
/** Days in December with something on (the dots under the dates). */
export const BUSY_DAYS = [5, 9, 14, 18, 24];

/** The clock's hover card (Figma 431:24357). */
export const NEXT_EVENT = { title: "Write release notes", when: "22:15, in 48 min" };
export const WORLD_CLOCKS = [
  { city: "London", tz: "Europe/London" },
  { city: "Tokyo", tz: "Asia/Tokyo" },
];

export const WIFI_NETWORKS = [
  { id: "home", name: "Home", note: "Connected", bars: 4 },
  { id: "studio", name: "Studio 5G", note: "Secured", bars: 3 },
  { id: "guest", name: "Fieldnote Guest", note: "Open, weak signal", bars: 1 },
] as const;
