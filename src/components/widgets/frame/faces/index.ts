/**
 * Every catalogue widget drawn on the WidgetFrame, by catalogue name. The /widgets
 * cards, the detail sheet and /dev/widget-audit use these faces; a widget not
 * listed here still shows its older preview (src/components/widgets/mini). To
 * migrate a category: add a file beside these (one Record<string, Face> per
 * category, as ./utilities.tsx does) and spread it in below.
 */

import type { Face } from "../WidgetFrame";
import { CALENDAR } from "./calendar";
import { GAMING } from "./gaming";
import { MUSIC } from "./music";
import { PRODUCTIVITY } from "./productivity";
import { ROUND18 } from "./round18";
import { STREAMING } from "./streaming";
import { SYSTEM } from "./system";
import { UTILITIES } from "./utilities";

export const FACES: Record<string, Face> = {
  ...UTILITIES,
  ...ROUND18,
  // Round 16, faces B
  ...MUSIC,
  ...CALENDAR,
  ...SYSTEM,
  ...PRODUCTIVITY,
  ...GAMING,
  ...STREAMING,
};

export const hasFace = (name: string) => name in FACES;
