"use client";

import {
  ArrowDownload16Regular,
  CircleHalfFill16Regular,
  EyeOff16Regular,
  Flag16Regular,
  History16Regular,
  Key16Regular,
  Keyboard16Regular,
  Laptop16Regular,
  ShieldCheckmark16Regular,
  WindowWrench16Regular,
} from "@fluentui/react-icons";
import type { DocIconName } from "@/lib/docs";

/**
 * Round 25: the Docs' Fluent UI System Icons (Figma "Guide card", "Docs nav item"). The icons
 * style themselves with hooks, so they render from this client module; the server pages
 * import them from here.
 */
const ICONS = {
  download: ArrowDownload16Regular,
  key: Key16Regular,
  laptop: Laptop16Regular,
  scenes: CircleHalfFill16Regular,
  keyboard: Keyboard16Regular,
  taskbar: WindowWrench16Regular,
  shield: ShieldCheckmark16Regular,
  history: History16Regular,
  flag: Flag16Regular,
  eyeOff: EyeOff16Regular,
} satisfies Record<DocIconName, unknown>;

export function DocIcon({ name, className }: { name: DocIconName; className?: string }) {
  const Icon = ICONS[name];
  return <Icon aria-hidden className={className} />;
}

export {
  ArrowRight16Regular,
  ChatMultiple16Regular,
  ChevronDown16Regular,
  ChevronRight16Regular,
  Lightbulb16Regular,
  Mail16Regular,
  Search16Regular,
} from "@fluentui/react-icons";
