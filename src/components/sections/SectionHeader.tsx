import type { ReactNode } from "react";

/**
 * One header for every section: heading, 12px, subtext (max 56ch) under it and
 * left-aligned with it, then 40px to the content. Never side by side.
 */
export function SectionHeader({ title, sub, id, className = "", aside, wide, center }: { title: ReactNode; sub?: ReactNode; id?: string; className?: string; /** Round 14: something on the right of the header from md up (Scene keys, a button). */ aside?: ReactNode; /** KD-467: a title that is a whole sentence: 26ch, so it stays within two lines at 1440 and three at 390. */ wide?: boolean; /** KD-467: title and lead centred over the content (Before and after). */ center?: boolean }) {
  // Round 14 (Figma): Site/H2 56/58 (36/38 on phones), Site/Lead 19/28 under it, 520px wide.
  return (
    <header className={`mb-10 md:mb-14 ${aside ? "md:flex md:items-end md:justify-between md:gap-10" : ""} ${center ? "text-center" : ""} ${className}`}>
      <div>
        <h2 id={id} className={`t-h2 ${wide ? "max-w-[26ch]" : "max-w-[18ch]"} ${center ? "mx-auto" : ""} text-[var(--page-ink)] [text-wrap:balance]`}>
          {title}
        </h2>
        {sub && <p className={`t-body mt-4 max-w-[560px] ${center ? "mx-auto" : ""} text-[var(--page-ink-2)] md:mt-5 md:text-[19px] md:leading-[28px] md:tracking-[-0.005em]`}>{sub}</p>}
      </div>
      {aside && <div className="mt-6 shrink-0 md:mt-0">{aside}</div>}
    </header>
  );
}

/**
 * Horizontal padding and vertical rhythm shared by every section.
 *
 * One container for the whole site (owner, round 9): side padding
 * clamp(20px, 4.3vw, 96px), content at most 1600px, centred. It is the
 * .site-wrap container from globals.css; "is-bleed" puts the same content box
 * on a full-width element (by padding, not max-width), so a section's own
 * background or wash still runs edge to edge. Every header and visual sits
 * on it: one left edge and one right edge for the whole page. The widget
 * wall is the only thing that runs edge to edge (WidgetsSection.tsx).
 */
/** Round 25c (owner): one section gap, 120px between sections (64px on phones): half of it on each side. */
export const SECTION_Y = "scroll-mt-6 py-8 md:py-[60px]";
export const SECTION = `site-wrap is-bleed ${SECTION_Y}`;
/** Round 14 (Figma): sections alternate a dark page (page/base #101114) and a light one (#f2f0eb). */
export const SECTION_DARK = `${SECTION} sec-dark`;
export const SECTION_LIGHT = `${SECTION} sec-light`;

/**
 * The desks (showcase, before/after, tour) fill the container's width. From
 * 640px up the frame is 16:10 until that would be taller than the screen
 * allows (100svh - 170px, the same cap the desks had before); then it keeps
 * the full width and gets a wider aspect instead. The desk inside is laid out
 * at the frame's real size (useStageBox), so nothing is squashed.
 */
export const DESK_FRAME = "sm:max-h-[max(420px,calc(100svh-170px))]";
