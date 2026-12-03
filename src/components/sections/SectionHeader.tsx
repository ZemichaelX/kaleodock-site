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
 * One alignment rule for every section: the header sits in its visual's
 * column, on the same left edge and at the same width. Most visuals span the
 * whole container, so header and visual both start at its edge. The desks
 * that are capped to fit the screen (showcase, before/after, tour) share one
 * narrower, centred column, DESK_COLUMN, and their header moves into it.
 */
export const SECTION = "scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12";

/** The column of a section whose visual is a desk sized to fit the screen: header, desk and controls all sit in it. */
export const DESK_COLUMN = "mx-auto w-full max-w-[1240px] sm:max-w-[min(1240px,calc((100svh-170px)*1.6))]";
