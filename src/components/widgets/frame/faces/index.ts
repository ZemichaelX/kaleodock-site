/**
 * Every catalogue widget drawn on the WidgetFrame, by catalogue name. The /widgets
 * cards, the detail sheet and /dev/widget-audit use these faces; a widget not
 * listed here still shows its older preview (src/components/widgets/mini). To
 * migrate a category: add a file beside these (one Record<string, Face> per
 * category, as ./utilities.tsx does) and spread it in below.
 */

import type { Face } from "../WidgetFrame";
import { BUILDERS } from "./builders";
import { CALENDAR } from "./calendar";
import { CODE } from "./code";
import { CREATIVE } from "./creative";
import { GAMING } from "./gaming";
import { HEALTH } from "./health";
import { HERO_SET } from "./hero";
import { HOME } from "./home";
import { MONEY } from "./money";
import { MUSIC } from "./music";
import { NEWS } from "./news";
import { PRODUCTIVITY } from "./productivity";
import { ROUND18 } from "./round18";
import { SOCIAL } from "./social";
import { STREAMING } from "./streaming";
import { SYSTEM } from "./system";
import { TIME } from "./time";
import { TRADING } from "./trading";
import { TRAVEL } from "./travel";
import { UTILITIES } from "./utilities";
import { WEATHER } from "./weather";

export const FACES: Record<string, Face> = {
  ...UTILITIES,
  ...ROUND18,
  ...HERO_SET,
  ...SOCIAL,
  ...CREATIVE,
  ...CODE,
  ...HEALTH,
  ...HOME,
  ...MONEY,
  ...TRADING,
  ...TRAVEL,
  ...NEWS,
  ...BUILDERS,
  ...TIME,
  ...WEATHER,
  // Round 16, faces B
  ...MUSIC,
  ...CALENDAR,
  ...SYSTEM,
  ...PRODUCTIVITY,
  ...GAMING,
  ...STREAMING,
};

export const hasFace = (name: string) => name in FACES;
