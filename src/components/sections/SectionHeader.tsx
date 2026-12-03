import type { ReactNode } from "react";

/**
 * One header for every section: heading, 12px, subtext (max 56ch) under it and
 * left-aligned with it, then 40px to the content. Never side by side.
 */
export function SectionHeader({ title, sub, id, className = "" }: { title: ReactNode; sub?: ReactNode; id?: string; className?: string }) {
  return (
    <header className={`mb-10 ${className}`}>
      <h2 id={id} className="max-w-[20ch] font-display text-[34px] font-medium leading-[1.05] tracking-[-0.02em] text-[var(--page-ink)] [text-wrap:balance] md:text-[48px]">
        {title}
      </h2>
      {sub && <p className="mt-3 max-w-[56ch] text-[16px] leading-[25px] text-[var(--page-ink-2)] md:text-[17px] md:leading-[27px]">{sub}</p>}
    </header>
  );
}

/**
 * Horizontal padding and vertical rhythm shared by every section.
 *
 * One container for the whole site (owner, round 9): side padding
 * clamp(20px, 2.2vw, 48px), content at most 1600px, centred. It is the
 * .site-wrap container from globals.css; "is-bleed" puts the same content box
 * on a full-width element (by padding, not max-width), so a section's own
 * background or wash still runs edge to edge. Every header and visual sits
 * on it: one left edge and one right edge for the whole page. The widget
 * wall is the only thing that runs edge to edge (WidgetsSection.tsx).
 */
export const SECTION_Y = "scroll-mt-6 pb-20 pt-10 md:pb-24 md:pt-12";
export const SECTION = `site-wrap is-bleed ${SECTION_Y}`;

/**
 * The desks (showcase, before/after, tour) fill the container's width. From
 * 640px up the frame is 16:10 until that would be taller than the screen
 * allows (100svh - 170px, the same cap the desks had before); then it keeps
 * the full width and gets a wider aspect instead. The desk inside is laid out
 * at the frame's real size (useStageBox), so nothing is squashed.
 */
export const DESK_FRAME = "sm:max-h-[max(420px,calc(100svh-170px))]";
