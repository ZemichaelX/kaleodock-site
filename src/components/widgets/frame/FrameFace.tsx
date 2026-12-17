"use client";

import { FACES } from "./faces";
import { HostProvider, type WidgetSize } from "./WidgetFrame";

/**
 * A catalogue widget's face on the WidgetFrame, as a host shows it: the host
 * (a /widgets card, the detail sheet, /dev/widget-audit) draws the glass and
 * tells the face whether the widget is coming soon, so the frame puts the
 * Coming soon chip in the header. Returns null for a widget not migrated yet.
 */
export function FrameFace({ name, size, soon = false, live = false }: { name: string; size: WidgetSize; soon?: boolean; live?: boolean }) {
  const f = FACES[name];
  if (!f) return null;
  return (
    <HostProvider value={{ name, soon, live }}>
      <f.View size={size} />
    </HostProvider>
  );
}

/** The header icon a migrated face uses, for places outside the card: the 16 px drawing, or the 20 for a 20 px row. */
export function FrameIcon({ name, className, size = 16 }: { name: string; className?: string; size?: 16 | 20 }) {
  const f = FACES[name];
  if (!f) return null;
  const Icon = size === 20 && f.icon20 ? f.icon20 : f.icon;
  return <Icon className={className} />;
}

export { hasFace } from "./faces";
