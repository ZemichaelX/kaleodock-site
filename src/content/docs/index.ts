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
import ScenesWithApps, { meta as scenesWithApps } from "./scenes-with-apps.mdx";
import Notifications, { meta as notifications } from "./notifications.mdx";
import DoNotDisturb, { meta as doNotDisturb } from "./do-not-disturb.mdx";
import FileShelf, { meta as fileShelf } from "./file-shelf.mdx";
import MoreApps, { meta as moreApps } from "./more-apps.mdx";
import HiddenIcons, { meta as hiddenIcons } from "./hidden-icons.mdx";
import Uninstall, { meta as uninstall } from "./uninstall.mdx";
import SceneWallpapers, { meta as sceneWallpapers } from "./scene-wallpapers.mdx";

/**
 * Round 25: the guides, in reading order (the docs nav, prev and next, "Guide 1 of 16").
 * Each slug is its file name here and its URL, /docs/<slug>. To add a guide, add its .mdx
 * file with `export const meta` and list it here.
 */
export type Guide = { slug: string; meta: GuideMeta; Body: MDXContent };

export const GUIDES: Guide[] = [
  { slug: "install", meta: install, Body: Install },
  { slug: "license-key", meta: licenseKey, Body: LicenseKey },
  { slug: "move-to-a-new-pc", meta: moveToANewPc, Body: MoveToANewPc },
  { slug: "scenes", meta: scenes, Body: Scenes },
  { slug: "scenes-with-apps", meta: scenesWithApps, Body: ScenesWithApps },
  { slug: "scene-wallpapers", meta: sceneWallpapers, Body: SceneWallpapers },
  { slug: "keyboard-shortcuts", meta: keyboardShortcuts, Body: KeyboardShortcuts },
  { slug: "notifications", meta: notifications, Body: Notifications },
  { slug: "do-not-disturb", meta: doNotDisturb, Body: DoNotDisturb },
  { slug: "file-shelf", meta: fileShelf, Body: FileShelf },
  { slug: "hide-the-dock", meta: hideTheDock, Body: HideTheDock },
  { slug: "more-apps", meta: moreApps, Body: MoreApps },
  { slug: "hidden-icons", meta: hiddenIcons, Body: HiddenIcons },
  { slug: "bring-back-the-taskbar", meta: bringBackTheTaskbar, Body: BringBackTheTaskbar },
  { slug: "uninstall", meta: uninstall, Body: Uninstall },
  { slug: "privacy", meta: privacy, Body: Privacy },
];

export const guideHref = (slug: string) => `/docs/${slug}`;
