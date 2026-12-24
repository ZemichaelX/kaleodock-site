/**
 * Round 25: the Docs (Figma "Site - Docs, Changelog and Roadmap", 660:55931). Shared by the
 * server pages and the client search and nav: the guide's meta, the icon names, the landing
 * page's groups, and the one slug rule that gives headings their ids.
 */

/** The Kitset icons the guides use (Figma "Docs nav item" and "Guide card"). */
export type DocIconName = "download" | "key" | "laptop" | "scenes" | "keyboard" | "taskbar" | "shield" | "history" | "flag" | "eyeOff" | "bell" | "chevronUp" | "folder" | "moon" | "sparkle" | "moreApps" | "trash" | "image";

export type GuideGroup = "setup" | "everyday" | "dock" | "safety";

/** `export const meta` at the top of every guide in src/content/docs. */
export type GuideMeta = {
  title: string;
  /** One line, for the guide card, the search result and the page description. */
  description: string;
  icon: DocIconName;
  group: GuideGroup;
};

/** The landing page's groups, in the Figma order. The fourth (changelog and roadmap) is links. */
export const GUIDE_GROUPS: { id: GuideGroup; title: string }[] = [
  { id: "setup", title: "Set up" },
  { id: "everyday", title: "Everyday use" },
  // Round 25 (Figma 767:61880, 767:61902, 767:61924): the Dock group, with Hide the dock.
  { id: "dock", title: "Dock" },
  { id: "safety", title: "Safety and privacy" },
];

export type DocHeading = { id: string; text: string };

/** What the server hands the client about each guide: enough for the nav and the search. */
export type GuideSummary = GuideMeta & { slug: string; href: string; headings: DocHeading[] };

/** One section of a guide in the search index: a heading (or the guide's lead) and its text. */
export type SearchSection = { id: string | null; heading: string; text: string };
export type SearchDoc = { slug: string; href: string; title: string; description: string; sections: SearchSection[] };

/** A heading's id, from its text (the same rule as the legal pages). */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
