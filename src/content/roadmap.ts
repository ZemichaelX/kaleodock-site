import { CATALOG_SOON, WIDGET_CATALOG } from "@/lib/widgetCatalog";

/**
 * Round 25: the roadmap (Figma "Roadmap item" 661:56097, "Roadmap - 1440" 661:56605). The
 * owner's groups, Next, Later and Needs paid data, and no dates. Widget items come from the
 * catalogue's Coming soon list (launch: false in src/lib/widgetCatalog.ts); every widget item
 * links to Request a widget, everything else to Send feedback.
 */
export type RoadmapItem = { area: "Widgets" | "Wallpapers" | "App"; title: string; description: string; link: "request" | "feedback" };
export type RoadmapGroup = { id: "next" | "later" | "paid"; title: string; line: string; items: RoadmapItem[] };

/** Brands with a Coming soon widget, for "like Slack and Stripe" (only the ones that really are). */
const soonBrands = (["Slack", "Stripe"] as const).filter((b) => WIDGET_CATALOG.some((w) => !w.launch && w.brands?.includes(b)));
const like = soonBrands.length ? `, like ${soonBrands.join(" and ")}` : "";

export const ROADMAP: RoadmapGroup[] = [
  {
    id: "next",
    title: "Next",
    line: "Marked Coming soon on the site.",
    items: [
      {
        area: "Widgets",
        title: "Coming soon widgets",
        description: `${CATALOG_SOON} widgets are marked Coming soon on the Widgets page${like}. They arrive in free updates.`,
        link: "request",
      },
      {
        area: "Wallpapers",
        title: "Live wallpapers",
        description: "Moving wallpapers that pause when a window is maximised, a game runs, or you’re on battery.",
        link: "feedback",
      },
      // KD-273 (round 2E): the FAQ promises it ("Docks on every screen come in a free update").
      {
        area: "App",
        title: "Docks on every screen",
        description: "A dock on each monitor, not only the main one. It comes in a free update.",
        link: "feedback",
      },
      // 2026-12-17 (owner): v1's Smart moments are Focus when a meeting starts, Pause music when a
      // call starts and Quiet hours; these three come later.
      {
        area: "App",
        title: "More Smart moments",
        description: "Heads-ups for subscription renewals, payouts and AI limits.",
        link: "feedback",
      },
    ],
  },
  {
    id: "later",
    title: "Later",
    line: "Planned, further out.",
    items: [
      { area: "App", title: "Theme Studio", description: "Make and save your own look for Kaleo Dock. More when it’s closer.", link: "feedback" },
      // KD-273 (round 2E): not in v1 (decisions.md, round 25d).
      { area: "App", title: "Badges and progress on app icons", description: "Unread counts and download progress on the dock’s app icons, as apps report them.", link: "feedback" },
      { area: "App", title: "Setup codes", description: "Build a dock on this site, get a short code, and load the same setup in the app.", link: "feedback" },
    ],
  },
  {
    id: "paid",
    title: "Needs paid data",
    line: "Waiting on data we have to pay for, or that is restricted.",
    items: [
      {
        area: "Widgets",
        title: "Trading and social counters",
        description: "Live forex, stocks and broker positions, plus X, Instagram and TikTok follower counts. They need paid or restricted data.",
        link: "request",
      },
    ],
  },
];

/** The Request a widget form on /widgets opens on this hash (the Widgets page owns the form). */
export const REQUEST_WIDGET_HREF = "/widgets#request-a-widget";
