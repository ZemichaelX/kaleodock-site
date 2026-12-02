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

/** Horizontal padding and vertical rhythm shared by every section. */
export const SECTION = "scroll-mt-6 px-4 pb-20 pt-10 md:px-[max(24px,4vw)] md:pb-24 md:pt-12";
