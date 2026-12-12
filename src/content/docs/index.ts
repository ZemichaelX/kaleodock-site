import type { MDXContent } from "mdx/types";
import type { GuideMeta } from "@/lib/docs";
import Install, { meta as install } from "./install.mdx";
import LicenseKey, { meta as licenseKey } from "./license-key.mdx";
import MoveToANewPc, { meta as moveToANewPc } from "./move-to-a-new-pc.mdx";
import Scenes, { meta as scenes } from "./scenes.mdx";
import KeyboardShortcuts, { meta as keyboardShortcuts } from "./keyboard-shortcuts.mdx";
import HideTheDock, { meta as hideTheDock } from "./hide-the-dock.mdx";
import BringBackTheTaskbar, { meta as bringBackTheTaskbar } from "./bring-back-the-taskbar.mdx";
import Privacy, { meta as privacy } from "./privacy.mdx";

/**
 * Round 25: the guides, in reading order (the docs nav, prev and next, "Guide 1 of 8").
 * Each slug is its file name here and its URL, /docs/<slug>. To add a guide, add its .mdx
 * file with `export const meta` and list it here.
 */
export type Guide = { slug: string; meta: GuideMeta; Body: MDXContent };

export const GUIDES: Guide[] = [
  { slug: "install", meta: install, Body: Install },
  { slug: "license-key", meta: licenseKey, Body: LicenseKey },
  { slug: "move-to-a-new-pc", meta: moveToANewPc, Body: MoveToANewPc },
  { slug: "scenes", meta: scenes, Body: Scenes },
  { slug: "keyboard-shortcuts", meta: keyboardShortcuts, Body: KeyboardShortcuts },
  { slug: "hide-the-dock", meta: hideTheDock, Body: HideTheDock },
  { slug: "bring-back-the-taskbar", meta: bringBackTheTaskbar, Body: BringBackTheTaskbar },
  { slug: "privacy", meta: privacy, Body: Privacy },
];

export const guideHref = (slug: string) => `/docs/${slug}`;
