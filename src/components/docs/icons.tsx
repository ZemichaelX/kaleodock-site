"use client";

import { KitBell16 } from "@/components/icons/kitset/KitBell16";
import { KitChevronUp16 } from "@/components/icons/kitset/KitChevronUp16";
import { KitContrast16 } from "@/components/icons/kitset/KitContrast16";
import { KitFolder16 } from "@/components/icons/kitset/KitFolder16";
import { KitImage16 } from "@/components/icons/kitset/KitImage16";
import { KitMoon16 } from "@/components/icons/kitset/KitMoon16";
import { KitMoreHorizontal16 } from "@/components/icons/kitset/KitMoreHorizontal16";
import { KitSparkle16 } from "@/components/icons/kitset/KitSparkle16";
import { KitTrash16 } from "@/components/icons/kitset/KitTrash16";
import { KitDownload16 } from "@/components/icons/kitset/KitDownload16";
import { KitEyeOff16 } from "@/components/icons/kitset/KitEyeOff16";
import { KitFlag16 } from "@/components/icons/kitset/KitFlag16";
import { KitHistory16 } from "@/components/icons/kitset/KitHistory16";
import { KitKey16 } from "@/components/icons/kitset/KitKey16";
import { KitKeyboard16 } from "@/components/icons/kitset/KitKeyboard16";
import { KitLaptop16 } from "@/components/icons/kitset/KitLaptop16";
import { KitRestorePoint16 } from "@/components/icons/kitset/KitRestorePoint16";
import { KitShieldCheck16 } from "@/components/icons/kitset/KitShieldCheck16";
export { KitArrowRight16 } from "@/components/icons/kitset/KitArrowRight16";
export { KitBulb16 } from "@/components/icons/kitset/KitBulb16";
export { KitChats16 } from "@/components/icons/kitset/KitChats16";
export { KitChevronRight16 } from "@/components/icons/kitset/KitChevronRight16";
export { KitMail16 } from "@/components/icons/kitset/KitMail16";
export { KitMail20 } from "@/components/icons/kitset/KitMail20";
export { KitSearch16 } from "@/components/icons/kitset/KitSearch16";
import type { DocIconName } from "@/lib/docs";

/**
 * Round 25: the Docs' icons (Figma "Guide card", "Docs nav item"), Kitset since round 35.
 The server pages import them from here.
 */
const ICONS = {
  download: KitDownload16,
  key: KitKey16,
  laptop: KitLaptop16,
  scenes: KitContrast16,
  keyboard: KitKeyboard16,
  taskbar: KitRestorePoint16,
  shield: KitShieldCheck16,
  history: KitHistory16,
  flag: KitFlag16,
  eyeOff: KitEyeOff16,
  bell: KitBell16,
  chevronUp: KitChevronUp16,
  folder: KitFolder16,
  moon: KitMoon16,
  sparkle: KitSparkle16,
  moreApps: KitMoreHorizontal16,
  trash: KitTrash16,
  image: KitImage16,
} satisfies Record<DocIconName, unknown>;

export function DocIcon({ name, className }: { name: DocIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon aria-hidden className={className} />;
}

export { KitChevronDown16 } from "@/components/icons/kitset/KitChevronDown16";
